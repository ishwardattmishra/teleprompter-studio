import { useState, useEffect, useCallback, useRef } from 'react';
import type {
  FramingGuideMode,
  MediaDeviceOption,
  ResolutionTier,
  StreamTelemetry,
} from '../types/studio';

function resolveTier(width: number, height: number): ResolutionTier {
  const maxDim = Math.max(width, height);
  const minDim = Math.min(width, height);
  if (maxDim >= 3840 || minDim >= 2160) return '4K';
  if (maxDim >= 2560 || minDim >= 1440) return '1440p';
  if (maxDim >= 1920 || minDim >= 1080) return '1080p';
  if (maxDim >= 1280 || minDim >= 720) return '720p';
  return 'SD';
}

function buildTelemetry(stream: MediaStream): StreamTelemetry {
  const videoTrack = stream.getVideoTracks()[0];
  const audioTracks = stream.getAudioTracks();
  const settings = videoTrack?.getSettings() ?? {};

  const width = settings.width ?? 1280;
  const height = settings.height ?? 720;
  const frameRate = Math.round(settings.frameRate ?? 30);
  const tier = resolveTier(width, height);

  return {
    width,
    height,
    frameRate,
    tier,
    badgeText: `${tier} • ${width}×${height} • ${frameRate}fps`,
    deviceLabel: videoTrack?.label || 'Camera',
    hasAudio: audioTracks.length > 0 && audioTracks[0].readyState === 'live',
  };
}

export interface UseMediaStreamReturn {
  stream: MediaStream | null;
  telemetry: StreamTelemetry | null;
  analyserNode: AnalyserNode | null;
  videoDevices: MediaDeviceOption[];
  audioDevices: MediaDeviceOption[];
  selectedVideoId: string;
  selectedAudioId: string;
  setSelectedVideoId: (deviceId: string) => void;
  setSelectedAudioId: (deviceId: string) => void;
  isLoading: boolean;
  isPrivacyStopped: boolean;
  error: string | null;
  retryStream: () => void;
  stopHardwareAccess: () => void;
  resumeHardwareAccess: () => void;
}

