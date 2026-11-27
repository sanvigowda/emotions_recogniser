// Copies MediaPipe's wasm runtime and downloads the Face Landmarker model into
// public/mediapipe so the app never loads face-processing code from a CDN.
// Runs automatically after `npm install`.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'mediapipe');
const wasmSrc = join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const modelPath = join(outDir, 'face_landmarker.task');
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

mkdirSync(outDir, { recursive: true });
cpSync(wasmSrc, join(outDir, 'wasm'), { recursive: true });
console.log('[face-assets] copied wasm runtime');

if (!existsSync(modelPath)) {
  const res = await fetch(MODEL_URL);
  if (!res.ok) {
    console.error(`[face-assets] model download failed: ${res.status}`);
    process.exit(1);
  }
  writeFileSync(modelPath, Buffer.from(await res.arrayBuffer()));
  console.log('[face-assets] downloaded face_landmarker.task');
}
