import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { placeCaretAtEnd } from "../mathEditorDom";
import { typesetSlot } from "./slotContent";

interface EditableSlotProps {
  text: string;
  label: string;
  register: (element: HTMLSpanElement | null) => void;
  onText: (text: string) => void;
  onFocus: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLSpanElement>) => void;
}

/** A contentEditable field whose children are managed by hand so React never moves the caret. */
export function EditableSlot({ text, label, register, onText, onFocus, onKeyDown }: EditableSlotProps) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const focused = document.activeElement === element;
    if (focused && element.textContent === text) return;
    typesetSlot(element, text);
    if (focused) placeCaretAtEnd(element);
  }, [text]);

  return (
    <span
      ref={(element) => {
        ref.current = element;
        register(element);
      }}
      className="eq-slot"
      role="textbox"
      tabIndex={0}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      aria-label={label}
      onInput={(event) => onText(event.currentTarget.textContent ?? "")}
      onBlur={(event) => typesetSlot(event.currentTarget, event.currentTarget.textContent ?? "")}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
    />
  );
}

export function PrintedSlot({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  useLayoutEffect(() => {
    if (ref.current) typesetSlot(ref.current, text);
  }, [text]);
  return <span ref={ref} className="eq-slot" />;
}
