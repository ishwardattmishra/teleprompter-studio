import React from 'react';
import type { FramingGuideMode } from '../types/studio';

interface FramingGuidesProps {
  mode: FramingGuideMode;
}

/**
 * Draws crisp Apple Camera-style rule-of-thirds gridlines directly inside
 * the active WYSIWYG output frame without adding fake dark borders.
 */
export const FramingGuides: React.FC<FramingGuidesProps> = ({ mode }) => {
  if (mode === 'off') return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Subtle Apple Camera rule-of-thirds hairlines */}
      <div className="absolute inset-y-0 left-1/3 w-px bg-white/15" />
      <div className="absolute inset-y-0 left-2/3 w-px bg-white/15" />
      <div className="absolute inset-x-0 top-1/3 h-px bg-white/15" />
      <div className="absolute inset-x-0 top-2/3 h-px bg-white/15" />

      {/* Minimal corner ticks */}
      <span className="absolute left-3 top-3 h-3.5 w-3.5 border-l border-t border-white/50" />
      <span className="absolute right-3 top-3 h-3.5 w-3.5 border-r border-t border-white/50" />
      <span className="absolute bottom-3 left-3 h-3.5 w-3.5 border-b border-l border-white/50" />
      <span className="absolute bottom-3 right-3 h-3.5 w-3.5 border-b border-r border-white/50" />
    </div>
  );
};
