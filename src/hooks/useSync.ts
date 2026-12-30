import { useCallback, useEffect, useState } from "react";
import { errorText, type Report } from "./useStatus";
import {
  connectGoogleDocs,
  initializeSyncQueueWorker,
  subscribeToSyncStatus,
  type SyncSnapshot,
} from "../notebook/syncQueue";

const INITIAL: SyncSnapshot = { state: "offline", queuedCount: 0, lastSyncedAt: null, lastError: null };

export function useSync(report: Report, reportError: Report) {
  const [snapshot, setSnapshot] = useState<SyncSnapshot>(INITIAL);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    const teardownWorker = initializeSyncQueueWorker();
    const unsubscribe = subscribeToSyncStatus(setSnapshot);
    return () => {
      teardownWorker();
      unsubscribe();
    };
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      await connectGoogleDocs();
      report("Google Docs is connected. Your notes are copied there as you write.");
    } catch (error) {
      reportError(`Could not connect Google Docs: ${errorText(error, "Unknown Google error")}`);
    } finally {
      setConnecting(false);
    }
  }, [report, reportError]);

  return { snapshot, connecting, connect };
}
