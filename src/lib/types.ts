export type TabName = 'dashboard' | 'appearance' | 'hotkeys' | 'doctor' | 'diagnostics';
export type Lang = 'zh' | 'en';
export type ThemeMode = 'dark' | 'light';
export type CursorMode = 'magnify' | 'replace';
export type PerspectiveMode = 'local' | 'remote';
export type TopologyPresetId = 'dual-right' | 'single' | 'dual-left-neg' | 'triple-virtual';

export type HotkeyField =
  | 'hotkeyToggle'
  | 'hotkeyExit'
  | 'hotkeyMouse'
  | 'hotkeyKeyboard'
  | 'hotkeyCursor';

export interface MonitorItem {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  scaleFactor: number;
  isPrimary: boolean;
}

export interface BgPreset {
  id: string;
  nameZh: string;
  nameEn: string;
  dot: string;
  hue: number;
  surfaces?: [string, string, string, string];
}

export interface BuiltinWallPreset {
  id: string;
  nameZh: string;
  nameEn: string;
  c1: string;
  c2: string;
  c3: string;
  hue: number;
}

export interface LocalWallHistoryItem {
  path: string;
  name: string;
  thumb: string;
  hue: number;
  lastCheckedAt: number;
}

export interface DoctorState {
  inProgramFiles: boolean;
  signatureValid: boolean;
  signatureMessage: string;
  windowsBuildOk: boolean;
  exePath: string;
  checkedAt: string;
}

export interface HotkeyState {
  hotkeyToggle: string;
  hotkeyExit: string;
  hotkeyMouse: string;
  hotkeyKeyboard: string;
  hotkeyCursor: string;
}

export interface LogEntry {
  id: number;
  time: string;
  level: 'info' | 'warn' | 'action';
  message: string;
}
