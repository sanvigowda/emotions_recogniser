import { useEffect, useRef, useState } from 'react';
import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import { getFaceLandmarker } from './landmarker';
import type { Blendshapes } from './expressions';

export type TrackerStatus = 'loading' | 'ready' | 'no-camera' | 'error';

/**
 * Starts the webcam and calls `onFrame` with the face's blendshape scores for
 * every new video frame (or null when no face is visible). Frames are
 * processed in the browser and never stored or sent anywhere.
 */
export function useFaceTracker(
  onFrame: (shapes: Blendshapes | null, landmarks: NormalizedLandmark[] | null) => void,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;
  const [status, setStatus] = useState<TrackerStatus>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    let raf = 0;

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: 'user' },
          audio: false,
        });
      } catch (e) {
        if (!cancelled) {
          setStatus('no-camera');
          setError(e instanceof Error ? e.message : String(e));
        }
        return;
      }
      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play().catch(() => {});

      let landmarker;
      try {
        landmarker = await getFaceLandmarker();
      } catch (e) {
        if (!cancelled) {
          setStatus('error');
          setError(e instanceof Error ? e.message : String(e));
        }
        return;
      }
      if (cancelled) return;
      setStatus('ready');

      let lastVideoTime = -1;
      const loop = () => {
        if (cancelled) return;
        if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          const result = landmarker.detectForVideo(video, performance.now());
          const categories = result.faceBlendshapes[0]?.categories;
          if (categories) {
            const shapes: Blendshapes = {};
            for (const c of categories) shapes[c.categoryName] = c.score;
            onFrameRef.current(shapes, result.faceLandmarks[0] ?? null);
          } else {
            onFrameRef.current(null, null);
          }
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return { videoRef, status, error };
}
