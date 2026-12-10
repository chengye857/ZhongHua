import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { DemoStudioEngine } from '../scene/DemoStudioEngine';
import {
  DEMO_CATALOG,
  DemoActId,
  DemoActStatus,
} from '../scene/acts/types';
import { MiniArmillaryButton } from './MiniArmillaryButton';

const INITIAL_STATUS: DemoActStatus = {
  eyebrow: '序幕 · 穹宇星河',
  title: '华夏八境',
  subtitle: '仰观星汉垂象 · 俯察八境山河',
  progressLabel: '星河漫游 00%',
  hint: '滑动滚轮或拖动底部进度条预览动效 · 点击右下角微型浑天仪进入观象台',
  isLightTheme: false,
  supportsDrag: false,
};

const OBSERVATORY_QUADRANTS = [
  { label: '东方苍龙', sectorIdx: 0 },
  { label: '南方朱雀', sectorIdx: 2 },
  { label: '西方白虎', sectorIdx: 4 },
  { label: '北方玄武', sectorIdx: 6 },
];

const SUISHI_SEASONS = [
  { label: '春 · 清明', idx: 0 },
  { label: '夏 · 端午', idx: 1 },
  { label: '秋 · 中秋', idx: 2 },
  { label: '冬 · 守岁', idx: 3 },
];

interface DemoStudioAppProps {
  onOpenLegacyApp: () => void;
}

