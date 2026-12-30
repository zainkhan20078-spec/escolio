import { useCallback, useEffect } from "react";
import { captureAndReadScreen } from "../agent/screenReader";
import { errorText, type Report } from "./useStatus";

/** Alt+S, or the background worker's message, OCRs the screen into the current notebook. */
export function useScreenReader(
  activeNotebookId: number | null,
  appendText: (text: string, target?: "aiChat" | "lengua") => void,
  report: Report,
  reportError: Report,
) {
  const read = useCallback(async () => {
    if (!activeNotebookId) {
      reportError("Select a notebook before using Screen Capture & Read.");
      return;
    }
    try {
      report("Reading screen with OCR...");
      const result = await captureAndReadScreen();
      appendText(result.extractedText, "aiChat");
      report("Screen OCR inserted into current notebook AI Chat.");
    } catch (error) {
      reportError(`Screen read failed: ${errorText(error, "Screen read failed")}`);
    }
  }, [activeNotebookId, appendText, report, reportError]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.altKey || event.key.toLowerCase() !== "s") return;
      event.preventDefault();
      void read();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [read]);

  useEffect(() => {
    if (typeof chrome === "undefined" || !chrome.runtime?.onMessage) return;
    const onMessage = (message: unknown) => {
      if (!message || typeof message !== "object" || !("type" in message)) return;
      if ((message as { type: string }).type === "TRIGGER_SCREEN_READ") void read();
    };
    chrome.runtime.onMessage.addListener(onMessage);
    return () => chrome.runtime.onMessage.removeListener(onMessage);
  }, [read]);
}
