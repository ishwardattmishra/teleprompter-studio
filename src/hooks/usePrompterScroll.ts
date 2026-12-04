import { useRef, useState, useCallback, useEffect } from 'react';
import { estimateReadingSeconds } from '../utils/scriptParser';

export interface UsePrompterScrollOptions {
  wpm: number;
  wordCount: number;
  viewportRef: React.RefObject<HTMLDivElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
  textBlockRef: React.RefObject<HTMLDivElement | null>;
  progressBarRef?: React.RefObject<HTMLDivElement | null>;
}

export interface UsePrompterScrollReturn {
  isPlaying: boolean;
  isAtEnd: boolean;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  resetToTop: () => void;
  nudgeOffset: (deltaPx: number) => void;
}

/**
 * 60fps GPU-accelerated teleprompter scrolling hook.
 * Mutates `translate3d(0, -offsetY, 0)` directly on the DOM ref inside requestAnimationFrame
 * so React never re-renders per frame.
 */
export function usePrompterScroll({
  wpm,
  wordCount,
  viewportRef,
  contentRef,
  textBlockRef,
  progressBarRef,
}: UsePrompterScrollOptions): UsePrompterScrollReturn {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAtEnd, setIsAtEnd] = useState(false);

  const offsetYRef = useRef(0);
  const isPlayingRef = useRef(false);
  const wpmRef = useRef(wpm);
  const wordCountRef = useRef(wordCount);
  const rafIdRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);

  wpmRef.current = wpm;
  wordCountRef.current = wordCount;

  const getMaxOffset = useCallback((): number => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return 0;
    return Math.max(0, content.scrollHeight - viewport.clientHeight);
  }, [viewportRef, contentRef]);

  const applyTransform = useCallback(
    (offset: number) => {
      const content = contentRef.current;
      if (content) {
        content.style.transform = `translate3d(0, ${-offset}px, 0)`;
      }
      const progressEl = progressBarRef?.current;
      if (progressEl) {
        const maxOffset = getMaxOffset();
        const ratio = maxOffset > 0 ? Math.min(1, Math.max(0, offset / maxOffset)) : 0;
        progressEl.style.transform = `scaleX(${ratio})`;
      }
    },
    [contentRef, progressBarRef, getMaxOffset],
  );

  const computePxPerSecond = useCallback((): number => {
    const textBlock = textBlockRef.current;
    const maxOffset = getMaxOffset();
    const scrollableDistance = textBlock ? Math.max(textBlock.offsetHeight, maxOffset) : maxOffset;
    if (scrollableDistance <= 0) return 0;

    const estSeconds = estimateReadingSeconds(Math.max(1, wordCountRef.current), wpmRef.current);
    return scrollableDistance / Math.max(1, estSeconds);
  }, [textBlockRef, getMaxOffset]);

  const stopLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    lastFrameTimeRef.current = null;
  }, []);

  const tick = useCallback(
    (now: number) => {
      if (!isPlayingRef.current) {
        stopLoop();
        return;
      }

      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }

      const dt = Math.min((now - lastFrameTimeRef.current) / 1000, 0.1);
      lastFrameTimeRef.current = now;

      const maxOffset = getMaxOffset();
      const pxPerSec = computePxPerSecond();
      const nextOffset = Math.min(maxOffset, offsetYRef.current + pxPerSec * dt);

      offsetYRef.current = nextOffset;
      applyTransform(nextOffset);

      if (maxOffset > 0 && nextOffset >= maxOffset) {
        isPlayingRef.current = false;
        setIsPlaying(false);
        setIsAtEnd(true);
        stopLoop();
        return;
      }

      rafIdRef.current = requestAnimationFrame(tick);
    },
    [applyTransform, computePxPerSecond, getMaxOffset, stopLoop],
  );

  const play = useCallback(() => {
    const maxOffset = getMaxOffset();
    if (maxOffset > 0 && offsetYRef.current >= maxOffset) {
      offsetYRef.current = 0;
      applyTransform(0);
    }
    setIsAtEnd(false);
    if (!isPlayingRef.current) {
      isPlayingRef.current = true;
      setIsPlaying(true);
      lastFrameTimeRef.current = null;
      rafIdRef.current = requestAnimationFrame(tick);
    }
  }, [applyTransform, getMaxOffset, tick]);

  const pause = useCallback(() => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    stopLoop();
  }, [stopLoop]);

  const togglePlay = useCallback(() => {
    if (isPlayingRef.current) {
      pause();
    } else {
      play();
    }
  }, [pause, play]);

  const resetToTop = useCallback(() => {
    offsetYRef.current = 0;
    setIsAtEnd(false);
    applyTransform(0);
    lastFrameTimeRef.current = null;
  }, [applyTransform]);

  const nudgeOffset = useCallback(
    (deltaPx: number) => {
      const maxOffset = getMaxOffset();
      const next = Math.min(maxOffset, Math.max(0, offsetYRef.current + deltaPx));
      offsetYRef.current = next;
      setIsAtEnd(maxOffset > 0 && next >= maxOffset);
      applyTransform(next);
    },
    [applyTransform, getMaxOffset],
  );

  // Re-clamp transform when card dimensions / script size change
  useEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;

    const clampAndSync = () => {
      const maxOffset = getMaxOffset();
      if (offsetYRef.current > maxOffset) {
        offsetYRef.current = maxOffset;
      }
      applyTransform(offsetYRef.current);
    };

    const observer = new ResizeObserver(clampAndSync);
    observer.observe(viewport);
    observer.observe(content);

    return () => observer.disconnect();
  }, [viewportRef, contentRef, getMaxOffset, applyTransform]);

  useEffect(() => {
    return () => stopLoop();
  }, [stopLoop]);

  return {
    isPlaying,
    isAtEnd,
    play,
    pause,
    togglePlay,
    resetToTop,
    nudgeOffset,
  };
}
