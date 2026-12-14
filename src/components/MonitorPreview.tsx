import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CursorMode, Lang, MonitorItem, PerspectiveMode, TopologyPresetId } from '../lib/types';
import { TOPOLOGY_PRESETS } from '../lib/constants';
import hostDesktopWallpaper from '../assets/images/host_desktop_wallpaper_1797220440677.jpg';

interface MonitorPreviewProps {
  lang: Lang;
  monitors: MonitorItem[];
  topologyId: TopologyPresetId;
  onTopologyChange: (id: TopologyPresetId) => void;
  perspective: PerspectiveMode;
  onPerspectiveChange: (mode: PerspectiveMode) => void;
  overlayPreviewSrc: string;
  hideCursor: boolean;
  cursorMode: CursorMode;
  running: boolean;
}

export const MonitorPreview: React.FC<MonitorPreviewProps> = ({
  lang,
  monitors,
  topologyId,
  onTopologyChange,
  perspective,
  onPerspectiveChange,
  overlayPreviewSrc,
  hideCursor,
  cursorMode,
  running,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ w: 420, h: 164 });
  const [wallpaperFailed, setWallpaperFailed] = useState(false);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(() => {
    if (!monitors.length) return [];
    const minX = Math.min(...monitors.map((m) => m.x));
    const minY = Math.min(...monitors.map((m) => m.y));
    const maxX = Math.max(...monitors.map((m) => m.x + m.width));
    const maxY = Math.max(...monitors.map((m) => m.y + m.height));
    const totalW = Math.max(1, maxX - minX);
    const totalH = Math.max(1, maxY - minY);
    const availW = Math.max(80, stageSize.w - 28);
    const availH = Math.max(60, stageSize.h - 20);
    const scale = Math.min(availW / totalW, availH / totalH);
    const offsetX = (stageSize.w - totalW * scale) / 2;
    const offsetY = (stageSize.h - totalH * scale) / 2;
    const gap = monitors.length > 1 ? 8 : 0;

    return monitors.map((m, idx) => ({
      ...m,
      idx,
      style: {
        left: `${offsetX + (m.x - minX) * scale + gap / 2}px`,
        top: `${offsetY + (m.y - minY) * scale + gap / 2}px`,
        width: `${Math.max(36, m.width * scale - gap)}px`,
        height: `${Math.max(30, m.height * scale - gap)}px`,
      },
    }));
  }, [monitors, stageSize]);

  const virtualDesktopSize = useMemo(() => {
    if (!monitors.length) return '';
    const minX = Math.min(...monitors.map((m) => m.x));
    const minY = Math.min(...monitors.map((m) => m.y));
    const maxX = Math.max(...monitors.map((m) => m.x + m.width));
    const maxY = Math.max(...monitors.map((m) => m.y + m.height));
    return `${maxX - minX}×${maxY - minY}`;
  }, [monitors]);

  const hasPrimary = layout.some((m) => m.isPrimary);
  const showCursor =
    perspective === 'remote'
      ? !(hideCursor && cursorMode === 'replace')
      : !hideCursor;

  const statusText = useMemo(() => {
    if (perspective === 'remote') {
      return lang === 'zh'
        ? '远控端视角 · 本机真实桌面壁纸（WDA 排除遮罩）'
        : 'Remote view · Host desktop wallpaper (WDA excluded)';
    }
    if (overlayPreviewSrc) {
      return lang === 'zh'
        ? '物理屏视角 · 本地自定义壁纸遮罩'
        : 'Physical view · Custom wallpaper mask';
    }
    return lang === 'zh' ? '物理屏视角 · 纯黑省电遮罩' : 'Physical view · Pure black mask';
  }, [lang, perspective, overlayPreviewSrc]);

  return (
    <div className="ph-surface rounded-2xl p-5 flex flex-col gap-3.5 h-full">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-[15px] font-semibold tracking-tight">
            {lang === 'zh' ? '多显示器效果实时预览' : 'Multi-Monitor Live Preview'}
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--m3-muted)' }}>
            {lang === 'zh'
              ? '等比拓扑缩放，模拟物理屏与远控端画面'
              : 'Proportional topology scaling across physical and remote views'}
          </p>
        </div>
        <div
          className="inline-flex rounded-lg p-1 gap-1 shrink-0"
          style={{ backgroundColor: 'var(--m3-surface-low)' }}
        >
          <button
            type="button"
            onClick={() => onPerspectiveChange('local')}
            className="px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            style={{
              backgroundColor: perspective === 'local' ? 'var(--m3-primary)' : 'transparent',
              color: perspective === 'local' ? 'var(--m3-on-primary)' : 'var(--m3-muted)',
            }}
          >
            {lang === 'zh' ? '物理屏视角' : 'Physical'}
          </button>
          <button
            type="button"
            onClick={() => onPerspectiveChange('remote')}
            className="px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            style={{
              backgroundColor: perspective === 'remote' ? 'var(--m3-primary)' : 'transparent',
              color: perspective === 'remote' ? 'var(--m3-on-primary)' : 'var(--m3-muted)',
            }}
          >
            {lang === 'zh' ? '远控端视角' : 'Remote'}
          </button>
        </div>
      </div>

      {/* Stage */}
      <div
        className="rounded-xl p-3 flex flex-col gap-2.5 flex-1 min-h-[196px] justify-between"
        style={{
          backgroundColor: 'hsl(var(--m3-hue), 20%, 6%)',
          border: '1px solid var(--m3-outline)',
          color: '#e4e4e7',
        }}
      >
        <div ref={stageRef} className="relative h-[164px] w-full overflow-hidden">
          {layout.map((m) => (
            <div
              key={m.id}
              className="absolute rounded-lg overflow-hidden bg-black transition-[left,top,width,height] duration-200"
              style={{
                ...m.style,
                border: running
                  ? '1.5px solid hsla(158, 70%, 55%, 0.55)'
                  : '1.5px solid rgba(255,255,255,0.22)',
                boxShadow: '0 8px 22px rgba(0,0,0,0.48)',
              }}
            >
              {/* Remote desktop simulation layer */}
              <div
                className="absolute inset-0 transition-opacity duration-200"
                style={{ opacity: perspective === 'remote' ? 1 : 0 }}
              >
                {!wallpaperFailed ? (
                  <img
                    src={hostDesktopWallpaper}
                    alt={lang === 'zh' ? '本机桌面壁纸' : 'Host desktop wallpaper'}
                    referrerPolicy="no-referrer"
                    onError={() => setWallpaperFailed(true)}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <div
                    className="absolute inset-0"
                    style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' }}
                  />
                )}
                <div className="relative z-10 flex h-full flex-col justify-between p-2">
                  <div
                    className="h-[58%] rounded-md p-1.5 flex flex-col gap-1"
                    style={{
                      backgroundColor: 'rgba(15,23,42,0.52)',
                      backdropFilter: 'blur(4px)',
                      border: '1px solid rgba(255,255,255,0.18)',
                    }}
                  >
                    <div className="h-[4px] w-[42%] rounded-full bg-sky-400/60" />
                    <div className="h-[4px] w-[72%] rounded-full bg-white/30" />
                    <div className="h-[4px] w-[58%] rounded-full bg-white/20" />
                  </div>
                  <div
                    className="h-[11px] rounded"
                    style={{
                      backgroundColor: 'rgba(15,23,42,0.62)',
                      backdropFilter: 'blur(4px)',
                      border: '1px solid rgba(255,255,255,0.14)',
                    }}
                  />
                </div>
              </div>

              {/* Local custom wallpaper mask layer */}
              {perspective === 'local' && overlayPreviewSrc && (
                <img
                  src={overlayPreviewSrc}
                  alt={lang === 'zh' ? '自定义遮罩背景' : 'Custom mask wallpaper'}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 z-10 h-full w-full object-cover"
                />
              )}

              {/* Cursor ghost indicator */}
              {(m.isPrimary || (!hasPrimary && m.idx === 0)) && (
                <svg
                  className="pointer-events-none absolute top-[40%] left-[56%] z-20 h-[18px] w-[13px] transition-opacity duration-200"
                  viewBox="0 0 16 22"
                  fill="#ffffff"
                  stroke="#000000"
                  strokeWidth="1.2"
                  style={{ opacity: showCursor ? 1 : 0 }}
                  aria-hidden="true"
                >
                  <polygon points="1,1 1,17 5,13 9,20 11,19 7,12 13,12" />
                </svg>
              )}

              {/* Monitor label */}
              <div
                className="font-mono-tabular absolute bottom-1.5 left-1.5 z-20 truncate max-w-[calc(100%-12px)] rounded px-1.5 py-0.5 text-[10px] leading-tight text-zinc-100"
                style={{ backgroundColor: 'rgba(0,0,0,0.62)' }}
              >
                {m.name} · {m.width}×{m.height}
                {m.x < 0 ? ` (${m.x})` : ''}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-300/80 flex-wrap">
          <span className="tabular-nums">
            {lang === 'zh'
              ? `已识别 ${monitors.length} 台显示器 · 合并 ${virtualDesktopSize}`
              : `${monitors.length} display${monitors.length > 1 ? 's' : ''} · Virtual ${virtualDesktopSize}`}
          </span>
          <span className="truncate">{statusText}</span>
        </div>
      </div>

      {/* Topology simulator strip */}
      <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
        <span className="text-[11.5px]" style={{ color: 'var(--m3-muted)' }}>
          {lang === 'zh' ? '模拟拓扑：' : 'Topology:'}
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {(Object.keys(TOPOLOGY_PRESETS) as TopologyPresetId[]).map((id) => {
            const p = TOPOLOGY_PRESETS[id];
            const active = topologyId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTopologyChange(id)}
                className="px-2.5 py-1 rounded-md text-[11.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--m3-secondary-container)' : 'transparent',
                  color: active ? 'var(--m3-on-secondary-container)' : 'var(--m3-muted)',
                  border: active ? '1px solid transparent' : '1px solid var(--m3-outline)',
                }}
              >
                {lang === 'zh' ? p.labelZh : p.labelEn}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
