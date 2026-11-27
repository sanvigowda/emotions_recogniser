// Runs inside headless Chrome. Uses the same MediaPipe package, wasm and model
// file as the app, so extracted numbers match what learners' webcams produce.
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

declare global {
  interface Window {
    extractReady?: boolean;
    extractError?: string;
    extract?: (dataUrl: string) => Promise<Record<string, number> | null>;
  }
}

try {
  const fileset = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
  const landmarker = await FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: '/mediapipe/face_landmarker.task', delegate: 'CPU' },
    runningMode: 'IMAGE',
    numFaces: 1,
    outputFaceBlendshapes: true,
  });

  window.extract = async (dataUrl) => {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const categories = landmarker.detect(img).faceBlendshapes[0]?.categories;
    if (!categories) return null;
    return Object.fromEntries(categories.map((c) => [c.categoryName, Math.round(c.score * 1e4) / 1e4]));
  };
  window.extractReady = true;
} catch (e) {
  window.extractError = e instanceof Error ? e.message : String(e);
}
