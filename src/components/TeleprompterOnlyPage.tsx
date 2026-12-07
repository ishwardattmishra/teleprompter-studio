import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Play,
  Pause,
  RotateCcw,
  FileText,
  SlidersHorizontal,
  ArrowLeft,
  Video,
  Pencil,
  Check,
  Minus,
  Plus,
  PictureInPicture2,
  EyeOff,
  Keyboard,
  AlignLeft,
  AlignCenter,
  FlipHorizontal2,
  FlipVertical2,
  X,
  ShieldCheck,
  Pin,
  Minimize2,
  Maximize2,
} from 'lucide-react';
import '../types/desktop';
import type { DesktopWindowState } from '../types/desktop';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { usePrompterScroll } from '../hooks/usePrompterScroll';
import { ScriptDrawer } from './ScriptDrawer';
import { ShortcutsModal } from './ShortcutsModal';
import {
  DEFAULT_SCRIPTS,
  countSpokenWords,
  estimateReadingSeconds,
  formatReadingEstimate,
  tokenizeScriptLine,
} from '../utils/scriptParser';
import type {
  PrompterFontFamily,
  PrompterMarginSize,
  PrompterSettings,
  ScriptItem,
} from '../types/studio';

interface DocumentPictureInPictureAPI {
  requestWindow: (options?: { width?: number; height?: number }) => Promise<Window>;
}

interface WindowWithDocPiP extends Window {
  documentPictureInPicture?: DocumentPictureInPictureAPI;
}

const DEFAULT_PROMPTER_SETTINGS: PrompterSettings = {
  wpm: 135,
  fontSize: 36,
  lineHeight: 1.5,
  fontFamily: 'sans',
  textAlign: 'left',
  marginX: 'balanced',
  opacity: 85,
  mirrorH: false,
  mirrorV: false,
  previewMirror: false,
  previewFit: 'contain',
  framingGuide: 'off',
  countdownSeconds: 3,
  directToDisk: false,
  cardX: null,
  cardY: 64,
  cardWidth: 720,
  cardHeight: 340,
};

interface TeleprompterOnlyPageProps {
  onBackToHome: () => void;
  onSwitchToCameraStudio: () => void;
}

