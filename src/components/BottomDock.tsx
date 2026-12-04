import React from 'react';
import {
  FileText,
  SlidersHorizontal,
  Video,
  Timer,
  FlipHorizontal2,
  FlipVertical2,
  RefreshCw,
  Loader2,
  AlignLeft,
  AlignCenter,
} from 'lucide-react';
import type {
  CountdownDuration,
  DockPanel,
  MediaDeviceOption,
  PrompterFontFamily,
  PrompterMarginSize,
  PrompterSettings,
  RecorderState,
  StreamTelemetry,
} from '../types/studio';
import { estimateReadingSeconds, formatReadingEstimate } from '../utils/scriptParser';

interface BottomDockProps {
  activePanel: DockPanel;
  onTogglePanel: (panel: DockPanel) => void;
  recorderState: RecorderState;
  onRecordAction: () => void;
  countdownSeconds: CountdownDuration;
  onCycleCountdown: () => void;
  isDimmed: boolean;
  onWakeDock: () => void;
  videoDevices: MediaDeviceOption[];
  audioDevices: MediaDeviceOption[];
  selectedVideoId: string;
  selectedAudioId: string;
  onSelectVideo: (id: string) => void;
  onSelectAudio: (id: string) => void;
  telemetry: StreamTelemetry | null;
  supportsDirectToDisk: boolean;
  settings: PrompterSettings;
  onUpdateSettings: (patch: Partial<PrompterSettings>) => void;
  wordCount: number;
  disabledRecord: boolean;
}

