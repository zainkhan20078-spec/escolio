// Text recognition runs on the device. Extensions may not load code from other sites, so the
// Tesseract worker, its engine and the language data ship with the extension.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.join(root, "public", "ocr");

const files = [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js/dist/worker.min.js.LICENSE.txt",
  // The worker picks one of these by CPU support. Every supported Chrome has SIMD.
  "tesseract.js-core/tesseract-core-simd-lstm.wasm.js",
  "tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js",
  "tesseract.js-core/LICENSE",
  "@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
];

fs.mkdirSync(target, { recursive: true });
for (const file of files) {
  fs.copyFileSync(path.join(root, "node_modules", file), path.join(target, path.basename(file)));
}
