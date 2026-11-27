import type { RefObject } from 'react';
import type { TrackerStatus } from '../face/useFaceTracker';
import { Icon } from './Icon';

interface Props {
  videoRef: RefObject<HTMLVideoElement | null>;
  status: TrackerStatus;
  error: string | null;
  faceVisible: boolean;
}

/** Mirrored webcam preview with plain-language status messages. */
export function CameraView({ videoRef, status, error, faceVisible }: Props) {
  let message: string | null = null;
  if (status === 'loading') message = 'Starting the camera…';
  else if (status === 'no-camera')
    message = 'We could not use your camera. Check that it is connected and that this site is allowed to use it.';
  else if (status === 'error') message = 'The face scanner did not load. Try refreshing the page.';
  else if (!faceVisible) message = 'We cannot see your face. Try facing the camera with your face well lit.';

  return (
    <div className="camera">
      <video ref={videoRef} playsInline muted aria-label="Your camera" />
      {message && (
        <div className="camera-message" role="status">
          <p>{message}</p>
          {error && status !== 'ready' && <small>{error}</small>}
        </div>
      )}
      <p className="camera-privacy">
        <Icon name="lock" size={18} /> Your video stays on this computer
      </p>
    </div>
  );
}
