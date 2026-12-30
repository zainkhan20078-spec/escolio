/** Reads the text in an image on this device, in Spanish and English. */
export async function recognizeText(image: Blob | string): Promise<string> {
  // Tesseract and its language data are large; load only when recognition runs.
  const { createWorker, OEM } = await import("tesseract.js");
  const assets = new URL("ocr", document.baseURI).href;
  const worker = await createWorker("spa+eng", OEM.LSTM_ONLY, {
    workerPath: `${assets}/worker.min.js`,
    corePath: assets,
    langPath: assets,
    // A blob worker is blocked by the extension's content security policy.
    workerBlobURL: false,
  });
  try {
    const { data } = await worker.recognize(image);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
