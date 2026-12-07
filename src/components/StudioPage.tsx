import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { VideoOff, RefreshCw, AlertTriangle, X, ShieldCheck, Video } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useMediaStream } from '../hooks/useMediaStream';
import { useMp4Recorder, type DiskSaveTarget } from '../hooks/useMp4Recorder';
import { usePrompterScroll } from '../hooks/usePrompterScroll';
import { TopStatusPill } from './TopStatusPill';
import { FramingGuides } from './FramingGuides';
import { PrompterCard } from './PrompterCard';
import { BottomDock } from './BottomDock';
import { ScriptDrawer } from './ScriptDrawer';
import { ReviewModal } from './ReviewModal';
import { ShortcutsModal } from './ShortcutsModal';
import { PrivacyModal } from './PrivacyModal';
import { OnboardingHint } from './OnboardingHint';
import { DEFAULT_SCRIPTS, countSpokenWords } from '../utils/scriptParser';
import { computeOutputCrop } from '../utils/croppedStream';
import type {
  CountdownDuration,
  DockPanel,
  PrompterSettings,
  RecorderState,
  ScriptItem,
} from '../types/studio';

const DEFAULT_SETTINGS: PrompterSettings = {
  wpm: 135,
  fontSize: 34,
  lineHeight: 1.45,
  fontFamily: 'sans',
  textAlign: 'center',
  marginX: 'balanced',
  opacity: 65,
  mirrorH: false,
  mirrorV: false,
  previewMirror: true,
  previewFit: 'contain',
  framingGuide: 'off',
  countdownSeconds: 3,
  directToDisk: false,
  cardX: null,
  cardY: 64,
  cardWidth: 680,
  cardHeight: 300,
};

interface StudioPageProps {
  onBackToHome: () => void;
  onSwitchToPrompterOnly?: () => void;
}

