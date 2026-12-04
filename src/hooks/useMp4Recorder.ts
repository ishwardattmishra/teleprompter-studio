import { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  Muxer,
  ArrayBufferTarget,
  FileSystemWritableFileStreamTarget,
} from 'mp4-muxer';
import type { FramingGuideMode, RecordingResult, StreamTelemetry } from '../types/studio';
import { prepareRecordingStream } from '../utils/croppedStream';

const MP4_MIME_CANDIDATES_AV = [
  'video/mp4;codecs=avc1.640033,mp4a.40.2',
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4;codecs=avc1.4D401F,mp4a.40.2',
  'video/mp4;codecs=avc1.640028,mp4a.40.2',
  'video/mp4',
] as const;

const MP4_MIME_CANDIDATES_VIDEO_ONLY = [
  'video/mp4;codecs=avc1.640033',
  'video/mp4;codecs=avc1.42E01E',
  'video/mp4;codecs=avc1.4D401F',
  'video/mp4',
] as const;

const WEBCODECS_H264_CANDIDATES = [
  'avc1.640033', // High L5.1 (4K@60)
  'avc1.4d0033', // Main L5.1
  'avc1.420033', // Baseline L5.1
  'avc1.640028', // High L4.0 (1080p)
  'avc1.4d0028', // Main L4.0
  'avc1.42E01E', // Baseline L3.0
] as const;

interface SaveFilePickerOptions {
  suggestedName?: string;
  types?: Array<{
    description?: string;
    accept: Record<string, string[]>;
  }>;
}

interface WindowWithFilePicker extends Window {
  showSaveFilePicker?: (options?: SaveFilePickerOptions) => Promise<FileSystemFileHandle>;
}

interface TrackProcessorConstructor {
  new <T extends VideoFrame | AudioData>(init: { track: MediaStreamTrack }): {
    readable: ReadableStream<T>;
  };
}

export interface DiskSaveTarget {
  fileHandle: FileSystemFileHandle;
  writable: FileSystemWritableFileStream;
  fileName: string;
}

export function getBitrateForResolution(width: number, height: number): number {
  const maxDim = Math.max(width, height);
  const minDim = Math.min(width, height);
  if (maxDim >= 3840 || minDim >= 2160) return 40_000_000; // 40 Mbps for 4K
  if (maxDim >= 1920 || minDim >= 1080) return 16_000_000; // 16 Mbps for 1080p
  return 8_000_000; // 8 Mbps for 720p and below
}

export function probeNativeMp4MimeType(hasAudio: boolean): string | null {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return null;
  }
  const candidates = hasAudio ? MP4_MIME_CANDIDATES_AV : MP4_MIME_CANDIDATES_VIDEO_ONLY;
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    } catch {
      // continue probing
    }
  }
  return null;
}

function buildSuggestedFileName(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
  return `studio-take-${stamp}.mp4`;
}

async function selectWebCodecsVideoConfig(
  width: number,
  height: number,
  bitrate: number,
  framerate: number,
): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined') return null;

  // H.264 requires even dimensions
  const evenWidth = width % 2 === 0 ? width : width - 1;
  const evenHeight = height % 2 === 0 ? height : height - 1;

  for (const hardwareAcceleration of ['prefer-hardware', 'no-preference'] as const) {
    for (const codec of WEBCODECS_H264_CANDIDATES) {
      const config: VideoEncoderConfig = {
        codec,
        width: evenWidth,
        height: evenHeight,
        bitrate,
        framerate: Math.max(15, framerate),
        hardwareAcceleration,
        avc: { format: 'avc' },
      };
      try {
        const support = await VideoEncoder.isConfigSupported(config);
        if (support.supported) {
          return support.config ?? config;
        }
      } catch {
        // continue
      }
    }
  }
  return null;
}

async function selectWebCodecsAudioConfig(
  sampleRate: number,
  numberOfChannels: number,
): Promise<AudioEncoderConfig | null> {
  if (typeof AudioEncoder === 'undefined') return null;
  const channels = Math.min(2, Math.max(1, numberOfChannels));
  for (const rate of [sampleRate, 48000, 44100]) {
    const config: AudioEncoderConfig = {
      codec: 'mp4a.40.2',
      sampleRate: rate,
      numberOfChannels: channels,
      bitrate: 192_000,
    };
    try {
      const support = await AudioEncoder.isConfigSupported(config);
      if (support.supported) {
        return support.config ?? config;
      }
    } catch {
      // continue
    }
  }
  return null;
}

