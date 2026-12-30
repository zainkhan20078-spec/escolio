import { useEffect, useRef, type ReactNode } from "react";

interface ModalProps {
  className: string;
  label?: string;
  labelledBy?: string;
  dismissOnBackdrop?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** A native modal <dialog>, open while mounted. Mark the element to focus with data-autofocus. */
export function Modal({ className, label, labelledBy, dismissOnBackdrop, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    const target = dialog.querySelector<HTMLElement>("[data-autofocus]");
    target?.focus();
    if (target instanceof HTMLInputElement) target.select();
    return () => {
      dialog.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={label}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        // The event is queued, so ignore one left over from a close that was reopened.
        if (!ref.current?.open) onClose();
      }}
      onPointerDown={(event) => {
        if (dismissOnBackdrop && event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </dialog>
  );
}
