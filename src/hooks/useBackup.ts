import { useCallback, useRef, useState, type ChangeEvent } from "react";
import { exportAllData, importDataFile } from "../storage/dataBackup";
import { confirmDialog } from "../components/ui/dialogs";
import { errorText, type Report } from "./useStatus";

export function useBackup(
  refresh: () => Promise<void>,
  flushSaves: () => Promise<void>,
  discardAllSaves: () => void,
  report: Report,
  reportError: Report,
) {
  const importInputRef = useRef<HTMLInputElement>(null);
  const [isBusy, setIsBusy] = useState(false);

  const exportBackup = useCallback(async () => {
    const confirmed = await confirmDialog({
      title: "Export a backup?",
      body: "The file contains your notebooks and encrypted API key records, so keep it private. You may need to enter API keys again after restoring it in another browser profile.",
      confirmLabel: "Export backup",
    });
    if (!confirmed) return;

    try {
      setIsBusy(true);
      await flushSaves();
      const { fileName } = await exportAllData();
      report(`Export complete: ${fileName}`);
    } catch (error) {
      reportError(`Export failed: ${errorText(error, "Unknown export error")}`);
    } finally {
      setIsBusy(false);
    }
  }, [flushSaves, report, reportError]);

  const chooseImportFile = useCallback(() => importInputRef.current?.click(), []);

  const importBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    const confirmed = await confirmDialog({
      title: "Replace everything with this backup?",
      body: "All current notebooks and notes are replaced. Export a backup first if you may need them.",
      confirmLabel: "Import backup",
      tone: "danger",
    });
    if (!confirmed) {
      input.value = "";
      return;
    }

    try {
      setIsBusy(true);
      // Otherwise a waiting save could write old text over the imported notes.
      await flushSaves();
      const counts = await importDataFile(file);
      // Older unsaved text must never be restored over the imported notes.
      discardAllSaves();
      await refresh();
      report(`Import complete: ${counts.notebooks} notebooks, ${counts.notes} notes, ${counts.exercises} exercises.`);
    } catch (error) {
      reportError(`Import failed: ${errorText(error, "Unknown import error")}`);
    } finally {
      setIsBusy(false);
      input.value = "";
    }
  };

  return { importInputRef, isBusy, exportBackup, chooseImportFile, importBackup };
}