export const StudioPage: React.FC<StudioPageProps> = ({
  onBackToHome,
  onSwitchToPrompterOnly,
}) => {
  const [ephemeralMode, setEphemeralMode] = useState(false);
  const [scripts, setScripts] = useLocalStorage<ScriptItem[]>(
    'teleprompter_scripts_v1',
    DEFAULT_SCRIPTS,
    !ephemeralMode,
  );
  const [activeScriptId, setActiveScriptId] = useLocalStorage<string>(
    'teleprompter_active_script_v1',
    DEFAULT_SCRIPTS[0].id,
    !ephemeralMode,
  );
  const [settings, setSettings] = useLocalStorage<PrompterSettings>(
    'teleprompter_settings_v3',
    DEFAULT_SETTINGS,
    !ephemeralMode,
  );
  const [onboardingDismissed, setOnboardingDismissed] = useLocalStorage<boolean>(
    'teleprompter_onboarding_dismissed_v1',
    false,
    !ephemeralMode,
  );

  const [activePanel, setActivePanel] = useState<DockPanel>(null);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [countdownRemaining, setCountdownRemaining] = useState<number | null>(null);
  const [isDockDimmed, setIsDockDimmed] = useState(false);
  const [dismissedRecorderError, setDismissedRecorderError] = useState(false);
  const [decodedSize, setDecodedSize] = useState<{ width: number; height: number } | null>(null);

  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const prompterViewportRef = useRef<HTMLDivElement | null>(null);
  const prompterContentRef = useRef<HTMLDivElement | null>(null);
  const prompterTextBlockRef = useRef<HTMLDivElement | null>(null);
  const prompterProgressRef = useRef<HTMLDivElement | null>(null);

  const countdownTimerRef = useRef<number | null>(null);
  const pendingDiskTargetRef = useRef<DiskSaveTarget | null>(null);
  const dockFadeTimerRef = useRef<number | null>(null);

  const activeScript = useMemo(() => {
    return scripts.find((s) => s.id === activeScriptId) ?? scripts[0] ?? DEFAULT_SCRIPTS[0];
  }, [scripts, activeScriptId]);

  const wordCount = useMemo(
    () => countSpokenWords(activeScript.content),
    [activeScript.content],
  );

  const updateSettings = useCallback(
    (patch: Partial<PrompterSettings>) => {
      setSettings((prev) => ({ ...prev, ...patch }));
    },
    [setSettings],
  );

  const {
    stream,
    telemetry,
    analyserNode,
    videoDevices,
    audioDevices,
    selectedVideoId,
    selectedAudioId,
    setSelectedVideoId,
    setSelectedAudioId,
    isLoading: isStreamLoading,
    isPrivacyStopped,
    error: streamError,
    retryStream,
    stopHardwareAccess,
    resumeHardwareAccess,
  } = useMediaStream(settings.framingGuide);

  const {
    isRecording,
    isFinalizing,
    recordingDuration,
    encoderModeLabel,
    supportsDirectToDisk,
    error: recorderError,
    lastResult,
    prepareDiskTarget,
    abortDiskTarget,
    startRecording,
    stopRecording,
    clearResult,
  } = useMp4Recorder(telemetry?.hasAudio ?? true);

  const {
    isPlaying,
    play,
    pause,
    togglePlay,
    resetToTop,
    nudgeOffset,
  } = usePrompterScroll({
    wpm: settings.wpm,
    wordCount,
    viewportRef: prompterViewportRef,
    contentRef: prompterContentRef,
    textBlockRef: prompterTextBlockRef,
    progressBarRef: prompterProgressRef,
  });

  const recorderState: RecorderState = isFinalizing
    ? 'finalizing'
    : isRecording
      ? 'recording'
      : countdownRemaining !== null
        ? 'countdown'
        : 'idle';

  const syncDecodedDimensions = useCallback(() => {
    const videoEl = videoPreviewRef.current;
    if (!videoEl) return;
    if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
      setDecodedSize((prev) => {
        if (prev && prev.width === videoEl.videoWidth && prev.height === videoEl.videoHeight) {
          return prev;
        }
        return { width: videoEl.videoWidth, height: videoEl.videoHeight };
      });
    }
  }, []);

  useEffect(() => {
    const videoEl = videoPreviewRef.current;
    if (!videoEl) return;
    setDecodedSize(null);
    if (stream) {
      videoEl.srcObject = stream;
      void videoEl.play().then(syncDecodedDimensions).catch(() => undefined);
    } else {
      videoEl.srcObject = null;
    }
  }, [stream, syncDecodedDimensions]);

  const sourceDimensions = useMemo(() => {
    if (decodedSize) return decodedSize;
    if (telemetry) return { width: telemetry.width, height: telemetry.height };
    return { width: 16, height: 9 };
  }, [decodedSize, telemetry]);

  const outputCrop = useMemo(
    () => computeOutputCrop(sourceDimensions.width, sourceDimensions.height, settings.framingGuide),
    [sourceDimensions.width, sourceDimensions.height, settings.framingGuide],
  );

  useEffect(() => {
    if (recorderError) {
      setDismissedRecorderError(false);
    }
  }, [recorderError]);

  const scheduleDockFade = useCallback(() => {
    if (dockFadeTimerRef.current !== null) {
      window.clearTimeout(dockFadeTimerRef.current);
      dockFadeTimerRef.current = null;
    }
    setIsDockDimmed(false);
    if (isRecording) {
      dockFadeTimerRef.current = window.setTimeout(() => {
        setIsDockDimmed(true);
      }, 2000);
    }
  }, [isRecording]);

  useEffect(() => {
    if (!isRecording) {
      if (dockFadeTimerRef.current !== null) {
        window.clearTimeout(dockFadeTimerRef.current);
        dockFadeTimerRef.current = null;
      }
      setIsDockDimmed(false);
      return;
    }

    scheduleDockFade();
    const wake = () => scheduleDockFade();

    window.addEventListener('mousemove', wake, { passive: true });
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('keydown', wake, { passive: true });

    return () => {
      window.removeEventListener('mousemove', wake);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
      if (dockFadeTimerRef.current !== null) {
        window.clearTimeout(dockFadeTimerRef.current);
      }
    };
  }, [isRecording, scheduleDockFade]);

  const cancelCountdown = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdownRemaining(null);
    if (pendingDiskTargetRef.current) {
      const target = pendingDiskTargetRef.current;
      pendingDiskTargetRef.current = null;
      void abortDiskTarget(target);
    }
  }, [abortDiskTarget]);

  const beginRecordingNow = useCallback(
    async (activeStream: MediaStream, diskTarget: DiskSaveTarget | null) => {
      const effectiveTelemetry = telemetry
        ? {
            ...telemetry,
            width: sourceDimensions.width,
            height: sourceDimensions.height,
          }
        : null;
      const started = await startRecording(
        activeStream,
        effectiveTelemetry,
        diskTarget,
        settings.framingGuide,
      );
      if (started) {
        play();
      }
    },
    [play, settings.framingGuide, sourceDimensions.height, sourceDimensions.width, startRecording, telemetry],
  );

  const handleRecordAction = useCallback(async () => {
    if (recorderState === 'finalizing') return;

    if (recorderState === 'recording') {
      pause();
      await stopRecording();
      return;
    }

    if (recorderState === 'countdown') {
      cancelCountdown();
      return;
    }

    if (!stream) return;

    setActivePanel(null);

    let diskTarget: DiskSaveTarget | null = null;
    if (settings.directToDisk && supportsDirectToDisk) {
      try {
        diskTarget = await prepareDiskTarget();
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        diskTarget = null;
      }
    }

    if (settings.countdownSeconds === 0) {
      await beginRecordingNow(stream, diskTarget);
      return;
    }

    pendingDiskTargetRef.current = diskTarget;
    let remaining = settings.countdownSeconds;
    setCountdownRemaining(remaining);

    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (countdownTimerRef.current !== null) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdownRemaining(null);
        const target = pendingDiskTargetRef.current;
        pendingDiskTargetRef.current = null;
        void beginRecordingNow(stream, target);
      } else {
        setCountdownRemaining(remaining);
      }
    }, 1000);
  }, [
    beginRecordingNow,
    cancelCountdown,
    pause,
    prepareDiskTarget,
    recorderState,
    settings.countdownSeconds,
    settings.directToDisk,
    stopRecording,
    stream,
    supportsDirectToDisk,
  ]);

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current !== null) {
        window.clearInterval(countdownTimerRef.current);
      }
    };
  }, []);

  const handleUpdateScript = useCallback(
    (id: string, patch: Partial<Pick<ScriptItem, 'title' | 'content'>>) => {
      setScripts((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, ...patch, updatedAt: Date.now() } : s,
        ),
      );
    },
    [setScripts],
  );

  const handleCreateScript = useCallback(() => {
    const newScript: ScriptItem = {
      id: `script-${Date.now()}`,
      title: `Take ${scripts.length + 1}`,
      content: '[CUE: Take a breath & smile]\n\nStart writing your new script here…',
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

  const handleCycleCountdown = useCallback(() => {
    const order: CountdownDuration[] = [0, 3, 5];
    const next = order[(order.indexOf(settings.countdownSeconds) + 1) % order.length];
    updateSettings({ countdownSeconds: next });
  }, [settings.countdownSeconds, updateSettings]);

  const handleDownloadMp4 = useCallback(() => {
    if (!lastResult) return;
    const anchor = document.createElement('a');
    anchor.href = lastResult.url;
    anchor.download = lastResult.fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }, [lastResult]);

  const handleRetake = useCallback(() => {
    clearResult();
    pause();
    resetToTop();
  }, [clearResult, pause, resetToTop]);

  const handleClearAllLocalData = useCallback(() => {
    try {
      window.localStorage.removeItem('teleprompter_scripts_v1');
      window.localStorage.removeItem('teleprompter_active_script_v1');
      window.localStorage.removeItem('teleprompter_settings_v1');
      window.localStorage.removeItem('teleprompter_settings_v2');
      window.localStorage.removeItem('teleprompter_settings_v3');
      window.localStorage.removeItem('teleprompter_onboarding_dismissed_v1');
      window.localStorage.removeItem('teleprompter_terms_accepted_v1');
    } catch {
      // ignore storage errors
    }
    setScripts(DEFAULT_SCRIPTS);
    setActiveScriptId(DEFAULT_SCRIPTS[0].id);
    setSettings(DEFAULT_SETTINGS);
    setOnboardingDismissed(false);
    resetToTop();
  }, [resetToTop, setActiveScriptId, setOnboardingDismissed, setScripts, setSettings]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (e.key === 'Escape') {
        if (recorderState === 'countdown') {
          e.preventDefault();
          cancelCountdown();
          return;
        }
        if (isShortcutsOpen) {
          setIsShortcutsOpen(false);
          return;
        }
        if (isPrivacyOpen) {
          setIsPrivacyOpen(false);
          return;
        }
        if (activePanel) {
          setActivePanel(null);
          return;
        }
        if (lastResult) {
          clearResult();
          return;
        }
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        void handleRecordAction();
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
    activePanel,
    cancelCountdown,
    clearResult,
    handleRecordAction,
    isShortcutsOpen,
    isPrivacyOpen,
    lastResult,
    recorderState,
    resetToTop,
    settings.fontSize,
    settings.mirrorH,
    settings.wpm,
    togglePlay,
    updateSettings,
  ]);

  const stageW = outputCrop.width;
  const stageH = outputCrop.height;

  return (
    <main className="relative flex h-screen w-screen items-center justify-center overflow-hidden bg-[#11100E] text-[#F4F1EA]">
      {/* Exact 1:1 WYSIWYG Live Camera Stage matching outputCrop (width x height) */}
      <div
        className="relative flex items-center justify-center overflow-hidden rounded-lg border border-[#F4F1EA]/10 bg-[#11100E]"
        style={{
          width: `min(100vw, calc(100vh * ${stageW} / ${stageH}))`,
          height: `min(100vh, calc(100vw * ${stageH} / ${stageW}))`,
        }}
      >
        <video
          ref={videoPreviewRef}
          autoPlay
          playsInline
          muted
          onLoadedMetadata={syncDecodedDimensions}
          onResize={syncDecodedDimensions}
          className="h-full w-full object-cover"
          style={{
            transform: settings.previewMirror ? 'scaleX(-1)' : 'none',
          }}
        />

        <FramingGuides mode={settings.framingGuide} />
      </div>

      {/* Camera Permission / Device Error Overlay */}
      {streamError && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#11100E]/92 p-6">
          <div className="max-w-sm rounded-xl border border-[#F4F1EA]/12 bg-[#1A1815] p-6 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#D94426]/15 text-[#D94426]">
              <VideoOff className="h-5 w-5" />
            </div>
            <h2 className="font-display mb-1.5 text-base font-normal text-[#F4F1EA]">
              Camera access needed
            </h2>
            <p className="mb-3 text-xs leading-relaxed text-[#A8A297]">
              {streamError}
            </p>
            <div className="mb-5 inline-flex items-center gap-1.5 rounded-md bg-[#4E9F72]/15 px-3 py-1 text-[11px] font-medium text-[#8FD4AB]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>100% Offline · Zero server uploads</span>
            </div>
            <div>
              <button
                type="button"
                onClick={retryStream}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D94426] px-5 py-2 text-xs font-medium text-[#FAF8F4] transition-colors hover:bg-[#C1381C]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry Camera</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Hardware Kill-Switch Overlay */}
      {isPrivacyStopped && !streamError && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#11100E]/94 p-6">
          <div className="max-w-sm rounded-xl border border-[#F4F1EA]/12 bg-[#1A1815] p-6 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#A6681B]/20 text-[#F2B76B]">
              <VideoOff className="h-5 w-5" />
            </div>
            <h2 className="font-display mb-1.5 text-base font-normal text-[#F4F1EA]">
              Camera &amp; mic paused
            </h2>
            <p className="mb-5 text-xs leading-relaxed text-[#A8A297]">
              Hardware access is stopped (indicator light off). You can keep editing scripts offline and resume anytime.
            </p>
            <button
              type="button"
              onClick={resumeHardwareAccess}
              className="inline-flex items-center gap-2 rounded-lg bg-[#F4F1EA] px-5 py-2 text-xs font-medium text-[#1C1B18] transition-colors hover:bg-white"
            >
              <Video className="h-3.5 w-3.5" />
              <span>Resume Camera &amp; Mic</span>
            </button>
          </div>
        </div>
      )}

      {/* Warm Error Toast */}
      {recorderError && !dismissedRecorderError && (
        <div className="fixed bottom-20 left-4 z-40 flex max-w-sm items-start gap-2.5 rounded-xl border border-[#D94426]/40 bg-[#1A1815]/96 p-3.5 text-xs text-[#F4F1EA] backdrop-blur-md">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D94426]" />
          <p className="flex-1 leading-relaxed text-[#E5E0D5]">{recorderError}</p>
          <button
            type="button"
            onClick={() => setDismissedRecorderError(true)}
            className="rounded p-0.5 text-[#A8A297] hover:text-[#F4F1EA]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Zone 1: Top Flat Utility Bar */}
      <TopStatusPill
        telemetry={telemetry}
        outputDimensions={decodedSize ? { width: stageW, height: stageH } : null}
        analyserNode={analyserNode}
        isStreamLoading={isStreamLoading}
        framingGuide={settings.framingGuide}
        onSetFramingGuide={(mode) => updateSettings({ framingGuide: mode })}
        recorderState={recorderState}
        recordingDuration={recordingDuration}
        directToDiskActive={settings.directToDisk && supportsDirectToDisk}
        encoderModeLabel={encoderModeLabel}
        isPrivacyStopped={isPrivacyStopped}
        ephemeralMode={ephemeralMode}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onBackToHome={onBackToHome}
        onSwitchToPrompterOnly={onSwitchToPrompterOnly}
      />

      {/* Zone 2: Clean Flat Lens-Aligned Prompter Card */}
      <PrompterCard
        scriptContent={activeScript.content}
        onChangeScriptContent={(content) =>
          handleUpdateScript(activeScript.id, { content })
        }
        wordCount={wordCount}
        settings={settings}
        onUpdateSettings={updateSettings}
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        onResetToTop={resetToTop}
        onNudgeOffset={nudgeOffset}
        onOpenScripts={() => setActivePanel('scripts')}
        viewportRef={prompterViewportRef}
        contentRef={prompterContentRef}
        textBlockRef={prompterTextBlockRef}
        progressBarRef={prompterProgressRef}
        recorderState={recorderState}
        countdownRemaining={countdownRemaining}
        countdownTotal={settings.countdownSeconds}
        onCancelCountdown={cancelCountdown}
      />

      {/* Zone 3: Auto-Hiding Flat Control Bar */}
      <BottomDock
        activePanel={activePanel}
        onTogglePanel={setActivePanel}
        recorderState={recorderState}
        onRecordAction={() => {
          void handleRecordAction();
        }}
        countdownSeconds={settings.countdownSeconds}
        onCycleCountdown={handleCycleCountdown}
        isDimmed={isDockDimmed}
        onWakeDock={scheduleDockFade}
        videoDevices={videoDevices}
        audioDevices={audioDevices}
        selectedVideoId={selectedVideoId}
        selectedAudioId={selectedAudioId}
        onSelectVideo={setSelectedVideoId}
        onSelectAudio={setSelectedAudioId}
        telemetry={telemetry}
        supportsDirectToDisk={supportsDirectToDisk}
        settings={settings}
        onUpdateSettings={updateSettings}
        wordCount={wordCount}
        disabledRecord={!stream}
      />

      {/* Slide-over Script Drawer */}
      <ScriptDrawer
        isOpen={activePanel === 'scripts'}
        onClose={() => setActivePanel(null)}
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

      {/* Instant Take Review Modal */}
      <ReviewModal
        result={lastResult}
        onDownload={handleDownloadMp4}
        onRetake={handleRetake}
        onClose={clearResult}
      />

      {/* Keyboard Shortcuts Modal */}
      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
        onResetOnboarding={() => setOnboardingDismissed(false)}
      />

      {/* 100% Offline & Privacy Center Modal */}
      <PrivacyModal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
        isPrivacyStopped={isPrivacyStopped}
        isRecordingOrFinalizing={
          recorderState === 'recording' || recorderState === 'finalizing'
        }
        onStopHardwareAccess={stopHardwareAccess}
        onResumeHardwareAccess={resumeHardwareAccess}
        ephemeralMode={ephemeralMode}
        onToggleEphemeralMode={() => setEphemeralMode((v) => !v)}
        onClearAllLocalData={handleClearAllLocalData}
        supportsDirectToDisk={supportsDirectToDisk}
        directToDisk={settings.directToDisk}
        onToggleDirectToDisk={() =>
          updateSettings({ directToDisk: !settings.directToDisk })
        }
      />

      {/* 3-Step Dismissible Quick Tour */}
      <OnboardingHint
        visible={!onboardingDismissed}
        onDismiss={() => setOnboardingDismissed(true)}
      />
    </main>
  );
};