export function useMediaStream(framingGuide: FramingGuideMode = 'off'): UseMediaStreamReturn {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [telemetry, setTelemetry] = useState<StreamTelemetry | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceOption[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceOption[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<string>('');
  const [selectedAudioId, setSelectedAudioId] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPrivacyStopped, setIsPrivacyStopped] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const activeStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const lastRequestedDevicesRef = useRef<{ videoId: string; audioId: string } | null>(null);
  const framingGuideRef = useRef<FramingGuideMode>(framingGuide);
  framingGuideRef.current = framingGuide;

  const cleanupAudioGraph = useCallback(() => {
    try {
      audioSourceRef.current?.disconnect();
    } catch {
      // ignore
    }
    audioSourceRef.current = null;
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      void audioContextRef.current.close().catch(() => undefined);
    }
    audioContextRef.current = null;
    setAnalyserNode(null);
  }, []);

  const stopActiveStream = useCallback(() => {
    if (activeStreamRef.current) {
      for (const track of activeStreamRef.current.getTracks()) {
        track.stop();
      }
      activeStreamRef.current = null;
    }
    cleanupAudioGraph();
  }, [cleanupAudioGraph]);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const videos: MediaDeviceOption[] = [];
      const audios: MediaDeviceOption[] = [];

      all.forEach((d, idx) => {
        if (d.kind === 'videoinput') {
          videos.push({
            deviceId: d.deviceId,
            label: d.label || `Camera ${videos.length + 1}`,
            kind: d.kind,
          });
        } else if (d.kind === 'audioinput') {
          audios.push({
            deviceId: d.deviceId,
            label: d.label || `Microphone ${audios.length + 1} (${idx})`,
            kind: d.kind,
          });
        }
      });

      setVideoDevices(videos);
      setAudioDevices(audios);
    } catch {
      // Device enumeration may be restricted until permission is granted
    }
  }, []);

  const setupAudioAnalyser = useCallback(
    (mediaStream: MediaStream) => {
      cleanupAudioGraph();
      const audioTracks = mediaStream.getAudioTracks();
      if (audioTracks.length === 0) return;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      try {
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(mediaStream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.72;
        source.connect(analyser);
        // Intentionally NOT connected to ctx.destination to avoid speaker feedback

        audioContextRef.current = ctx;
        audioSourceRef.current = source;
        setAnalyserNode(analyser);
      } catch {
        // Ignore Web Audio errors on restricted contexts
      }
    },
    [cleanupAudioGraph],
  );

  const acquireStream = useCallback(
    async (videoId: string, audioId: string) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Camera & microphone APIs require HTTPS or localhost.');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      stopActiveStream();

      const buildAudioConstraint = (useExact: boolean): boolean | MediaTrackConstraints => {
        if (audioId === 'none') return false;
        return {
          ...(audioId
            ? { deviceId: useExact ? { exact: audioId } : { ideal: audioId } }
            : {}),
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        };
      };

      const preferPortrait = framingGuideRef.current === '9:16';
      const targetW = preferPortrait ? 2160 : 3840;
      const targetH = preferPortrait ? 3840 : 2160;
      const targetRatio = preferPortrait ? 9 / 16 : 16 / 9;
      const fallbackW = preferPortrait ? 1080 : 1920;
      const fallbackH = preferPortrait ? 1920 : 1080;

      const attempts: MediaStreamConstraints[] = [
        // 1. Primary True 4K @ 60fps probe with explicit ideal aspectRatio
        //    (prevents Chromium fitness-distance from picking 1080x1920 over 1920x1080)
        {
          video: {
            ...(videoId ? { deviceId: { exact: videoId } } : {}),
            width: { ideal: targetW },
            height: { ideal: targetH },
            aspectRatio: { ideal: targetRatio },
            frameRate: { ideal: 60 },
          },
          audio: buildAudioConstraint(true),
        },
        // 2. Graceful 1080p @ 60fps fallback
        {
          video: {
            ...(videoId ? { deviceId: { ideal: videoId } } : {}),
            width: { ideal: fallbackW },
            height: { ideal: fallbackH },
            aspectRatio: { ideal: targetRatio },
            frameRate: { ideal: 60 },
          },
          audio: buildAudioConstraint(false),
        },
        // 3. Generic video + high quality audio
        {
          video: videoId ? { deviceId: { ideal: videoId } } : true,
          audio: { echoCancellation: true, noiseSuppression: true },
        },
        // 4. Video-only fallback if microphone is unavailable or denied
        {
          video: videoId ? { deviceId: { ideal: videoId } } : true,
          audio: false,
        },
      ];

      let acquired: MediaStream | null = null;
      let lastErr: unknown = null;

      for (const constraints of attempts) {
        try {
          acquired = await navigator.mediaDevices.getUserMedia(constraints);
          break;
        } catch (err) {
          lastErr = err;
          if (
            err instanceof DOMException &&
            (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
          ) {
            // If both camera & mic were requested and denied, still let attempt #4 try video-only
            // only if audio was included; otherwise break immediately.
            if (constraints.audio === false) break;
          }
        }
      }

      if (!acquired) {
        const message =
          lastErr instanceof DOMException
            ? lastErr.name === 'NotAllowedError'
              ? 'Camera permission was denied. Please allow camera & microphone access in your browser bar and click Retry.'
              : lastErr.name === 'NotFoundError'
                ? 'No camera device was detected. Connect a webcam and click Retry.'
                : lastErr.name === 'NotReadableError'
                  ? 'Your camera is currently in use by another application.'
                  : lastErr.message
            : 'Unable to access camera or microphone.';
        setError(message);
        setStream(null);
        setTelemetry(null);
        setIsLoading(false);
        return;
      }

      activeStreamRef.current = acquired;
      setStream(acquired);

      const initialTelemetry = buildTelemetry(acquired);
      setTelemetry(initialTelemetry);

      // Sync selected device IDs to the actual granted hardware tracks without triggering a duplicate stream reopen
      const vSettings = acquired.getVideoTracks()[0]?.getSettings();
      const aSettings = acquired.getAudioTracks()[0]?.getSettings();
      const nextVideoId = !videoId && vSettings?.deviceId ? vSettings.deviceId : videoId;
      const nextAudioId = !audioId && aSettings?.deviceId ? aSettings.deviceId : audioId;
      lastRequestedDevicesRef.current = { videoId: nextVideoId, audioId: nextAudioId };
      if (vSettings?.deviceId && !videoId) {
        setSelectedVideoId(vSettings.deviceId);
      }
      if (aSettings?.deviceId && !audioId) {
        setSelectedAudioId(aSettings.deviceId);
      }

      setupAudioAnalyser(acquired);
      await refreshDevices();

      // Re-read settings briefly after acquisition in case driver updates width/height/fps asynchronously
      window.setTimeout(() => {
        if (activeStreamRef.current === acquired) {
          setTelemetry(buildTelemetry(acquired));
        }
      }, 350);

      setIsLoading(false);
    },
    [refreshDevices, setupAudioAnalyser, stopActiveStream],
  );

  // Resume AudioContext on first user interaction so browser autoplay policy never silences AnalyserNode
  useEffect(() => {
    const resumeAudio = () => {
      if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
        void audioContextRef.current.resume().catch(() => undefined);
      }
    };
    window.addEventListener('pointerdown', resumeAudio, { passive: true });
    window.addEventListener('keydown', resumeAudio, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', resumeAudio);
      window.removeEventListener('keydown', resumeAudio);
    };
  }, []);

  // Re-apply orientation constraints seamlessly when user switches between 16:9/Native and 9:16
  useEffect(() => {
    const active = activeStreamRef.current;
    const videoTrack = active?.getVideoTracks()[0];
    if (!active || !videoTrack) return;

    const preferPortrait = framingGuide === '9:16';
    const nextConstraints: MediaTrackConstraints = {
      width: { ideal: preferPortrait ? 2160 : 3840 },
      height: { ideal: preferPortrait ? 3840 : 2160 },
      aspectRatio: { ideal: preferPortrait ? 9 / 16 : 16 / 9 },
      frameRate: { ideal: 60 },
    };

    void videoTrack
      .applyConstraints(nextConstraints)
      .then(() => {
        if (activeStreamRef.current === active) {
          setTelemetry(buildTelemetry(active));
        }
      })
      .catch(() => undefined);
  }, [framingGuide]);

  useEffect(() => {
    if (isPrivacyStopped) {
      stopActiveStream();
      setStream(null);
      setTelemetry(null);
      setIsLoading(false);
      return;
    }

    const prev = lastRequestedDevicesRef.current;
    if (
      prev &&
      prev.videoId === selectedVideoId &&
      prev.audioId === selectedAudioId &&
      retryNonce === 0 &&
      activeStreamRef.current
    ) {
      return;
    }
    lastRequestedDevicesRef.current = { videoId: selectedVideoId, audioId: selectedAudioId };
    void acquireStream(selectedVideoId, selectedAudioId);
    return () => {
      stopActiveStream();
    };
  }, [acquireStream, isPrivacyStopped, selectedVideoId, selectedAudioId, retryNonce, stopActiveStream]);

  useEffect(() => {
    if (!navigator.mediaDevices?.addEventListener) return;
    const handleDeviceChange = () => {
      void refreshDevices();
    };
    navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
    };
  }, [refreshDevices]);

  const retryStream = useCallback(() => {
    setIsPrivacyStopped(false);
    setRetryNonce((n) => n + 1);
  }, []);

  const stopHardwareAccess = useCallback(() => {
    setIsPrivacyStopped(true);
    stopActiveStream();
    setStream(null);
    setTelemetry(null);
    setError(null);
    setIsLoading(false);
  }, [stopActiveStream]);

  const resumeHardwareAccess = useCallback(() => {
    setIsPrivacyStopped(false);
    lastRequestedDevicesRef.current = null;
    setRetryNonce((n) => n + 1);
  }, []);

  return {
    stream,
    telemetry,
    analyserNode,
    videoDevices,
    audioDevices,
    selectedVideoId,
    selectedAudioId,
    setSelectedVideoId,
    setSelectedAudioId,
    isLoading,
    isPrivacyStopped,
    error,
    retryStream,
    stopHardwareAccess,
    resumeHardwareAccess,
  };
}
