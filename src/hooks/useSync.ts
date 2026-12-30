import { useEffect, useState } from "react";
import { initializeSyncQueueWorker, subscribeToSyncStatus, type SyncSnapshot } from "../notebook/syncQueue";

const INITIAL: SyncSnapshot = { state: "offline", queuedCount: 0, lastSyncedAt: null, lastError: null };

export function useSync() {
  const [snapshot, setSnapshot] = useState<SyncSnapshot>(INITIAL);

  useEffect(() => {
    const teardownWorker = initializeSyncQueueWorker();
    const unsubscribe = subscribeToSyncStatus(setSnapshot);
    return () => {
      teardownWorker();
      unsubscribe();
    };
  }, []);

  return snapshot;
}
