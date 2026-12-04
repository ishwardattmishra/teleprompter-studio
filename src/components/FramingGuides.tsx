import React from 'react';
import type { FramingGuideMode } from '../types/studio';

interface FramingGuidesProps {
  mode: FramingGuideMode;
}

/**
 * Draws whisper-thin warm ivory rule-of-thirds hairlines directly inside
 * the active WYSIWYG output frame.
 */
export const FramingGuides: React.FC<FramingGuidesProps> = ({ mode }) => {
  if (mode === 'off') return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      <div className="absolute inset-y-0 left-1/3 w-px bg-[#F4F1EA]/15" />
      <div className="absolute inset-y-0 left-2/3 w-px bg-[#F4F1EA]/15" />
      <div className="absolute inset-x-0 top-1/3 h-px bg-[#F4F1EA]/15" />
      <div className="absolute inset-x-0 top-2/3 h-px bg-[#F4F1EA]/15" />

      <span className="absolute left-3 top-3 h-3.5 w-3.5 border-l border-t border-[#F4F1EA]/45" />
      <span className="absolute right-3 top-3 h-3.5 w-3.5 border-r border-t border-[#F4F1EA]/45" />
      <span className="absolute bottom-3 left-3 h-3.5 w-3.5 border-b border-l border-[#F4F1EA]/45" />
      <span className="absolute bottom-3 right-3 h-3.5 w-3.5 border-b border-r border-[#F4F1EA]/45" />
    </div>
  );
};
