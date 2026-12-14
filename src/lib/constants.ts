import type {
  BgPreset,
  BuiltinWallPreset,
  HotkeyField,
  HotkeyState,
  MonitorItem,
  TopologyPresetId,
} from './types';

export const DEFAULT_HOTKEYS: HotkeyState = {
  hotkeyToggle: 'Ctrl+Alt+F9',
  hotkeyExit: 'Ctrl+Alt+F12',
  hotkeyMouse: 'Ctrl+Alt+F11',
  hotkeyKeyboard: 'Ctrl+Alt+F10',
  hotkeyCursor: 'Ctrl+Alt+F8',
};

export const BG_PRESETS: BgPreset[] = [
  { id: 'auto', nameZh: '随壁纸自动', nameEn: 'Auto from Wallpaper', dot: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', hue: 222 },
  { id: 'oled', nameZh: 'OLED 曜石黑', nameEn: 'OLED Obsidian', dot: '#09090b', hue: 222, surfaces: ['#000000', '#09090b', '#121216', '#1a1a21'] },
  { id: 'nord', nameZh: 'Nord 极地蓝', nameEn: 'Nord Polar', dot: '#88c0d0', hue: 215, surfaces: ['#1c2028', '#242933', '#2e3440', '#38404e'] },
  { id: 'aurora', nameZh: '极光蓝紫', nameEn: 'Aurora Indigo', dot: '#6366f1', hue: 228, surfaces: ['#0c1120', '#12182b', '#192238', '#222d48'] },
  { id: 'forest', nameZh: '森系深翠', nameEn: 'Deep Forest', dot: '#10b981', hue: 158, surfaces: ['#09100e', '#0e1714', '#15221d', '#1d2e27'] },
  { id: 'sunset', nameZh: '落日琥珀', nameEn: 'Sunset Amber', dot: '#f97316', hue: 22, surfaces: ['#160d0b', '#1f1310', '#291a16', '#36231e'] },
  { id: 'sakura', nameZh: 'V+ 樱花暗夜', nameEn: 'Sakura Night', dot: '#f472b6', hue: 330, surfaces: ['#120c14', '#18101b', '#211726', '#2b1f31'] },
  { id: 'foundation', nameZh: 'Foundation 蓝', nameEn: 'Foundation Blue', dot: '#3b82f6', hue: 220, surfaces: ['#080b14', '#0e1424', '#162036', '#1e2b45'] },
  { id: 'mocha', nameZh: 'Catppuccin Mocha', nameEn: 'Catppuccin Mocha', dot: '#cba6f7', hue: 245, surfaces: ['#11111b', '#181825', '#1e1e2e', '#28283d'] },
  { id: 'rosepine', nameZh: 'Rosé Pine', nameEn: 'Rosé Pine', dot: '#eb6f92', hue: 252, surfaces: ['#14121d', '#191724', '#211f30', '#2b283d'] },
];

export const BUILTIN_WALLS: BuiltinWallPreset[] = [
  { id: 'aurora', nameZh: '极光蓝紫', nameEn: 'Aurora Indigo', c1: '#0f172a', c2: '#3b82f6', c3: '#8b5cf6', hue: 228 },
  { id: 'nord', nameZh: 'Nord 极地蓝', nameEn: 'Nord Polar', c1: '#1c2028', c2: '#2e3440', c3: '#5e81ac', hue: 215 },
  { id: 'forest', nameZh: '森系深翠', nameEn: 'Deep Forest', c1: '#051f16', c2: '#0f766e', c3: '#10b981', hue: 158 },
  { id: 'sunset', nameZh: '落日琥珀', nameEn: 'Sunset Amber', c1: '#27100c', c2: '#ea580c', c3: '#db2777', hue: 22 },
  { id: 'sakura', nameZh: 'V+ 樱花暗夜', nameEn: 'Sakura Night', c1: '#120c14', c2: '#3b1d45', c3: '#ec4899', hue: 330 },
  { id: 'foundation', nameZh: 'Foundation 蓝', nameEn: 'Foundation Blue', c1: '#080b14', c2: '#172554', c3: '#3b82f6', hue: 220 },
  { id: 'mocha', nameZh: 'Catppuccin Mocha', nameEn: 'Catppuccin Mocha', c1: '#11111b', c2: '#1e1e2e', c3: '#89b4fa', hue: 245 },
  { id: 'rosepine', nameZh: 'Rosé Pine', nameEn: 'Rosé Pine', c1: '#14121d', c2: '#26233a', c3: '#eb6f92', hue: 252 },
];

export const HOTKEY_ITEMS: Array<{
  key: HotkeyField;
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
}> = [
  {
    key: 'hotkeyToggle',
    titleZh: '全局启动 / 关闭隐私屏',
    titleEn: 'Global Toggle Overlay',
    descZh: '由控制面板常驻监听，随时一键开启或退出',
    descEn: 'Managed by the panel hotkey thread for instant toggling',
  },
  {
    key: 'hotkeyExit',
    titleZh: '退出隐私屏（核心独立热键）',
    titleEn: 'Exit Overlay (Core Failsafe)',
    descZh: '即使未开控制面板也可直接退出遮罩',
    descEn: 'Closes the overlay directly even if the panel is closed',
  },
  {
    key: 'hotkeyMouse',
    titleZh: '切换本地鼠标阻断',
    titleEn: 'Toggle Local Mouse Block',
    descZh: '运行中临时放行或锁定物理鼠标',
    descEn: 'Temporarily allow or block physical mouse events',
  },
  {
    key: 'hotkeyKeyboard',
    titleZh: '切换本地键盘阻断',
    titleEn: 'Toggle Local Keyboard Block',
    descZh: '运行中临时放行或锁定物理键盘',
    descEn: 'Temporarily allow or block physical keyboard events',
  },
  {
    key: 'hotkeyCursor',
    titleZh: '切换本地光标隐藏',
    titleEn: 'Toggle Local Cursor Hide',
    descZh: '运行中临时显示或隐藏物理光标',
    descEn: 'Temporarily show or hide the physical cursor',
  },
];

export const TOPOLOGY_PRESETS: Record<
  TopologyPresetId,
  { labelZh: string; labelEn: string; monitors: MonitorItem[] }
> = {
  'single': {
    labelZh: '单屏 2K',
    labelEn: 'Single 2K',
    monitors: [
      { id: 'd1', name: 'DISPLAY 1', x: 0, y: 0, width: 2560, height: 1440, scaleFactor: 1.25, isPrimary: true },
    ],
  },
  'dual-right': {
    labelZh: '双屏（右扩展）',
    labelEn: 'Dual (Right)',
    monitors: [
      { id: 'd1', name: 'DISPLAY 1', x: 0, y: 0, width: 2560, height: 1440, scaleFactor: 1.25, isPrimary: true },
      { id: 'd2', name: 'DISPLAY 2', x: 2560, y: 180, width: 1920, height: 1080, scaleFactor: 1, isPrimary: false },
    ],
  },
  'dual-left-neg': {
    labelZh: '双屏（左负坐标）',
    labelEn: 'Dual (Left -X)',
    monitors: [
      { id: 'd2', name: 'DISPLAY 2', x: -1920, y: 180, width: 1920, height: 1080, scaleFactor: 1.5, isPrimary: false },
      { id: 'd1', name: 'DISPLAY 1', x: 0, y: 0, width: 2560, height: 1440, scaleFactor: 1.25, isPrimary: true },
    ],
  },
  'triple-virtual': {
    labelZh: '三屏（含虚拟屏）',
    labelEn: 'Triple (+Virtual)',
    monitors: [
      { id: 'd2', name: 'DISPLAY 2', x: -1920, y: 180, width: 1920, height: 1080, scaleFactor: 1, isPrimary: false },
      { id: 'd1', name: 'DISPLAY 1', x: 0, y: 0, width: 2560, height: 1440, scaleFactor: 1.25, isPrimary: true },
      { id: 'v1', name: 'ParsecVDisplay', x: 2560, y: 0, width: 1920, height: 1080, scaleFactor: 1, isPrimary: false },
    ],
  },
};

export const INITIAL_LOGS = [
  'Started with manifest UIAccess=1, testMode=0',
  'Overlay window band = 2 (1=DESKTOP, 2=UIACCESS)',
  'DwmSetWindowAttribute(DWMWA_EXCLUDED_FROM_PEEK) ok',
  'WTSRegisterSessionNotification enabled for remote reconnect recovery',
  'Persistent named pipe listening at \\\\.\\pipe\\PrivacyHelperIPC',
  'Doctor checks switched to native WinVerifyTrust + RtlGetVersion (< 2ms)',
];
