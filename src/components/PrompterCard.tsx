import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  GripHorizontal,
  Pencil,
  Check,
  Minus,
  Plus,
  AlignHorizontalJustifyCenter,
} from 'lucide-react';
import type { PrompterSettings, RecorderState } from '../types/studio';
import {
  tokenizeScriptLine,
  formatReadingEstimate,
  estimateReadingSeconds,
} from '../utils/scriptParser';

interface PrompterCardProps {
  scriptContent: string;
  onChangeScriptContent: (content: string) => void;
  wordCount: number;
  settings: PrompterSettings;
  onUpdateSettings: (patch: Partial<PrompterSettings>) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onResetToTop: () => void;
  onNudgeOffset: (deltaPx: number) => void;
  viewportRef: React.RefObject<HTMLDivElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
  textBlockRef: React.RefObject<HTMLDivElement | null>;
  progressBarRef: React.RefObject<HTMLDivElement | null>;
  recorderState: RecorderState;
  countdownRemaining: number | null;
  countdownTotal: number;
  onCancelCountdown: () => void;
}

type DragMode =
  | { kind: 'move'; startX: number; startY: number; origX: number; origY: number }
  | { kind: 'resize-right'; startX: number; origX: number; origWidth: number; wasCentered: boolean }
  | { kind: 'resize-left'; startX: number; origX: number; origWidth: number; wasCentered: boolean }
  | { kind: 'resize-bottom'; startY: number; origHeight: number }
  | { kind: 'resize-corner'; startX: number; startY: number; origX: number; origWidth: number; origHeight: number; wasCentered: boolean };