export const DemoStudioApp: React.FC<DemoStudioAppProps> = ({
  onOpenLegacyApp,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DemoStudioEngine | null>(null);

  const [activeId, setActiveId] = useState<DemoActId>(() => {
    const param = new URLSearchParams(window.location.search).get('act') as DemoActId | null;
    if (param && DEMO_CATALOG.some((item) => item.id === param)) {
      return param;
    }
    return 'starfield';
  });

  const [status, setStatus] = useState<DemoActStatus>(INITIAL_STATUS);
  const [progress, setProgress] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [selectedSector, setSelectedSector] = useState<number | null>(null);
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);

  useEffect(() => {
    if (!hostRef.current) return;
    const engine = new DemoStudioEngine(hostRef.current, activeId, {
      onStatus: (nextStatus, nextProgress) => {
        setStatus(nextStatus);
        setProgress(nextProgress);
      },
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectAct = useCallback((id: DemoActId) => {
    setActiveId(id);
    setProgress(0);
    setAutoPlay(false);
    setSelectedSector(null);
    setSelectedSeason(null);
    engineRef.current?.setAutoPlay(false);
    engineRef.current?.selectAct(id);

    const url = new URL(window.location.href);
    url.searchParams.set('act', id);
    window.history.replaceState({}, '', url.toString());
  }, []);

  const stepAct = useCallback(
    (delta: number) => {
      const idx = DEMO_CATALOG.findIndex((c) => c.id === activeId);
      const next = DEMO_CATALOG[(idx + delta + DEMO_CATALOG.length) % DEMO_CATALOG.length];
      handleSelectAct(next.id);
    },
    [activeId, handleSelectAct],
  );

  // Keyboard shortcuts: Left/Right arrows switch acts, Space toggles autoplay
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') stepAct(1);
      else if (e.key === 'ArrowLeft') stepAct(-1);
      else if (e.key === ' ') {
        e.preventDefault();
        setAutoPlay((prev) => {
          const next = !prev;
          engineRef.current?.setAutoPlay(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stepAct]);

  const handleScrub = (val: number) => {
    setAutoPlay(false);
    engineRef.current?.setAutoPlay(false);
    setProgress(val);
    engineRef.current?.setProgress(val);
  };

  const handleToggleAutoPlay = () => {
    const next = !autoPlay;
    setAutoPlay(next);
    engineRef.current?.setAutoPlay(next);
  };

  const isLight = status.isLightTheme;
  const activeMeta = DEMO_CATALOG.find((c) => c.id === activeId) ?? DEMO_CATALOG[0];

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none">
      {/* Persistent Three.js Canvas */}
      <div ref={hostRef} aria-hidden="true" />

      {/* Subtle atmospheric vignette & Xuan film grain */}
      <div className="vignette-layer" />
      <div className="film-grain-layer" />

      {/* =================================================================== */}
      {/* Top Demo Studio Switcher Bar (序幕 + 浑仪 + 01~08 八境专属 Demo)      */}
      {/* =================================================================== */}
      <header
        data-ui-interactive="true"
        className={`fixed inset-x-0 top-0 z-50 border-b backdrop-blur-md transition-colors duration-500 ${
          isLight
            ? 'border-[#1A1916]/12 bg-[#F2EADA]/86 text-[#1A1916]'
            : 'border-[#D4B278]/16 bg-[#07090F]/76 text-[#F4EFE6]'
        }`}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 md:px-6">
          <div className="flex shrink-0 items-center gap-2.5">
            <span className="seal-badge grid h-6 w-6 place-items-center text-[11px] font-semibold">
              华
            </span>
            <span className="text-xs font-medium tracking-[0.3em] md:text-sm">
              华夏八境 · 分幕效果 Demo
            </span>
          </div>

          {/* 10-Demo Horizontal Switcher */}
          <nav
            aria-label="分幕预览切换"
            data-allow-scroll="true"
            className="flex flex-1 items-center gap-1 overflow-x-auto px-1 py-0.5"
          >
            {DEMO_CATALOG.map((item) => {
              const active = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectAct(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-2.5 py-1 text-xs tracking-[0.12em] transition-all duration-200 ${
                    active
                      ? isLight
                        ? 'border-[#2E5A58] bg-[#2E5A58] text-[#F5EFE2]'
                        : 'border-[#F2C97D]/75 bg-[#F2C97D]/18 text-[#FFE4A8]'
                      : isLight
                        ? 'border-[#1A1916]/12 bg-[#FAF5EB]/70 text-[#1A1916]/72 hover:border-[#2E5A58]/50 hover:text-[#1A1916]'
                        : 'border-[#F4EFE6]/10 bg-[#12151E]/55 text-[#F4EFE6]/68 hover:border-[#D4B278]/45 hover:text-[#F4EFE6]'
                  }`}
                >
                  <span className="font-mono-sc text-[10px] opacity-80">
                    {item.orderLabel}
                  </span>
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>

          {/* Switch back to existing 5-Act App */}
          <button
            type="button"
            onClick={onOpenLegacyApp}
            className={`hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-3 py-1 text-[11px] tracking-[0.14em] transition-colors lg:inline-flex ${
              isLight
                ? 'border-[#1A1916]/18 text-[#1A1916]/80 hover:border-[#1A1916]/50'
                : 'border-[#D4B278]/25 text-[#D4B278]/90 hover:border-[#D4B278]/70 hover:text-[#FFE4A8]'
            }`}
          >
            <span>原版首页</span>
          </button>
        </div>
      </header>

      {/* =================================================================== */}
      {/* Starfield Prologue Center Typography (Zero Clutter Over Milky Way)  */}
      {/* =================================================================== */}
      {activeId === 'starfield' && (
        <section className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
          <div className="mb-4 text-xs tracking-[0.48em] text-[#8ED6D2]/88">
            敦煌岩彩星穹 · 二十八宿垂象
          </div>
          <h1
            className="font-light text-[#F7F1E5] drop-shadow-[0_6px_32px_rgba(0,0,0,0.65)]"
            style={{
              fontSize: 'clamp(3.2rem, 8vw, 7rem)',
              letterSpacing: '0.36em',
              paddingLeft: '0.36em',
              lineHeight: 1.12,
            }}
          >
            华夏八境
          </h1>
          <p className="mt-6 text-xs tracking-[0.38em] text-[#F2D8A3]/78 md:text-sm">
            神话 · 岁时 · 营造 · 丹青 · 华服 · 梨园 · 珍馐 · 百工
          </p>
        </section>
      )}

      {/* =================================================================== */}
      {/* Bottom-Right Miniature Armillary Launcher (shown on Starfield)      */}
      {/* =================================================================== */}
      {activeId === 'starfield' && (
        <div className="fixed bottom-24 right-5 z-40 md:bottom-24 md:right-8">
          <MiniArmillaryButton onClick={() => handleSelectAct('observatory')} />
        </div>
      )}

      {/* =================================================================== */}
      {/* Top-Left Curatorial Act Title Plate (for Acts 01-08 & Observatory)  */}
      {/* =================================================================== */}
      {activeId !== 'starfield' && (
        <section
          className={`pointer-events-none fixed left-5 top-16 z-30 max-w-md md:left-8 md:top-20 ${
            isLight ? 'xuan-surface px-4 py-3.5' : ''
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2 w-2 rounded-[2px]"
              style={{ backgroundColor: activeMeta.accent }}
            />
            <span
              className={`text-[11px] font-medium tracking-[0.24em] ${
                isLight ? 'text-[#2E5A58]' : 'text-[#D8B46D]'
              }`}
            >
              {status.eyebrow}
            </span>
          </div>
          <h2
            className={`mt-1.5 text-2xl font-normal tracking-[0.2em] md:text-3xl ${
              isLight ? 'text-[#1A1916]' : 'text-[#F5EFE4]'
            }`}
          >
            {status.title}
          </h2>
          <p
            className={`mt-2 text-xs leading-6 tracking-[0.06em] ${
              isLight ? 'text-[#1A1916]/78' : 'text-[#F4EFE6]/72'
            }`}
          >
            {status.subtitle}
          </p>
          {status.extraBadge && (
            <div
              className={`mt-2.5 inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-0.5 text-[11px] tracking-[0.14em] ${
                isLight
                  ? 'border-[#2E5A58]/30 bg-[#2E5A58]/10 text-[#2E5A58]'
                  : 'border-[#D8B46D]/28 bg-[#0D1018]/65 text-[#E8C882]'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              <span>{status.extraBadge}</span>
            </div>
          )}
        </section>
      )}

      {/* =================================================================== */}
      {/* Observatory Automatic Astronomy Narration Card & Back Button        */}
      {/* =================================================================== */}
      {activeId === 'observatory' && status.observatory && (
        <>
          <div
            data-ui-interactive="true"
            className="fixed right-5 top-16 z-40 md:right-8 md:top-20"
          >
            <button
              type="button"
              onClick={() => handleSelectAct('starfield')}
              className="lacquer-glass inline-flex items-center gap-2 px-4 py-2 text-xs tracking-[0.2em] text-[#F2C97D] transition-colors hover:border-[#F2C97D]/70 hover:text-[#FFF2CE]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>返归绚烂星空</span>
            </button>
          </div>

          <aside
            data-ui-interactive="true"
            className="lacquer-glass fixed bottom-24 left-5 z-35 w-[min(360px,90vw)] border-[#F2C97D]/28 bg-[#080F1E]/82 p-4 md:bottom-24 md:left-8"
          >
            <div className="flex items-center justify-between text-[11px] tracking-[0.2em]">
              <span style={{ color: status.observatory.color }}>
                {status.observatory.quadrant}
              </span>
              <span className="font-mono-sc text-[#F2C97D]/80">
                应 · {status.observatory.realmName}境
              </span>
            </div>
            <div className="mt-1.5 text-lg font-medium tracking-[0.18em] text-[#F6F0E4]">
              {status.observatory.mansion}
            </div>
            <div className="mt-1 text-xs tracking-[0.16em] text-[#D8B46D]/90">
              节气：{status.observatory.solarTerm}
            </div>
            <p className="mt-2 text-xs leading-5 text-[#F4EFE6]/74">
              {status.observatory.desc}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#F2C97D]/15 pt-2.5 font-mono-sc text-[11px]">
              <div>
                <span className="text-[#F4EFE6]/45">去极度 </span>
                <span className="text-[#8CD9D2]">{status.observatory.polarDist}</span>
              </div>
              <div>
                <span className="text-[#F4EFE6]/45">入宿度 </span>
                <span className="text-[#F2C97D]">{status.observatory.entryDeg}</span>
              </div>
            </div>
          </aside>
        </>
      )}

      {/* =================================================================== */}
      {/* Real-Time 3D Projected Artifact Callouts (Yingzao/Huafu/Baigong)    */}
      {/* =================================================================== */}
      {status.callouts && status.callouts.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-30" aria-hidden="true">
          {status.callouts.map((node) => (
            <div
              key={node.id}
              className="artifact-anno"
              style={{
                opacity: node.opacity,
                transform: `translate3d(${node.x}px, ${node.y}px, 0)`,
              }}
            >
              <div className="flex items-start gap-2">
                <div className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#D4B278]" />
                <div className="h-px w-6 shrink-0 translate-y-2 bg-[#D4B278]/65" />
                <div className="lacquer-glass px-2.5 py-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-sc text-[10px] text-[#D4B278]">
                      {node.code}
                    </span>
                    <span className="whitespace-nowrap text-xs font-medium tracking-[0.14em] text-[#F4EFE6]">
                      {node.label}
                    </span>
                  </div>
                  <div className="mt-0.5 whitespace-nowrap text-[10px] text-[#F4EFE6]/65">
                    {node.detail}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* =================================================================== */}
      {/* Bottom Interactive Timeline Scrubber & Act-Specific Controls        */}
      {/* =================================================================== */}
      <footer
        data-ui-interactive="true"
        className={`fixed bottom-4 left-1/2 z-45 w-[min(980px,94vw)] -translate-x-1/2 rounded-[6px] border px-4 py-3 backdrop-blur-md transition-colors duration-500 ${
          isLight
            ? 'xuan-surface text-[#1A1916]'
            : 'lacquer-glass border-[#D4B278]/20 bg-[#0A0C12]/82 text-[#F4EFE6]'
        }`}
      >
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
          {/* Left: Prev / AutoPlay / Next + Scrubber */}
          <div className="flex flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={() => stepAct(-1)}
              aria-label="上一幕 Demo"
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-[4px] border transition-colors ${
                isLight
                  ? 'border-[#1A1916]/18 hover:border-[#2E5A58] hover:text-[#2E5A58]'
                  : 'border-[#F4EFE6]/14 hover:border-[#D4B278] hover:text-[#D4B278]'
              }`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleAutoPlay}
              aria-label={autoPlay ? '暂停自动演进' : '自动演示本幕'}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border px-2.5 text-xs tracking-[0.12em] transition-colors ${
                autoPlay
                  ? 'border-[#D4B278] bg-[#D4B278]/20 text-[#FFE2A0]'
                  : isLight
                    ? 'border-[#1A1916]/18 text-[#1A1916] hover:border-[#2E5A58]'
                    : 'border-[#F4EFE6]/14 text-[#F4EFE6]/85 hover:border-[#D4B278]'
              }`}
            >
              {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{autoPlay ? '演示中' : '自动演示'}</span>
            </button>

            <div className="flex flex-1 items-center gap-3">
              <input
                type="range"
                min={0}
                max={1000}
                value={Math.round(progress * 1000)}
                onChange={(e) => handleScrub(Number(e.target.value) / 1000)}
                aria-label="拖动预览本幕进度"
                className="gilded-range flex-1"
              />
              <span
                className={`w-28 shrink-0 text-right font-mono-sc text-[11px] ${
                  isLight ? 'text-[#2E5A58]' : 'text-[#D8B46D]'
                }`}
              >
                {status.progressLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={() => stepAct(1)}
              aria-label="下一幕 Demo"
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-[4px] border transition-colors ${
                isLight
                  ? 'border-[#1A1916]/18 hover:border-[#2E5A58] hover:text-[#2E5A58]'
                  : 'border-[#F4EFE6]/14 hover:border-[#D4B278] hover:text-[#D4B278]'
              }`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Right: Contextual Controls per Act */}
          <div className="flex flex-wrap items-center gap-1.5">
            {activeId === 'observatory' && (
              <>
                {OBSERVATORY_QUADRANTS.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => {
                      const next = selectedSector === q.sectorIdx ? null : q.sectorIdx;
                      setSelectedSector(next);
                      engineRef.current?.triggerActAction('focusSector', next);
                    }}
                    className={`rounded-[4px] border px-2 py-1 text-[11px] tracking-[0.1em] transition-colors ${
                      selectedSector === q.sectorIdx
                        ? 'border-[#F2C97D] bg-[#F2C97D]/20 text-[#FFE2A0]'
                        : 'border-[#F4EFE6]/14 text-[#F4EFE6]/72 hover:border-[#F2C97D]/50'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerActAction('toggleSightline')}
                  className="inline-flex items-center gap-1 rounded-[4px] border border-[#F4EFE6]/16 px-2.5 py-1 text-[11px] text-[#F4EFE6]/80 hover:border-[#F2C97D]"
                >
                  {status.observatory?.sightlineVisible ? (
                    <Eye className="h-3 w-3 text-[#F2C97D]" />
                  ) : (
                    <EyeOff className="h-3 w-3" />
                  )}
                  <span>观象视线</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerActAction('replayIntro')}
                  className="inline-flex items-center gap-1 rounded-[4px] border border-[#F2C97D]/45 bg-[#F2C97D]/12 px-2.5 py-1 text-[11px] text-[#FFE2A0] hover:bg-[#F2C97D]/24"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>重播入场</span>
                </button>
              </>
            )}

            {activeId === 'suishi' && (
              <>
                {SUISHI_SEASONS.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      const next = selectedSeason === s.idx ? null : s.idx;
                      setSelectedSeason(next);
                      engineRef.current?.triggerActAction('setSeason', next);
                    }}
                    className={`rounded-[4px] border px-2 py-1 text-[11px] tracking-[0.1em] transition-colors ${
                      selectedSeason === s.idx
                        ? 'border-[#C99E4E] bg-[#C99E4E]/22 text-[#FFE2A0]'
                        : 'border-[#F4EFE6]/14 text-[#F4EFE6]/72 hover:border-[#C99E4E]/55'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </>
            )}

            {(activeId === 'yingzao' || activeId === 'huafu' || activeId === 'baigong') && (
              <button
                type="button"
                onClick={() => engineRef.current?.triggerActAction('toggleExplode')}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#D4B278]/45 bg-[#D4B278]/14 px-3 py-1 text-xs tracking-[0.14em] text-[#FFE2A0] hover:bg-[#D4B278]/26"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>一键拆解 / 合拢</span>
              </button>
            )}

            {activeId !== 'starfield' && activeId !== 'observatory' && (
              <button
                type="button"
                onClick={() => handleSelectAct('observatory')}
                className={`inline-flex items-center gap-1 rounded-[4px] border px-2.5 py-1 text-[11px] tracking-[0.12em] transition-colors ${
                  isLight
                    ? 'border-[#2E5A58]/35 text-[#2E5A58] hover:bg-[#2E5A58]/10'
                    : 'border-[#7BD2CC]/30 text-[#8CD9D2] hover:border-[#7BD2CC]'
                }`}
              >
                <Compass className="h-3 w-3" />
                <span>星穹浑仪</span>
              </button>
            )}
          </div>
        </div>

        <div
          className={`mt-2 flex items-center justify-between text-[11px] tracking-[0.08em] ${
            isLight ? 'text-[#1A1916]/62' : 'text-[#F4EFE6]/52'
          }`}
        >
          <span>{status.hint}</span>
          <span className="hidden md:inline">
            快捷键：← / → 切换幕次 · 空格自动演示
          </span>
        </div>
      </footer>
    </div>
  );
};
