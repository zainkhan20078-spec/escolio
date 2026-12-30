import { useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useDismiss } from "./useDismiss";

interface DrawerProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function Drawer({ title, onClose, children }: DrawerProps) {
  const ref = useRef<HTMLElement>(null);
  useDismiss(true, ref, onClose);

  return (
    <>
      <div className="nb-scrim" />
      <aside ref={ref} className="nb-drawer" aria-label={title}>
        <header className="panel-head">
          <h3>{title}</h3>
          <button
            type="button"
            className="btn btn--icon btn--quiet"
            aria-label="Close"
            title="Close"
            autoFocus
            onClick={onClose}
          >
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </header>
        <div className="panel-body">{children}</div>
      </aside>
    </>
  );
}
