import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

// Wasm and model are served from /public/mediapipe (see scripts/setup-face-assets.mjs),
// so no face-processing code or data goes to or comes from a third party at runtime.
const WASM_PATH = '/mediapipe/wasm';
const MODEL_PATH = '/mediapipe/face_landmarker.task';

let instance: Promise<FaceLandmarker> | null = null;

/** Loads the Face Landmarker once and reuses it across pages. */
export function getFaceLandmarker(): Promise<FaceLandmarker> {
  if (!instance) {
    instance = (async () => {
      const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
      const create = (delegate: 'GPU' | 'CPU') =>
        FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_PATH, delegate },
          runningMode: 'VIDEO',
          numFaces: 1,
          outputFaceBlendshapes: true,
        });
      try {
        return await create('GPU');
      } catch {
        return await create('CPU');
      }
    })();
    instance.catch(() => {
      instance = null; // allow a retry after a failure
    });
  }
  return instance;
}
