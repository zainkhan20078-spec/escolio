import { useId, useRef, type ReactNode } from "react";

interface MenuProps {
  label: string;
  trigger: ReactNode;
  triggerClassName: string;
  panelClassName?: string;
  align?: "start" | "end";
  /** Clicking a .menu-item closes the menu; other content, such as a form, stays open. */
  children: ReactNode;
}

const GAP = 4;
const EDGE = 8;

/**
 * A popover menu. The popover API gives outside click and Escape for free and draws in the
 * top layer, so a scrolling container cannot clip it.
 */
export function Menu({ label, trigger, triggerClassName, panelClassName, align = "end", children }: MenuProps) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const stopWatching = useRef<() => void>(undefined);

  const place = () => {
    const panel = panelRef.current;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!panel || !rect) return;
    const below = rect.top < window.innerHeight / 2;
    panel.style.top = below ? `${rect.bottom + GAP}px` : "auto";
    panel.style.bottom = below ? "auto" : `${window.innerHeight - rect.top + GAP}px`;
    panel.style.left = align === "start" ? `${Math.max(EDGE, rect.left)}px` : "auto";
    panel.style.right = align === "end" ? `${Math.max(EDGE, window.innerWidth - rect.right)}px` : "auto";
    panel.style.maxHeight = `${(below ? window.innerHeight - rect.bottom : rect.top) - GAP - EDGE}px`;
  };

  // A fixed panel would drift from its trigger, so scrolling or resizing closes it.
  const watch = (open: boolean) => {
    stopWatching.current?.();
    if (!open) return;
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && panelRef.current?.contains(event.target)) return;
      panelRef.current?.hidePopover();
    };
    window.addEventListener("resize", dismiss);
    document.addEventListener("scroll", dismiss, true);
    stopWatching.current = () => {
      window.removeEventListener("resize", dismiss);
      document.removeEventListener("scroll", dismiss, true);
    };
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={triggerClassName}
        aria-label={label}
        title={label}
        popoverTarget={id}
      >
        {trigger}
      </button>
      <div
        ref={panelRef}
        id={id}
        popover="auto"
        role="group"
        aria-label={label}
        className={panelClassName ? `menu-panel ${panelClassName}` : "menu-panel"}
        onClickCapture={(event) => {
          if (!(event.target as Element).closest(".menu-item")) return;
          event.currentTarget.hidePopover();
          // Focus goes back before the action runs, so a dialog it opens can return it here.
          triggerRef.current?.focus();
        }}
        onBeforeToggle={(event) => {
          if (event.newState === "open") place();
        }}
        onToggle={(event) => {
          const open = event.newState === "open";
          watch(open);
          if (open) panelRef.current?.querySelector<HTMLElement>("button:not(:disabled), select, input")?.focus();
        }}
        // Tabbing out of the panel closes it, so it never hangs over the next control.
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (next && next !== triggerRef.current && !event.currentTarget.contains(next)) {
            event.currentTarget.hidePopover();
          }
        }}
      >
        {children}
      </div>
    </>
  );
}

export function MenuItem({
  icon,
  children,
  danger,
  disabled,
  onClick,
}: {
  icon: ReactNode;
  children: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={danger ? "menu-item menu-item--danger" : "menu-item"}
      disabled={disabled}
      onClick={onClick}
    >
      {icon}
      {children}
    </button>
  );
}
