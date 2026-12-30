import { Archive, CloudUpload, Download, KeyRound, Upload } from "lucide-react";
import type { SyncSnapshot } from "../../notebook/syncQueue";
import { SyncStatusIndicator } from "../SyncStatusIndicator";
import { AiKeyForm, type AiKeyProps } from "./AiKeyForm";
import { Menu, MenuItem } from "./Menu";

export interface SyncProps {
  snapshot: SyncSnapshot;
  connecting: boolean;
  connect: () => Promise<void>;
}

export interface BackupProps {
  isBusy: boolean;
  onExport: () => void;
  onImport: () => void;
}

export function BackupItems({ isBusy, onExport, onImport }: BackupProps) {
  return (
    <>
      <MenuItem icon={<Download size={18} strokeWidth={1.75} />} disabled={isBusy} onClick={onExport}>
        Export backup
      </MenuItem>
      <MenuItem icon={<Upload size={18} strokeWidth={1.75} />} disabled={isBusy} onClick={onImport}>
        Import backup
      </MenuItem>
    </>
  );
}

interface RailFooterProps {
  sync: SyncProps;
  aiKey: AiKeyProps;
  backup: BackupProps;
  compact?: boolean;
}

export function RailFooter({ sync, aiKey, backup, compact }: RailFooterProps) {
  const rowClass = compact ? "rail-action rail-action--icon" : "rail-action";
  const { snapshot, connecting, connect } = sync;
  const connectLabel = connecting
    ? "Connecting…"
    : snapshot.lastSyncedAt === null
      ? "Connect Google Docs"
      : "Reconnect Google Docs";
  return (
    <div className="rail-footer">
      <SyncStatusIndicator snapshot={snapshot} compact={compact} />
      {(snapshot.lastSyncedAt === null || snapshot.state === "error") && (
        <button
          type="button"
          className={rowClass}
          disabled={connecting}
          aria-label={compact ? connectLabel : undefined}
          title={compact ? connectLabel : undefined}
          onClick={() => void connect()}
        >
          <CloudUpload size={18} strokeWidth={1.75} aria-hidden="true" />
          {!compact && connectLabel}
        </button>
      )}
      <Menu
        label="AI key"
        align="start"
        triggerClassName={rowClass}
        panelClassName="key-panel"
        trigger={
          <>
            <KeyRound size={18} strokeWidth={1.75} />
            {!compact && "AI key"}
          </>
        }
      >
        <AiKeyForm {...aiKey} />
      </Menu>
      <Menu
        label="Backup"
        align="start"
        triggerClassName={rowClass}
        trigger={
          <>
            <Archive size={18} strokeWidth={1.75} />
            {!compact && "Backup"}
          </>
        }
      >
        <BackupItems {...backup} />
      </Menu>
    </div>
  );
}