export interface UseMp4RecorderReturn {
  isRecording: boolean;
  isFinalizing: boolean;
  recordingDuration: number;
  encoderModeLabel: string;
  supportsDirectToDisk: boolean;
  error: string | null;
  lastResult: RecordingResult | null;
  prepareDiskTarget: () => Promise<DiskSaveTarget | null>;
  abortDiskTarget: (target: DiskSaveTarget | null) => Promise<void>;
  startRecording: (
    stream: MediaStream,
    telemetry: StreamTelemetry | null,
    diskTarget?: DiskSaveTarget | null,
    framingGuide?: FramingGuideMode,
  ) => Promise<boolean>;
  stopRecording: () => Promise<void>;
  clearResult: () => void;
}

export function useMp4Recorder(hasAudio: boolean): UseMp4RecorderReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<RecordingResult | null>(null);

  const timerIntervalRef = useRef<number | null>(null);
  const startTimeMsRef = useRef<number>(0);
  const stopHandlerRef = useRef<(() => Promise<void>) | null>(null);
  const lastResultUrlRef = useRef<string | null>(null);

  const supportsDirectToDisk = useMemo(() => {
    return typeof window !== 'undefined' && typeof (window as WindowWithFilePicker).showSaveFilePicker === 'function';
  }, []);

  const nativeMp4Mime = useMemo(() => probeNativeMp4MimeType(hasAudio), [hasAudio]);

  const encoderModeLabel = useMemo(() => {
    if (nativeMp4Mime) {
      return nativeMp4Mime.includes('avc1') ? 'H.264 MP4 (Native)' : 'MP4 (MediaRecorder)';
    }
    if (typeof VideoEncoder !== 'undefined') {
      return 'WebCodecs H.264 + mp4-muxer';
    }
    return 'Browser Fallback';
  }, [nativeMp4Mime]);

  const clearTimer = useCallback(() => {
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    startTimeMsRef.current = performance.now();
    setRecordingDuration(0);
    timerIntervalRef.current = window.setInterval(() => {
      const elapsedSec = Math.floor((performance.now() - startTimeMsRef.current) / 1000);
      setRecordingDuration(elapsedSec);
    }, 250);
  }, [clearTimer]);

  const clearResult = useCallback(() => {
    if (lastResultUrlRef.current) {
      URL.revokeObjectURL(lastResultUrlRef.current);
      lastResultUrlRef.current = null;
    }
    setLastResult(null);
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
      if (lastResultUrlRef.current) {
        URL.revokeObjectURL(lastResultUrlRef.current);
      }
    };
  }, [clearTimer]);

  const prepareDiskTarget = useCallback(async (): Promise<DiskSaveTarget | null> => {
    const picker = (window as WindowWithFilePicker).showSaveFilePicker;
    if (!picker) return null;

    const suggestedName = buildSuggestedFileName();
    const fileHandle = await picker({
      suggestedName,
      types: [
        {
          description: 'MPEG-4 Video (.mp4)',
          accept: { 'video/mp4': ['.mp4'] },
        },
      ],
    });
    const writable = await fileHandle.createWritable();
    return {
      fileHandle,
      writable,
      fileName: fileHandle.name || suggestedName,
    };
  }, []);

  const abortDiskTarget = useCallback(async (target: DiskSaveTarget | null) => {
    if (!target) return;
    try {
      await target.writable.abort();
    } catch {
      // ignore abort errors
    }
  }, []);

  const startWebCodecsRecording = useCallback(
    async (
      stream: MediaStream,
      width: number,
      height: number,
      frameRate: number,
      bitrate: number,
      diskTarget: DiskSaveTarget | null,
    ): Promise<boolean> => {
      const videoTrack = stream.getVideoTracks()[0];
      if (!videoTrack) {
        throw new Error('No video track available for WebCodecs recording.');
      }

      const videoConfig = await selectWebCodecsVideoConfig(width, height, bitrate, frameRate);
      if (!videoConfig) {
        throw new Error('WebCodecs H.264 encoding is not supported by this browser.');
      }

      const audioTrack = stream.getAudioTracks()[0] ?? null;
      const audioSettings = audioTrack?.getSettings();
      const audioConfig = audioTrack
        ? await selectWebCodecsAudioConfig(
            audioSettings?.sampleRate ?? 48000,
            audioSettings?.channelCount ?? 1,
          )
        : null;

      const fileName = diskTarget?.fileName ?? buildSuggestedFileName();

      const muxerTarget = diskTarget
        ? new FileSystemWritableFileStreamTarget(diskTarget.writable)
        : new ArrayBufferTarget();

      const muxer = new Muxer<ArrayBufferTarget | FileSystemWritableFileStreamTarget>({
        target: muxerTarget,
        video: {
          codec: 'avc',
          width: videoConfig.width,
          height: videoConfig.height,
          frameRate: videoConfig.framerate,
        },
        audio: audioConfig
          ? {
              codec: 'aac',
              numberOfChannels: audioConfig.numberOfChannels,
              sampleRate: audioConfig.sampleRate,
            }
          : undefined,
        fastStart: diskTarget ? false : 'in-memory',
        firstTimestampBehavior: 'offset',
      });

      let encoderErrored: Error | null = null;

      const videoEncoder = new VideoEncoder({
        output: (chunk, meta) => {
          muxer.addVideoChunk(chunk, meta);
        },
        error: (err) => {
          encoderErrored = err instanceof Error ? err : new Error(String(err));
        },
      });
      videoEncoder.configure(videoConfig);

      let audioEncoder: AudioEncoder | null = null;
      if (audioConfig) {
        audioEncoder = new AudioEncoder({
          output: (chunk, meta) => {
            muxer.addAudioChunk(chunk, meta);
          },
          error: (err) => {
            encoderErrored = err instanceof Error ? err : new Error(String(err));
          },
        });
        audioEncoder.configure(audioConfig);
      }

      let active = true;
      let frameCount = 0;
      const keyframeIntervalFrames = Math.max(15, Math.round((videoConfig.framerate ?? 30) * 2));
      const TrackProcessor = (
        window as unknown as { MediaStreamTrackProcessor?: TrackProcessorConstructor }
      ).MediaStreamTrackProcessor;

      let videoReader: ReadableStreamDefaultReader<VideoFrame> | null = null;
      let audioReader: ReadableStreamDefaultReader<AudioData> | null = null;
      let fallbackVideoEl: HTMLVideoElement | null = null;
      let fallbackTimerId: number | null = null;
      let fallbackRvfcId: number | null = null;
      let fallbackAudioCtx: AudioContext | null = null;
      let fallbackScriptNode: ScriptProcessorNode | null = null;

      // Video capture loop
      let videoLoopPromise: Promise<void> = Promise.resolve();
      if (TrackProcessor) {
        const processor = new TrackProcessor<VideoFrame>({ track: videoTrack });
        videoReader = processor.readable.getReader();
        videoLoopPromise = (async () => {
          while (active && videoReader) {
            const { value: frame, done } = await videoReader.read();
            if (done || !frame) break;
            if (!active) {
              frame.close();
              break;
            }
            if (videoEncoder.encodeQueueSize <= 6) {
              const keyFrame = frameCount % keyframeIntervalFrames === 0;
              videoEncoder.encode(frame, { keyFrame });
              frameCount++;
            }
            frame.close();
          }
        })();
      } else {
        // Firefox fallback: capture VideoFrame from hidden <video> element via rVFC / rAF
        const hiddenVideo = document.createElement('video');
        hiddenVideo.muted = true;
        hiddenVideo.playsInline = true;
        hiddenVideo.srcObject = new MediaStream([videoTrack]);
        await hiddenVideo.play();
        fallbackVideoEl = hiddenVideo;

        const basePerfMs = performance.now();
        const captureVideoFrame = () => {
          if (!active || !fallbackVideoEl) return;
          if (fallbackVideoEl.readyState >= 2 && videoEncoder.encodeQueueSize <= 6) {
            const timestampUs = Math.round((performance.now() - basePerfMs) * 1000);
            const vf = new VideoFrame(fallbackVideoEl, { timestamp: timestampUs });
            const keyFrame = frameCount % keyframeIntervalFrames === 0;
            videoEncoder.encode(vf, { keyFrame });
            vf.close();
            frameCount++;
          }
          if (typeof fallbackVideoEl.requestVideoFrameCallback === 'function') {
            fallbackRvfcId = fallbackVideoEl.requestVideoFrameCallback(() => captureVideoFrame());
          } else {
            fallbackTimerId = window.requestAnimationFrame(captureVideoFrame);
          }
        };

        if (typeof hiddenVideo.requestVideoFrameCallback === 'function') {
          fallbackRvfcId = hiddenVideo.requestVideoFrameCallback(() => captureVideoFrame());
        } else {
          fallbackTimerId = window.requestAnimationFrame(captureVideoFrame);
        }
      }

      // Audio capture loop
      let audioLoopPromise: Promise<void> = Promise.resolve();
      if (audioTrack && audioEncoder && audioConfig) {
        if (TrackProcessor) {
          const processor = new TrackProcessor<AudioData>({ track: audioTrack });
          audioReader = processor.readable.getReader();
          audioLoopPromise = (async () => {
            while (active && audioReader) {
              const { value: audioData, done } = await audioReader.read();
              if (done || !audioData) break;
              if (!active) {
                audioData.close();
                break;
              }
              audioEncoder?.encode(audioData);
              audioData.close();
            }
          })();
        } else {
          // Firefox / non-TrackProcessor audio fallback via AudioContext + ScriptProcessorNode -> AudioData
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx({ sampleRate: audioConfig.sampleRate });
            if (ctx.state === 'suspended') {
              await ctx.resume().catch(() => undefined);
            }
            const source = ctx.createMediaStreamSource(new MediaStream([audioTrack]));
            const channels = audioConfig.numberOfChannels;
            const processorNode = ctx.createScriptProcessor(2048, channels, channels);
            const silentGain = ctx.createGain();
            silentGain.gain.value = 0;

            let sampleTimestampUs = 0;
            processorNode.onaudioprocess = (event) => {
              if (!active || !audioEncoder || audioEncoder.state !== 'configured') return;
              const input = event.inputBuffer;
              const frameLength = input.length;
              const planar = new Float32Array(frameLength * channels);
              for (let ch = 0; ch < channels; ch++) {
                const chData = input.getChannelData(Math.min(ch, input.numberOfChannels - 1));
                planar.set(chData, ch * frameLength);
              }
              const data = new AudioData({
                format: 'f32-planar',
                sampleRate: input.sampleRate,
                numberOfFrames: frameLength,
                numberOfChannels: channels,
                timestamp: sampleTimestampUs,
                data: planar,
              });
              sampleTimestampUs += Math.round((frameLength / input.sampleRate) * 1_000_000);
              audioEncoder.encode(data);
              data.close();
            };

            source.connect(processorNode);
            processorNode.connect(silentGain);
            silentGain.connect(ctx.destination);
            fallbackAudioCtx = ctx;
            fallbackScriptNode = processorNode;
          }
        }
      }

      stopHandlerRef.current = async () => {
        active = false;
        setIsFinalizing(true);
        clearTimer();
        const elapsedSeconds = Math.max(1, (performance.now() - startTimeMsRef.current) / 1000);

        try {
          if (videoReader) {
            await videoReader.cancel().catch(() => undefined);
          }
          if (audioReader) {
            await audioReader.cancel().catch(() => undefined);
          }
          if (fallbackVideoEl) {
            if (fallbackRvfcId !== null && fallbackVideoEl.cancelVideoFrameCallback) {
              fallbackVideoEl.cancelVideoFrameCallback(fallbackRvfcId);
            }
            if (fallbackTimerId !== null) {
              cancelAnimationFrame(fallbackTimerId);
            }
            fallbackVideoEl.srcObject = null;
          }
          if (fallbackScriptNode) {
            fallbackScriptNode.disconnect();
            fallbackScriptNode.onaudioprocess = null;
          }
          if (fallbackAudioCtx && fallbackAudioCtx.state !== 'closed') {
            await fallbackAudioCtx.close().catch(() => undefined);
          }

          await Promise.allSettled([videoLoopPromise, audioLoopPromise]);

          if (videoEncoder.state === 'configured') {
            await videoEncoder.flush();
            videoEncoder.close();
          }
          if (audioEncoder && audioEncoder.state === 'configured') {
            await audioEncoder.flush();
            audioEncoder.close();
          }

          muxer.finalize();

          if (encoderErrored) {
            throw encoderErrored;
          }

          let blob: Blob | null = null;
          let sizeBytes = 0;
          let playbackUrl = '';

          if (diskTarget) {
            await diskTarget.writable.close();
            const file = await diskTarget.fileHandle.getFile();
            blob = file;
            sizeBytes = file.size;
            playbackUrl = URL.createObjectURL(file);
          } else {
            const buffer = (muxerTarget as ArrayBufferTarget).buffer;
            blob = new Blob([buffer], { type: 'video/mp4' });
            sizeBytes = blob.size;
            playbackUrl = URL.createObjectURL(blob);
          }

          if (lastResultUrlRef.current) {
            URL.revokeObjectURL(lastResultUrlRef.current);
          }
          lastResultUrlRef.current = playbackUrl;

          setLastResult({
            url: playbackUrl,
            blob,
            fileName,
            sizeBytes,
            durationSeconds: elapsedSeconds,
            width: videoConfig.width,
            height: videoConfig.height,
            frameRate,
            codecLabel: `WebCodecs (${videoConfig.codec})`,
            savedToDisk: Boolean(diskTarget),
          });
        } catch (err) {
          if (diskTarget) {
            await abortDiskTarget(diskTarget);
          }
          setError(err instanceof Error ? err.message : 'Failed to finalize WebCodecs MP4 recording.');
        } finally {
          setIsRecording(false);
          setIsFinalizing(false);
        }
      };

      setIsRecording(true);
      startTimer();
      return true;
    },
    [abortDiskTarget, clearTimer, startTimer],
  );

  const startNativeMediaRecorder = useCallback(
    async (
      stream: MediaStream,
      mimeType: string,
      width: number,
      height: number,
      frameRate: number,
      bitrate: number,
      diskTarget: DiskSaveTarget | null,
    ): Promise<boolean> => {
      const fileName = diskTarget?.fileName ?? buildSuggestedFileName();
      const chunks: Blob[] = [];
      let writeChain: Promise<void> = Promise.resolve();

      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: bitrate,
        audioBitsPerSecond: 192_000,
      });

      recorder.ondataavailable = (event) => {
        if (!event.data || event.data.size === 0) return;
        if (diskTarget) {
          const chunk = event.data;
          writeChain = writeChain.then(() => diskTarget.writable.write(chunk));
        } else {
          chunks.push(event.data);
        }
      };

      const stoppedPromise = new Promise<void>((resolve, reject) => {
        recorder.onstop = () => resolve();
        recorder.onerror = (event) => {
          const recErr = (event as unknown as { error?: DOMException }).error;
          reject(recErr ?? new Error('MediaRecorder encountered an encoding error.'));
        };
      });

      stopHandlerRef.current = async () => {
        setIsFinalizing(true);
        clearTimer();
        const elapsedSeconds = Math.max(1, (performance.now() - startTimeMsRef.current) / 1000);

        try {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
          await stoppedPromise;
          await writeChain;

          let blob: Blob;
          let sizeBytes: number;
          let playbackUrl: string;

          if (diskTarget) {
            await diskTarget.writable.close();
            const file = await diskTarget.fileHandle.getFile();
            blob = file;
            sizeBytes = file.size;
            playbackUrl = URL.createObjectURL(file);
          } else {
            blob = new Blob(chunks, { type: 'video/mp4' });
            sizeBytes = blob.size;
            playbackUrl = URL.createObjectURL(blob);
          }

          if (lastResultUrlRef.current) {
            URL.revokeObjectURL(lastResultUrlRef.current);
          }
          lastResultUrlRef.current = playbackUrl;

          setLastResult({
            url: playbackUrl,
            blob,
            fileName,
            sizeBytes,
            durationSeconds: elapsedSeconds,
            width,
            height,
            frameRate,
            codecLabel: mimeType,
            savedToDisk: Boolean(diskTarget),
          });
        } catch (err) {
          if (diskTarget) {
            await abortDiskTarget(diskTarget);
          }
          setError(err instanceof Error ? err.message : 'Failed to finalize MP4 recording.');
        } finally {
          setIsRecording(false);
          setIsFinalizing(false);
        }
      };

      // Use 1s timeslice when streaming directly to disk so RAM stays near zero
      recorder.start(diskTarget ? 1000 : 250);
      setIsRecording(true);
      startTimer();
      return true;
    },
    [abortDiskTarget, clearTimer, startTimer],
  );

  const startRecording = useCallback(
    async (
      stream: MediaStream,
      telemetry: StreamTelemetry | null,
      diskTarget: DiskSaveTarget | null = null,
      framingGuide: FramingGuideMode = 'off',
    ): Promise<boolean> => {
      setError(null);
      clearResult();

      const videoTrack = stream.getVideoTracks()[0];
      if (!videoTrack) {
        setError('No active camera stream found.');
        await abortDiskTarget(diskTarget);
        return false;
      }

      const settings = videoTrack.getSettings();
      const rawWidth = telemetry?.width ?? settings.width ?? 1920;
      const rawHeight = telemetry?.height ?? settings.height ?? 1080;
      const frameRate = telemetry?.frameRate ?? Math.round(settings.frameRate ?? 30);

      let prepared;
      try {
        prepared = await prepareRecordingStream(
          stream,
          rawWidth,
          rawHeight,
          frameRate,
          framingGuide,
        );
      } catch (err) {
        await abortDiskTarget(diskTarget);
        setError(err instanceof Error ? err.message : 'Failed to prepare recording aspect ratio.');
        return false;
      }

      const recordStream = prepared.stream;
      const width = prepared.width;
      const height = prepared.height;
      const bitrate = getBitrateForResolution(width, height);
      const streamHasAudio = recordStream.getAudioTracks().length > 0;

      const wrapStopWithCleanup = () => {
        const innerStop = stopHandlerRef.current;
        if (innerStop) {
          stopHandlerRef.current = async () => {
            try {
              await innerStop();
            } finally {
              prepared.cleanup();
            }
          };
        }
      };

      // Always record the raw unmirrored MediaStream cleanly
      const nativeMime = probeNativeMp4MimeType(streamHasAudio);

      if (nativeMime) {
        try {
          const ok = await startNativeMediaRecorder(
            recordStream,
            nativeMime,
            width,
            height,
            frameRate,
            bitrate,
            diskTarget,
          );
          if (ok) {
            wrapStopWithCleanup();
            return true;
          }
        } catch (err) {
          // If MediaRecorder throws on start, fall through to WebCodecs fallback
          console.warn('Native MediaRecorder MP4 failed, falling back to WebCodecs:', err);
        }
      }

      try {
        const ok = await startWebCodecsRecording(
          recordStream,
          width,
          height,
          frameRate,
          bitrate,
          diskTarget,
        );
        if (ok) {
          wrapStopWithCleanup();
          return true;
        }
        prepared.cleanup();
        return false;
      } catch (err) {
        prepared.cleanup();
        await abortDiskTarget(diskTarget);
        setError(
          err instanceof Error
            ? err.message
            : 'MP4 recording is unavailable in this browser.',
        );
        return false;
      }
    },
    [abortDiskTarget, clearResult, startNativeMediaRecorder, startWebCodecsRecording],
  );

  const stopRecording = useCallback(async () => {
    if (stopHandlerRef.current) {
      const handler = stopHandlerRef.current;
      stopHandlerRef.current = null;
      await handler();
    }
  }, []);

  return {
    isRecording,
    isFinalizing,
    recordingDuration,
    encoderModeLabel,
    supportsDirectToDisk,
    error,
    lastResult,
    prepareDiskTarget,
    abortDiskTarget,
    startRecording,
    stopRecording,
    clearResult,
  };
}
