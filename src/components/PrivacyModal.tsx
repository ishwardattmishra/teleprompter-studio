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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#11100E]/75 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-[#F4F1EA]/12 bg-[#1A1815]">
        <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#8FD4AB]" />
            <h2 className="font-display text-base font-normal text-[#F4F1EA]">
              100% Offline &amp; Privacy Center
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#A8A297] hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            aria-label="Close privacy center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-[#F4F1EA]/10 px-5 text-xs">
          <div className="flex items-start gap-3 py-3.5">
            <ServerOff className="mt-0.5 h-4 w-4 shrink-0 text-[#8FD4AB]" />
            <div>
              <div className="font-semibold text-[#F4F1EA]">
                Zero Server Uploads · Zero Telemetry
              </div>
              <p className="mt-0.5 leading-relaxed text-[#A8A297]">
                Camera capture, Web Audio metering, 60fps prompter rendering, and MP4 encoding run 100% locally in your browser. No video, audio, or script text ever leaves your device.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 py-3.5">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[#F2B76B]" />
            <div>
              <div className="flex items-center gap-2 font-semibold text-[#F4F1EA]">
                <span>100% Offline Capable</span>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                    isOnline
                      ? 'bg-[#262420] text-[#A8A297]'
                      : 'bg-[#4E9F72]/20 text-[#8FD4AB]'
                  }`}
                >
                  {isOnline ? 'Works with Wi-Fi off' : 'Offline Mode Active'}
                </span>
              </div>
              <p className="mt-0.5 leading-relaxed text-[#A8A297]">
                Once loaded, disconnect your internet anytime—teleprompting and hardware MP4 recording keep working with zero network calls.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 py-3.5">
            <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[#D94426]" />
            <div className="flex-1">
              <div className="font-semibold text-[#F4F1EA]">
                Clean Overlay Separation &amp; RAM-Free Option
              </div>
              <p className="mt-0.5 leading-relaxed text-[#A8A297]">
                Prompter text, cues, and preview mirror never burn into your .mp4. Recordings stay in temporary browser memory (wiped on Retake or tab close) or stream straight to disk.
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-[#F4F1EA]/10 bg-[#141311] px-5 py-4">
          <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#A8A297]">
            Privacy Controls
          </div>

          <div className="divide-y divide-[#F4F1EA]/10 rounded-lg border border-[#F4F1EA]/10 bg-[#1A1815] text-xs">
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                {isPrivacyStopped ? (
                  <VideoOff className="h-4 w-4 text-[#D94426]" />
                ) : (
                  <Video className="h-4 w-4 text-[#8FD4AB]" />
                )}
                <div>
                  <div className="font-medium text-[#F4F1EA]">Camera &amp; Mic Hardware</div>
                  <div className="text-[11px] text-[#A8A297]">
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
                className={`shrink-0 rounded-md px-3 py-1.5 text-[11px] font-medium transition-colors disabled:opacity-40 ${
                  isPrivacyStopped
                    ? 'bg-[#4E9F72] text-[#11100E] hover:bg-[#5FB384]'
                    : 'bg-[#262420] text-[#F4F1EA] hover:bg-[#D94426]'
                }`}
              >
                {isPrivacyStopped ? 'Resume' : 'Stop Feed'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <EyeOff className="h-4 w-4 text-[#F2B76B]" />
                <div>
                  <div className="font-medium text-[#F4F1EA]">Private Session (No Auto-Save)</div>
                  <div className="text-[11px] text-[#A8A297]">
                    Don’t save scripts or settings after closing this tab
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={ephemeralMode}
                onClick={onToggleEphemeralMode}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-150 ${
                  ephemeralMode ? 'bg-[#D94426]' : 'bg-[#3A3731]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-[#F4F1EA] transition-transform duration-150 ${
                    ephemeralMode ? 'translate-x-4.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <HardDrive className="h-4 w-4 text-[#A8A297]" />
                <div>
                  <div className="font-medium text-[#F4F1EA]">Direct-to-Disk MP4</div>
                  <div className="text-[11px] text-[#A8A297]">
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
                  directToDisk && supportsDirectToDisk ? 'bg-[#D94426]' : 'bg-[#3A3731]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-[#F4F1EA] transition-transform duration-150 ${
                    directToDisk && supportsDirectToDisk ? 'translate-x-4.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <Trash2 className="h-4 w-4 text-[#D94426]" />
                <div>
                  <div className="font-medium text-[#F4F1EA]">Erase Saved Scripts &amp; Settings</div>
                  <div className="text-[11px] text-[#A8A297]">
                    Remove all saved scripts and preferences from this browser
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClear}
                className="flex shrink-0 items-center gap-1 rounded-md bg-[#262420] px-3 py-1.5 text-[11px] font-medium text-[#F4F1EA] transition-colors hover:bg-[#D94426]"
              >
                {clearedFeedback ? (
                  <>
                    <Check className="h-3 w-3 text-[#8FD4AB]" />
                    <span>Erased</span>
                  </>
                ) : (
                  <span>Erase All</span>
                )}
              </button>
            </div>
          </div>

          <p className="mt-3 text-[11px] leading-relaxed text-[#736E65]">
            Released under The Unlicense (Public Domain). Use freely as you please—provided “as is” with zero warranty and zero liability.
          </p>
        </div>
      </div>
    </div>
  );
};
