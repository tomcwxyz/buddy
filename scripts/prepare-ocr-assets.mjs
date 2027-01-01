// Copies Buddy's page-reading files out of pinned npm packages so the browser
// loads them from Buddy itself, never from a third-party CDN.
import { cp, mkdir, readFile, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const modules = join(root, "node_modules");
const { version } = JSON.parse(await readFile(join(modules, "tesseract.js/package.json"), "utf8"));
const base = join(root, "public/ocr");
const target = join(base, version);

const files = [
  "tesseract.js/dist/worker.min.js",
  // Tesseract picks one of these three to suit the device.
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "tesseract.js-core/tesseract-core-simd-lstm.wasm.js",
  "tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
];

await rm(base, { recursive: true, force: true });
await mkdir(target, { recursive: true });
await Promise.all(files.map((file) => cp(join(modules, file), join(target, file.split("/").pop()))));
console.log(`OCR files ready in public/ocr/${version}`);