export const PrompterCard: React.FC<PrompterCardProps> = ({
  scriptContent,
  onChangeScriptContent,
  wordCount,
  settings,
  onUpdateSettings,
  isPlaying,
  onTogglePlay,
  onResetToTop,
  onNudgeOffset,
  viewportRef,
  contentRef,
  textBlockRef,
  progressBarRef,
  recorderState,
  countdownRemaining,
  countdownTotal,
  onCancelCountdown,
}) => {
  const [isEditingInline, setIsEditingInline] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  );
  const [viewportHeight, setViewportHeight] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight : 800,
  );

  const dragRef = useRef<DragMode | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onResize = () => {
      setViewportWidth(window.innerWidth);
      setViewportHeight(window.innerHeight);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const effectiveWidth = Math.min(settings.cardWidth, Math.max(300, viewportWidth - 24));
  const effectiveHeight = Math.min(settings.cardHeight, Math.max(180, viewportHeight - 130));

  const computedLeft = useMemo(() => {
    if (settings.cardX === null) {
      return Math.max(12, Math.round((viewportWidth - effectiveWidth) / 2));
    }
    return Math.min(Math.max(12, settings.cardX), Math.max(12, viewportWidth - effectiveWidth - 12));
  }, [settings.cardX, viewportWidth, effectiveWidth]);

  const computedTop = useMemo(() => {
    return Math.min(Math.max(58, settings.cardY), Math.max(58, viewportHeight - effectiveHeight - 92));
  }, [settings.cardY, viewportHeight, effectiveHeight]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;

      if (drag.kind === 'move') {
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        const nextX = Math.min(
          Math.max(12, drag.origX + dx),
          Math.max(12, window.innerWidth - effectiveWidth - 12),
        );
        const nextY = Math.min(
          Math.max(58, drag.origY + dy),
          Math.max(58, window.innerHeight - effectiveHeight - 92),
        );
        onUpdateSettings({ cardX: nextX, cardY: nextY });
      } else if (drag.kind === 'resize-right') {
        const dx = e.clientX - drag.startX;
        const delta = drag.wasCentered ? dx * 2 : dx;
        const maxW = drag.wasCentered
          ? window.innerWidth - 24
          : window.innerWidth - drag.origX - 12;
        const nextWidth = Math.min(Math.max(320, drag.origWidth + delta), Math.max(320, maxW));
        onUpdateSettings({ cardWidth: Math.round(nextWidth) });
      } else if (drag.kind === 'resize-left') {
        const dx = e.clientX - drag.startX;
        if (drag.wasCentered) {
          const nextWidth = Math.min(
            Math.max(320, drag.origWidth - dx * 2),
            Math.max(320, window.innerWidth - 24),
          );
          onUpdateSettings({ cardWidth: Math.round(nextWidth) });
        } else {
          const maxPossibleWidth = drag.origX + drag.origWidth - 12;
          const nextWidth = Math.min(Math.max(320, drag.origWidth - dx), maxPossibleWidth);
          const nextX = drag.origX + (drag.origWidth - nextWidth);
          onUpdateSettings({ cardX: Math.round(nextX), cardWidth: Math.round(nextWidth) });
        }
      } else if (drag.kind === 'resize-bottom') {
        const dy = e.clientY - drag.startY;
        const maxH = window.innerHeight - computedTop - 92;
        const nextHeight = Math.min(Math.max(180, drag.origHeight + dy), Math.max(180, maxH));
        onUpdateSettings({ cardHeight: Math.round(nextHeight) });
      } else if (drag.kind === 'resize-corner') {
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        const deltaW = drag.wasCentered ? dx * 2 : dx;
        const maxW = drag.wasCentered
          ? window.innerWidth - 24
          : window.innerWidth - drag.origX - 12;
        const nextWidth = Math.min(Math.max(320, drag.origWidth + deltaW), Math.max(320, maxW));
        const maxH = window.innerHeight - computedTop - 92;
        const nextHeight = Math.min(Math.max(180, drag.origHeight + dy), Math.max(180, maxH));
        onUpdateSettings({
          cardWidth: Math.round(nextWidth),
          cardHeight: Math.round(nextHeight),
        });
      }
    };

    const handlePointerUp = () => {
      dragRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [effectiveWidth, effectiveHeight, computedTop, onUpdateSettings]);

  const startMove = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      dragRef.current = {
        kind: 'move',
        startX: e.clientX,
        startY: e.clientY,
        origX: computedLeft,
        origY: computedTop,
      };
    },
    [computedLeft, computedTop],
  );

  const parsedLines = useMemo(() => {
    return scriptContent.split('\n').map((line) => tokenizeScriptLine(line));
  }, [scriptContent]);

  const estSeconds = useMemo(
    () => estimateReadingSeconds(wordCount, settings.wpm),
    [wordCount, settings.wpm],
  );

  const bgAlpha = Math.min(0.9, Math.max(0, settings.opacity / 100));
  const showChrome = isHovered || isEditingInline || !isPlaying;

  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringProgress =
    countdownRemaining !== null && countdownTotal > 0
      ? countdownRemaining / countdownTotal
      : 0;

  return (
    <section
      ref={cardRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label="Teleprompter card"
      className="fixed z-30 flex flex-col rounded-2xl transition-[border-color] duration-150 select-none"
      style={{
        left: `${computedLeft}px`,
        top: `${computedTop}px`,
        width: `${effectiveWidth}px`,
        height: `${effectiveHeight}px`,
        backgroundColor: `rgba(18, 18, 20, ${bgAlpha})`,
        backdropFilter: settings.opacity > 0 ? 'blur(16px)' : 'none',
        WebkitBackdropFilter: settings.opacity > 0 ? 'blur(16px)' : 'none',
        border:
          showChrome || settings.opacity > 5
            ? '1px solid rgba(255, 255, 255, 0.10)'
            : '1px solid rgba(255, 255, 255, 0.03)',
      }}
    >
      {/* Flat Minimal Header Strip */}
      <div
        className={`flex items-center justify-between gap-2 border-b border-white/[0.08] px-3 py-1.5 transition-opacity duration-150 ${
          showChrome ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div
          onPointerDown={startMove}
          className="flex cursor-grab items-center gap-1.5 text-[#98989D] hover:text-white active:cursor-grabbing"
          title="Drag to move"
        >
          <GripHorizontal className="h-4 w-4" />
          {settings.cardX !== null && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onUpdateSettings({ cardX: null, cardY: 64 })}
              className="rounded-md bg-[#242426] p-1 text-[#98989D] hover:text-white"
              title="Center below webcam"
            >
              <AlignHorizontalJustifyCenter className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Clean Flat Steppers & Controls */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
          <div className="flex items-center rounded-lg bg-[#242426] px-1 py-0.5">
            <button
              type="button"
              onClick={() => onUpdateSettings({ fontSize: Math.max(18, settings.fontSize - 2) })}
              className="rounded p-0.5 text-[#98989D] hover:text-white"
              title="Smaller text (-)"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="px-1.5 font-medium text-[#E5E5EA]">{settings.fontSize}px</span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ fontSize: Math.min(72, settings.fontSize + 2) })}
              className="rounded p-0.5 text-[#98989D] hover:text-white"
              title="Larger text (+)"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          <div className="flex items-center rounded-lg bg-[#242426] px-1 py-0.5">
            <button
              type="button"
              onClick={() => onUpdateSettings({ wpm: Math.max(60, settings.wpm - 5) })}
              className="rounded p-0.5 text-[#98989D] hover:text-white"
              title="Slower (ArrowDown)"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="px-1.5 font-medium text-[#FF9F0A]">
              {settings.wpm} WPM
              <span className="hidden text-[#98989D] md:inline">
                {' '}
                · {formatReadingEstimate(estSeconds)}
              </span>
            </span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ wpm: Math.min(260, settings.wpm + 5) })}
              className="rounded p-0.5 text-[#98989D] hover:text-white"
              title="Faster (ArrowUp)"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={isEditingInline}
            className="flex items-center gap-1 rounded-lg bg-[#2C2C2E] px-2.5 py-1 font-medium text-white transition-colors hover:bg-[#3A3A3C] disabled:opacity-40"
            title="Play / Pause scroll (Space)"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span className="hidden sm:inline">{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={onResetToTop}
            className="rounded-lg bg-[#242426] p-1 text-[#98989D] transition-colors hover:bg-[#3A3A3C] hover:text-white"
            title="Reset scroll to top (0)"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsEditingInline((prev) => !prev)}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition-colors ${
              isEditingInline
                ? 'bg-[#0A84FF] text-white'
                : 'bg-[#242426] text-[#E5E5EA] hover:bg-[#3A3A3C]'
            }`}
            title="Quick in-place script edit"
          >
            {isEditingInline ? <Check className="h-3 w-3" /> : <Pencil className="h-3 w-3" />}
            <span className="hidden sm:inline">{isEditingInline ? 'Done' : 'Edit'}</span>
          </button>
        </div>
      </div>

      {/* Hairline Progress Indicator */}
      <div className="h-[1px] w-full overflow-hidden bg-white/[0.06]">
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left bg-[#FF9F0A]"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Reading Zone / In-Place Editor */}
      <div className="relative flex-1 overflow-hidden rounded-b-2xl">
        {isEditingInline ? (
          <div className="h-full w-full p-3">
            <textarea
              value={scriptContent}
              onChange={(e) => onChangeScriptContent(e.target.value)}
              placeholder="Write or paste your script… Use [PAUSE] or [CUE] for markers and **bold** for emphasis."
              className="h-full w-full resize-none rounded-xl border border-white/10 bg-[#1C1C1E] p-3 text-sm leading-relaxed text-[#F5F5F7] placeholder-[#636366] focus:border-[#0A84FF] focus:outline-none select-text"
              autoFocus
            />
          </div>
        ) : (
          <>
            {/* Whisper-quiet Eye-Line Margin Ticks (Upper Third) */}
            <div
              className="pointer-events-none absolute inset-x-0 z-10 flex items-center justify-between bg-white/[0.03]"
              style={{ top: '22%', height: '18%' }}
            >
              <span className="h-0.5 w-2.5 bg-[#FF9F0A]" />
              <span className="h-0.5 w-2.5 bg-[#FF9F0A]" />
            </div>

            {/* Mirrored Reading Viewport */}
            <div
              ref={viewportRef}
              onWheel={(e) => {
                e.preventDefault();
                onNudgeOffset(e.deltaY);
              }}
              onClick={(e) => {
                if (window.getSelection()?.toString()) return;
                if ((e.target as HTMLElement).closest('button')) return;
                onTogglePlay();
              }}
              className="h-full w-full cursor-pointer overflow-hidden px-6 sm:px-8"
              style={{
                transform: `scale(${settings.mirrorH ? -1 : 1}, ${settings.mirrorV ? -1 : 1})`,
              }}
            >
              <div
                ref={contentRef}
                className="will-change-transform"
                style={{ transform: 'translate3d(0, 0px, 0)' }}
              >
                <div style={{ height: `${Math.round(effectiveHeight * 0.23)}px` }} />

                <div
                  ref={textBlockRef}
                  className="text-center font-medium tracking-tight text-white"
                  style={{
                    fontSize: `${settings.fontSize}px`,
                    lineHeight: settings.lineHeight,
                    textShadow: '0 1px 4px rgba(0, 0, 0, 0.75)',
                  }}
                >
                  {parsedLines.map((tokens, lineIdx) => {
                    if (tokens.length === 0) {
                      return <div key={lineIdx} className="h-[0.75em]" />;
                    }
                    return (
                      <p key={lineIdx} className="mb-[0.45em]">
                        {tokens.map((tok, tokIdx) => {
                          if (tok.type === 'cue') {
                            return (
                              <span
                                key={tokIdx}
                                className="mx-1 inline-block rounded-md bg-[#FF9F0A]/20 px-2 py-0.5 align-middle text-[0.55em] font-semibold uppercase tracking-wider text-[#FF9F0A]"
                              >
                                {tok.content}
                              </span>
                            );
                          }
                          if (tok.type === 'bold') {
                            return (
                              <strong key={tokIdx} className="font-bold text-white underline decoration-[#FF9F0A] decoration-2 underline-offset-4">
                                {tok.content}
                              </strong>
                            );
                          }
                          return <span key={tokIdx}>{tok.content}</span>;
                        })}
                      </p>
                    );
                  })}
                </div>

                <div style={{ height: `${Math.round(effectiveHeight * 0.65)}px` }} />
              </div>
            </div>
          </>
        )}

        {/* Flat Countdown Overlay */}
        {recorderState === 'countdown' && countdownRemaining !== null && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/75 backdrop-blur-md">
            <div className="relative flex h-24 w-24 items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="4"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="#FF3B30"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringCircumference * (1 - ringProgress)}
                  className="transition-[stroke-dashoffset] duration-300 ease-linear"
                />
              </svg>
              <span className="absolute text-3xl font-semibold tabular-nums text-white">
                {countdownRemaining}
              </span>
            </div>
            <button
              type="button"
              onClick={onCancelCountdown}
              className="mt-2 rounded-full bg-[#2C2C2E] px-3.5 py-1 text-xs font-medium text-white hover:bg-[#3A3A3C]"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Edge Resize Handles */}
      <div
        onPointerDown={(e) => {
          e.preventDefault();
          dragRef.current = {
            kind: 'resize-left',
            startX: e.clientX,
            origX: computedLeft,
            origWidth: effectiveWidth,
            wasCentered: settings.cardX === null,
          };
        }}
        className="absolute inset-y-3 -left-1.5 w-3 cursor-ew-resize"
        title="Resize width"
      />
      <div
        onPointerDown={(e) => {
          e.preventDefault();
          dragRef.current = {
            kind: 'resize-right',
            startX: e.clientX,
            origX: computedLeft,
            origWidth: effectiveWidth,
            wasCentered: settings.cardX === null,
          };
        }}
        className="absolute inset-y-3 -right-1.5 w-3 cursor-ew-resize"
        title="Resize width"
      />
      <div
        onPointerDown={(e) => {
          e.preventDefault();
          dragRef.current = {
            kind: 'resize-bottom',
            startY: e.clientY,
            origHeight: effectiveHeight,
          };
        }}
        className="absolute inset-x-4 -bottom-1.5 h-3 cursor-ns-resize"
        title="Resize height"
      />
      <div
        onPointerDown={(e) => {
          e.preventDefault();
          dragRef.current = {
            kind: 'resize-corner',
            startX: e.clientX,
            startY: e.clientY,
            origX: computedLeft,
            origWidth: effectiveWidth,
            origHeight: effectiveHeight,
            wasCentered: settings.cardX === null,
          };
        }}
        className="absolute -bottom-1.5 -right-1.5 h-4 w-4 cursor-nwse-resize"
        title="Resize"
      />
    </section>
  );
};
