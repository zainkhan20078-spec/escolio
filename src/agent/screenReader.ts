import { recognizeText } from "../ingest/textRecognition";

export interface ScreenReadResult {
  extractedText: string;
  imageDataUrl: string;
}

function ensureChromeTabCapture(): void {
  if (typeof chrome === "undefined" || !chrome.tabs?.captureVisibleTab) {
    throw new Error("chrome.tabs.captureVisibleTab is not available.");
  }
}

export async function captureVisibleScreen(): Promise<string> {
  ensureChromeTabCapture();
  return chrome.tabs.captureVisibleTab({ format: "png" });
}

export async function captureAndReadScreen(): Promise<ScreenReadResult> {
  const imageDataUrl = await captureVisibleScreen();
  const extractedText = await recognizeText(imageDataUrl);

  return {
    extractedText,
    imageDataUrl,
  };
}
