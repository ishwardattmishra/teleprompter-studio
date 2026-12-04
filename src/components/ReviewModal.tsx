import React from 'react';
import {
  Download,
  RotateCcw,
  X,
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
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Your take is ready"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#11100E]/80 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-[#F4F1EA]/12 bg-[#1A1815]">
        <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-normal text-[#F4F1EA]">
              Your take is ready
            </h2>
            <p className="font-mono-studio text-[11px] text-[#A8A297]">{result.fileName}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#A8A297] hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            aria-label="Close review modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="bg-[#11100E] px-5 pt-4">
          <div className="flex max-h-[58vh] w-full items-center justify-center overflow-hidden rounded-lg border border-[#F4F1EA]/10 bg-[#11100E]">
            <video
              src={result.url}
              controls
              playsInline
              autoPlay
              className="max-h-[58vh] w-full object-contain"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-5 pt-3.5 text-xs tabular-nums">
          <span className="rounded-md bg-[#262420] px-2.5 py-1 text-[#E5E0D5]">
            {result.width}×{result.height} · {result.frameRate}fps
          </span>
          <span className="rounded-md bg-[#262420] px-2.5 py-1 text-[#E5E0D5]">
            {formatTimer(result.durationSeconds)}
          </span>
          <span className="rounded-md bg-[#262420] px-2.5 py-1 text-[#E5E0D5]">
            {formatBytes(result.sizeBytes)}
          </span>
          <span className="rounded-md bg-[#262420] px-2.5 py-1 text-[11px] text-[#A8A297]">
            {result.codecLabel}
          </span>
          <span className="flex items-center gap-1 rounded-md bg-[#4E9F72]/15 px-2.5 py-1 text-[11px] font-medium text-[#8FD4AB]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Encoded locally · Never uploaded</span>
          </span>
          {result.savedToDisk && (
            <span className="flex items-center gap-1 rounded-md bg-[#4E9F72]/15 px-2.5 py-1 text-[11px] font-medium text-[#8FD4AB]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Saved to disk</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F1EA]/10 mt-4 px-5 py-4">
          <button
            type="button"
            onClick={onRetake}
            className="flex items-center gap-2 rounded-lg bg-[#262420] px-4 py-2 text-xs font-medium text-[#F4F1EA] transition-colors hover:bg-[#322F2A]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#F2B76B]" />
            <span>Retake (Rewind Script)</span>
          </button>

          <button
            type="button"
            onClick={onDownload}
            className="flex items-center gap-2 rounded-lg bg-[#D94426] px-5 py-2 text-xs font-medium text-[#FAF8F4] transition-colors hover:bg-[#C1381C]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download MP4</span>
          </button>
        </div>
      </div>
    </div>
  );
};
