import React, { useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  HardDrive,
  HelpCircle,
  Loader2,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';
import type { FramingGuideMode, RecorderState, StreamTelemetry } from '../types/studio';
import { formatTimer } from '../utils/scriptParser';

interface TopStatusPillProps {
  telemetry: StreamTelemetry | null;
  outputDimensions: { width: number; height: number } | null;
  analyserNode: AnalyserNode | null;
  isStreamLoading: boolean;
  framingGuide: FramingGuideMode;
  onSetFramingGuide: (mode: FramingGuideMode) => void;
  recorderState: RecorderState;
  recordingDuration: number;
  directToDiskActive: boolean;
  encoderModeLabel: string;
  isPrivacyStopped: boolean;
  ephemeralMode: boolean;
  onOpenPrivacy: () => void;
  onOpenShortcuts: () => void;
  onBackToHome?: () => void;
  onSwitchToPrompterOnly?: () => void;
}

const FRAMING_OPTIONS: Array<{ mode: FramingGuideMode; label: string }> = [
  { mode: 'off', label: 'Native' },
  { mode: '16:9', label: '16:9' },
  { mode: '9:16', label: '9:16' },
];

const MIC_SEGMENTS = 8;

export const TopStatusPill: React.FC<TopStatusPillProps> = ({
  telemetry,
  outputDimensions,
  analyserNode,
  isStreamLoading,
  framingGuide,
  onSetFramingGuide,
  recorderState,
  recordingDuration,
  directToDiskActive,
  encoderModeLabel,
  isPrivacyStopped,
  ephemeralMode,
  onOpenPrivacy,
  onOpenShortcuts,
  onBackToHome,
  onSwitchToPrompterOnly,
}) => {
  const segmentRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    if (!analyserNode) {
      segmentRefs.current.forEach((el) => {
        if (el) el.style.opacity = '0.2';
      });
      return;
    }

    const dataArray = new Uint8Array(analyserNode.fftSize);
    let rafId = 0;
    let smoothed = 0;

    const updateMeter = () => {
      analyserNode.getByteTimeDomainData(dataArray);
      let sumSquares = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const normalized = (dataArray[i] - 128) / 128;
        sumSquares += normalized * normalized;
      }
      const rms = Math.sqrt(sumSquares / dataArray.length);
      const target = Math.min(1, rms * 3.8);
      smoothed = smoothed * 0.65 + target * 0.35;

      const litCount = Math.round(smoothed * MIC_SEGMENTS);
      for (let i = 0; i < MIC_SEGMENTS; i++) {
        const seg = segmentRefs.current[i];
        if (!seg) continue;
        const active = i < litCount || (i === 0 && smoothed > 0.02);
        seg.style.opacity = active ? '1' : '0.18';
      }

      rafId = requestAnimationFrame(updateMeter);
    };

    rafId = requestAnimationFrame(updateMeter);
    return () => cancelAnimationFrame(rafId);
  }, [analyserNode]);

  const isRecordingOrFinalizing =
    recorderState === 'recording' || recorderState === 'finalizing';

  const displayResolution = outputDimensions
    ? `${outputDimensions.width}×${outputDimensions.height}`
    : telemetry
      ? `${telemetry.width}×${telemetry.height}`
      : '';

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-3">
      <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-[#F4F1EA]/12 bg-[#1A1815]/92 px-2 py-1 backdrop-blur-md">
        {onBackToHome && (
          <button
            type="button"
            disabled={isRecordingOrFinalizing}
            onClick={onBackToHome}
            className="flex h-6 w-6 items-center justify-center rounded-md text-[#A8A297] transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA] disabled:opacity-40"
            title="Back to overview"
            aria-label="Back to overview"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
        )}

        {/* Segmented Aspect Ratio Selector */}
        <div
          className="flex items-center rounded-lg bg-[#262420] p-0.5 text-[11px]"
          role="group"
          aria-label="Output aspect ratio"
          title="Output MP4 & preview aspect ratio"
        >
          {FRAMING_OPTIONS.map(({ mode, label }) => {
            const active = framingGuide === mode;
            return (
              <button
                key={mode}
                type="button"
                disabled={isRecordingOrFinalizing}
                onClick={() => onSetFramingGuide(mode)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors disabled:opacity-50 ${
                  active
                    ? 'bg-[#F4F1EA] text-[#1C1B18]'
                    : 'text-[#A8A297] hover:text-[#F4F1EA]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="h-3.5 w-px bg-[#F4F1EA]/12" />

        {/* Hardware Telemetry */}
        <div
          className="flex items-center gap-1.5 px-1 text-[11px] font-medium tabular-nums text-[#E5E0D5]"
          title={`Encoder: ${encoderModeLabel}`}
        >
          {isStreamLoading ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin text-[#F2B76B]" />
              <span className="text-[#A8A297]">Probing camera…</span>
            </>
          ) : telemetry ? (
            <>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  telemetry.tier === '4K' ? 'bg-[#4E9F72]' : 'bg-[#F2B76B]'
                }`}
              />
              <span>
                {telemetry.tier} · {displayResolution} · {telemetry.frameRate}fps
              </span>
            </>
          ) : isPrivacyStopped ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-[#F2B76B]" />
              <span className="text-[#F2B76B]">Camera Off</span>
            </>
          ) : (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-[#D94426]" />
              <span className="text-[#A8A297]">No Camera</span>
            </>
          )}
        </div>

        {/* Segmented Microphone Meter */}
        <div
          className="flex items-center gap-1.5 rounded-md bg-[#262420] px-2 py-1"
          title={telemetry?.hasAudio ? 'Live microphone level' : 'No microphone active'}
        >
          {telemetry?.hasAudio && analyserNode ? (
            <Mic className="h-3 w-3 text-[#4E9F72]" />
          ) : (
            <MicOff className="h-3 w-3 text-[#736E65]" />
          )}
          <div className="flex items-center gap-0.5">
            {Array.from({ length: MIC_SEGMENTS }).map((_, i) => {
              const colorClass =
                i >= 7
                  ? 'bg-[#D94426]'
                  : i >= 5
                    ? 'bg-[#F2B76B]'
                    : 'bg-[#4E9F72]';
              return (
                <span
                  key={i}
                  ref={(el) => {
                    segmentRefs.current[i] = el;
                  }}
                  className={`h-2.5 w-1 rounded-[1px] transition-opacity duration-75 ${colorClass}`}
                  style={{ opacity: 0.18 }}
                />
              );
            })}
          </div>
        </div>

        {directToDiskActive && (
          <div
            className="hidden items-center gap-1 rounded-md bg-[#4E9F72]/15 px-2 py-1 text-[11px] font-medium text-[#8FD4AB] md:flex"
            title="Direct-to-disk streaming enabled"
          >
            <HardDrive className="h-3 w-3" />
            <span>Disk</span>
          </div>
        )}

        {recorderState === 'recording' && (
          <div className="flex items-center gap-1.5 rounded-md bg-[#D94426] px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            <span>REC {formatTimer(recordingDuration)}</span>
          </div>
        )}

        {recorderState === 'finalizing' && (
          <div className="flex items-center gap-1.5 rounded-md bg-[#A6681B]/25 px-2.5 py-1 text-[11px] font-medium text-[#F2B76B]">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>Saving…</span>
          </div>
        )}

        {/* 100% Local Privacy Trigger */}
        <button
          type="button"
          onClick={onOpenPrivacy}
          className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
            ephemeralMode || isPrivacyStopped
              ? 'bg-[#F2B76B]/20 text-[#F2B76B] hover:bg-[#F2B76B]/30'
              : 'bg-[#4E9F72]/15 text-[#8FD4AB] hover:bg-[#4E9F72]/25'
          }`}
          title="100% Offline · Zero server uploads · Privacy controls"
        >
          <ShieldCheck className="h-3 w-3" />
          <span className="hidden sm:inline">
            {ephemeralMode ? 'Private' : '100% Local'}
          </span>
        </button>

        {onSwitchToPrompterOnly && (
          <button
            type="button"
            disabled={isRecordingOrFinalizing}
            onClick={onSwitchToPrompterOnly}
            className="hidden rounded-md bg-[#262420] px-2 py-1 text-[11px] font-medium text-[#E5E0D5] transition-colors hover:bg-[#322F2A] disabled:opacity-40 md:inline-flex"
            title="Switch to Teleprompter-Only Mode (frees webcam for Teams/Zoom)"
          >
            Prompter Only
          </button>
        )}

        <button
          type="button"
          onClick={onOpenShortcuts}
          className="flex h-6 w-6 items-center justify-center rounded-md text-[#A8A297] transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
          title="Keyboard shortcuts (?)"
          aria-label="Keyboard shortcuts"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
};