export const TeleprompterOnlyPage: React.FC<TeleprompterOnlyPageProps> = ({
  onBackToHome,
  onSwitchToCameraStudio,
}) => {
  const [scripts, setScripts] = useLocalStorage<ScriptItem[]>(
    'teleprompter_scripts_v1',
    DEFAULT_SCRIPTS,
  );
  const [activeScriptId, setActiveScriptId] = useLocalStorage<string>(
    'teleprompter_active_script_v1',
    DEFAULT_SCRIPTS[0].id,
  );
  const [settings, setSettings] = useLocalStorage<PrompterSettings>(
    'teleprompter_only_settings_v1',
    DEFAULT_PROMPTER_SETTINGS,
  );
  const [onboardingDismissed, setOnboardingDismissed] = useLocalStorage<boolean>(
    'teleprompter_onboarding_dismissed_v1',
    false,
  );

  const [isScriptsOpen, setIsScriptsOpen] = useState(false);
  const [isStyleOpen, setIsStyleOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isEditingInline, setIsEditingInline] = useState(false);
  const [showShareTip, setShowShareTip] = useState(false);
  const [pipWindow, setPipWindow] = useState<Window | null>(null);
  const [desktopState, setDesktopState] = useState<DesktopWindowState | null>(null);

  useEffect(() => {
    const bridge = window.desktopBridge;
    if (!bridge) return;

    void bridge.getState().then(setDesktopState).catch(() => undefined);
    // In Desktop App Teleprompter-Only mode, default to screen-share invisible + floating on top
    void bridge.setContentProtection(true).catch(() => undefined);
    void bridge.setAlwaysOnTop(true).catch(() => undefined);

    const unsubscribe = bridge.onStateChange?.((next) => {
      setDesktopState(next);
    });
    return () => {
      unsubscribe?.();
    };
  }, []);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const textBlockRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const supportsDocPiP = useMemo(() => {
    return (
      typeof window !== 'undefined' &&
      typeof (window as WindowWithDocPiP).documentPictureInPicture?.requestWindow === 'function'
    );
  }, []);

  const activeScript = useMemo(() => {
    return scripts.find((s) => s.id === activeScriptId) ?? scripts[0] ?? DEFAULT_SCRIPTS[0];
  }, [scripts, activeScriptId]);

  const wordCount = useMemo(
    () => countSpokenWords(activeScript.content),
    [activeScript.content],
  );
  const estSeconds = useMemo(
    () => estimateReadingSeconds(wordCount, settings.wpm),
    [wordCount, settings.wpm],
  );

  const updateSettings = useCallback(
    (patch: Partial<PrompterSettings>) => {
      setSettings((prev) => ({ ...prev, ...patch }));
    },
    [setSettings],
  );

  const {
    isPlaying,
    pause,
    togglePlay,
    resetToTop,
    nudgeOffset,
  } = usePrompterScroll({
    wpm: settings.wpm,
    wordCount,
    viewportRef,
    contentRef,
    textBlockRef,
    progressBarRef,
  });

  const handleUpdateScript = useCallback(
    (id: string, patch: Partial<Pick<ScriptItem, 'title' | 'content'>>) => {
      setScripts((prev) =>
        prev.map((s) => (s.id === id ? { ...s, ...patch, updatedAt: Date.now() } : s)),
      );
    },
    [setScripts],
  );

  const handleCreateScript = useCallback(() => {
    const newScript: ScriptItem = {
      id: `script-${Date.now()}`,
      title: `Meeting Notes ${scripts.length + 1}`,
      content: '[CUE: Smile & greet the call]\n\nStart writing your talking points here…',
      updatedAt: Date.now(),
    };
    setScripts((prev) => [newScript, ...prev]);
    setActiveScriptId(newScript.id);
    resetToTop();
  }, [resetToTop, scripts.length, setActiveScriptId, setScripts]);

  const handleImportScript = useCallback(
    (title: string, content: string) => {
      const imported: ScriptItem = {
        id: `script-${Date.now()}`,
        title,
        content,
        updatedAt: Date.now(),
      };
      setScripts((prev) => [imported, ...prev]);
      setActiveScriptId(imported.id);
      resetToTop();
    },
    [resetToTop, setActiveScriptId, setScripts],
  );

  const handleDeleteScript = useCallback(
    (id: string) => {
      setScripts((prev) => {
        if (prev.length <= 1) return prev;
        const next = prev.filter((s) => s.id !== id);
        if (activeScriptId === id && next[0]) {
          setActiveScriptId(next[0].id);
        }
        return next;
      });
    },
    [activeScriptId, setActiveScriptId, setScripts],
  );

  // Copy stylesheets into Document Picture-in-Picture window for floating always-on-top overlay
  const openFloatingPiP = useCallback(async () => {
    if (pipWindow) {
      pipWindow.close();
      setPipWindow(null);
      return;
    }

    const docPiP = (window as WindowWithDocPiP).documentPictureInPicture;
    if (!docPiP) {
      setShowShareTip(true);
      return;
    }

    try {
      pause();
      const win = await docPiP.requestWindow({
        width: 620,
        height: 300,
      });

      // Mirror stylesheets from parent document
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          if (sheet.href) {
            const link = win.document.createElement('link');
            link.rel = 'stylesheet';
            link.href = sheet.href;
            win.document.head.appendChild(link);
          } else if (sheet.cssRules) {
            const style = win.document.createElement('style');
            style.textContent = Array.from(sheet.cssRules)
              .map((rule) => rule.cssText)
              .join('\n');
            win.document.head.appendChild(style);
          }
        } catch {
          // Skip cross-origin stylesheet access if any
        }
      }

      win.document.title = 'Teleprompter — Floating';
      win.document.body.style.margin = '0';
      win.document.body.style.backgroundColor = '#11100E';
      win.document.body.style.color = '#F4F1EA';
      win.document.body.style.overflow = 'hidden';

      win.addEventListener('pagehide', () => {
        setPipWindow(null);
      });

      setPipWindow(win);
    } catch {
      setShowShareTip(true);
    }
  }, [pause, pipWindow]);

  useEffect(() => {
    return () => {
      if (pipWindow && !pipWindow.closed) {
        pipWindow.close();
      }
    };
  }, [pipWindow]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (e.key === 'Escape') {
        if (isShortcutsOpen) {
          setIsShortcutsOpen(false);
          return;
        }
        if (isScriptsOpen) {
          setIsScriptsOpen(false);
          return;
        }
        if (isStyleOpen) {
          setIsStyleOpen(false);
          return;
        }
        if (showShareTip) {
          setShowShareTip(false);
          return;
        }
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateSettings({ wpm: Math.min(260, settings.wpm + 5) });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateSettings({ wpm: Math.max(60, settings.wpm - 5) });
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        updateSettings({ fontSize: Math.min(72, settings.fontSize + 2) });
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        updateSettings({ fontSize: Math.max(18, settings.fontSize - 2) });
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        updateSettings({ mirrorH: !settings.mirrorH });
      } else if (e.key === '0') {
        e.preventDefault();
        resetToTop();
      } else if (e.key === '?') {
        e.preventDefault();
        setIsShortcutsOpen((v) => !v);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isScriptsOpen,
    isShortcutsOpen,
    isStyleOpen,
    resetToTop,
    settings.fontSize,
    settings.mirrorH,
    settings.wpm,
    showShareTip,
    togglePlay,
    updateSettings,
  ]);

  const parsedLines = useMemo(() => {
    return activeScript.content.split('\n').map((line) => tokenizeScriptLine(line));
  }, [activeScript.content]);

  const activeFont = settings.fontFamily ?? 'sans';
  const activeAlign = settings.textAlign ?? 'left';
  const activeMargin = settings.marginX ?? 'balanced';

  const fontClass =
    activeFont === 'serif'
      ? 'font-display'
      : activeFont === 'mono'
        ? 'font-mono-studio'
        : 'font-ui';

  const marginPaddingClass =
    activeMargin === 'compact'
      ? 'px-4 sm:px-8'
      : activeMargin === 'wide'
        ? 'px-12 sm:px-24'
        : 'px-8 sm:px-14';

  const isEmptyScript = activeScript.content.trim().length === 0;

  const renderReadingSurface = (isCompactPiP: boolean) => (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#11100E]">
      {/* Top Progress Hairline */}
      <div className="h-[2px] w-full shrink-0 overflow-hidden bg-[#F4F1EA]/10">
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left bg-[#D94426]"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* PiP Mini Control Strip */}
      {isCompactPiP && (
        <div className="flex shrink-0 items-center justify-between border-b border-[#F4F1EA]/10 bg-[#1A1815] px-3 py-1.5 text-[11px] tabular-nums">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePlay}
              className="flex items-center gap-1 rounded bg-[#F4F1EA] px-2.5 py-0.5 font-medium text-[#1C1B18]"
            >
              {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={resetToTop}
              className="rounded bg-[#262420] p-1 text-[#A8A297] hover:text-[#F4F1EA]"
              title="Restart (0)"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>

          <div className="flex items-center gap-2 text-[#F2B76B]">
            <button
              type="button"
              onClick={() => updateSettings({ wpm: Math.max(60, settings.wpm - 5) })}
              className="rounded bg-[#262420] px-1.5 py-0.5 text-[#F4F1EA]"
            >
              -
            </button>
            <span>{settings.wpm} WPM</span>
            <button
              type="button"
              onClick={() => updateSettings({ wpm: Math.min(260, settings.wpm + 5) })}
              className="rounded bg-[#262420] px-1.5 py-0.5 text-[#F4F1EA]"
            >
              +
            </button>
          </div>
        </div>
      )}

      <div className="relative flex-1 overflow-hidden">
        {/* Upper-Third Eye-Line Ticks */}
        <div
          className="pointer-events-none absolute inset-x-0 z-10 flex items-center justify-between bg-[#F4F1EA]/[0.025]"
          style={{ top: '20%', height: '18%' }}
        >
          <span className="h-[2px] w-3 bg-[#D94426]" />
          <span className="h-[2px] w-3 bg-[#D94426]" />
        </div>

        <div
          ref={viewportRef}
          onWheel={(e) => {
            e.preventDefault();
            nudgeOffset(e.deltaY);
          }}
          onClick={(e) => {
            if (window.getSelection()?.toString()) return;
            if ((e.target as HTMLElement).closest('button')) return;
            togglePlay();
          }}
          className={`h-full w-full cursor-pointer overflow-hidden ${
            isCompactPiP ? 'px-5' : marginPaddingClass
          }`}
          style={{
            transform: `scale(${settings.mirrorH ? -1 : 1}, ${settings.mirrorV ? -1 : 1})`,
          }}
        >
          <div
            ref={contentRef}
            className="mx-auto max-w-4xl will-change-transform"
            style={{ transform: 'translate3d(0, 0px, 0)' }}
          >
            <div style={{ height: isCompactPiP ? '54px' : '22vh' }} />

            <div
              ref={textBlockRef}
              className={`${fontClass} ${
                activeAlign === 'left' ? 'text-left' : 'text-center'
              } font-normal tracking-tight text-[#F7F4EC]`}
              style={{
                fontSize: `${isCompactPiP ? Math.min(30, settings.fontSize) : settings.fontSize}px`,
                lineHeight: settings.lineHeight,
              }}
            >
              {parsedLines.map((tokens, lineIdx) => {
                if (tokens.length === 0) {
                  return <div key={lineIdx} className="h-[0.75em]" />;
                }
                return (
                  <p key={lineIdx} className="mb-[0.5em]">
                    {tokens.map((tok, tokIdx) => {
                      if (tok.type === 'cue') {
                        return (
                          <span
                            key={tokIdx}
                            className="font-mono-studio mx-1 inline-block rounded bg-[#A6681B]/25 px-2 py-0.5 align-middle text-[0.52em] font-medium uppercase tracking-wider text-[#F2B76B]"
                          >
                            {tok.content}
                          </span>
                        );
                      }
                      if (tok.type === 'bold') {
                        return (
                          <strong
                            key={tokIdx}
                            className="font-semibold text-white underline decoration-[#D94426] decoration-2 underline-offset-4"
                          >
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

            <div style={{ height: isCompactPiP ? '160px' : '65vh' }} />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <main className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#11100E] text-[#F4F1EA]">
      {/* Calm Top Bar */}
      <header className="z-30 flex flex-wrap items-center justify-between gap-2 border-b border-[#F4F1EA]/10 bg-[#1A1815] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToHome}
            className="flex h-7 w-7 items-center justify-center rounded-md text-[#A8A297] transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            title="Back to overview"
            aria-label="Back to overview"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F1EA]">
              <span>Teleprompter-Only Mode</span>
              <span className="rounded bg-[#4E9F72]/20 px-2 py-0.5 text-[10px] font-medium text-[#8FD4AB]">
                Webcam Free for Teams / Zoom
              </span>
              {desktopState?.isDesktopApp && desktopState.contentProtection && (
                <span className="inline-flex items-center gap-1 rounded bg-[#D94426]/20 px-2 py-0.5 text-[10px] font-medium text-[#F5A898]">
                  <ShieldCheck className="h-3 w-3" />
                  <span>Hidden from Screen Share</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Desktop App Native Stealth & Floating Controls */}
          {desktopState?.isDesktopApp ? (
            <>
              <button
                type="button"
                onClick={() => {
                  void window.desktopBridge?.setContentProtection(
                    !desktopState.contentProtection,
                  );
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  desktopState.contentProtection
                    ? 'bg-[#4E9F72]/20 text-[#8FD4AB]'
                    : 'bg-[#262420] text-[#E5E0D5] hover:bg-[#322F2A]'
                }`}
                title="Hide this window from Teams, Zoom, Meet, and Entire-Screen capture"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>
                  {desktopState.contentProtection ? 'Stealth: On' : 'Stealth: Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void window.desktopBridge?.setAlwaysOnTop(!desktopState.alwaysOnTop);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  desktopState.alwaysOnTop
                    ? 'bg-[#D94426] text-[#FAF8F4]'
                    : 'bg-[#262420] text-[#E5E0D5] hover:bg-[#322F2A]'
                }`}
                title="Keep prompter floating above Teams, Zoom, or Keynote"
              >
                <Pin className="h-3.5 w-3.5" />
                <span>On Top</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void window.desktopBridge?.setCompactMode(!desktopState.compactMode);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#262420] px-2.5 py-1.5 text-xs font-medium text-[#E5E0D5] transition-colors hover:bg-[#322F2A]"
                title="Resize to compact webcam-aligned floating bar"
              >
                {desktopState.compactMode ? (
                  <Maximize2 className="h-3.5 w-3.5" />
                ) : (
                  <Minimize2 className="h-3.5 w-3.5" />
                )}
                <span>{desktopState.compactMode ? 'Expand' : 'Compact'}</span>
              </button>
            </>
          ) : (
            <>
              {/* Screen Share Privacy Info Button */}
              <button
                type="button"
                onClick={() => setShowShareTip((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showShareTip
                    ? 'bg-[#F4F1EA] text-[#1C1B18]'
                    : 'bg-[#262420] text-[#E5E0D5] hover:bg-[#322F2A]'
                }`}
              >
                <EyeOff className="h-3.5 w-3.5 text-[#F2B76B]" />
                <span>Screen-Share Tips</span>
              </button>

              {/* Pop Out Always-on-Top Floating Window (Chrome/Edge Document PiP) */}
              {supportsDocPiP && (
                <button
                  type="button"
                  onClick={() => void openFloatingPiP()}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    pipWindow
                      ? 'bg-[#D94426] text-[#FAF8F4]'
                      : 'bg-[#262420] text-[#E5E0D5] hover:bg-[#322F2A]'
                  }`}
                  title="Float teleprompter on top of Teams / Zoom / Meet right under your webcam"
                >
                  <PictureInPicture2 className="h-3.5 w-3.5" />
                  <span>{pipWindow ? 'Dock Back' : 'Pop Out Always-on-Top'}</span>
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={onSwitchToCameraStudio}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#262420] px-2.5 py-1.5 text-xs font-medium text-[#E5E0D5] transition-colors hover:bg-[#322F2A]"
            title="Switch to 4K Camera Recording Studio"
          >
            <Video className="h-3.5 w-3.5 text-[#D94426]" />
            <span className="hidden sm:inline">Switch to Camera Studio</span>
          </button>

          <button
            type="button"
            onClick={() => setIsShortcutsOpen(true)}
            className="flex h-7 w-7 items-center justify-center rounded-md text-[#A8A297] transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
          >
            <Keyboard className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Honest Screen-Share Guidance Drawer */}
      {showShareTip && (
        <div className="z-20 border-b border-[#F4F1EA]/10 bg-[#1C1A17] px-5 py-3 text-xs text-[#E5E0D5]">
          <div className="mx-auto flex max-w-4xl items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="font-semibold text-[#F4F1EA]">
                How to keep this teleprompter hidden during Teams, Zoom, or Google Meet calls
              </p>
              <p className="leading-relaxed text-[#A8A297]">
                <strong className="text-[#F4F1EA]">1. Share a Window or Tab (not Entire Screen):</strong>{' '}
                Your camera and mic are untouched here, so Teams/Zoom uses your webcam normally. Use{' '}
                <span className="text-[#F4F1EA]">Pop Out Always-on-Top</span> (in Chrome/Edge) to float this script right under your webcam, and in Teams/Zoom choose to share only your slides or app window—viewers will never see the teleprompter.
              </p>
              <p className="leading-relaxed text-[#A8A297]">
                <strong className="text-[#F4F1EA]">2. Browser limitation on “Entire Screen” share:</strong>{' '}
                Browsers cannot hide a web tab when sharing your entire desktop monitor. True entire-screen capture invisibility requires a native macOS (<code className="text-[#E5E0D5]">NSWindow.sharingType</code>) or Windows (<code className="text-[#E5E0D5]">SetWindowDisplayAffinity</code>) desktop wrapper.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowShareTip(false)}
              className="rounded p-1 text-[#A8A297] hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
              aria-label="Close screen share tips"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Reading / In-Place Editing Workspace */}
      <div className="relative flex-1 overflow-hidden">
        {isEditingInline ? (
          <div className="mx-auto flex h-full max-w-4xl flex-col p-6">
            <textarea
              value={activeScript.content}
              onChange={(e) => handleUpdateScript(activeScript.id, { content: e.target.value })}
              placeholder="Write or paste your talking points… Use [PAUSE] or [CUE] for stage directions and **bold** for emphasis."
              className="flex-1 resize-none rounded-xl border border-[#F4F1EA]/15 bg-[#1A1815] p-5 text-base leading-relaxed text-[#F4F1EA] placeholder-[#736E65] focus:border-[#D94426] focus:outline-none"
              autoFocus
            />
          </div>
        ) : isEmptyScript ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <FileText className="mb-2 h-6 w-6 text-[#A8A297]" />
            <p className="text-base font-medium text-[#F4F1EA]">Your script is blank</p>
            <p className="mt-1 max-w-sm text-xs text-[#A8A297]">
              Click Edit below to write your talking points or open Scripts to import a .txt or .md file.
            </p>
          </div>
        ) : pipWindow ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <PictureInPicture2 className="mb-3 h-7 w-7 text-[#F2B76B]" />
            <p className="font-display text-xl text-[#F4F1EA]">
              Teleprompter is floating always-on-top
            </p>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#A8A297]">
              Drag the floating window right under your webcam over Teams, Zoom, or Meet. Share only your slide/app window so viewers never see it.
            </p>
            <button
              type="button"
              onClick={() => void openFloatingPiP()}
              className="mt-4 rounded-lg bg-[#262420] px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:bg-[#322F2A]"
            >
              Dock Back Into Tab
            </button>
          </div>
        ) : (
          renderReadingSurface(false)
        )}

        {/* Style Popover */}
        {isStyleOpen && (
          <div className="fixed bottom-20 left-1/2 z-40 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 overflow-hidden rounded-xl border border-[#F4F1EA]/12 bg-[#1A1815]/96 backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 px-4 py-3">
              <span className="text-xs font-semibold text-[#F4F1EA]">Reading Style</span>
              <span className="text-[11px] font-medium tabular-nums text-[#F2B76B]">
                {settings.wpm} WPM · {formatReadingEstimate(estSeconds)}
              </span>
            </div>

            <div className="divide-y divide-[#F4F1EA]/10 px-4 text-xs">
              <div className="space-y-3 py-3">
                <div>
                  <div className="mb-1.5 flex justify-between text-[11px]">
                    <span className="text-[#A8A297]">Reading Speed</span>
                    <span className="tabular-nums text-[#F4F1EA]">{settings.wpm} WPM</span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={260}
                    step={5}
                    value={settings.wpm}
                    onChange={(e) => updateSettings({ wpm: Number(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-1.5 flex justify-between text-[11px]">
                      <span className="text-[#A8A297]">Font Size</span>
                      <span className="tabular-nums text-[#F4F1EA]">{settings.fontSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={18}
                      max={72}
                      step={2}
                      value={settings.fontSize}
                      onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
                      className="studio-slider w-full"
                    />
                  </div>
                  <div>
                    <div className="mb-1.5 flex justify-between text-[11px]">
                      <span className="text-[#A8A297]">Line Spacing</span>
                      <span className="tabular-nums text-[#F4F1EA]">
                        {settings.lineHeight.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.2}
                      max={2.0}
                      step={0.05}
                      value={settings.lineHeight}
                      onChange={(e) => updateSettings({ lineHeight: Number(e.target.value) })}
                      className="studio-slider w-full"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#A8A297]">Typeface</span>
                  <div className="flex rounded-md bg-[#262420] p-0.5 text-[11px]">
                    {(
                      [
                        { id: 'sans', label: 'Sans' },
                        { id: 'serif', label: 'Serif' },
                        { id: 'mono', label: 'Mono' },
                      ] as Array<{ id: PrompterFontFamily; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSettings({ fontFamily: opt.id })}
                        className={`rounded px-2.5 py-1 font-medium transition-colors ${
                          activeFont === opt.id
                            ? 'bg-[#F4F1EA] text-[#1C1B18]'
                            : 'text-[#A8A297] hover:text-[#F4F1EA]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#A8A297]">Alignment &amp; Margins</span>
                  <div className="flex items-center gap-1.5">
                    <div className="flex rounded-md bg-[#262420] p-0.5">
                      <button
                        type="button"
                        onClick={() => updateSettings({ textAlign: 'left' })}
                        aria-label="Left align"
                        title="Left align"
                        className={`rounded p-1 ${
                          activeAlign === 'left'
                            ? 'bg-[#F4F1EA] text-[#1C1B18]'
                            : 'text-[#A8A297] hover:text-[#F4F1EA]'
                        }`}
                      >
                        <AlignLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSettings({ textAlign: 'center' })}
                        aria-label="Center align"
                        title="Center align"
                        className={`rounded p-1 ${
                          activeAlign === 'center'
                            ? 'bg-[#F4F1EA] text-[#1C1B18]'
                            : 'text-[#A8A297] hover:text-[#F4F1EA]'
                        }`}
                      >
                        <AlignCenter className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex rounded-md bg-[#262420] p-0.5 text-[11px]">
                      {(
                        [
                          { id: 'compact', label: 'Narrow' },
                          { id: 'balanced', label: 'Balanced' },
                          { id: 'wide', label: 'Wide' },
                        ] as Array<{ id: PrompterMarginSize; label: string }>
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => updateSettings({ marginX: m.id })}
                          className={`rounded px-2 py-1 font-medium ${
                            activeMargin === m.id
                              ? 'bg-[#F4F1EA] text-[#1C1B18]'
                              : 'text-[#A8A297] hover:text-[#F4F1EA]'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 py-3">
                <button
                  type="button"
                  onClick={() => updateSettings({ mirrorH: !settings.mirrorH })}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-medium ${
                    settings.mirrorH
                      ? 'bg-[#D94426] text-[#FAF8F4]'
                      : 'bg-[#262420] text-[#E5E0D5] hover:bg-[#322F2A]'
                  }`}
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                  <span>Flip Text H</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ mirrorV: !settings.mirrorV })}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-medium ${
                    settings.mirrorV
                      ? 'bg-[#D94426] text-[#FAF8F4]'
                      : 'bg-[#262420] text-[#E5E0D5] hover:bg-[#322F2A]'
                  }`}
                >
                  <FlipVertical2 className="h-3.5 w-3.5" />
                  <span>Flip Text V</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Reading Control Deck */}
      <footer className="z-30 flex justify-center border-t border-[#F4F1EA]/10 bg-[#1A1815] px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs tabular-nums">
          <button
            type="button"
            onClick={() => {
              setIsStyleOpen(false);
              setIsScriptsOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-[#262420] px-3 py-1.5 font-medium text-[#E5E0D5] hover:bg-[#322F2A]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Scripts</span>
          </button>

          <div className="flex items-center rounded-lg bg-[#262420] px-1 py-0.5">
            <button
              type="button"
              onClick={() => updateSettings({ wpm: Math.max(60, settings.wpm - 5) })}
              className="rounded p-1 text-[#A8A297] hover:text-[#F4F1EA]"
              title="Slower (ArrowDown)"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="px-2 font-medium text-[#F2B76B]">
              {settings.wpm} WPM · {formatReadingEstimate(estSeconds)}
            </span>
            <button
              type="button"
              onClick={() => updateSettings({ wpm: Math.min(260, settings.wpm + 5) })}
              className="rounded p-1 text-[#A8A297] hover:text-[#F4F1EA]"
              title="Faster (ArrowUp)"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={togglePlay}
            disabled={isEditingInline}
            className="flex items-center gap-1.5 rounded-lg bg-[#D94426] px-4 py-1.5 font-semibold text-[#FAF8F4] transition-colors hover:bg-[#C1381C] disabled:opacity-40"
            title="Play or pause scroll (Space)"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={resetToTop}
            className="rounded-lg bg-[#262420] p-2 text-[#A8A297] hover:bg-[#322F2A] hover:text-[#F4F1EA]"
            title="Restart from top (0)"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsEditingInline((v) => !v)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors ${
              isEditingInline
                ? 'bg-[#F4F1EA] text-[#1C1B18]'
                : 'bg-[#262420] text-[#E5E0D5] hover:bg-[#322F2A]'
            }`}
          >
            {isEditingInline ? <Check className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
            <span>{isEditingInline ? 'Done' : 'Edit'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsStyleOpen((v) => !v)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors ${
              isStyleOpen
                ? 'bg-[#F4F1EA] text-[#1C1B18]'
                : 'bg-[#262420] text-[#E5E0D5] hover:bg-[#322F2A]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Style</span>
          </button>
        </div>
      </footer>

      {/* Portal into Floating Document Picture-in-Picture Window */}
      {pipWindow && createPortal(renderReadingSurface(true), pipWindow.document.body)}

      <ScriptDrawer
        isOpen={isScriptsOpen}
        onClose={() => setIsScriptsOpen(false)}
        scripts={scripts}
        activeScriptId={activeScript.id}
        onSelectScript={(id) => {
          setActiveScriptId(id);
          pause();
          resetToTop();
        }}
        onCreateScript={handleCreateScript}
        onUpdateScript={handleUpdateScript}
        onDeleteScript={handleDeleteScript}
        onImportScript={handleImportScript}
        wpm={settings.wpm}
      />

      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
        onResetOnboarding={() => {
          if (onboardingDismissed) setOnboardingDismissed(false);
        }}
      />
    </main>
  );
};
