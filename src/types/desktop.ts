export interface DesktopWindowState {
  isDesktopApp: boolean;
  platform: string;
  contentProtection: boolean;
  alwaysOnTop: boolean;
  compactMode: boolean;
}

export interface DesktopBridge {
  isDesktopApp?: boolean;
  getState: () => Promise<DesktopWindowState>;
  setContentProtection: (enabled: boolean) => Promise<boolean>;
  setAlwaysOnTop: (enabled: boolean) => Promise<boolean>;
  setCompactMode: (compact: boolean) => Promise<boolean>;
  onStateChange?: (callback: (state: DesktopWindowState) => void) => () => void;
}

declare global {
  interface Window {
    desktopBridge?: DesktopBridge;
  }
}
