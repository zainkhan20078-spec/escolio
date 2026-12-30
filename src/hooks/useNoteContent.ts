import { useCallback, useEffect, useRef, useState } from "react";
import { EMPTY_MODULE_CONTENT, toSerializableContent, type NotebookModuleContent } from "../notebook/notebookOps";
import { addToJournal, clearJournal, removeFromJournal, writeNote } from "./saveJournal";
import { errorText, type Report } from "./useStatus";

export type ContentMap = Record<number, NotebookModuleContent>;

const SAVE_DELAY_MS = 350;

/** Note text for every notebook, saved to the database shortly after the last change. */
export function useNoteContent(reportError: Report) {
  const [content, setContent] = useState<ContentMap>({});
  // The ref is updated before React renders, so a save always sees the latest keystroke.
  const contentRef = useRef<ContentMap>({});
  const timersRef = useRef<Record<number, number>>({});
  // Time of each change not yet committed: waiting, being saved, or failed.
  const dirtyRef = useRef(new Map<number, number>());

  const updateContent = useCallback((update: (current: ContentMap) => ContentMap) => {
    contentRef.current = update(contentRef.current);
    setContent(contentRef.current);
  }, []);

  const snapshot = useCallback(
    (notebookId: number, timestamp: number) => ({
      notebookId,
      timestamp,
      content: toSerializableContent(contentRef.current[notebookId] ?? { ...EMPTY_MODULE_CONTENT }),
    }),
    [],
  );

  const save = useCallback(
    async (notebookId: number) => {
      delete timersRef.current[notebookId];
      try {
        const changedAt = dirtyRef.current.get(notebookId) ?? Date.now();
        await writeNote(snapshot(notebookId, changedAt));
        if (dirtyRef.current.get(notebookId) === changedAt) dirtyRef.current.delete(notebookId);
      } catch (error) {
        console.error("Unable to save notebook changes.", error);
        reportError(`Notebook save failed: ${errorText(error, "Unknown notebook save error")}`);
      }
    },
    [snapshot, reportError],
  );

  /** Returns true when a save was waiting. */
  const cancelSave = useCallback((notebookId: number) => {
    const timer = timersRef.current[notebookId];
    if (!timer) return false;
    window.clearTimeout(timer);
    delete timersRef.current[notebookId];
    return true;
  }, []);

  const scheduleSave = useCallback(
    (notebookId: number) => {
      cancelSave(notebookId);
      dirtyRef.current.set(notebookId, Date.now());
      timersRef.current[notebookId] = window.setTimeout(() => void save(notebookId), SAVE_DELAY_MS);
    },
    [cancelSave, save],
  );

  /** Forgets unsaved changes to a notebook that is being deleted or overwritten. */
  const discardSave = useCallback(
    (notebookId: number) => {
      cancelSave(notebookId);
      dirtyRef.current.delete(notebookId);
      removeFromJournal(notebookId);
    },
    [cancelSave],
  );

  const discardAllSaves = useCallback(() => {
    Object.keys(timersRef.current).map(Number).forEach(cancelSave);
    dirtyRef.current.clear();
    clearJournal();
  }, [cancelSave]);

  const flushSaves = useCallback(async () => {
    const pending = Object.keys(timersRef.current).map(Number);
    await Promise.all(
      pending.map((id) => {
        cancelSave(id);
        return save(id);
      }),
    );
  }, [cancelSave, save]);

  // Closing the side panel inside the save delay must not lose text.
  useEffect(() => {
    const flush = () => {
      // Synchronous first: the database write below may never finish.
      addToJournal(Array.from(dirtyRef.current, ([id, changedAt]) => snapshot(id, changedAt)));
      void flushSaves();
    };
    const flushWhenHidden = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", flushWhenHidden);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", flushWhenHidden);
      flush();
    };
  }, [flushSaves, snapshot]);

  return { content, contentRef, updateContent, scheduleSave, cancelSave, discardSave, discardAllSaves, flushSaves };
}
