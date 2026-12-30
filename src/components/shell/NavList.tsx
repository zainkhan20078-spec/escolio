import { ChartColumn, CircleQuestionMark, NotebookPen, Search, type LucideIcon } from "lucide-react";
import type { WorkspaceMode } from "../../notebook/notebookOps";

const NAV_ITEMS: Array<{ view: WorkspaceMode; label: string; Icon: LucideIcon }> = [
  { view: "editor", label: "Notes", Icon: NotebookPen },
  { view: "search", label: "Search", Icon: Search },
  { view: "analytics", label: "Progress", Icon: ChartColumn },
  { view: "help", label: "Help", Icon: CircleQuestionMark },
];

export interface NavProps {
  activeView: WorkspaceMode;
  onNavigate: (view: WorkspaceMode) => void;
}

/** "list" is the rail, "icons" the collapsed rail, "tabs" the narrow top bar. */
export function NavList({ activeView, onNavigate, variant }: NavProps & { variant: "list" | "icons" | "tabs" }) {
  return (
    <nav className={`nav nav--${variant}`} aria-label="Workspace views">
      {NAV_ITEMS.map(({ view, label, Icon }) => {
        const current = view === activeView;
        return (
          <button
            key={view}
            type="button"
            className="nav-item"
            aria-current={current ? "page" : undefined}
            aria-label={variant === "icons" ? label : undefined}
            title={variant === "icons" ? label : undefined}
            onClick={() => onNavigate(view)}
          >
            {variant !== "tabs" && <Icon size={18} strokeWidth={1.75} />}
            {variant !== "icons" && <span className={current ? "nav-label marked" : "nav-label"}>{label}</span>}
          </button>
        );
      })}
    </nav>
  );
}
