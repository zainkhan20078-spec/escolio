import { Archive, Download, KeyRound, Upload } from "lucide-react";
import type { SyncSnapshot } from "../../notebook/syncQueue";
import { SyncStatusIndicator } from "../SyncStatusIndicator";
import { AiKeyForm, type AiKeyProps } from "./AiKeyForm";
import { Menu, MenuItem } from "./Menu";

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
  syncSnapshot: SyncSnapshot;
  aiKey: AiKeyProps;
  backup: BackupProps;
  compact?: boolean;
}

export function RailFooter({ syncSnapshot, aiKey, backup, compact }: RailFooterProps) {
  const rowClass = compact ? "rail-action rail-action--icon" : "rail-action";
  return (
    <div className="rail-footer">
      <SyncStatusIndicator snapshot={syncSnapshot} compact={compact} />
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
