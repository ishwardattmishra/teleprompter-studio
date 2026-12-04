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
}) => {
  const segmentRefs = useRef<Array<HTMLSpanElement | null>>([]);

  // 60fps direct-DOM flat segmented VU meter (zero React re-renders)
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
      <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-full border border-white/10 bg-[#161618]/90 px-2 py-1 backdrop-blur-xl">
        {onBackToHome && (
          <button
            type="button"
            disabled={isRecordingOrFinalizing}
            onClick={onBackToHome}
            className="flex h-6 w-6 items-center justify-center rounded-full text-[#98989D] transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
            title="Back to overview"
            aria-label="Back to overview"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
        )}

        {/* Apple-style Flat Segmented Aspect Ratio Control */}
        <div
          className="flex items-center rounded-full bg-[#242426] p-0.5 text-[11px]"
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
                className={`rounded-full px-2.5 py-1 font-medium transition-colors disabled:opacity-50 ${
                  active
                    ? 'bg-[#3A3A3C] text-white'
                    : 'text-[#98989D] hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="h-3.5 w-px bg-white/10" />

        {/* Hardware Telemetry Badge */}
        <div
          className="flex items-center gap-1.5 px-1.5 text-[11px] font-medium tabular-nums text-[#E5E5EA]"
          title={`Encoder: ${encoderModeLabel}`}
        >
          {isStreamLoading ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin text-[#FF9F0A]" />
              <span className="text-[#98989D]">Probing camera…</span>
            </>
          ) : telemetry ? (
            <>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  telemetry.tier === '4K' ? 'bg-[#30D158]' : 'bg-[#0A84FF]'
                }`}
              />
              <span>
                {telemetry.tier} · {displayResolution} · {telemetry.frameRate}fps
              </span>
            </>
          ) : isPrivacyStopped ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF9F0A]" />
              <span className="text-[#FF9F0A]">Camera Off</span>
            </>
          ) : (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF3B30]" />
              <span className="text-[#98989D]">No Camera</span>
            </>
          )}
        </div>

        {/* Flat Segmented Mic Level Meter */}
        <div
          className="flex items-center gap-1.5 rounded-full bg-[#242426] px-2 py-1"
          title={telemetry?.hasAudio ? 'Live microphone level' : 'No microphone active'}
        >
          {telemetry?.hasAudio && analyserNode ? (
            <Mic className="h-3 w-3 text-[#30D158]" />
          ) : (
            <MicOff className="h-3 w-3 text-[#636366]" />
          )}
          <div className="flex items-center gap-0.5">
            {Array.from({ length: MIC_SEGMENTS }).map((_, i) => {
              const colorClass =
                i >= 7
                  ? 'bg-[#FF3B30]'
                  : i >= 5
                    ? 'bg-[#FF9F0A]'
                    : 'bg-[#30D158]';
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

        {/* Direct-to-disk indicator */}
        {directToDiskActive && (
          <div
            className="hidden items-center gap-1 rounded-full bg-[#30D158]/15 px-2 py-1 text-[11px] font-medium text-[#30D158] md:flex"
            title="Direct-to-disk streaming enabled"
          >
            <HardDrive className="h-3 w-3" />
            <span>Disk</span>
          </div>
        )}

        {/* Flat Apple Red REC Timer */}
        {recorderState === 'recording' && (
          <div className="flex items-center gap-1.5 rounded-full bg-[#FF3B30] px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            <span>REC {formatTimer(recordingDuration)}</span>
          </div>
        )}

        {recorderState === 'finalizing' && (
          <div className="flex items-center gap-1.5 rounded-full bg-[#FF9F0A]/20 px-2.5 py-1 text-[11px] font-medium text-[#FF9F0A]">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>Saving…</span>
          </div>
        )}

        {/* 100% Offline & Privacy Center Button */}
        <button
          type="button"
          onClick={onOpenPrivacy}
          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
            ephemeralMode || isPrivacyStopped
              ? 'bg-[#0A84FF]/20 text-[#0A84FF] hover:bg-[#0A84FF]/30'
              : 'bg-[#30D158]/15 text-[#30D158] hover:bg-[#30D158]/25'
          }`}
          title="100% Offline · Zero server uploads · Click for Privacy Controls"
        >
          <ShieldCheck className="h-3 w-3" />
          <span className="hidden sm:inline">
            {ephemeralMode ? 'Ephemeral' : '100% Local'}
          </span>
        </button>

        {/* Shortcuts Button */}
        <button
          type="button"
          onClick={onOpenShortcuts}
          className="flex h-6 w-6 items-center justify-center rounded-full text-[#98989D] transition-colors hover:bg-white/10 hover:text-white"
          title="Keyboard shortcuts (?)"
          aria-label="Keyboard shortcuts"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
};
