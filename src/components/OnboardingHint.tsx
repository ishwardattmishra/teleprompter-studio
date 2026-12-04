import React, { useState } from 'react';
import { X, ArrowRight } from 'lucide-react';

interface OnboardingHintProps {
  visible: boolean;
  onDismiss: () => void;
}

const STEPS = [
  {
    title: '1. Keep Eye-Line Natural',
    body: 'The prompter sits right under your webcam lens. Drag the top bar to reposition or drag edges to resize.',
  },
  {
    title: '2. Pace & Cue Your Script',
    body: 'Open Scripts to paste or import .txt/.md files. Use [PAUSE] cues, **bold** emphasis, and ↑/↓ for live WPM.',
  },
  {
    title: '3. 100% Offline & Private',
    body: 'Zero servers, zero uploads, zero tracking—even with Wi-Fi off. Choose Native, 16:9, or 9:16 above and record locally to MP4.',
  },
];

export const OnboardingHint: React.FC<OnboardingHintProps> = ({ visible, onDismiss }) => {
  const [stepIndex, setStepIndex] = useState(0);

  if (!visible) return null;

  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;

  return (
    <div className="fixed bottom-20 right-4 z-40 w-[calc(100vw-2rem)] max-w-xs rounded-2xl border border-white/10 bg-[#161618]/95 p-4 backdrop-blur-xl">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[#0A84FF]">
          Quick Tour · {stepIndex + 1}/3
        </span>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-md p-1 text-[#98989D] hover:bg-white/10 hover:text-white"
          aria-label="Dismiss guide"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <h3 className="mb-1 text-xs font-semibold text-white">{step.title}</h3>
      <p className="text-xs leading-relaxed text-[#98989D]">{step.body}</p>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-1">
          {STEPS.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              onClick={() => setStepIndex(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex ? 'w-4 bg-[#0A84FF]' : 'w-1.5 bg-[#3A3A3C]'
              }`}
              aria-label={`Step ${idx + 1}`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            if (isLast) {
              onDismiss();
            } else {
              setStepIndex((i) => i + 1);
            }
          }}
          className="flex items-center gap-1 rounded-full bg-[#0A84FF] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#0A84FF]/90"
        >
          <span>{isLast ? 'Done' : 'Next'}</span>
          {!isLast && <ArrowRight className="h-3 w-3" />}
        </button>
      </div>
    </div>
  );
};
