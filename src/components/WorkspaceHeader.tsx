import { useState } from "react";
import { ChevronDown, Ellipsis, Library, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { useMediaQuery } from "../hooks/useMediaQuery";
import type { SyncSnapshot } from "../notebook/syncQueue";
import { getNotebookSubjects } from "../storage/db";
import { NotebookSidebar, type NotebookSidebarProps } from "./NotebookSidebar";
import { AiKeyForm, type AiKeyProps } from "./shell/AiKeyForm";
import { Menu } from "./shell/Menu";
import { Modal } from "./shell/Modal";
import { NavList, type NavProps } from "./shell/NavList";
import { BackupItems, RailFooter, type BackupProps } from "./shell/RailFooter";

interface WorkspaceHeaderProps {
  nav: NavProps;
  sidebar: NotebookSidebarProps;
  syncSnapshot: SyncSnapshot;
  aiKey: AiKeyProps;
  backup: BackupProps;
}

const icon = { size: 18, strokeWidth: 1.75 } as const;

function Brand() {
  return (
    <div className="brand">
      <img src="/brand/mark.svg" alt="" width={30} height={30} />
      <span>Escolio</span>
    </div>
  );
}

function Rail({ nav, sidebar, syncSnapshot, aiKey, backup }: WorkspaceHeaderProps) {
  const [collapsed, setCollapsed] = useState(false);
  const toggle = collapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <header className={collapsed ? "rail rail--icons" : "rail"}>
      <div className="rail-brand">
        {collapsed ? <img src="/brand/mark.svg" alt="Escolio" width={30} height={30} /> : <Brand />}
        <button
          type="button"
          className="rail-toggle"
          aria-label={toggle}
          title={toggle}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <PanelLeftOpen {...icon} /> : <PanelLeftClose {...icon} />}
        </button>
      </div>
      <NavList {...nav} variant={collapsed ? "icons" : "list"} />
      {collapsed ? (
        <div className="rail-spacer">
          <button
            type="button"
            className="rail-action rail-action--icon"
            aria-label="Show notebooks"
            title="Show notebooks"
            onClick={() => setCollapsed(false)}
          >
            <Library {...icon} />
          </button>
        </div>
      ) : (
        <NotebookSidebar {...sidebar} />
      )}
      <RailFooter syncSnapshot={syncSnapshot} aiKey={aiKey} backup={backup} compact={collapsed} />
    </header>
  );
}

function TopBar({ nav, sidebar, syncSnapshot, aiKey, backup }: WorkspaceHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const notebook = sidebar.notebooks.find((item) => item.id === sidebar.activeNotebookId);
  const subject = notebook && getNotebookSubjects(notebook).find((item) => item.id === sidebar.activeModule);
  const location = [notebook?.name, subject?.name].filter(Boolean).join(" / ") || "Notebooks";

  // Anything that leaves the drawer's own list closes it first.
  const closing =
    <Args extends unknown[]>(action: (...args: Args) => void) =>
    (...args: Args) => {
      setDrawerOpen(false);
      action(...args);
    };

  return (
    <header className="topbar">
      <div className="topbar-row">
        <img src="/brand/mark.svg" alt="Escolio" width={30} height={30} />
        <button
          type="button"
          className="topbar-location"
          aria-haspopup="dialog"
          aria-expanded={drawerOpen}
          title={location}
          onClick={() => setDrawerOpen(true)}
        >
          <span>{location}</span>
          <ChevronDown {...icon} />
        </button>
        <Menu
          label="AI key and backup"
          triggerClassName="rail-action rail-action--icon"
          panelClassName="key-panel"
          trigger={<Ellipsis {...icon} />}
        >
          <AiKeyForm {...aiKey} />
          <div className="key-panel-backup">
            <BackupItems {...backup} />
          </div>
        </Menu>
      </div>
      <NavList {...nav} variant="tabs" />

      {drawerOpen && (
        <Modal className="drawer" label="Notebooks" dismissOnBackdrop onClose={() => setDrawerOpen(false)}>
          <div className="drawer-body">
            <div className="rail-brand">
              <Brand />
              <button
                type="button"
                className="rail-toggle"
                aria-label="Close notebooks"
                title="Close notebooks"
                onClick={() => setDrawerOpen(false)}
              >
                <X {...icon} />
              </button>
            </div>
            <NotebookSidebar
              {...sidebar}
              onOpenNotebook={closing(sidebar.onOpenNotebook)}
              onCreateNotebook={closing(sidebar.onCreateNotebook)}
              onOpenSettings={closing(sidebar.onOpenSettings)}
              onAddSubject={closing(sidebar.onAddSubject)}
              onSearch={closing(sidebar.onSearch)}
            />
            <RailFooter
              syncSnapshot={syncSnapshot}
              aiKey={aiKey}
              backup={{ ...backup, onExport: closing(backup.onExport), onImport: closing(backup.onImport) }}
            />
          </div>
        </Modal>
      )}
    </header>
  );
}

/** The board-green frame: a rail when there is room, a two-row top bar in the side panel. */
export function WorkspaceHeader(props: WorkspaceHeaderProps) {
  const wide = useMediaQuery("(min-width: 760px)");
  return wide ? <Rail {...props} /> : <TopBar {...props} />;
}
