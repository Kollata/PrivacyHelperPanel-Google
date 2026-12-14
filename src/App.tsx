import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  AppWindow,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Image as ImageIcon,
  Keyboard,
  LayoutDashboard,
  Moon,
  MousePointerClick,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  RotateCcw,
  Shield,
  ShieldCheck,
  Square,
  Sun,
  Terminal,
  Timer,
  Trash2,
  Upload,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { MonitorPreview } from './components/MonitorPreview';
import { ToggleSwitch } from './components/ToggleSwitch';
import { TrayPopup } from './components/TrayPopup';
import {
  BG_PRESETS,
  BUILTIN_WALLS,
  DEFAULT_HOTKEYS,
  HOTKEY_ITEMS,
  INITIAL_LOGS,
  TOPOLOGY_PRESETS,
} from './lib/constants';
import {
  applySurfacePreset,
  buildBuiltinWallThumbs,
  codeToKeyLabel,
  createCoverThumb,
  extractHueFromImage,
  formatClock,
  loadWallHistory,
  persistWallHistory,
  MAX_WALL_HISTORY,
} from './lib/themeEngine';
import type {
  CursorMode,
  DoctorState,
  HotkeyField,
  HotkeyState,
  Lang,
  LocalWallHistoryItem,
  LogEntry,
  PerspectiveMode,
  TabName,
  ThemeMode,
  TopologyPresetId,
} from './lib/types';

