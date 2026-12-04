import React from 'react';
import {
  Download,
  RotateCcw,
  X,
  Film,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import type { RecordingResult } from '../types/studio';
import { formatBytes, formatTimer } from '../utils/scriptParser';

interface ReviewModalProps {
  result: RecordingResult | null;
  onDownload: () => void;
  onRetake: () => void;
  onClose: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  result,
  onDownload,
  onRetake,
  onClose,
}) => {
  if (!result) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-[#161618]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Film className="h-4 w-4 text-[#0A84FF]" />
            <div>
              <h2 className="text-sm font-semibold text-white">Take Review</h2>
              <p className="text-[11px] text-[#98989D]">{result.fileName}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#98989D] hover:bg-white/10 hover:text-white"
            aria-label="Close review modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* MP4 Playback */}
        <div className="bg-black px-5 pt-4">
          <div className="flex max-h-[58vh] w-full items-center justify-center overflow-hidden rounded-xl border border-white/[0.08] bg-black">
            <video
              src={result.url}
              controls
              playsInline
              autoPlay
              className="max-h-[58vh] w-full object-contain"
            />
          </div>
        </div>

        {/* Flat Metadata Bar */}
        <div className="flex flex-wrap items-center gap-2 px-5 pt-3.5 text-xs tabular-nums">
          <span className="rounded-full bg-[#242426] px-3 py-1 text-[#E5E5EA]">
            {result.width}×{result.height} · {result.frameRate}fps
          </span>
          <span className="rounded-full bg-[#242426] px-3 py-1 text-[#E5E5EA]">
            {formatTimer(result.durationSeconds)}
          </span>
          <span className="rounded-full bg-[#242426] px-3 py-1 text-[#E5E5EA]">
            {formatBytes(result.sizeBytes)}
          </span>
          <span className="rounded-full bg-[#242426] px-3 py-1 text-[11px] text-[#98989D]">
            {result.codecLabel}
          </span>
          <span className="flex items-center gap-1 rounded-full bg-[#30D158]/15 px-3 py-1 text-[11px] font-medium text-[#30D158]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Encoded 100% locally · Never uploaded</span>
          </span>
          {result.savedToDisk && (
            <span className="flex items-center gap-1 rounded-full bg-[#30D158]/15 px-3 py-1 text-[11px] font-medium text-[#30D158]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Saved to disk</span>
            </span>
          )}
        </div>

        {/* Flat Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <button
            type="button"
            onClick={onRetake}
            className="flex items-center gap-2 rounded-full bg-[#242426] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2C2C2E]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#FF9F0A]" />
            <span>Retake (Rewind Script)</span>
          </button>

          <button
            type="button"
            onClick={onDownload}
            className="flex items-center gap-2 rounded-full bg-[#0A84FF] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0A84FF]/90"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download MP4</span>
          </button>
        </div>
      </div>
    </div>
  );
};
