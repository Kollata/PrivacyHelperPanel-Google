import React from 'react';
import { ArrowUpRight, Play, RotateCcw, Square, Timer, X } from 'lucide-react';
import { ToggleSwitch } from './ToggleSwitch';
import type { HotkeyState, Lang } from '../lib/types';

interface TrayPopupProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  running: boolean;
  testMode: boolean;
  remainingSec: number;
  blockMouse: boolean;
  blockKeyboard: boolean;
  hideCursor: boolean;
  hotkeys: HotkeyState;
  onToggleRun: () => void;
  onStartTest: () => void;
  onSwitchMouse: (val: boolean) => void;
  onSwitchKeyboard: (val: boolean) => void;
  onSwitchCursor: (val: boolean) => void;
  onRestoreCursor: () => void;
}

export const TrayPopup: React.FC<TrayPopupProps> = ({
  open,
  onClose,
  lang,
  running,
  testMode,
  remainingSec,
  blockMouse,
  blockKeyboard,
  hideCursor,
  hotkeys,
  onToggleRun,
  onStartTest,
  onSwitchMouse,
  onSwitchKeyboard,
  onSwitchCursor,
  onRestoreCursor,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 w-[324px] rounded-2xl p-4 shadow-2xl transition-all duration-200"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--m3-surface-mid) 92%, transparent)',
        backdropFilter: 'blur(24px)',
        border: '1px solid var(--m3-outline)',
        color: 'var(--m3-text)',
      }}
      role="dialog"
      aria-label={lang === 'zh' ? '托盘浮窗预览' : 'Tray Popup Preview'}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 font-semibold text-sm">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: running ? '#10b981' : '#71717a' }}
          />
          <span>PrivacyHelper</span>
          <span className="text-[11px] font-normal" style={{ color: 'var(--m3-muted)' }}>
            · {lang === 'zh' ? '托盘浮窗' : 'Tray'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors hover:opacity-80"
            style={{
              backgroundColor: 'var(--m3-surface-high)',
              color: 'var(--m3-text)',
            }}
          >
            <span>{lang === 'zh' ? '主界面' : 'Console'}</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'zh' ? '关闭托盘浮窗' : 'Close tray preview'}
            className="grid h-6 w-6 place-items-center rounded-md cursor-pointer transition-colors hover:opacity-80"
            style={{ color: 'var(--m3-muted)' }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggleRun}
        className="w-full mb-3 flex items-center justify-center gap-2 rounded-lg py-2.5 px-4 text-[13px] font-semibold cursor-pointer transition-opacity hover:opacity-90"
        style={{
          backgroundColor: running ? '#dc2626' : 'var(--m3-primary)',
          color: running ? '#ffffff' : 'var(--m3-on-primary)',
        }}
      >
        {running ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
        <span className="whitespace-nowrap">
          {running
            ? testMode
              ? lang === 'zh'
                ? `退出测试 (${remainingSec}s)`
                : `Stop Test (${remainingSec}s)`
              : lang === 'zh'
                ? `退出隐私屏 (${hotkeys.hotkeyExit})`
                : `Stop Overlay (${hotkeys.hotkeyExit})`
            : lang === 'zh'
              ? `开启隐私屏 (${hotkeys.hotkeyToggle})`
              : `Start Overlay (${hotkeys.hotkeyToggle})`}
        </span>
      </button>

      <div className="flex flex-col gap-2 mb-3">
        <div
          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs"
          style={{ backgroundColor: 'var(--m3-surface-high)' }}
        >
          <span>
            {lang === 'zh' ? '阻断鼠标' : 'Block Mouse'}{' '}
            <span className="font-mono-tabular opacity-65">({hotkeys.hotkeyMouse})</span>
          </span>
          <ToggleSwitch checked={blockMouse} onChange={onSwitchMouse} label="Block Mouse" />
        </div>
        <div
          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs"
          style={{ backgroundColor: 'var(--m3-surface-high)' }}
        >
          <span>
            {lang === 'zh' ? '阻断键盘' : 'Block Keyboard'}{' '}
            <span className="font-mono-tabular opacity-65">({hotkeys.hotkeyKeyboard})</span>
          </span>
          <ToggleSwitch checked={blockKeyboard} onChange={onSwitchKeyboard} label="Block Keyboard" />
        </div>
        <div
          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs"
          style={{ backgroundColor: 'var(--m3-surface-high)' }}
        >
          <span>
            {lang === 'zh' ? '隐藏光标' : 'Hide Cursor'}{' '}
            <span className="font-mono-tabular opacity-65">({hotkeys.hotkeyCursor})</span>
          </span>
          <ToggleSwitch checked={hideCursor} onChange={onSwitchCursor} label="Hide Cursor" />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onStartTest}
          disabled={running}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          style={{
            backgroundColor: 'var(--m3-secondary-container)',
            color: 'var(--m3-on-secondary-container)',
          }}
        >
          <Timer className="h-3.5 w-3.5" />
          <span>{lang === 'zh' ? '10s 测试' : '10s Test'}</span>
        </button>
        <button
          type="button"
          onClick={onRestoreCursor}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-medium cursor-pointer transition-colors"
          style={{
            backgroundColor: 'var(--m3-surface-high)',
            color: 'var(--m3-text)',
            border: '1px solid var(--m3-outline)',
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{lang === 'zh' ? '恢复光标' : 'Restore'}</span>
        </button>
      </div>
    </div>
  );
};
