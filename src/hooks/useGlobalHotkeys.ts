import { useEffect } from "react";
import { findMatchingGlobalHotkey } from "../utils/hotkeyRegistry";

/** Runs the action registered for a global hotkey id; see HOTKEY_REGISTRY. */
export function useGlobalHotkeys(actions: Partial<Record<string, () => void>>) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const match = findMatchingGlobalHotkey(event);
      if (!match) return;
      event.preventDefault();
      actions[match.id]?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
}
