import { useCallback, useEffect, useState } from "react";
import { db, DEFAULT_NOTEBOOK_SUBJECTS, getNotebookSubjects, type FeatureToggles, type Notebook } from "../storage/db";
import {
  EMPTY_MODULE_CONTENT,
  createNotebookPayload,
  firstEnabledModule,
  normalizeNotebookContent,
  type WorkspaceMode,
} from "../notebook/notebookOps";
import { confirmDialog } from "../components/ui/dialogs";
import { recoverJournal } from "./saveJournal";
import { useNoteContent, type ContentMap } from "./useNoteContent";
import { errorText, type Report } from "./useStatus";

export interface SettingsPayload {
  name: string;
  featureToggles: FeatureToggles;
}

export type MoveDirection = "up" | "down";

export function useNotebooks(reportError: Report) {
  const notes = useNoteContent(reportError);
  const { updateContent, scheduleSave, discardSave } = notes;

  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [activeNotebookId, setActiveNotebookId] = useState<number | null>(null);
  const [activeView, setActiveView] = useState<WorkspaceMode>("editor");
  const [activeModule, setActiveModule] = useState<string | null>("math");
  const [expandedIds, setExpandedIds] = useState<number[]>([]);
  const [settingsId, setSettingsId] = useState<number | null>(null);

  const activeNotebook = notebooks.find((notebook) => notebook.id === activeNotebookId) ?? null;
  const settingsNotebook = notebooks.find((notebook) => notebook.id === settingsId) ?? null;

  const refresh = useCallback(async () => {
    const rows = await db.transaction("rw", db.notebooks, async () => {
      const existing = await db.notebooks.orderBy("sortOrder").toArray();
      if (existing.length > 0) return existing;

      const first = createNotebookPayload("General", 0);
      const firstId = await db.notebooks.add(first);
      return [{ ...first, id: firstId }];
    });
    try {
      await recoverJournal(new Set(rows.flatMap((notebook) => (notebook.id ? [notebook.id] : []))));
    } catch (error) {
      reportError(`Unsaved text could not be restored: ${errorText(error, "Unknown database error")}`);
    }
    const contentMap: ContentMap = {};
    for (const note of await db.notes.toArray()) {
      contentMap[note.notebookId] = normalizeNotebookContent(note.content);
    }
    for (const notebook of rows) {
      if (notebook.id && !contentMap[notebook.id]) contentMap[notebook.id] = { ...EMPTY_MODULE_CONTENT };
    }

    setNotebooks(rows);
    updateContent(() => contentMap);
    setExpandedIds((current) => (current.length || !rows[0]?.id ? current : [rows[0].id]));
    setActiveNotebookId((current) =>
      rows.some((notebook) => notebook.id === current) ? current : (rows[0]?.id ?? null),
    );
  }, [updateContent, reportError]);

  useEffect(() => {
    // Initial load; setState happens in async continuations.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh().catch((error: unknown) => {
      console.error("Unable to load local notebook data.", error);
      reportError(`Local data failed to load: ${errorText(error, "Unknown database error")}`);
    });
  }, [refresh, reportError]);

  const patchNotebook = useCallback((id: number, patch: Partial<Notebook>) => {
    setNotebooks((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }, []);

  const expand = useCallback((id: number) => {
    setExpandedIds((current) => (current.includes(id) ? current : [...current, id]));
  }, []);

  const toggleExpand = useCallback((id: number) => {
    setExpandedIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }, []);

  const openNotebook = useCallback(
    (notebook: Notebook, module: string | null = null) => {
      setActiveNotebookId(notebook.id ?? null);
      setActiveModule(module);
      setActiveView("editor");
      if (notebook.id) expand(notebook.id);
    },
    [expand],
  );

  const createNotebook = useCallback(async () => {
    const order = notebooks.length;
    const payload = createNotebookPayload(`Notebook ${order + 1}`, order);
    const id = await db.notebooks.add(payload);
    const created = { ...payload, id };

    setNotebooks((current) => [...current, created]);
    updateContent((current) => ({ ...current, [id]: { ...EMPTY_MODULE_CONTENT } }));
    openNotebook(created, firstEnabledModule(created));
    setSettingsId(id);
  }, [notebooks.length, openNotebook, updateContent]);

  const deleteNotebook = async (id: number) => {
    const target = notebooks.find((notebook) => notebook.id === id);
    const confirmed = await confirmDialog({
      title: `Delete “${target?.name ?? "this notebook"}”?`,
      body: "The notebook and its notes are removed from this device. This cannot be undone.",
      confirmLabel: "Delete notebook",
      tone: "danger",
    });
    if (!confirmed) return;

    // A pending save would recreate the note row after the delete.
    discardSave(id);
    await db.transaction("rw", [db.notebooks, db.notes, db.syncQueue], async () => {
      await db.notebooks.delete(id);
      await db.notes.where("notebookId").equals(id).delete();
      await db.syncQueue.where("notebookId").equals(id).delete();
    });

    const remaining = notebooks.filter((notebook) => notebook.id !== id);
    setNotebooks(remaining.map((notebook, index) => ({ ...notebook, sortOrder: index })));
    updateContent((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    if (activeNotebookId === id) {
      setActiveNotebookId(remaining[0]?.id ?? null);
      setActiveModule(remaining[0] ? firstEnabledModule(remaining[0]) : null);
    }
    if (settingsId === id) setSettingsId(null);
  };

  const moveNotebook = async (id: number, direction: MoveDirection) => {
    const from = notebooks.findIndex((notebook) => notebook.id === id);
    const to = direction === "up" ? from - 1 : from + 1;
    if (from < 0 || to < 0 || to >= notebooks.length) return;

    const reordered = [...notebooks];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(to, 0, moved);
    const persisted = reordered.map((notebook, index) => ({ ...notebook, sortOrder: index }));

    await db.transaction("rw", [db.notebooks], async () => {
      await Promise.all(
        persisted.map((notebook) =>
          notebook.id ? db.notebooks.update(notebook.id, { sortOrder: notebook.sortOrder }) : Promise.resolve(),
        ),
      );
    });
    setNotebooks(persisted);
  };

  const saveSettings = async (id: number, payload: SettingsPayload) => {
    const target = notebooks.find((notebook) => notebook.id === id);
    if (!target) return;

    let subjects = getNotebookSubjects(target);
    let archivedSubjects = [...(target.archivedSubjects ?? [])];
    for (const [kind, enabled] of Object.entries(payload.featureToggles) as Array<[keyof FeatureToggles, boolean]>) {
      const active = subjects.find((subject) => subject.kind === kind);
      const archived = archivedSubjects.find((subject) => subject.kind === kind);
      if (!enabled && active) {
        subjects = subjects.filter((subject) => subject.id !== active.id);
        archivedSubjects.push(active);
      } else if (enabled && !active && archived) {
        archivedSubjects = archivedSubjects.filter((subject) => subject.id !== archived.id);
        subjects = [...subjects, archived];
      } else if (enabled && !active) {
        const fallback = DEFAULT_NOTEBOOK_SUBJECTS.find((subject) => subject.kind === kind);
        if (fallback) subjects = [...subjects, { ...fallback }];
      }
    }

    const patch = { name: payload.name, featureToggles: payload.featureToggles, subjects, archivedSubjects };
    await db.notebooks.update(id, patch);
    patchNotebook(id, patch);
    if (id === activeNotebookId && activeModule && !subjects.some((subject) => subject.id === activeModule)) {
      setActiveModule(subjects[0]?.id ?? null);
    }
  };

  const changeText = (module: string, value: string) => {
    if (!activeNotebookId) return;
    updateContent((current) => ({
      ...current,
      [activeNotebookId]: { ...(current[activeNotebookId] ?? EMPTY_MODULE_CONTENT), [module]: value },
    }));
    scheduleSave(activeNotebookId);
  };

  const appendText = useCallback(
    (text: string, target: "aiChat" | "lengua" = "aiChat") => {
      if (!activeNotebookId || !text.trim()) return;
      updateContent((current) => {
        const own = current[activeNotebookId] ?? { ...EMPTY_MODULE_CONTENT };
        const spacer = own[target].trim().length > 0 ? "\n\n" : "";
        return { ...current, [activeNotebookId]: { ...own, [target]: `${own[target]}${spacer}${text}` } };
      });
      scheduleSave(activeNotebookId);
    },
    [activeNotebookId, scheduleSave, updateContent],
  );

  return {
    notes,
    notebooks,
    activeNotebook,
    activeNotebookId,
    activeModule,
    setActiveModule,
    activeView,
    setActiveView,
    expandedIds,
    toggleExpand,
    openNotebook,
    patchNotebook,
    refresh,
    createNotebook,
    deleteNotebook,
    moveNotebook,
    settingsNotebook,
    openSettings: setSettingsId,
    saveSettings,
    changeText,
    appendText,
  };
}

export type NotebookLibrary = ReturnType<typeof useNotebooks>;