export function App() {
  const [lang, setLang] = useState<Lang>('zh');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('ph_theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [bgPresetId, setBgPresetId] = useState<string>(
    () => localStorage.getItem('ph_bg_preset') || 'auto'
  );
  const [activeTab, setActiveTab] = useState<TabName>('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [trayOpen, setTrayOpen] = useState(false);

  // Core privacy overlay simulation state
  const [running, setRunning] = useState(false);
  const [testMode, setTestMode] = useState(false);
  const [remainingSec, setRemainingSec] = useState(0);
  const [blockMouse, setBlockMouse] = useState(true);
  const [blockKeyboard, setBlockKeyboard] = useState(true);
  const [hideCursor, setHideCursor] = useState(true);
  const [cursorMode, setCursorMode] = useState<CursorMode>('magnify');

  // Wallpaper & dynamic color state
  const builtinThumbs = useMemo(() => buildBuiltinWallThumbs(), []);
  const [imagePath, setImagePath] = useState('');
  const [overlayPreviewSrc, setOverlayPreviewSrc] = useState('');
  const [currentHue, setCurrentHue] = useState(222);
  const [imageHue, setImageHue] = useState<number | undefined>(undefined);
  const [wallHistory, setWallHistory] = useState<LocalWallHistoryItem[]>(() => loadWallHistory());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Multi-monitor preview
  const [topologyId, setTopologyId] = useState<TopologyPresetId>('dual-right');
  const [perspective, setPerspective] = useState<PerspectiveMode>('local');

  // Hotkeys
  const [hotkeys, setHotkeys] = useState<HotkeyState>({ ...DEFAULT_HOTKEYS });
  const [recordingKey, setRecordingKey] = useState<HotkeyField | null>(null);

  // Environment doctor state (defaults to ready; user can test uninstalled banner state)
  const [doctor, setDoctor] = useState<DoctorState>({
    inProgramFiles: true,
    signatureValid: true,
    signatureMessage: 'Valid (CN=PrivacyHelper Local)',
    windowsBuildOk: true,
    exePath: 'C:\\Program Files\\PrivacyHelper\\PrivacyHelper.exe',
    checkedAt: formatClock(),
  });

  // Logs & diagnostics
  const logIdRef = useRef(INITIAL_LOGS.length + 1);
  const [logs, setLogs] = useState<LogEntry[]>(() =>
    INITIAL_LOGS.map((msg, idx) => ({
      id: idx + 1,
      time: formatClock(new Date(Date.now() - (INITIAL_LOGS.length - idx) * 18000)),
      level: 'info',
      message: msg,
    }))
  );
  const [diagMode, setDiagMode] = useState<'none' | 'mousetest' | 'keyboardtest'>('none');
  const [diagSec, setDiagSec] = useState(0);
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  // Toast
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToastMsg(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg('');
      toastTimerRef.current = null;
    }, 3000);
  }, []);

  const appendLog = useCallback((message: string, level: LogEntry['level'] = 'info') => {
    const id = logIdRef.current++;
    setLogs((prev) => [...prev.slice(-119), { id, time: formatClock(), level, message }]);
  }, []);

  // Auto scroll logs on new entry when viewing diagnostics
  useEffect(() => {
    if (activeTab === 'diagnostics' && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, activeTab]);

  // Apply theme class & surface variables
  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'dark') html.classList.add('dark');
    else html.classList.remove('dark');
    localStorage.setItem('ph_theme', theme);
    applySurfacePreset(bgPresetId, theme, imageHue);

    const preset = BG_PRESETS.find((p) => p.id === bgPresetId);
    if (bgPresetId === 'auto' && typeof imageHue === 'number') {
      setCurrentHue(imageHue);
    } else if (preset) {
      setCurrentHue(preset.hue);
    }
  }, [theme, bgPresetId, imageHue]);

  // 10s test countdown timer
  useEffect(() => {
    if (!running || !testMode) return;
    if (remainingSec <= 0) {
      setRunning(false);
      setTestMode(false);
      appendLog('Test mode: 10s elapsed, auto closing.', 'info');
      showToast(lang === 'zh' ? '10 秒安全测试结束，已自动退出' : '10s safety test completed');
      return;
    }
    const id = window.setTimeout(() => setRemainingSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [running, testMode, remainingSec, appendLog, showToast, lang]);

  // Diagnostic countdown timer
  useEffect(() => {
    if (diagMode === 'none') return;
    if (diagSec <= 0) {
      appendLog(`=== ${diagMode === 'mousetest' ? 'Mouse' : 'Keyboard'} diagnostic mode ended ===`, 'info');
      setDiagMode('none');
      return;
    }
    const id = window.setTimeout(() => {
      setDiagSec((s) => Math.max(0, s - 1));
      if (diagMode === 'mousetest' && diagSec % 3 === 0) {
        appendLog(
          `mouse evt=WM_MOUSEMOVE x=${960 + Math.round(Math.sin(diagSec) * 180)} y=${540 + Math.round(Math.cos(diagSec) * 120)} injected=${diagSec % 6 === 0 ? 1 : 0} (throttled 100ms)`,
          'action'
        );
      } else if (diagMode === 'keyboardtest' && diagSec % 4 === 0) {
        appendLog(`key evt=WM_KEYDOWN vk=65 scan=30 injected=${diagSec % 8 === 0 ? 1 : 0}`, 'action');
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [diagMode, diagSec, appendLog]);

  // Hotkey recording listener
  useEffect(() => {
    if (!recordingKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.code === 'Escape' && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        setRecordingKey(null);
        return;
      }
      if (
        ['ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'ShiftLeft', 'ShiftRight', 'MetaLeft', 'MetaRight'].includes(
          e.code
        )
      ) {
        return;
      }
      if (!e.ctrlKey && !e.altKey) {
        showToast(lang === 'zh' ? '快捷键必须包含 Ctrl 或 Alt 修饰键' : 'Hotkey must include Ctrl or Alt');
        return;
      }
      const mainKey = codeToKeyLabel(e.code);
      if (!mainKey) {
        showToast(
          lang === 'zh'
            ? '仅支持 F1~F12、字母 A~Z、数字 0~9 或 Home/End/Space'
            : 'Use F1-F12, A-Z, 0-9, or Home/End/Space'
        );
        return;
      }

      const parts: string[] = [];
      if (e.ctrlKey) parts.push('Ctrl');
      if (e.altKey) parts.push('Alt');
      if (e.shiftKey) parts.push('Shift');
      parts.push(mainKey);
      const combo = parts.join('+');

      const conflict = HOTKEY_ITEMS.find(
        (it) => it.key !== recordingKey && hotkeys[it.key].toLowerCase() === combo.toLowerCase()
      );
      if (conflict) {
        showToast(
          lang === 'zh'
            ? `快捷键冲突：${combo} 已被「${conflict.titleZh}」占用`
            : `Conflict: ${combo} is already bound to ${conflict.titleEn}`
        );
        return;
      }

      setHotkeys((prev) => ({ ...prev, [recordingKey]: combo }));
      appendLog(`Hotkey ${recordingKey} updated to ${combo} (hot reload <= 1s)`, 'action');
      showToast(
        lang === 'zh' ? `已更新为 ${combo}（1 秒内热生效）` : `Updated to ${combo} (hot reload <= 1s)`
      );
      setRecordingKey(null);
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recordingKey, hotkeys, lang, showToast, appendLog]);

  // Derived states
  const activePreset = useMemo<'unattended' | 'wallpaper' | 'peekonly' | null>(() => {
    if (blockMouse && blockKeyboard && hideCursor) {
      return imagePath ? 'wallpaper' : 'unattended';
    }
    if (blockMouse && !blockKeyboard && hideCursor) {
      return 'peekonly';
    }
    return null;
  }, [blockMouse, blockKeyboard, hideCursor, imagePath]);

  const hotkeyConflicts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of HOTKEY_ITEMS) {
      const val = hotkeys[item.key].trim().toLowerCase();
      if (val) counts.set(val, (counts.get(val) || 0) + 1);
    }
    const dupes = new Set<string>();
    for (const [k, c] of counts) {
      if (c > 1) dupes.add(k);
    }
    return dupes;
  }, [hotkeys]);

  const doctorChecks = useMemo(() => {
    const tokenOk = doctor.inProgramFiles && doctor.signatureValid;
    const bandOk = tokenOk && doctor.windowsBuildOk;
    return [
      {
        title: lang === 'zh' ? '受保护安装目录' : 'Protected Install Path',
        detail: doctor.inProgramFiles
          ? doctor.exePath
          : lang === 'zh'
            ? `当前位于 ${doctor.exePath}（UIAccess 将被系统拒绝）`
            : `${doctor.exePath} (UIAccess requires Program Files)`,
        ok: doctor.inProgramFiles,
      },
      {
        title: lang === 'zh' ? 'Authenticode 代码签名' : 'Authenticode Signature',
        detail: doctor.signatureValid
          ? doctor.signatureMessage
          : lang === 'zh'
            ? 'NotSigned · 未检测到受信任的本地签名证书'
            : 'NotSigned · Trusted local certificate missing',
        ok: doctor.signatureValid,
      },
      {
        title: lang === 'zh' ? '进程令牌 UIAccess' : 'Process Token UIAccess',
        detail: tokenOk ? 'HasUIAccess = 1' : 'HasUIAccess = 0',
        ok: tokenOk,
      },
      {
        title: lang === 'zh' ? 'DWM 窗口层级 (Window Band)' : 'DWM Window Band',
        detail: bandOk
          ? 'band = 2 (ZBID_UIACCESS · 可覆盖开始菜单/任务栏)'
          : 'band = 1 (ZBID_DESKTOP · 无法覆盖系统栏)',
        ok: bandOk,
      },
    ];
  }, [doctor, lang]);

  const doctorPassCount = doctorChecks.filter((c) => c.ok).length;
  const monitors = TOPOLOGY_PRESETS[topologyId].monitors;

  const cfgPreview = useMemo(
    () =>
      [
        '# PrivacyHelper.cfg (%LOCALAPPDATA%\\PrivacyHelper\\PrivacyHelper.cfg)',
        `hidecursor=${hideCursor ? 1 : 0}`,
        `cursormode=${cursorMode}`,
        `blockmouse=${blockMouse ? 1 : 0}`,
        `blockkeyboard=${blockKeyboard ? 1 : 0}`,
        `hotkey_toggle=${hotkeys.hotkeyToggle}`,
        `hotkey_exit=${hotkeys.hotkeyExit}`,
        `hotkey_mouse=${hotkeys.hotkeyMouse}`,
        `hotkey_keyboard=${hotkeys.hotkeyKeyboard}`,
        `hotkey_cursor=${hotkeys.hotkeyCursor}`,
        imagePath ? `image=${imagePath}` : '# image=纯黑遮罩',
      ].join('\r\n'),
    [hideCursor, cursorMode, blockMouse, blockKeyboard, hotkeys, imagePath]
  );

  // Actions
  const handleToggleRun = () => {
    if (running) {
      setRunning(false);
      setTestMode(false);
      setRemainingSec(0);
      appendLog('IPC STOP received -> overlay closed cleanly, cursor restored', 'action');
      showToast(lang === 'zh' ? '已退出隐私屏并恢复系统状态' : 'Overlay stopped');
    } else {
      setRunning(true);
      setTestMode(false);
      appendLog(
        `Overlay active (mouseBlock=${blockMouse ? 1 : 0}, keyBlock=${blockKeyboard ? 1 : 0}, hideCursor=${hideCursor ? 1 : 0}, mode=${cursorMode})`,
        'action'
      );
      showToast(
        lang === 'zh'
          ? `隐私屏已激活（按 ${hotkeys.hotkeyExit} 退出）`
          : `Overlay active (${hotkeys.hotkeyExit} to exit)`
      );
    }
  };

  const handleStartTest = () => {
    if (running) return;
    setRunning(true);
    setTestMode(true);
    setRemainingSec(10);
    appendLog('Started 10s safety test mode (-r test)', 'action');
    showToast(lang === 'zh' ? '已开启 10 秒安全测试' : '10s safety test started');
  };

  const handleSwitchMouse = (val: boolean) => {
    setBlockMouse(val);
    appendLog(`SET_MOUSE ${val ? 1 : 0} synced via named pipe`, 'action');
  };

  const handleSwitchKeyboard = (val: boolean) => {
    setBlockKeyboard(val);
    appendLog(`SET_KEYBOARD ${val ? 1 : 0} synced via named pipe`, 'action');
  };

  const handleSwitchCursor = (val: boolean) => {
    setHideCursor(val);
    appendLog(`SET_CURSOR ${val ? 1 : 0} synced via named pipe`, 'action');
  };

  const handleCursorMode = (mode: CursorMode) => {
    setCursorMode(mode);
    appendLog(
      `SET_CURSOR_MODE ${mode}${mode === 'replace' ? ' (SetSystemCursor blank swap)' : ' (Magnification API)'}`,
      mode === 'replace' ? 'warn' : 'action'
    );
  };

  const selectBuiltinWall = (id: string) => {
    const found = builtinThumbs.find((w) => w.id === id);
    if (!found) return;
    setImagePath(`%LOCALAPPDATA%\\PrivacyHelper\\presets\\${found.id}.png`);
    setOverlayPreviewSrc(found.thumb);
    setImageHue(found.hue);
    appendLog(`Background switched to preset "${found.nameEn}" (hue=${found.hue})`, 'action');
    showToast(lang === 'zh' ? `已切换「${found.nameZh}」` : `Applied "${found.nameEn}"`);
  };

  const clearWallpaper = () => {
    setImagePath('');
    setOverlayPreviewSrc('');
    setImageHue(undefined);
    appendLog('Background cleared -> pure black (#000000)', 'action');
    showToast(lang === 'zh' ? '已恢复默认纯黑遮罩' : 'Reset to pure black mask');
  };

  const handleLocalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const hue = extractHueFromImage(img);
        const thumb = createCoverThumb(img, 240, 150, 0.72);
        const virtualPath = `C:\\Users\\kollata\\Pictures\\${file.name}`;
        setImagePath(virtualPath);
        setOverlayPreviewSrc(dataUrl);
        setImageHue(hue);

        if (thumb) {
          const nextItem: LocalWallHistoryItem = {
            path: virtualPath,
            name: file.name,
            thumb,
            hue,
            lastCheckedAt: Date.now(),
          };
          setWallHistory((prev) => {
            const next = [
              nextItem,
              ...prev.filter((x) => x.path.toLowerCase() !== virtualPath.toLowerCase()),
            ].slice(0, MAX_WALL_HISTORY);
            persistWallHistory(next);
            return next;
          });
        }

        appendLog(`Local wallpaper loaded: ${file.name} (thumb ~5KB cached, hue=${hue})`, 'action');
        showToast(
          lang === 'zh'
            ? `已加载「${file.name}」并加入历史预设`
            : `Loaded "${file.name}" into history presets`
        );
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const selectHistoryWall = (item: LocalWallHistoryItem) => {
    setImagePath(item.path);
    setOverlayPreviewSrc(item.thumb);
    setImageHue(item.hue);
    appendLog(`Selected local preset from history: ${item.name}`, 'action');
    showToast(lang === 'zh' ? `已切换本机壁纸「${item.name}」` : `Applied "${item.name}"`);
  };

  const removeHistoryWall = (path: string) => {
    setWallHistory((prev) => {
      const next = prev.filter((item) => item.path.toLowerCase() !== path.toLowerCase());
      persistWallHistory(next);
      return next;
    });
    if (imagePath.toLowerCase() === path.toLowerCase()) {
      clearWallpaper();
    } else {
      showToast(lang === 'zh' ? '已从历史预设移除' : 'Removed from history');
    }
  };

  const applyQuickPreset = (preset: 'unattended' | 'wallpaper' | 'peekonly') => {
    if (preset === 'unattended') {
      setBlockMouse(true);
      setBlockKeyboard(true);
      setHideCursor(true);
      setCursorMode('magnify');
      setImagePath('');
      setOverlayPreviewSrc('');
      setImageHue(undefined);
      appendLog('Quick preset applied: Pure Black Unattended', 'action');
    } else if (preset === 'wallpaper') {
      setBlockMouse(true);
      setBlockKeyboard(true);
      setHideCursor(true);
      setCursorMode('magnify');
      if (!imagePath) {
        selectBuiltinWall(BUILTIN_WALLS[0].id);
      }
      appendLog('Quick preset applied: Wallpaper Disguise', 'action');
    } else {
      setBlockMouse(true);
      setBlockKeyboard(false);
      setHideCursor(true);
      setCursorMode('magnify');
      appendLog('Quick preset applied: Screen Privacy Only', 'action');
    }
    showToast(lang === 'zh' ? '预设已同步应用至配置' : 'Preset synced to config');
  };

  const handleInstallAndSign = () => {
    setDoctor({
      inProgramFiles: true,
      signatureValid: true,
      signatureMessage: 'Valid (CN=PrivacyHelper Local)',
      windowsBuildOk: true,
      exePath: 'C:\\Program Files\\PrivacyHelper\\PrivacyHelper.exe',
      checkedAt: formatClock(),
    });
    appendLog('Install_PrivacyHelper.bat -> Deployed & signed to C:\\Program Files\\PrivacyHelper\\', 'action');
    showToast(
      lang === 'zh'
        ? '已完成受保护目录部署与本地代码签名（4/4 通过）'
        : 'Installed & signed in Program Files (4/4 pass)'
    );
  };

  const simulateUninstalled = () => {
    setDoctor({
      inProgramFiles: false,
      signatureValid: false,
      signatureMessage: 'NotSigned',
      windowsBuildOk: true,
      exePath: 'C:\\Users\\kollata\\Downloads\\PrivacyHelper.exe',
      checkedAt: formatClock(),
    });
    appendLog('Simulated fresh extracted ZIP run (uninstalled, unsigned)', 'warn');
    showToast(
      lang === 'zh'
        ? '已模拟首次解压运行，可在控制台顶部看到安装引导条'
        : 'Simulated uninstalled state — see Dashboard setup banner'
    );
  };

  const copyConfig = async () => {
    try {
      await navigator.clipboard.writeText(cfgPreview);
      showToast(lang === 'zh' ? '已复制 PrivacyHelper.cfg 内容' : 'Copied PrivacyHelper.cfg');
    } catch {
      showToast(lang === 'zh' ? '复制失败，请手动选中' : 'Copy failed');
    }
  };

  const downloadConfig = () => {
    const blob = new Blob([cfgPreview], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'PrivacyHelper.cfg';
    a.click();
    URL.revokeObjectURL(url);
    showToast(lang === 'zh' ? '已下载 PrivacyHelper.cfg' : 'Downloaded PrivacyHelper.cfg');
  };

  const startDiag = (mode: 'mousetest' | 'keyboardtest') => {
    setDiagMode(mode);
    setDiagSec(20);
    appendLog(`=== ${mode === 'mousetest' ? 'Mouse' : 'Keyboard'} diagnostic mode started (20s) ===`, 'action');
    showToast(
      lang === 'zh'
        ? `已启动 20 秒 ${mode} 诊断，请观察日志流`
        : `Started 20s ${mode} diagnostic`
    );
  };

  const handleRestoreCursor = () => {
    setHideCursor(false);
    appendLog('SystemParametersInfoW(SPI_SETCURSORS) -> default cursor restored', 'action');
    showToast(lang === 'zh' ? '已恢复系统默认光标' : 'System default cursor restored');
  };

  const tabMeta: Record<TabName, { title: string; subtitle: string }> = {
    dashboard: {
      title: lang === 'zh' ? '控制台' : 'Dashboard',
      subtitle:
        lang === 'zh'
          ? '管理物理屏幕遮罩、本地输入隔离与实时运行状态'
          : 'Manage physical screen masking, input isolation, and live preview',
    },
    appearance: {
      title: lang === 'zh' ? '壁纸与预设' : 'Wallpapers & Presets',
      subtitle:
        lang === 'zh'
          ? '自定义遮罩图像、动态 HCT 取色与 PrivacyHelper.cfg 热同步'
          : 'Custom mask images, dynamic HCT hue extraction, and cfg export',
    },
    hotkeys: {
      title: lang === 'zh' ? '全局快捷键' : 'Global Hotkeys',
      subtitle:
        lang === 'zh'
          ? '点击按键胶囊直接录制新组合键，支持冲突检测与热重载'
          : 'Click any shortcut to record a new combo with conflict detection',
    },
    doctor: {
      title: lang === 'zh' ? '环境自检' : 'Environment Doctor',
      subtitle:
        lang === 'zh'
          ? '原生 WinVerifyTrust / RtlGetVersion 校验安装目录、签名与 Window Band'
          : 'Native WinVerifyTrust & RtlGetVersion verification for UIAccess',
    },
    diagnostics: {
      title: lang === 'zh' ? '诊断与日志' : 'Diagnostics & Logs',
      subtitle:
        lang === 'zh'
          ? '模拟 INJECTED 输入注入诊断并查看 %TEMP%\\PrivacyHelper.log'
          : 'Test INJECTED input flags and inspect %TEMP%\\PrivacyHelper.log',
    },
  };

  const navItems: Array<{ id: TabName; label: string; icon: React.ReactNode; badge?: string; warn?: boolean }> = [
    { id: 'dashboard', label: lang === 'zh' ? '控制台' : 'Dashboard', icon: <LayoutDashboard className="h-[17px] w-[17px] shrink-0" /> },
    { id: 'appearance', label: lang === 'zh' ? '壁纸与预设' : 'Appearance', icon: <ImageIcon className="h-[17px] w-[17px] shrink-0" /> },
    {
      id: 'hotkeys',
      label: lang === 'zh' ? '快捷键' : 'Hotkeys',
      icon: <Keyboard className="h-[17px] w-[17px] shrink-0" />,
      badge: hotkeyConflicts.size > 0 ? '!' : undefined,
      warn: hotkeyConflicts.size > 0,
    },
    {
      id: 'doctor',
      label: lang === 'zh' ? '环境自检' : 'Doctor',
      icon: <Shield className="h-[17px] w-[17px] shrink-0" />,
      badge: `${doctorPassCount}/4`,
      warn: doctorPassCount < 4,
    },
    { id: 'diagnostics', label: lang === 'zh' ? '诊断与日志' : 'Diagnostics', icon: <Terminal className="h-[17px] w-[17px] shrink-0" /> },
  ];

  return (
    <div className="flex h-screen w-full overflow-hidden">
      {/* Sidebar */}
      <aside
        className="flex shrink-0 flex-col border-r transition-[width] duration-200"
        style={{
          width: collapsed ? 72 : 232,
          backgroundColor: 'var(--m3-surface)',
          borderColor: 'var(--m3-outline)',
          padding: collapsed ? '20px 10px' : '20px 14px',
        }}
      >
        <div className={`flex items-center gap-3 pb-5 ${collapsed ? 'justify-center px-0' : 'px-1.5'}`}>
          <div
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
            style={{
              backgroundColor: 'var(--m3-primary-container)',
              color: 'var(--m3-on-primary-container)',
            }}
          >
            <ShieldCheck className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-[14.5px] font-bold tracking-tight">PrivacyHelper</div>
              <div className="text-[11px] truncate" style={{ color: 'var(--m3-muted)' }}>
                v0.4.2 · Sidecar UI
              </div>
            </div>
          )}
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                title={collapsed ? item.label : undefined}
                className={`flex w-full items-center gap-3 rounded-lg text-[13.5px] cursor-pointer transition-colors duration-150 ${
                  collapsed ? 'justify-center py-2.5 px-0' : 'px-3 py-2.5'
                }`}
                style={{
                  backgroundColor: active ? 'var(--m3-secondary-container)' : 'transparent',
                  color: active ? 'var(--m3-on-secondary-container)' : 'var(--m3-muted)',
                  fontWeight: active ? 600 : 500,
                }}
              >
                {item.icon}
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.badge && (
                  <span
                    className="font-mono-tabular ml-auto text-[11px] font-semibold"
                    style={{
                      color: item.warn ? '#f59e0b' : '#10b981',
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div
          className="mt-auto flex flex-col gap-2.5 border-t pt-3"
          style={{ borderColor: 'var(--m3-outline)' }}
        >
          {!collapsed && (
            <div className="px-1.5 text-[11px] leading-relaxed" style={{ color: 'var(--m3-muted)' }}>
              <div>
                {lang === 'zh' ? '退出热键' : 'Exit'}:{' '}
                <span className="font-mono-tabular font-medium" style={{ color: 'var(--m3-text)' }}>
                  {hotkeys.hotkeyExit}
                </span>
              </div>
              <div>{lang === 'zh' ? '架构' : 'Arch'}: UIAccess Sidecar</div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setTrayOpen((v) => !v)}
            title={lang === 'zh' ? '切换托盘浮窗预览' : 'Toggle Tray Popup Preview'}
            className="flex items-center justify-center gap-2 rounded-lg py-2 px-2.5 text-xs font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: trayOpen ? 'var(--m3-primary-container)' : 'var(--m3-surface-high)',
              color: trayOpen ? 'var(--m3-on-primary-container)' : 'var(--m3-text)',
            }}
          >
            <AppWindow className="h-4 w-4 shrink-0" />
            {!collapsed && (
              <span className="whitespace-nowrap">
                {lang === 'zh' ? '托盘浮窗' : 'Tray Popup'}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="flex items-center justify-center gap-2 rounded-lg py-2 px-2.5 text-xs cursor-pointer transition-colors"
            style={{
              color: 'var(--m3-muted)',
              backgroundColor: 'transparent',
            }}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4 shrink-0" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{lang === 'zh' ? '折叠边栏' : 'Collapse'}</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main
        className="flex min-w-0 flex-1 flex-col"
        style={{ backgroundColor: 'var(--m3-surface-low)' }}
      >
        {/* Topbar */}
        <header
          className="flex items-center justify-between gap-4 border-b px-6 py-4 flex-wrap"
          style={{ borderColor: 'var(--m3-outline)' }}
        >
          <div className="min-w-0">
            <h1 className="text-[20px] font-bold tracking-tight truncate">
              {tabMeta[activeTab].title}
            </h1>
            <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--m3-muted)' }}>
              {tabMeta[activeTab].subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className="font-mono-tabular hidden sm:inline text-xs"
              style={{ color: 'var(--m3-muted)' }}
            >
              HCT H:{currentHue}°
            </span>
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'zh' ? 'en' : 'zh'))}
              className="rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--m3-surface-high)',
                color: 'var(--m3-text)',
                border: '1px solid var(--m3-outline)',
              }}
            >
              {lang === 'zh' ? 'EN' : '中文'}
            </button>
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--m3-surface-high)',
                color: 'var(--m3-text)',
                border: '1px solid var(--m3-outline)',
              }}
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{theme === 'dark' ? (lang === 'zh' ? '浅色' : 'Light') : lang === 'zh' ? '深色' : 'Dark'}</span>
            </button>
            <button
              type="button"
              onClick={handleRestoreCursor}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--m3-surface-high)',
                color: 'var(--m3-text)',
                border: '1px solid var(--m3-outline)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{lang === 'zh' ? '恢复光标' : 'Restore Cursor'}</span>
            </button>
          </div>
        </header>

        {/* Scrollable body */}
        <div className="ph-scroll flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
          {/* Toast feedback */}
          {toastMsg && (
            <div
              className="flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-[13px] font-medium"
              style={{
                backgroundColor: 'var(--m3-primary-container)',
                color: 'var(--m3-on-primary-container)',
                border: '1px solid var(--m3-outline)',
              }}
            >
              <span>{toastMsg}</span>
              <button
                type="button"
                onClick={() => setToastMsg('')}
                className="cursor-pointer opacity-75 hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <>
              {/* First-run setup banner when uninstalled or unsigned */}
              {doctorPassCount < 4 && (
                <div
                  className="flex items-center justify-between gap-4 rounded-2xl px-5 py-3.5 flex-wrap"
                  style={{
                    backgroundColor: 'rgba(245, 158, 11, 0.12)',
                    border: '1px solid rgba(245, 158, 11, 0.42)',
                  }}
                >
                  <div className="flex items-center gap-2.5 text-[13px] min-w-0">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                    <span>
                      <strong className="text-amber-600 dark:text-amber-400">
                        {lang === 'zh'
                          ? '尚未安装到受保护目录或缺少本地签名：'
                          : 'Not installed in Program Files or missing signature: '}
                      </strong>
                      <span style={{ color: 'var(--m3-text)', opacity: 0.86 }}>
                        {lang === 'zh'
                          ? '点击右侧按钮可自动部署并创建桌面快捷方式（等价于双击 Install_PrivacyHelper.bat）。'
                          : 'Click to deploy, sign, and create the Desktop shortcut (same as Install_PrivacyHelper.bat).'}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleInstallAndSign}
                    className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--m3-primary)',
                      color: 'var(--m3-on-primary)',
                    }}
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>{lang === 'zh' ? '一键安装与签名' : 'Install & Sign'}</span>
                  </button>
                </div>
              )}

              {/* Hero Card */}
              <section className="ph-hero rounded-2xl p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0 max-w-2xl">
                  <h2 className="text-[22px] font-bold tracking-tight" style={{ textWrap: 'balance' }}>
                    {running
                      ? testMode
                        ? lang === 'zh'
                          ? `隐私屏安全测试中（剩余 ${remainingSec}s）`
                          : `Safety test running (${remainingSec}s left)`
                        : lang === 'zh'
                          ? '物理屏幕隐私遮罩已激活'
                          : 'Physical screen privacy shield active'
                      : lang === 'zh'
                        ? '物理屏幕隐私保护待命中'
                        : 'Physical screen privacy shield standing by'}
                  </h2>
                  <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: 'var(--m3-muted)' }}>
                    {lang === 'zh'
                      ? '启动后覆盖所有显示器（含虚拟屏）并屏蔽本地物理键鼠；兼容的远程桌面仍可正常观看与操作底层真实桌面。'
                      : 'Covers every display (including virtual screens) and isolates local physical input while remote desktop sessions stay fully visible.'}
                  </p>
                  <div className="mt-3 flex items-center gap-2 text-xs flex-wrap" style={{ color: 'var(--m3-muted)' }}>
                    <button
                      type="button"
                      onClick={() => {
                        if (doctorPassCount < 4) setActiveTab('doctor');
                      }}
                      className={`font-medium ${doctorPassCount < 4 ? 'cursor-pointer underline decoration-dotted' : 'cursor-default'}`}
                      style={{
                        color:
                          running && doctorPassCount === 4
                            ? '#10b981'
                            : doctorPassCount < 4
                              ? '#f59e0b'
                              : 'var(--m3-text)',
                      }}
                    >
                      {doctorPassCount === 4
                        ? 'ZBID_UIACCESS (Band 2)'
                        : lang === 'zh'
                          ? 'UIAccess 未就绪（点击去自检）'
                          : 'UIAccess not ready (open Doctor)'}
                    </button>
                    <span aria-hidden="true">·</span>
                    <span>WDA_EXCLUDEFROMCAPTURE</span>
                    <span aria-hidden="true">·</span>
                    <span>{lang === 'zh' ? '配置 1s 热重载' : '1s config hot-reload'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  <button
                    type="button"
                    disabled={running}
                    onClick={handleStartTest}
                    className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                    style={{
                      backgroundColor: 'var(--m3-secondary-container)',
                      color: 'var(--m3-on-secondary-container)',
                    }}
                  >
                    <Timer className="h-4 w-4" />
                    <span className="tabular-nums">
                      {testMode
                        ? `${lang === 'zh' ? '倒计时' : 'Testing'} ${remainingSec}s`
                        : lang === 'zh'
                          ? '10 秒安全测试'
                          : '10s Safety Test'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleRun}
                    className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: running ? '#dc2626' : 'var(--m3-primary)',
                      color: running ? '#ffffff' : 'var(--m3-on-primary)',
                    }}
                  >
                    {running ? (
                      <Square className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Play className="h-3.5 w-3.5 fill-current" />
                    )}
                    <span className="tabular-nums">
                      {running
                        ? lang === 'zh'
                          ? `退出隐私屏 (${hotkeys.hotkeyExit})`
                          : `Stop (${hotkeys.hotkeyExit})`
                        : lang === 'zh'
                          ? `启动隐私屏 (${hotkeys.hotkeyToggle})`
                          : `Start (${hotkeys.hotkeyToggle})`}
                    </span>
                  </button>
                </div>
              </section>

              {/* Quick Scenario Presets */}
              <section className="ph-surface rounded-2xl p-5">
                <div className="flex items-baseline justify-between gap-2 mb-3.5 flex-wrap">
                  <h3 className="text-[15px] font-semibold tracking-tight">
                    {lang === 'zh' ? '快速场景预设' : 'Quick Scene Presets'}
                  </h3>
                  <span className="text-xs" style={{ color: 'var(--m3-muted)' }}>
                    {lang === 'zh'
                      ? '点击即热同步至 PrivacyHelper.cfg'
                      : 'Applies immediately to PrivacyHelper.cfg'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {[
                    {
                      id: 'unattended' as const,
                      title: lang === 'zh' ? '纯黑无人值守' : 'Pure Black Unattended',
                      note: lang === 'zh' ? '推荐 · 全锁键鼠并隐藏光标' : 'Recommended · Lock input & hide cursor',
                    },
                    {
                      id: 'wallpaper' as const,
                      title: lang === 'zh' ? '壁纸伪装模式' : 'Wallpaper Disguise',
                      note: lang === 'zh' ? '显示自定义背景并动态匹配主题色' : 'Custom backdrop with dynamic HCT hue',
                    },
                    {
                      id: 'peekonly' as const,
                      title: lang === 'zh' ? '仅遮屏防窥' : 'Screen Privacy Only',
                      note: lang === 'zh' ? '锁鼠标并隐藏光标，保留本地键盘' : 'Block mouse & cursor, keep keyboard',
                    },
                  ].map((item) => {
                    const selected = activePreset === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => applyQuickPreset(item.id)}
                        className="rounded-xl p-4 text-left cursor-pointer transition-colors duration-150"
                        style={{
                          backgroundColor: selected ? 'var(--m3-primary-container)' : 'var(--m3-surface-high)',
                          color: selected ? 'var(--m3-on-primary-container)' : 'var(--m3-text)',
                          border: selected ? '1px solid var(--m3-primary)' : '1px solid var(--m3-outline)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-semibold">{item.title}</span>
                          {selected && <Check className="h-4 w-4 shrink-0" />}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed opacity-80">{item.note}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Lower split grid: Input Controls + Multi-Monitor Preview */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 items-stretch">
                {/* Input & Cursor Controls */}
                <div className="ph-surface rounded-2xl p-5 flex flex-col gap-3.5 h-full">
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <h3 className="text-[15px] font-semibold tracking-tight">
                      {lang === 'zh' ? '输入隔离与光标控制' : 'Input Isolation & Cursor'}
                    </h3>
                    <span className="text-xs" style={{ color: 'var(--m3-muted)' }}>
                      {lang === 'zh' ? '支持运行中热键切换' : 'Live hotkey toggle'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 flex-1">
                    <div className="ph-surface-high rounded-xl p-4 flex flex-col justify-between gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-semibold">
                          {lang === 'zh' ? '阻断本地鼠标' : 'Block Local Mouse'}
                        </span>
                        <ToggleSwitch
                          checked={blockMouse}
                          onChange={handleSwitchMouse}
                          label="Block Local Mouse"
                        />
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--m3-muted)' }}>
                        <span className="font-mono-tabular">{hotkeys.hotkeyMouse}</span> ·{' '}
                        {lang === 'zh' ? '拦截非注入事件' : 'Blocks non-injected events'}
                      </p>
                    </div>

                    <div className="ph-surface-high rounded-xl p-4 flex flex-col justify-between gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-semibold">
                          {lang === 'zh' ? '阻断本地键盘' : 'Block Local Keyboard'}
                        </span>
                        <ToggleSwitch
                          checked={blockKeyboard}
                          onChange={handleSwitchKeyboard}
                          label="Block Local Keyboard"
                        />
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--m3-muted)' }}>
                        <span className="font-mono-tabular">{hotkeys.hotkeyKeyboard}</span> ·{' '}
                        {lang === 'zh' ? '按键防粘滞追踪' : 'Per-VK stuck-key safe'}
                      </p>
                    </div>

                    <div className="ph-surface-high rounded-xl p-4 sm:col-span-2 flex flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold">
                            {lang === 'zh' ? '隐藏本地光标' : 'Hide Local Cursor'}{' '}
                            <span className="font-mono-tabular font-normal text-xs opacity-70">
                              ({hotkeys.hotkeyCursor})
                            </span>
                          </div>
                          <p
                            className="mt-1 text-xs leading-relaxed"
                            style={{ color: cursorMode === 'replace' ? '#f59e0b' : 'var(--m3-muted)' }}
                          >
                            {cursorMode === 'magnify'
                              ? lang === 'zh'
                                ? 'Magnification API（推荐 · 会话切换自动自愈重建）'
                                : 'Magnification API (recommended · auto self-heals on reconnect)'
                              : lang === 'zh'
                                ? 'SetSystemCursor 透明替换 · 部分远控重连后光标可能消失'
                                : 'SetSystemCursor blank swap · remote cursor may disappear after reconnect'}
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <div
                            className="inline-flex rounded-lg p-1 gap-1"
                            style={{ backgroundColor: 'var(--m3-surface-low)' }}
                          >
                            <button
                              type="button"
                              onClick={() => handleCursorMode('magnify')}
                              className="px-2.5 py-1 rounded-md text-[11.5px] font-medium cursor-pointer transition-colors"
                              style={{
                                backgroundColor: cursorMode === 'magnify' ? 'var(--m3-primary)' : 'transparent',
                                color: cursorMode === 'magnify' ? 'var(--m3-on-primary)' : 'var(--m3-muted)',
                              }}
                            >
                              magnify
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCursorMode('replace')}
                              className="px-2.5 py-1 rounded-md text-[11.5px] font-medium cursor-pointer transition-colors"
                              style={{
                                backgroundColor: cursorMode === 'replace' ? 'var(--m3-primary)' : 'transparent',
                                color: cursorMode === 'replace' ? 'var(--m3-on-primary)' : 'var(--m3-muted)',
                              }}
                            >
                              replace
                            </button>
                          </div>
                          <ToggleSwitch
                            checked={hideCursor}
                            onChange={handleSwitchCursor}
                            label="Hide Local Cursor"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Multi-Monitor Preview */}
                <MonitorPreview
                  lang={lang}
                  monitors={monitors}
                  topologyId={topologyId}
                  onTopologyChange={setTopologyId}
                  perspective={perspective}
                  onPerspectiveChange={setPerspective}
                  overlayPreviewSrc={overlayPreviewSrc}
                  hideCursor={hideCursor}
                  cursorMode={cursorMode}
                  running={running}
                />
              </div>
            </>
          )}

          {/* TAB 2: APPEARANCE */}
          {activeTab === 'appearance' && (
            <>
              <section className="ph-surface rounded-2xl p-5">
                <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold">
                      {lang === 'zh' ? '遮罩背景与动态取色' : 'Mask Background & Dynamic Color'}
                    </h3>
                    <p className="text-xs mt-1 truncate" style={{ color: 'var(--m3-muted)' }}>
                      {imagePath ||
                        (lang === 'zh'
                          ? '当前为默认纯黑省电遮罩 (#000000)'
                          : 'Default pure black power-saving mask (#000000)')}
                    </p>
                  </div>
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/bmp,image/webp"
                      className="hidden"
                      onChange={handleLocalFileChange}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--m3-primary)',
                        color: 'var(--m3-on-primary)',
                      }}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{lang === 'zh' ? '选择本地图片' : 'Choose Local Image'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                  {/* Pure black */}
                  <button
                    type="button"
                    onClick={clearWallpaper}
                    className="group relative aspect-[16/10] overflow-hidden rounded-xl bg-[#050507] text-left cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
                    style={{
                      border: !imagePath
                        ? '2px solid var(--m3-primary)'
                        : '1px solid var(--m3-outline)',
                    }}
                  >
                    <div className="grid h-full w-full place-items-center text-xs text-zinc-400">
                      #000000
                    </div>
                    <div
                      className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 text-[11.5px] font-medium text-white truncate"
                      style={{ background: 'linear-gradient(transparent, rgba(0,0,0,0.82))' }}
                    >
                      {lang === 'zh' ? '默认纯黑' : 'Pure Black'}
                    </div>
                  </button>

                  {/* 8 built-in gradients */}
                  {builtinThumbs.map((w) => {
                    const active = imagePath.toLowerCase().endsWith(`\\${w.id}.png`);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => selectBuiltinWall(w.id)}
                        className="group relative aspect-[16/10] overflow-hidden rounded-xl bg-black text-left cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
                        style={{
                          border: active
                            ? '2px solid var(--m3-primary)'
                            : '1px solid var(--m3-outline)',
                        }}
                      >
                        <img
                          src={w.thumb}
                          alt={lang === 'zh' ? w.nameZh : w.nameEn}
                          className="h-full w-full object-cover"
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 text-[11.5px] font-medium text-white truncate"
                          style={{ background: 'linear-gradient(transparent, rgba(0,0,0,0.82))' }}
                        >
                          {lang === 'zh' ? w.nameZh : w.nameEn}
                        </div>
                      </button>
                    );
                  })}

                  {/* Local wallpaper history presets */}
                  {wallHistory.map((item) => {
                    const active = imagePath.toLowerCase() === item.path.toLowerCase();
                    return (
                      <div
                        key={item.path}
                        onClick={() => selectHistoryWall(item)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') selectHistoryWall(item);
                        }}
                        title={item.path}
                        className="group relative aspect-[16/10] overflow-hidden rounded-xl bg-black text-left cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
                        style={{
                          border: active
                            ? '2px solid var(--m3-primary)'
                            : '1px solid var(--m3-outline)',
                        }}
                      >
                        <img
                          src={item.thumb}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                        <span
                          className="absolute top-1.5 left-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold text-zinc-100"
                          style={{ backgroundColor: 'rgba(0,0,0,0.68)' }}
                        >
                          {lang === 'zh' ? '本机' : 'Local'}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeHistoryWall(item.path);
                          }}
                          aria-label={lang === 'zh' ? '移除此预设' : 'Remove preset'}
                          className="absolute top-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer hover:bg-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                        <div
                          className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 text-[11.5px] font-medium text-white truncate"
                          style={{ background: 'linear-gradient(transparent, rgba(0,0,0,0.82))' }}
                        >
                          {item.name}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs" style={{ color: 'var(--m3-muted)' }}>
                  {lang === 'zh'
                    ? `上传的本地图片会自动生成 240×150 缩略图保存在浏览器本地预设中（最多 ${MAX_WALL_HISTORY} 张），并提取主色调联动界面主题。`
                    : `Uploaded local images are stored as compact 240×150 thumbnails (up to ${MAX_WALL_HISTORY}) with automatic dominant hue extraction.`}
                </p>
              </section>

              <section className="ph-surface rounded-2xl p-5">
                <h3 className="text-[15px] font-semibold">
                  {lang === 'zh' ? '界面背景底色' : 'Interface Surface Theme'}
                </h3>
                <p className="text-xs mt-1 mb-3.5" style={{ color: 'var(--m3-muted)' }}>
                  {lang === 'zh'
                    ? '选择「随壁纸自动」会根据上方壁纸实时取色；其余 9 款为固定协调暗色底'
                    : 'Choose Auto to tint surfaces from the wallpaper, or lock one of 9 coordinated palettes'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {BG_PRESETS.map((bg) => {
                    const active = bgPresetId === bg.id;
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => {
                          setBgPresetId(bg.id);
                          localStorage.setItem('ph_bg_preset', bg.id);
                        }}
                        className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium cursor-pointer transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--m3-primary)' : 'var(--m3-surface-high)',
                          color: active ? 'var(--m3-on-primary)' : 'var(--m3-text)',
                          border: active ? '1px solid transparent' : '1px solid var(--m3-outline)',
                        }}
                      >
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{
                            background: bg.dot,
                            border: '1px solid rgba(255,255,255,0.32)',
                          }}
                        />
                        <span className="whitespace-nowrap">
                          {lang === 'zh' ? bg.nameZh : bg.nameEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="ph-surface rounded-2xl p-5">
                <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
                  <h3 className="text-[15px] font-semibold">
                    {lang === 'zh' ? '实时配置文件预览' : 'Live Configuration Preview'}
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={copyConfig}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: 'var(--m3-surface-high)',
                        color: 'var(--m3-text)',
                        border: '1px solid var(--m3-outline)',
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>{lang === 'zh' ? '复制' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={downloadConfig}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--m3-primary)',
                        color: 'var(--m3-on-primary)',
                      }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{lang === 'zh' ? '导出 .cfg' : 'Download .cfg'}</span>
                    </button>
                  </div>
                </div>
                <pre
                  className="font-mono-tabular overflow-x-auto rounded-xl p-4 text-xs leading-relaxed text-sky-300"
                  style={{
                    backgroundColor: '#090b10',
                    border: '1px solid var(--m3-outline)',
                  }}
                >
                  {cfgPreview}
                </pre>
              </section>
            </>
          )}

          {/* TAB 3: HOTKEYS */}
          {activeTab === 'hotkeys' && (
            <>
              <section className="ph-hero rounded-2xl p-5 flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="text-[18px] font-bold">
                    {lang === 'zh' ? '自定义全局快捷键' : 'Custom Global Hotkeys'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--m3-muted)' }}>
                    {lang === 'zh'
                      ? '点击右侧按键后直接按下新组合键（必须包含 Ctrl 或 Alt，按 Esc 取消）。修改后自动防冲突校验。'
                      : 'Click a keybinding button and press a new combo (requires Ctrl or Alt; Esc to cancel).'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHotkeys({ ...DEFAULT_HOTKEYS });
                    setRecordingKey(null);
                    appendLog('All global hotkeys reset to defaults', 'action');
                    showToast(lang === 'zh' ? '已恢复全部默认快捷键' : 'Reset all hotkeys to defaults');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--m3-surface-high)',
                    color: 'var(--m3-text)',
                    border: '1px solid var(--m3-outline)',
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{lang === 'zh' ? '恢复默认键位' : 'Reset Defaults'}</span>
                </button>
              </section>

              <section className="ph-surface rounded-2xl divide-y" style={{ borderColor: 'var(--m3-outline)' }}>
                {HOTKEY_ITEMS.map((item) => {
                  const val = hotkeys[item.key];
                  const isConflict = hotkeyConflicts.has(val.trim().toLowerCase());
                  const isRec = recordingKey === item.key;
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-4 px-5 py-4 flex-wrap"
                      style={{ borderColor: 'var(--m3-outline)' }}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[14px] font-semibold">
                          <span>{lang === 'zh' ? item.titleZh : item.titleEn}</span>
                          {isConflict && (
                            <span className="text-xs font-medium text-amber-500">
                              · {lang === 'zh' ? '存在冲突' : 'Conflict'}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs" style={{ color: 'var(--m3-muted)' }}>
                          {lang === 'zh' ? item.descZh : item.descEn}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setRecordingKey(isRec ? null : item.key)}
                        className="font-mono-tabular min-w-[168px] rounded-lg px-4 py-2 text-xs font-semibold text-center whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        style={{
                          backgroundColor: isRec ? 'var(--m3-primary)' : 'var(--m3-secondary-container)',
                          color: isRec ? 'var(--m3-on-primary)' : 'var(--m3-on-secondary-container)',
                        }}
                      >
                        {isRec
                          ? lang === 'zh'
                            ? '请按下组合键...'
                            : 'Press combo...'
                          : val}
                      </button>
                    </div>
                  );
                })}
              </section>
            </>
          )}

          {/* TAB 4: DOCTOR */}
          {activeTab === 'doctor' && (
            <>
              <section className="ph-hero rounded-2xl p-5 flex items-center justify-between gap-4 flex-wrap">
                <div className="max-w-2xl">
                  <h2 className="text-[18px] font-bold">
                    {lang === 'zh'
                      ? 'UIAccess 环境与签名自检'
                      : 'UIAccess Environment & Signature Doctor'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--m3-muted)' }}>
                    {lang === 'zh'
                      ? 'Windows 要求 uiAccess="true" 程序必须经过受信任签名并位于受保护目录，v0.4.2 改用原生 WinVerifyTrust 与 RtlGetVersion 实现毫秒级自检。'
                      : 'Checks Program Files placement, Authenticode trust via WinVerifyTrust, token UIAccess, and DWM Window Band.'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={doctorPassCount === 4 ? simulateUninstalled : handleInstallAndSign}
                    className="rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap cursor-pointer"
                    style={{
                      backgroundColor: 'var(--m3-surface-high)',
                      color: 'var(--m3-text)',
                      border: '1px solid var(--m3-outline)',
                    }}
                  >
                    {doctorPassCount === 4
                      ? lang === 'zh'
                        ? '模拟首次解压状态'
                        : 'Simulate Uninstalled'
                      : lang === 'zh'
                        ? '重新检测'
                        : 'Re-check'}
                  </button>
                  <button
                    type="button"
                    onClick={handleInstallAndSign}
                    className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
                    style={{
                      backgroundColor: 'var(--m3-primary)',
                      color: 'var(--m3-on-primary)',
                    }}
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>{lang === 'zh' ? '一键安装与签名' : 'Install & Sign'}</span>
                  </button>
                </div>
              </section>

              <section className="ph-surface rounded-2xl divide-y" style={{ borderColor: 'var(--m3-outline)' }}>
                {doctorChecks.map((row) => (
                  <div
                    key={row.title}
                    className="flex items-center justify-between gap-4 px-5 py-4 flex-wrap"
                    style={{ borderColor: 'var(--m3-outline)' }}
                  >
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold">{row.title}</div>
                      <div
                        className="font-mono-tabular mt-1 text-xs break-all"
                        style={{ color: 'var(--m3-muted)' }}
                      >
                        {row.detail}
                      </div>
                    </div>
                    <div
                      className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
                      style={{ color: row.ok ? '#10b981' : '#ef4444' }}
                    >
                      {row.ok ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      <span>{row.ok ? (lang === 'zh' ? '通过' : 'Pass') : lang === 'zh' ? '异常' : 'Action needed'}</span>
                    </div>
                  </div>
                ))}
              </section>

              <div className="text-xs px-1 tabular-nums" style={{ color: 'var(--m3-muted)' }}>
                {lang === 'zh'
                  ? `上次校验时间：${doctor.checkedAt} · 检测方式：WinVerifyTrust + RtlGetVersion`
                  : `Last checked: ${doctor.checkedAt} · Native WinVerifyTrust + RtlGetVersion`}
              </div>
            </>
          )}

          {/* TAB 5: DIAGNOSTICS */}
          {activeTab === 'diagnostics' && (
            <>
              <section className="ph-surface rounded-2xl p-4 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => startDiag('mousetest')}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
                    style={{
                      backgroundColor:
                        diagMode === 'mousetest' ? 'var(--m3-primary)' : 'var(--m3-secondary-container)',
                      color:
                        diagMode === 'mousetest'
                          ? 'var(--m3-on-primary)'
                          : 'var(--m3-on-secondary-container)',
                    }}
                  >
                    <MousePointerClick className="h-3.5 w-3.5" />
                    <span className="tabular-nums">
                      {diagMode === 'mousetest'
                        ? lang === 'zh'
                          ? `鼠标诊断中 (${diagSec}s)`
                          : `Mouse test (${diagSec}s)`
                        : lang === 'zh'
                          ? '20s 鼠标注入诊断'
                          : '20s Mouse Test'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => startDiag('keyboardtest')}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
                    style={{
                      backgroundColor:
                        diagMode === 'keyboardtest'
                          ? 'var(--m3-primary)'
                          : 'var(--m3-secondary-container)',
                      color:
                        diagMode === 'keyboardtest'
                          ? 'var(--m3-on-primary)'
                          : 'var(--m3-on-secondary-container)',
                    }}
                  >
                    <Keyboard className="h-3.5 w-3.5" />
                    <span className="tabular-nums">
                      {diagMode === 'keyboardtest'
                        ? lang === 'zh'
                          ? `键盘诊断中 (${diagSec}s)`
                          : `Keyboard test (${diagSec}s)`
                        : lang === 'zh'
                          ? '20s 键盘注入诊断'
                          : '20s Keyboard Test'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRestoreCursor}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer text-white bg-red-600 hover:bg-red-700 transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{lang === 'zh' ? '紧急恢复系统光标' : 'Emergency Restore Cursor'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setLogs([]);
                    showToast(lang === 'zh' ? '已清空日志视图' : 'Cleared log view');
                  }}
                  className="text-xs font-medium cursor-pointer hover:underline"
                  style={{ color: 'var(--m3-muted)' }}
                >
                  {lang === 'zh' ? '清空视图' : 'Clear'}
                </button>
              </section>

              <section className="ph-surface rounded-2xl p-5 flex-1 flex flex-col min-h-[300px]">
                <h3 className="text-[15px] font-semibold mb-3">
                  %TEMP%\PrivacyHelper.log
                </h3>
                <div
                  ref={logContainerRef}
                  className="ph-scroll font-mono-tabular flex-1 overflow-y-auto rounded-xl p-4 text-xs leading-relaxed select-text"
                  style={{
                    backgroundColor: '#090b10',
                    color: '#d4d4d8',
                    border: '1px solid var(--m3-outline)',
                    maxHeight: 420,
                  }}
                >
                  {logs.length === 0 ? (
                    <div className="text-zinc-500">
                      {lang === 'zh' ? '暂无日志记录，操作面板或启动诊断后将实时输出。' : 'No log entries yet.'}
                    </div>
                  ) : (
                    logs.map((line) => (
                      <div key={line.id} className="whitespace-pre-wrap break-all">
                        <span className="text-zinc-500">[{line.time}] </span>
                        <span
                          className={
                            line.level === 'warn'
                              ? 'text-amber-400'
                              : line.level === 'action'
                                ? 'text-sky-300'
                                : 'text-zinc-300'
                          }
                        >
                          {line.message}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </>
          )}
        </div>
      </main>

      {/* Floating Tray Panel simulator */}
      <TrayPopup
        open={trayOpen}
        onClose={() => setTrayOpen(false)}
        lang={lang}
        running={running}
        testMode={testMode}
        remainingSec={remainingSec}
        blockMouse={blockMouse}
        blockKeyboard={blockKeyboard}
        hideCursor={hideCursor}
        hotkeys={hotkeys}
        onToggleRun={handleToggleRun}
        onStartTest={handleStartTest}
        onSwitchMouse={handleSwitchMouse}
        onSwitchKeyboard={handleSwitchKeyboard}
        onSwitchCursor={handleSwitchCursor}
        onRestoreCursor={handleRestoreCursor}
      />
    </div>
  );
}

export default App;