const FlatSwitch: React.FC<{
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  label: string;
}> = ({ checked, disabled, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={onChange}
    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${
      checked ? 'bg-[#D94426]' : 'bg-[#3A3731]'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 rounded-full bg-[#F4F1EA] transition-transform duration-150 ${
        checked ? 'translate-x-4.5' : 'translate-x-0.5'
      }`}
    />
  </button>
);

export const BottomDock: React.FC<BottomDockProps> = ({
  activePanel,
  onTogglePanel,
  recorderState,
  onRecordAction,
  countdownSeconds,
  onCycleCountdown,
  isDimmed,
  onWakeDock,
  videoDevices,
  audioDevices,
  selectedVideoId,
  selectedAudioId,
  onSelectVideo,
  onSelectAudio,
  telemetry,
  supportsDirectToDisk,
  settings,
  onUpdateSettings,
  wordCount,
  disabledRecord,
}) => {
  const estSec = estimateReadingSeconds(wordCount, settings.wpm);
  const isRecordingOrFinalizing =
    recorderState === 'recording' || recorderState === 'finalizing';

  const activeFont = settings.fontFamily ?? 'sans';
  const activeAlign = settings.textAlign ?? 'center';
  const activeMargin = settings.marginX ?? 'balanced';

  return (
    <div
      onMouseEnter={onWakeDock}
      onPointerDown={onWakeDock}
      className={`fixed inset-x-0 bottom-4 z-40 flex flex-col items-center justify-end px-4 transition-opacity duration-500 ${
        isDimmed && !activePanel ? 'opacity-15 hover:opacity-100' : 'opacity-100'
      }`}
    >
      {/* Popover: Camera & Audio Devices */}
      {activePanel === 'devices' && (
        <div className="mb-3 w-full max-w-sm overflow-hidden rounded-xl border border-[#F4F1EA]/12 bg-[#1A1815]/96 backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 px-4 py-3">
            <span className="text-xs font-semibold text-[#F4F1EA]">Camera &amp; Microphone</span>
            {telemetry && (
              <span className="text-[11px] tabular-nums text-[#A8A297]">
                {telemetry.width}×{telemetry.height} · {telemetry.frameRate}fps
              </span>
            )}
          </div>

          <div className="divide-y divide-[#F4F1EA]/10 text-xs">
            <div className="px-4 py-3">
              <label className="mb-1.5 block text-[11px] font-medium text-[#A8A297]">
                Camera Input
              </label>
              <select
                value={selectedVideoId}
                onChange={(e) => onSelectVideo(e.target.value)}
                disabled={isRecordingOrFinalizing}
                className="w-full rounded-lg border border-[#F4F1EA]/12 bg-[#262420] px-2.5 py-1.5 text-xs text-[#F4F1EA] focus:border-[#D94426] focus:outline-none disabled:opacity-50"
              >
                {videoDevices.length === 0 && <option value="">Default Camera</option>}
                {videoDevices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="px-4 py-3">
              <label className="mb-1.5 block text-[11px] font-medium text-[#A8A297]">
                Microphone Input
              </label>
              <select
                value={selectedAudioId}
                onChange={(e) => onSelectAudio(e.target.value)}
                disabled={isRecordingOrFinalizing}
                className="w-full rounded-lg border border-[#F4F1EA]/12 bg-[#262420] px-2.5 py-1.5 text-xs text-[#F4F1EA] focus:border-[#D94426] focus:outline-none disabled:opacity-50"
              >
                {audioDevices.length === 0 && <option value="">Default Microphone</option>}
                {audioDevices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label}
                  </option>
                ))}
                <option value="none">No Audio (Video Only)</option>
              </select>
            </div>

            <div className="flex items-center justify-between px-4 py-2.5">
              <div>
                <div className="font-medium text-[#F4F1EA]">Mirror Video Preview</div>
                <div className="text-[11px] text-[#A8A297]">
                  Selfie preview only · Exported MP4 stays unmirrored
                </div>
              </div>
              <FlatSwitch
                checked={settings.previewMirror}
                onChange={() => onUpdateSettings({ previewMirror: !settings.previewMirror })}
                label="Mirror video preview"
              />
            </div>

            <div className="flex items-center justify-between px-4 py-2.5">
              <div>
                <div className="font-medium text-[#F4F1EA]">Stream Straight to Disk</div>
                <div className="text-[11px] text-[#A8A297]">
                  {supportsDirectToDisk
                    ? 'Recommended for long 4K recordings'
                    : 'Not available in this browser'}
                </div>
              </div>
              <FlatSwitch
                checked={settings.directToDisk && supportsDirectToDisk}
                disabled={!supportsDirectToDisk || isRecordingOrFinalizing}
                onChange={() => onUpdateSettings({ directToDisk: !settings.directToDisk })}
                label="Stream straight to disk"
              />
            </div>
          </div>
        </div>
      )}

      {/* Popover: Prompter Reading & Typography Settings */}
      {activePanel === 'style' && (
        <div className="mb-3 w-full max-w-md overflow-hidden rounded-xl border border-[#F4F1EA]/12 bg-[#1A1815]/96 backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 px-4 py-3">
            <span className="text-xs font-semibold text-[#F4F1EA]">Prompter Reading Style</span>
            <span className="text-[11px] font-medium tabular-nums text-[#F2B76B]">
              {settings.wpm} WPM · {formatReadingEstimate(estSec)}
            </span>
          </div>

          <div className="divide-y divide-[#F4F1EA]/10 text-xs">
            {/* Speed & Opacity */}
            <div className="space-y-3 px-4 py-3">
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
                  onChange={(e) => onUpdateSettings({ wpm: Number(e.target.value) })}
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
                    onChange={(e) => onUpdateSettings({ fontSize: Number(e.target.value) })}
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
                    onChange={(e) => onUpdateSettings({ lineHeight: Number(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-[11px]">
                  <span className="text-[#A8A297]">Card Backdrop Opacity</span>
                  <span className="tabular-nums text-[#F4F1EA]">{settings.opacity}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={settings.opacity}
                  onChange={(e) => onUpdateSettings({ opacity: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </div>
            </div>

            {/* Typeface, Alignment, Margins */}
            <div className="space-y-2.5 px-4 py-3">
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
                      onClick={() => onUpdateSettings({ fontFamily: opt.id })}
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
                      onClick={() => onUpdateSettings({ textAlign: 'left' })}
                      className={`rounded p-1 transition-colors ${
                        activeAlign === 'left'
                          ? 'bg-[#F4F1EA] text-[#1C1B18]'
                          : 'text-[#A8A297] hover:text-[#F4F1EA]'
                      }`}
                      title="Left align text"
                    >
                      <AlignLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ textAlign: 'center' })}
                      className={`rounded p-1 transition-colors ${
                        activeAlign === 'center'
                          ? 'bg-[#F4F1EA] text-[#1C1B18]'
                          : 'text-[#A8A297] hover:text-[#F4F1EA]'
                      }`}
                      title="Center align text"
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
                        onClick={() => onUpdateSettings({ marginX: m.id })}
                        className={`rounded px-2 py-1 font-medium transition-colors ${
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

            {/* Mirror & Beamsplitter Controls */}
            <div className="grid grid-cols-2 gap-2 px-4 py-3">
              <button
                type="button"
                onClick={() => onUpdateSettings({ previewMirror: !settings.previewMirror })}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-medium transition-colors ${
                  settings.previewMirror
                    ? 'bg-[#D94426] text-[#FAF8F4]'
                    : 'bg-[#262420] text-[#E5E0D5] hover:bg-[#322F2A]'
                }`}
                title="Mirror live camera preview (exported MP4 stays unmirrored)"
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" />
                <span>Mirror Video</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ mirrorH: !settings.mirrorH })}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-medium transition-colors ${
                  settings.mirrorH
                    ? 'bg-[#D94426] text-[#FAF8F4]'
                    : 'bg-[#262420] text-[#E5E0D5] hover:bg-[#322F2A]'
                }`}
                title="Flip prompter text horizontally for beamsplitter glass (M)"
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" />
                <span>Flip Text H</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ mirrorV: !settings.mirrorV })}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-medium transition-colors ${
                  settings.mirrorV
                    ? 'bg-[#D94426] text-[#FAF8F4]'
                    : 'bg-[#262420] text-[#E5E0D5] hover:bg-[#322F2A]'
                }`}
                title="Flip prompter text vertically"
              >
                <FlipVertical2 className="h-3.5 w-3.5" />
                <span>Flip Text V</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    cardX: null,
                    cardY: 64,
                    cardWidth: 680,
                    cardHeight: 300,
                  })
                }
                className="flex items-center justify-center gap-1.5 rounded-lg bg-[#262420] py-2 text-[11px] font-medium text-[#E5E0D5] transition-colors hover:bg-[#322F2A]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Reset Box</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tactile Darkroom Studio Deck */}
      <nav
        aria-label="Studio controls"
        className="flex items-center gap-1 rounded-2xl border border-[#F4F1EA]/12 bg-[#1A1815]/94 px-2 py-1.5 backdrop-blur-md sm:gap-2"
      >
        <button
          type="button"
          onClick={() => onTogglePanel(activePanel === 'scripts' ? null : 'scripts')}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
            activePanel === 'scripts'
              ? 'bg-[#F4F1EA] text-[#1C1B18]'
              : 'text-[#E5E0D5] hover:bg-[#F4F1EA]/10'
          }`}
        >
          <FileText className="h-4 w-4" />
          <span className="hidden sm:inline">Scripts</span>
        </button>

        <button
          type="button"
          onClick={() => onTogglePanel(activePanel === 'devices' ? null : 'devices')}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
            activePanel === 'devices'
              ? 'bg-[#F4F1EA] text-[#1C1B18]'
              : 'text-[#E5E0D5] hover:bg-[#F4F1EA]/10'
          }`}
        >
          <Video className="h-4 w-4" />
          <span className="hidden sm:inline">Devices</span>
        </button>

        {/* Tactile Vermilion Record Shutter */}
        <button
          type="button"
          onClick={onRecordAction}
          disabled={disabledRecord || recorderState === 'finalizing'}
          title={
            recorderState === 'recording'
              ? 'Stop recording (R)'
              : recorderState === 'countdown'
                ? 'Cancel countdown'
                : 'Start recording (R)'
          }
          aria-label={
            recorderState === 'recording'
              ? 'Stop recording'
              : recorderState === 'countdown'
                ? 'Cancel countdown'
                : 'Start recording'
          }
          className="mx-1.5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#F4F1EA] transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {recorderState === 'finalizing' ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#F4F1EA]" />
          ) : recorderState === 'recording' ? (
            <span className="h-4 w-4 rounded-[4px] bg-[#D94426] transition-all duration-150" />
          ) : recorderState === 'countdown' ? (
            <span className="h-3.5 w-3.5 rounded-[3px] bg-[#F2B76B]" />
          ) : (
            <span className="h-7 w-7 rounded-full bg-[#D94426] transition-all duration-150" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onTogglePanel(activePanel === 'style' ? null : 'style')}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
            activePanel === 'style'
              ? 'bg-[#F4F1EA] text-[#1C1B18]'
              : 'text-[#E5E0D5] hover:bg-[#F4F1EA]/10'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span className="hidden sm:inline">Style</span>
        </button>

        <button
          type="button"
          onClick={onCycleCountdown}
          disabled={isRecordingOrFinalizing}
          title="Countdown timer (Off / 3s / 5s)"
          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium tabular-nums text-[#E5E0D5] transition-colors hover:bg-[#F4F1EA]/10 disabled:opacity-40"
        >
          <Timer className="h-4 w-4 text-[#A8A297]" />
          <span>{countdownSeconds === 0 ? 'Off' : `${countdownSeconds}s`}</span>
        </button>
      </nav>
    </div>
  );
};
