import { db, getNotebookSubjects, type NotebookSubject } from "../storage/db";
import { enqueueNotebookChange } from "../notebook/syncQueue";
import { EMPTY_MODULE_CONTENT, removeSubjectFromContent, toSerializableContent } from "../notebook/notebookOps";
import { confirmDialog, noticeDialog, promptDialog } from "../components/ui/dialogs";
import type { NotebookLibrary } from "./useNotebooks";
import { errorText, type Report } from "./useStatus";

const NAME_TAKEN = { title: "That name is taken", body: "This notebook already has a subject with that name." };

export function useSubjects(library: NotebookLibrary, report: Report, reportError: Report) {
  const { notebooks, activeNotebookId, activeModule, setActiveModule, patchNotebook, openNotebook, notes } = library;
  const find = (notebookId: number) => notebooks.find((item) => item.id === notebookId);

  const add = async (notebookId: number) => {
    const notebook = find(notebookId);
    if (!notebook) return;
    const name = (
      await promptDialog({ title: "New subject", label: "Subject name", confirmLabel: "Add subject" })
    )?.trim();
    if (!name) return;
    if (getNotebookSubjects(notebook).some((subject) => subject.name.toLowerCase() === name.toLowerCase())) {
      await noticeDialog(NAME_TAKEN);
      return;
    }
    const subject: NotebookSubject = { id: `custom-${crypto.randomUUID()}`, name, kind: "custom" };
    const subjects = [...getNotebookSubjects(notebook), subject];
    await db.notebooks.update(notebookId, { subjects });
    patchNotebook(notebookId, { subjects });
    notes.updateContent((current) => ({
      ...current,
      [notebookId]: { ...(current[notebookId] ?? EMPTY_MODULE_CONTENT), [subject.id]: "" },
    }));
    openNotebook(notebook, subject.id);
  };

  const rename = async (notebookId: number, subject: NotebookSubject) => {
    const notebook = find(notebookId);
    if (!notebook) return;
    const name = (
      await promptDialog({
        title: "Rename subject",
        label: "Subject name",
        initialValue: subject.name,
        confirmLabel: "Rename",
      })
    )?.trim();
    if (!name || name === subject.name) return;
    const nameTaken = [...getNotebookSubjects(notebook), ...(notebook.archivedSubjects ?? [])].some(
      (item) => item.id !== subject.id && item.name.toLowerCase() === name.toLowerCase(),
    );
    if (nameTaken) {
      await noticeDialog(NAME_TAKEN);
      return;
    }
    const renamed = (item: NotebookSubject) => (item.id === subject.id ? { ...item, name } : item);
    const patch = {
      subjects: getNotebookSubjects(notebook).map(renamed),
      archivedSubjects: (notebook.archivedSubjects ?? []).map(renamed),
    };
    await db.notebooks.update(notebookId, patch);
    patchNotebook(notebookId, patch);
  };

  const archive = async (notebookId: number, subject: NotebookSubject) => {
    const notebook = find(notebookId);
    if (!notebook) return;
    const current = getNotebookSubjects(notebook);
    if (!current.some((item) => item.id === subject.id)) return;
    const subjects = current.filter((item) => item.id !== subject.id);
    const archivedSubjects = [...(notebook.archivedSubjects ?? []), subject];
    await db.notebooks.update(notebookId, { subjects, archivedSubjects });
    patchNotebook(notebookId, { subjects, archivedSubjects });
    if (activeNotebookId === notebookId && activeModule === subject.id) {
      setActiveModule(subjects[0]?.id ?? null);
    }
  };

  const restore = async (notebookId: number, subject: NotebookSubject) => {
    const notebook = find(notebookId);
    if (!notebook) return;
    const subjects = [...getNotebookSubjects(notebook), subject];
    const archivedSubjects = (notebook.archivedSubjects ?? []).filter((item) => item.id !== subject.id);
    await db.notebooks.update(notebookId, { subjects, archivedSubjects });
    patchNotebook(notebookId, { subjects, archivedSubjects });
  };

  const deleteArchived = async (notebookId: number, subject: NotebookSubject) => {
    const confirmed = await confirmDialog({
      title: `Permanently delete “${subject.name}”?`,
      body: "All of its notes are removed. This cannot be undone.",
      confirmLabel: "Delete subject",
      tone: "danger",
    });
    if (!confirmed) return;

    const content = removeSubjectFromContent(
      notes.contentRef.current[notebookId] ?? { ...EMPTY_MODULE_CONTENT },
      subject.id,
    );
    const serializable = toSerializableContent(content);
    const hadPendingSave = notes.cancelSave(notebookId);
    try {
      await db.transaction("rw", [db.notebooks, db.notes], async () => {
        const stored = await db.notebooks.get(notebookId);
        if (!stored) return;
        const archivedSubjects = (stored.archivedSubjects ?? []).filter((item) => item.id !== subject.id);
        await db.notebooks.update(notebookId, { archivedSubjects });
        const note = await db.notes.where("notebookId").equals(notebookId).first();
        if (note?.id) await db.notes.update(note.id, { content: serializable, lastEdited: Date.now() });
      });
    } catch (error) {
      if (hadPendingSave) notes.scheduleSave(notebookId);
      reportError(`Could not permanently delete subject: ${errorText(error, "Database error")}`);
      return;
    }

    const notebook = find(notebookId);
    if (notebook) {
      patchNotebook(notebookId, {
        archivedSubjects: (notebook.archivedSubjects ?? []).filter((item) => item.id !== subject.id),
      });
    }
    notes.updateContent((current) => ({ ...current, [notebookId]: content }));
    // Everything, minus the subject, has just been committed.
    notes.discardSave(notebookId);
    try {
      await enqueueNotebookChange(notebookId, serializable);
      if (notebook) report(`Permanently deleted subject “${subject.name}”.`);
    } catch (error) {
      reportError(`Subject deleted locally, but sync could not be queued: ${errorText(error, "Sync error")}`);
    }
  };

  return { add, rename, archive, restore, deleteArchived };
}
