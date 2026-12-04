import type { FramingGuideMode } from '../types/studio';

export interface OutputCropGeometry {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  width: number;
  height: number;
  needsCrop: boolean;
}

export interface PreparedRecordStream {
  stream: MediaStream;
  width: number;
  height: number;
  isCropped: boolean;
  cleanup: () => void;
}

export function toEven(n: number): number {
  const rounded = Math.round(n);
  return rounded % 2 === 0 ? rounded : Math.max(2, rounded - 1);
}

/**
 * Single source of truth for both the live WYSIWYG preview stage and the recorded MP4 crop.
 * Given the true decoded camera dimensions (srcWidth x srcHeight) and selected framing mode,
 * computes the exact centered crop rectangle and output dimensions.
 */
export function computeOutputCrop(
  srcWidth: number,
  srcHeight: number,
  framingGuide: FramingGuideMode,
): OutputCropGeometry {
  const safeW = Math.max(2, toEven(srcWidth));
  const safeH = Math.max(2, toEven(srcHeight));

  if (framingGuide === 'off') {
    return {
      sx: 0,
      sy: 0,
      sw: safeW,
      sh: safeH,
      width: safeW,
      height: safeH,
      needsCrop: false,
    };
  }

  const targetRatio = framingGuide === '16:9' ? 16 / 9 : 9 / 16;
  const srcRatio = safeW / safeH;

  if (Math.abs(srcRatio - targetRatio) <= 0.025) {
    return {
      sx: 0,
      sy: 0,
      sw: safeW,
      sh: safeH,
      width: safeW,
      height: safeH,
      needsCrop: false,
    };
  }

  if (srcRatio > targetRatio) {
    // Source is wider than target (e.g. 16:9 camera -> 9:16 portrait crop)
    const sh = safeH;
    const sw = Math.min(safeW, toEven(sh * targetRatio));
    const sx = Math.max(0, Math.round((safeW - sw) / 2));
    return {
      sx,
      sy: 0,
      sw,
      sh,
      width: sw,
      height: sh,
      needsCrop: true,
    };
  }

  // Source is taller than target (e.g. 9:16 portrait camera -> 16:9 landscape crop)
  const sw = safeW;
  const sh = Math.min(safeH, toEven(sw / targetRatio));
  const sy = Math.max(0, Math.round((safeH - sh) / 2));
  return {
    sx: 0,
    sy,
    sw,
    sh,
    width: sw,
    height: sh,
    needsCrop: true,
  };
}

function waitForVideoFrame(video: HTMLVideoElement): Promise<void> {
  if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        settled = true;
        video.removeEventListener('loadeddata', done);
        video.removeEventListener('loadedmetadata', done);
        video.removeEventListener('canplay', done);
        resolve();
      }
    };
    video.addEventListener('loadeddata', done);
    video.addEventListener('loadedmetadata', done);
    video.addEventListener('canplay', done);
    window.setTimeout(() => {
      if (!settled) {
        settled = true;
        video.removeEventListener('loadeddata', done);
        video.removeEventListener('loadedmetadata', done);
        video.removeEventListener('canplay', done);
        resolve();
      }
    }, 1500);
  });
}

/**
 * Prepares a MediaStream matching the chosen framing mode ('off' | '16:9' | '9:16').
 * - Waits for real decoded videoWidth/videoHeight before computing crop geometry.
 * - Uses zero-copy pass-through only when aspect ratio AND sensor orientation match cleanly.
 * - Otherwise center-crops onto an offscreen canvas with exact upright pixels (stripping rotation ambiguity).
 */
export async function prepareRecordingStream(
  sourceStream: MediaStream,
  fallbackWidth: number,
  fallbackHeight: number,
  frameRate: number,
  framingGuide: FramingGuideMode,
): Promise<PreparedRecordStream> {
  const videoTrack = sourceStream.getVideoTracks()[0];
  if (!videoTrack) {
    const geom = computeOutputCrop(fallbackWidth, fallbackHeight, framingGuide);
    return {
      stream: sourceStream,
      width: geom.width,
      height: geom.height,
      isCropped: false,
      cleanup: () => undefined,
    };
  }

  const settings = videoTrack.getSettings();
  const settingsW = settings.width ?? fallbackWidth;
  const settingsH = settings.height ?? fallbackHeight;

  // Quick exit only when 'off' AND we don't need rotation normalization
  if (framingGuide === 'off') {
    return {
      stream: sourceStream,
      width: toEven(fallbackWidth),
      height: toEven(fallbackHeight),
      isCropped: false,
      cleanup: () => undefined,
    };
  }

  const hiddenVideo = document.createElement('video');
  hiddenVideo.muted = true;
  hiddenVideo.playsInline = true;
  hiddenVideo.srcObject = new MediaStream([videoTrack]);
  await hiddenVideo.play().catch(() => undefined);
  await waitForVideoFrame(hiddenVideo);

  const actualW = hiddenVideo.videoWidth > 0 ? hiddenVideo.videoWidth : fallbackWidth;
  const actualH = hiddenVideo.videoHeight > 0 ? hiddenVideo.videoHeight : fallbackHeight;

  const geom = computeOutputCrop(actualW, actualH, framingGuide);
  const orientationMatchesSettings = (settingsW >= settingsH) === (actualW >= actualH);

  if (!geom.needsCrop && orientationMatchesSettings) {
    hiddenVideo.srcObject = null;
    return {
      stream: sourceStream,
      width: geom.width,
      height: geom.height,
      isCropped: false,
      cleanup: () => undefined,
    };
  }

  const canvas = document.createElement('canvas');
  canvas.width = geom.width;
  canvas.height = geom.height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    hiddenVideo.srcObject = null;
    throw new Error('Failed to initialize 2D canvas for aspect-ratio cropping.');
  }

  ctx.drawImage(
    hiddenVideo,
    geom.sx,
    geom.sy,
    geom.sw,
    geom.sh,
    0,
    0,
    geom.width,
    geom.height,
  );

  let active = true;
  let rvfcId: number | null = null;
  let rafId: number | null = null;

  const drawFrame = () => {
    if (!active) return;
    if (hiddenVideo.readyState >= 2) {
      ctx.drawImage(
        hiddenVideo,
        geom.sx,
        geom.sy,
        geom.sw,
        geom.sh,
        0,
        0,
        geom.width,
        geom.height,
      );
    }
    if (typeof hiddenVideo.requestVideoFrameCallback === 'function') {
      rvfcId = hiddenVideo.requestVideoFrameCallback(drawFrame);
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }
  };

  if (typeof hiddenVideo.requestVideoFrameCallback === 'function') {
    rvfcId = hiddenVideo.requestVideoFrameCallback(drawFrame);
  } else {
    rafId = window.requestAnimationFrame(drawFrame);
  }

  const outputStream = canvas.captureStream(Math.max(24, frameRate));
  for (const audioTrack of sourceStream.getAudioTracks()) {
    outputStream.addTrack(audioTrack);
  }

  const cleanup = () => {
    active = false;
    if (rvfcId !== null && typeof hiddenVideo.cancelVideoFrameCallback === 'function') {
      hiddenVideo.cancelVideoFrameCallback(rvfcId);
    }
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
    }
    hiddenVideo.srcObject = null;
    for (const track of outputStream.getVideoTracks()) {
      track.stop();
    }
  };

  return {
    stream: outputStream,
    width: geom.width,
    height: geom.height,
    isCropped: true,
    cleanup,
  };
}
