import React from 'react';
import { X, Keyboard, Sparkles } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetOnboarding: () => void;
}

const SHORTCUTS = [
  { keys: ['Space'], description: 'Play or pause prompter scroll' },
  { keys: ['R'], description: 'Start or stop MP4 recording' },
  { keys: ['↑', '↓'], description: 'Adjust reading speed live (±5 WPM)' },
  { keys: ['+', '-'], description: 'Adjust font size (±2px)' },
  { keys: ['M'], description: 'Flip prompter text horizontally' },
  { keys: ['0'], description: 'Restart scroll from top' },
  { keys: ['?'], description: 'Toggle keyboard shortcuts' },
  { keys: ['Esc'], description: 'Close active overlay or cancel' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  isOpen,
  onClose,
  onResetOnboarding,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#11100E]/75 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-[#F4F1EA]/12 bg-[#1A1815]">
        <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-[#F2B76B]" />
            <h2 className="font-display text-base font-normal text-[#F4F1EA]">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#A8A297] hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            aria-label="Close shortcuts"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-[#F4F1EA]/10 px-5">
          {SHORTCUTS.map((item) => (
            <div
              key={item.description}
              className="flex items-center justify-between py-2.5 text-xs"
            >
              <span className="text-[#E5E0D5]">{item.description}</span>
              <div className="flex items-center gap-1">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="font-mono-studio min-w-[24px] rounded bg-[#262420] px-2 py-0.5 text-center text-[11px] font-medium text-[#F4F1EA]"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-[#F4F1EA]/10 px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onResetOnboarding();
              onClose();
            }}
            className="flex items-center gap-1.5 text-xs text-[#A8A297] transition-colors hover:text-[#F4F1EA]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#D94426]" />
            <span>Replay studio tips</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#262420] px-4 py-1.5 text-xs font-medium text-[#F4F1EA] hover:bg-[#322F2A]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
