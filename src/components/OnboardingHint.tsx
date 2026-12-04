import React, { useState } from 'react';
import { X, ArrowRight } from 'lucide-react';

interface OnboardingHintProps {
  visible: boolean;
  onDismiss: () => void;
}

const STEPS = [
  {
    title: 'Positioned below your lens',
    body: 'Drag the top bar to move the prompter or pull any edge to fit your reading comfort.',
  },
  {
    title: 'Write on paper, read at your pace',
    body: 'Open Scripts for the warm paper notebook, or use ↑/↓ to adjust speed live in WPM.',
  },
  {
    title: '100% offline & local MP4 export',
    body: 'Pick Native, 16:9, or 9:16 above and press R to record. Nothing ever leaves your device.',
  },
];

export const OnboardingHint: React.FC<OnboardingHintProps> = ({ visible, onDismiss }) => {
  const [stepIndex, setStepIndex] = useState(0);

  if (!visible) return null;

  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;

  return (
    <div className="fixed bottom-20 left-1/2 z-30 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 rounded-xl border border-[#F4F1EA]/12 bg-[#1A1815]/95 px-4 py-3 backdrop-blur-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[11px] font-medium text-[#F2B76B]">
            <span>Tip {stepIndex + 1} of 3</span>
            <span className="text-[#736E65]">·</span>
            <span className="text-[#F4F1EA]">{step.title}</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#A8A297]">{step.body}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (isLast) {
                onDismiss();
              } else {
                setStepIndex((i) => i + 1);
              }
            }}
            className="inline-flex items-center gap-1 rounded-md bg-[#F4F1EA] px-2.5 py-1 text-[11px] font-medium text-[#1C1B18] transition-colors hover:bg-white"
          >
            <span>{isLast ? 'Got it' : 'Next'}</span>
            {!isLast && <ArrowRight className="h-3 w-3" />}
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="rounded-md p-1 text-[#A8A297] hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            aria-label="Dismiss tip"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
