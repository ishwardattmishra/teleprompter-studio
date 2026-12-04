import React from 'react';
import { X, Keyboard, Sparkles } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetOnboarding: () => void;
}

const SHORTCUTS = [
  { keys: ['Space'], description: 'Play / Pause scroll' },
  { keys: ['R'], description: 'Start / Stop MP4 recording' },
  { keys: ['↑', '↓'], description: 'Adjust speed live (±5 WPM)' },
  { keys: ['+', '-'], description: 'Adjust font size (±2px)' },
  { keys: ['M'], description: 'Toggle beamsplitter mirror' },
  { keys: ['0'], description: 'Reset scroll to top' },
  { keys: ['?'], description: 'Keyboard shortcuts' },
  { keys: ['Esc'], description: 'Close active overlay / cancel' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  isOpen,
  onClose,
  onResetOnboarding,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#161618]">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-[#0A84FF]" />
            <h2 className="text-sm font-semibold text-white">Keyboard Shortcuts</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#98989D] hover:bg-white/10 hover:text-white"
            aria-label="Close shortcuts"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-white/[0.08] px-5">
          {SHORTCUTS.map((item) => (
            <div
              key={item.description}
              className="flex items-center justify-between py-2.5 text-xs"
            >
              <span className="text-[#E5E5EA]">{item.description}</span>
              <div className="flex items-center gap-1">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="min-w-[24px] rounded-md bg-[#242426] px-2 py-0.5 text-center font-mono text-[11px] font-medium text-white"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.08] px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onResetOnboarding();
              onClose();
            }}
            className="flex items-center gap-1.5 text-xs text-[#98989D] transition-colors hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#0A84FF]" />
            <span>Show quick tour</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#242426] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#2C2C2E]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
