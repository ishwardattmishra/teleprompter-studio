import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  WifiOff,
  ServerOff,
  HardDrive,
  VideoOff,
  Video,
  Trash2,
  EyeOff,
  Check,
} from 'lucide-react';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
  isPrivacyStopped: boolean;
  isRecordingOrFinalizing: boolean;
  onStopHardwareAccess: () => void;
  onResumeHardwareAccess: () => void;
  ephemeralMode: boolean;
  onToggleEphemeralMode: () => void;
  onClearAllLocalData: () => void;
  supportsDirectToDisk: boolean;
  directToDisk: boolean;
  onToggleDirectToDisk: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({
  isOpen,
  onClose,
  isPrivacyStopped,
  isRecordingOrFinalizing,
  onStopHardwareAccess,
  onResumeHardwareAccess,
  ephemeralMode,
  onToggleEphemeralMode,
  onClearAllLocalData,
  supportsDirectToDisk,
  directToDisk,
  onToggleDirectToDisk,
}) => {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [clearedFeedback, setClearedFeedback] = useState(false);

  useEffect(() => {
    const syncOnline = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  if (!isOpen) return null;

  const handleClear = () => {
    onClearAllLocalData();
    setClearedFeedback(true);
    window.setTimeout(() => setClearedFeedback(false), 2500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="100% Offline and Privacy Center"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#161618]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#30D158]" />
            <h2 className="text-sm font-semibold text-white">
              100% Offline & Privacy Center
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#98989D] hover:bg-white/10 hover:text-white"
            aria-label="Close privacy center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Local-Only Guarantees */}
        <div className="divide-y divide-white/[0.08] px-5 text-xs">
          <div className="flex items-start gap-3 py-3.5">
            <ServerOff className="mt-0.5 h-4 w-4 shrink-0 text-[#30D158]" />
            <div>
              <div className="font-medium text-white">
                Zero Server Uploads · Zero Telemetry
              </div>
              <p className="mt-0.5 leading-relaxed text-[#98989D]">
                Camera capture, Web Audio metering, 60fps prompter rendering, and MP4 encoding run 100% locally in your browser. No video, audio, or script text ever leaves your device.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 py-3.5">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[#0A84FF]" />
            <div>
              <div className="flex items-center gap-2 font-medium text-white">
                <span>100% Offline Capable</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    isOnline
                      ? 'bg-[#242426] text-[#98989D]'
                      : 'bg-[#30D158]/15 text-[#30D158]'
                  }`}
                >
                  {isOnline ? 'Works with Wi-Fi off' : 'Offline Mode Active'}
                </span>
              </div>
              <p className="mt-0.5 leading-relaxed text-[#98989D]">
                Once loaded, disconnect your internet anytime—teleprompting and hardware MP4 recording keep working with zero network calls.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 py-3.5">
            <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[#FF9F0A]" />
            <div className="flex-1">
              <div className="font-medium text-white">
                Clean Overlay Separation & RAM-Free Option
              </div>
              <p className="mt-0.5 leading-relaxed text-[#98989D]">
                Prompter text, cues, and preview mirror never burn into your `.mp4`. Recordings stay in temporary browser memory (wiped on Retake or tab close) or stream straight to disk.
              </p>
            </div>
          </div>
        </div>

        {/* Actionable Hardware & Data Privacy Controls */}
        <div className="border-t border-white/[0.08] bg-[#1C1C1E]/60 px-5 py-3.5">
          <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#98989D]">
            Privacy Controls
          </div>

          <div className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#161618] text-xs">
            {/* 1. Hardware Camera & Mic Kill Switch */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                {isPrivacyStopped ? (
                  <VideoOff className="h-4 w-4 text-[#FF3B30]" />
                ) : (
                  <Video className="h-4 w-4 text-[#30D158]" />
                )}
                <div>
                  <div className="font-medium text-white">Camera & Mic Hardware</div>
                  <div className="text-[11px] text-[#98989D]">
                    {isPrivacyStopped
                      ? 'Hardware stream stopped (LED off)'
                      : 'Turn off camera & mic LEDs while editing'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={isRecordingOrFinalizing}
                onClick={isPrivacyStopped ? onResumeHardwareAccess : onStopHardwareAccess}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-40 ${
                  isPrivacyStopped
                    ? 'bg-[#30D158] text-black hover:bg-[#30D158]/90'
                    : 'bg-[#242426] text-white hover:bg-[#FF3B30]'
                }`}
              >
                {isPrivacyStopped ? 'Resume' : 'Stop Feed'}
              </button>
            </div>

            {/* 2. Ephemeral / Incognito Session */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <EyeOff className="h-4 w-4 text-[#0A84FF]" />
                <div>
                  <div className="font-medium text-white">Ephemeral Session</div>
                  <div className="text-[11px] text-[#98989D]">
                    Stop saving scripts & settings to localStorage
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={ephemeralMode}
                onClick={onToggleEphemeralMode}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-150 ${
                  ephemeralMode ? 'bg-[#0A84FF]' : 'bg-[#3A3A3C]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white transition-transform duration-150 ${
                    ephemeralMode ? 'translate-x-4.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {/* 3. Direct-to-Disk Streaming */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <HardDrive className="h-4 w-4 text-[#98989D]" />
                <div>
                  <div className="font-medium text-white">Direct-to-Disk MP4</div>
                  <div className="text-[11px] text-[#98989D]">
                    {supportsDirectToDisk
                      ? 'Write video chunks directly to local file'
                      : 'Not supported in this browser'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={directToDisk && supportsDirectToDisk}
                disabled={!supportsDirectToDisk || isRecordingOrFinalizing}
                onClick={onToggleDirectToDisk}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-150 disabled:opacity-40 ${
                  directToDisk && supportsDirectToDisk ? 'bg-[#30D158]' : 'bg-[#3A3A3C]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white transition-transform duration-150 ${
                    directToDisk && supportsDirectToDisk ? 'translate-x-4.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {/* 4. Wipe Local Browser Data */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <Trash2 className="h-4 w-4 text-[#FF3B30]" />
                <div>
                  <div className="font-medium text-white">Clear Saved Local Data</div>
                  <div className="text-[11px] text-[#98989D]">
                    Erase all saved scripts & preferences from browser storage
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClear}
                className="flex shrink-0 items-center gap-1 rounded-full bg-[#242426] px-3 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-[#FF3B30]"
              >
                {clearedFeedback ? (
                  <>
                    <Check className="h-3 w-3 text-[#30D158]" />
                    <span>Cleared</span>
                  </>
                ) : (
                  <span>Clear Data</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
