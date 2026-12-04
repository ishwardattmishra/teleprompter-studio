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
} from 'lucide-react';
import type {
  CountdownDuration,
  DockPanel,
  MediaDeviceOption,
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
      checked ? 'bg-[#30D158]' : 'bg-[#3A3A3C]'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform duration-150 ${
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

  return (
    <div
      onMouseEnter={onWakeDock}
      onPointerDown={onWakeDock}
      className={`fixed inset-x-0 bottom-4 z-40 flex flex-col items-center justify-end px-4 transition-opacity duration-500 ${
        isDimmed && !activePanel ? 'opacity-15 hover:opacity-100' : 'opacity-100'
      }`}
    >
      {/* Apple Settings-Style Popover: Devices (Cam/Mic) */}
      {activePanel === 'devices' && (
        <div className="mb-3 w-full max-w-sm overflow-hidden rounded-2xl border border-white/10 bg-[#161618]/95 backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
            <span className="text-xs font-semibold text-white">Camera & Audio</span>
            {telemetry && (
              <span className="text-[11px] tabular-nums text-[#98989D]">
                {telemetry.width}×{telemetry.height} · {telemetry.frameRate}fps
              </span>
            )}
          </div>

          <div className="divide-y divide-white/[0.08] text-xs">
            <div className="px-4 py-3">
              <label className="mb-1.5 block text-[11px] font-medium text-[#98989D]">
                Camera
              </label>
              <select
                value={selectedVideoId}
                onChange={(e) => onSelectVideo(e.target.value)}
                disabled={isRecordingOrFinalizing}
                className="w-full rounded-lg border border-white/10 bg-[#242426] px-2.5 py-1.5 text-xs text-white focus:border-[#0A84FF] focus:outline-none disabled:opacity-50"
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
              <label className="mb-1.5 block text-[11px] font-medium text-[#98989D]">
                Microphone
              </label>
              <select
                value={selectedAudioId}
                onChange={(e) => onSelectAudio(e.target.value)}
                disabled={isRecordingOrFinalizing}
                className="w-full rounded-lg border border-white/10 bg-[#242426] px-2.5 py-1.5 text-xs text-white focus:border-[#0A84FF] focus:outline-none disabled:opacity-50"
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
                <div className="font-medium text-white">Mirror Video Preview</div>
                <div className="text-[11px] text-[#98989D]">
                  Selfie preview only · exported MP4 stays unmirrored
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
                <div className="font-medium text-white">Direct-to-Disk MP4</div>
                <div className="text-[11px] text-[#98989D]">
                  {supportsDirectToDisk
                    ? 'Streams 4K straight to file'
                    : 'Unavailable in this browser'}
                </div>
              </div>
              <FlatSwitch
                checked={settings.directToDisk && supportsDirectToDisk}
                disabled={!supportsDirectToDisk || isRecordingOrFinalizing}
                onChange={() => onUpdateSettings({ directToDisk: !settings.directToDisk })}
                label="Direct to disk streaming"
              />
            </div>
          </div>
        </div>
      )}

      {/* Apple Settings-Style Popover: Prompter Style */}
      {activePanel === 'style' && (
        <div className="mb-3 w-full max-w-sm overflow-hidden rounded-2xl border border-white/10 bg-[#161618]/95 backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
            <span className="text-xs font-semibold text-white">Prompter Appearance</span>
            <span className="text-[11px] font-medium tabular-nums text-[#FF9F0A]">
              {settings.wpm} WPM · {formatReadingEstimate(estSec)}
            </span>
          </div>

          <div className="divide-y divide-white/[0.08] text-xs">
            <div className="space-y-3 px-4 py-3">
              <div>
                <div className="mb-1.5 flex justify-between text-[11px]">
                  <span className="text-[#98989D]">Reading Speed</span>
                  <span className="tabular-nums text-white">{settings.wpm} WPM</span>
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

              <div>
                <div className="mb-1.5 flex justify-between text-[11px]">
                  <span className="text-[#98989D]">Background Opacity</span>
                  <span className="tabular-nums text-white">{settings.opacity}%</span>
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1.5 flex justify-between text-[11px]">
                    <span className="text-[#98989D]">Font Size</span>
                    <span className="tabular-nums text-white">{settings.fontSize}px</span>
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
                    <span className="text-[#98989D]">Line Spacing</span>
                    <span className="tabular-nums text-white">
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
            </div>

            <div className="grid grid-cols-2 gap-2 px-4 py-3">
              <button
                type="button"
                onClick={() => onUpdateSettings({ previewMirror: !settings.previewMirror })}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-medium transition-colors ${
                  settings.previewMirror
                    ? 'bg-[#0A84FF] text-white'
                    : 'bg-[#242426] text-[#E5E5EA] hover:bg-[#2C2C2E]'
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
                    ? 'bg-[#0A84FF] text-white'
                    : 'bg-[#242426] text-[#E5E5EA] hover:bg-[#2C2C2E]'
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
                    ? 'bg-[#0A84FF] text-white'
                    : 'bg-[#242426] text-[#E5E5EA] hover:bg-[#2C2C2E]'
                }`}
                title="Flip prompter text vertically for inverted rig"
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
                className="flex items-center justify-center gap-1.5 rounded-lg bg-[#242426] py-2 text-[11px] font-medium text-[#E5E5EA] transition-colors hover:bg-[#2C2C2E]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Reset Box</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Apple Flat Control Bar with Iconic Camera Shutter */}
      <nav
        aria-label="Studio controls"
        className="flex items-center gap-1 rounded-full border border-white/10 bg-[#161618]/92 px-2 py-1.5 backdrop-blur-xl sm:gap-2"
      >
        <button
          type="button"
          onClick={() => onTogglePanel(activePanel === 'scripts' ? null : 'scripts')}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
            activePanel === 'scripts'
              ? 'bg-[#3A3A3C] text-white'
              : 'text-[#E5E5EA] hover:bg-white/10'
          }`}
        >
          <FileText className="h-4 w-4" />
          <span className="hidden sm:inline">Scripts</span>
        </button>

        <button
          type="button"
          onClick={() => onTogglePanel(activePanel === 'devices' ? null : 'devices')}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
            activePanel === 'devices'
              ? 'bg-[#3A3A3C] text-white'
              : 'text-[#E5E5EA] hover:bg-white/10'
          }`}
        >
          <Video className="h-4 w-4" />
          <span className="hidden sm:inline">Devices</span>
        </button>

        {/* Central Apple Camera Shutter Button */}
        <button
          type="button"
          onClick={onRecordAction}
          disabled={disabledRecord || recorderState === 'finalizing'}
          title={
            recorderState === 'recording'
              ? 'Stop recording (R)'
              : recorderState === 'countdown'
                ? 'Cancel countdown'
                : 'Record MP4 (R)'
          }
          aria-label={
            recorderState === 'recording'
              ? 'Stop recording'
              : recorderState === 'countdown'
                ? 'Cancel countdown'
                : 'Start recording'
          }
          className="mx-1.5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {recorderState === 'finalizing' ? (
            <Loader2 className="h-4 w-4 animate-spin text-white" />
          ) : recorderState === 'recording' ? (
            <span className="h-4 w-4 rounded-[4px] bg-[#FF3B30] transition-all duration-150" />
          ) : recorderState === 'countdown' ? (
            <span className="h-3.5 w-3.5 rounded-[3px] bg-[#FF9F0A]" />
          ) : (
            <span className="h-7 w-7 rounded-full bg-[#FF3B30] transition-all duration-150" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onTogglePanel(activePanel === 'style' ? null : 'style')}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
            activePanel === 'style'
              ? 'bg-[#3A3A3C] text-white'
              : 'text-[#E5E5EA] hover:bg-white/10'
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
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium tabular-nums text-[#E5E5EA] transition-colors hover:bg-white/10 disabled:opacity-40"
        >
          <Timer className="h-4 w-4 text-[#98989D]" />
          <span>{countdownSeconds === 0 ? 'Off' : `${countdownSeconds}s`}</span>
        </button>
      </nav>
    </div>
  );
};
