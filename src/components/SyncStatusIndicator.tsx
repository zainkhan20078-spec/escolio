import type { SyncSnapshot } from "../notebook/syncQueue";

interface SyncStatusIndicatorProps {
  snapshot: SyncSnapshot;
  /** Dot only; the text stays available to screen readers and as a tooltip. */
  compact?: boolean;
}

const LABEL_BY_STATE: Record<SyncSnapshot["state"], string> = {
  synced: "Synced to Google Docs",
  syncing: "Syncing to Google Docs",
  offline: "Saved on this device",
  error: "Google Docs sync failed",
};

export function SyncStatusIndicator({ snapshot, compact }: SyncStatusIndicatorProps) {
  // Until something has synced, neither "synced" nor an error says anything about Google Docs.
  const notConnected = snapshot.lastSyncedAt === null && (snapshot.state === "error" || snapshot.state === "synced");
  const state = notConnected ? "offline" : snapshot.state;
  const label = LABEL_BY_STATE[state];
  const detail = notConnected
    ? `Google Docs is not connected yet. ${snapshot.lastError ?? ""}`.trim()
    : snapshot.state === "error"
      ? (snapshot.lastError ?? "Google Docs sync failed. Check your connection and retry.")
      : snapshot.state === "offline"
        ? "Notes are saved locally and will sync when you're back online."
        : undefined;
  const queued =
    snapshot.queuedCount > 0 && !notConnected
      ? `${snapshot.queuedCount} ${snapshot.state === "error" ? "pending" : "queued"}`
      : null;

  return (
    <div
      className={compact ? "sync sync--compact" : "sync"}
      role="status"
      aria-live="polite"
      title={detail ?? (compact ? label : undefined)}
    >
      <span className={`sync-dot sync-dot--${state}`} aria-hidden="true" />
      <span className={compact ? "sr-only" : "sync-label"}>{label}</span>
      {queued && !compact && <span className="sync-queued">{queued}</span>}
    </div>
  );
}
