import type { ScriptItem } from '../types/studio';

export interface ScriptToken {
  type: 'text' | 'bold' | 'cue';
  content: string;
}

export const SAMPLE_SCRIPT_CONTENT = `[CUE: Look directly into the lens & smile]

Welcome to your **4K Teleprompter Studio**. Everything you see runs **100% locally** inside your browser—zero uploads, zero servers, and crystal-clear **hardware-accelerated MP4** recording.

[PAUSE]

Notice how this text sits right **below your webcam lens**, keeping your eye-line natural and confident. Drag the edges to resize this card, or hover to adjust **speed and font size** on the fly.

[CUE: Slow down for the takeaway]

When you are ready, press **R** or click **Record**. You have got this—let's nail it in **one take**!`;

export const DEFAULT_SCRIPTS: ScriptItem[] = [
  {
    id: 'sample-30s-welcome',
    title: '30s Studio Welcome (Sample)',
    content: SAMPLE_SCRIPT_CONTENT,
    updatedAt: 1733220000000,
  },
];

const CUE_AND_BOLD_REGEX = /(\[[^\]]+\]|\*\*[^*\n]+\*\*)/g;

/**
 * Splits a single line of script text into plain text, **bold** emphasis, and [CUE]/[PAUSE] tokens.
 */
export function tokenizeScriptLine(line: string): ScriptToken[] {
  if (!line) return [];
  const tokens: ScriptToken[] = [];
  let lastIndex = 0;

  for (const match of line.matchAll(CUE_AND_BOLD_REGEX)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      tokens.push({ type: 'text', content: line.slice(lastIndex, index) });
    }
    const raw = match[0];
    if (raw.startsWith('[') && raw.endsWith(']')) {
      tokens.push({ type: 'cue', content: raw });
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', content: raw.slice(2, -2) });
    }
    lastIndex = index + raw.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'text', content: line.slice(lastIndex) });
  }

  return tokens;
}

/**
 * Counts spoken words in the script, excluding any [PAUSE] / [CUE] bracketed notes
 * and stripping markdown bold markers (**).
 */
export function countSpokenWords(text: string): number {
  const withoutCues = text.replace(/\[[^\]]+\]/g, ' ');
  const withoutBoldMarkers = withoutCues.replace(/\*\*/g, '');
  const words = withoutBoldMarkers.trim().split(/\s+/).filter(Boolean);
  return words.length;
}

/**
 * Estimates total reading duration in seconds from spoken word count and WPM.
 */
export function estimateReadingSeconds(wordCount: number, wpm: number): number {
  if (wordCount <= 0) return 0;
  const safeWpm = Math.max(40, wpm);
  return Math.max(1, Math.round((wordCount / safeWpm) * 60));
}

/**
 * Formats seconds into a human-friendly reading estimate (e.g., "~1m 20s" or "~32s").
 */
export function formatReadingEstimate(totalSeconds: number): string {
  if (totalSeconds <= 0) return '~0s';
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.round(totalSeconds % 60);
  if (mins === 0) return `~${secs}s`;
  if (secs === 0) return `~${mins}m`;
  return `~${mins}m ${secs}s`;
}

/**
 * Formats elapsed seconds as MM:SS for recording timers and playback metadata.
 */
export function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Formats byte count into readable MB/GB/KB strings.
 */
export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exp);
  return `${value >= 100 || exp === 0 ? Math.round(value) : value.toFixed(1)} ${units[exp]}`;
}
