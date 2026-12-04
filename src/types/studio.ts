export type FramingGuideMode = 'off' | '16:9' | '9:16';

export type PreviewFitMode = 'contain' | 'cover';

export type PrompterFontFamily = 'sans' | 'serif' | 'mono';

export type PrompterTextAlign = 'left' | 'center';

export type PrompterMarginSize = 'compact' | 'balanced' | 'wide';

export type CountdownDuration = 0 | 3 | 5;

export type ResolutionTier = '4K' | '1440p' | '1080p' | '720p' | 'SD';

export type RecorderState = 'idle' | 'countdown' | 'recording' | 'finalizing';

export interface StreamTelemetry {
  width: number;
  height: number;
  frameRate: number;
  tier: ResolutionTier;
  badgeText: string;
  deviceLabel: string;
  hasAudio: boolean;
}

export interface MediaDeviceOption {
  deviceId: string;
  label: string;
  kind: MediaDeviceKind;
}

export interface ScriptItem {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface PrompterSettings {
  wpm: number;
  fontSize: number;
  lineHeight: number;
  fontFamily?: PrompterFontFamily;
  textAlign?: PrompterTextAlign;
  marginX?: PrompterMarginSize;
  opacity: number; // 0 to 90
  mirrorH: boolean;
  mirrorV: boolean;
  previewMirror: boolean;
  previewFit: PreviewFitMode;
  framingGuide: FramingGuideMode;
  countdownSeconds: CountdownDuration;
  directToDisk: boolean;
  cardX: number | null; // null => centered near top edge
  cardY: number;
  cardWidth: number;
  cardHeight: number;
}

export interface RecordingResult {
  url: string;
  blob: Blob | null;
  fileName: string;
  sizeBytes: number;
  durationSeconds: number;
  width: number;
  height: number;
  frameRate: number;
  codecLabel: string;
  savedToDisk: boolean;
}

export type DockPanel = 'scripts' | 'devices' | 'style' | null;
