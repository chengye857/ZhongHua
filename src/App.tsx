import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Eye,
  Layers,
  RotateCw,
  Stamp,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ARTIFACT_META,
  REALMS,
  SCROLL_CHAPTERS,
  RealmItem,
} from './data/realms';
import {
  EngineStateSnapshot,
  HuaxiaEngine,
  ProjectedAnnotation,
} from './scene/HuaxiaEngine';
import { SoundscapeEngine } from './utils/audioEngine';
import { useSealVault } from './hooks/useSealVault';
import { RealmPavilionModal } from './components/RealmPavilionModal';
import { DynastyCapsuleModal } from './components/DynastyCapsuleModal';
import { SealVaultModal } from './components/SealVaultModal';

const ACT_TITLES: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: '第一幕 · 八方浑天',
  2: '第二幕 · 八境巡礼',
  3: '第三幕 · 咫尺千里',
  4: '第四幕 · 格物匠心',
  5: '第五幕 · 穹宇重楼',
};

const INITIAL_SNAPSHOT: EngineStateSnapshot = {
  act: 1,
  progress: 0,
  act1Progress: 0,
  closestRealmIdx: 0,
  scrollChapterIdx: 0,
  scrollRulerPct: 0,
  explodePct: 0,
  ascendFactor: 0,
  darkIrisOpacity: 0,
  hallFlashOpacity: 0,
  gateIdx: 0,
  hudDepthLabel: '浑天入轨 00%',
  isSilkTheme: false,
  isDragging: false,
  isDragMode: false,
  hoveredMonolithRealm: null,
};

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const scrollTrackRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HuaxiaEngine | null>(null);
  const audioRef = useRef<SoundscapeEngine | null>(null);
  const cursorDotRef = useRef<HTMLDivElement | null>(null);
  const cursorRingRef = useRef<HTMLDivElement | null>(null);

  const [snapshot, setSnapshot] = useState<EngineStateSnapshot>(INITIAL_SNAPSHOT);
  const [annotations, setAnnotations] = useState<ProjectedAnnotation[]>([]);
  const [selectedArtifactIdx, setSelectedArtifactIdx] = useState(0);
  const [act4DockOpen, setAct4DockOpen] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(false);

  // Preloader state (auto-skipped if returning directly to Act 5 via URL query)
  const [preloaderDone, setPreloaderDone] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('act') === '5';
  });
  const [preloaderProgress, setPreloaderProgress] = useState(0);

  // Portal transition curtain, Global Modals & active Realm Pavilion Modal
  const [portalCurtainLabel, setPortalCurtainLabel] = useState<string | null>(null);
  const [capsuleOpen, setCapsuleOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [pavilionState, setPavilionState] = useState<{
    realm: RealmItem;
    sub: string;
    originAct: 2 | 5;
  } | null>(null);

  const [cursorHovered, setCursorHovered] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

  const playStampThud = useCallback(() => {
    audioRef.current?.playStampThud();
  }, []);

  const sealVault = useSealVault(playStampThud);

  const anyModalOpen = Boolean(pavilionState || capsuleOpen || vaultOpen);

  // Pause Lenis scroll & restore native interactive cursors whenever any full-screen overlay is open
  useEffect(() => {
    engineRef.current?.setScrollPaused(anyModalOpen);
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (isFinePointer) {
      document.body.classList.toggle('custom-cursor-enabled', !anyModalOpen);
    }
  }, [anyModalOpen]);

  const handleJumpToRealm = useCallback((realmCode: string, sub?: string) => {
    const target = REALMS.find((r) => r.code === realmCode);
    if (!target) return;
    setCapsuleOpen(false);
    setVaultOpen(false);
    setPavilionState({
      realm: target,
      sub: sub && target.subs.includes(sub as never) ? sub : target.subs[0],
      originAct: snapshot.act === 5 ? 5 : 2,
    });
  }, [snapshot.act]);

  // Initialize Soundscape + persistent Three.js HuaxiaEngine once
  useEffect(() => {
    const soundscape = new SoundscapeEngine();
    audioRef.current = soundscape;

    if (!canvasHostRef.current || !scrollTrackRef.current) return;

    const engine = new HuaxiaEngine(
      canvasHostRef.current,
      scrollTrackRef.current,
      {
        onStateChange: (next) => setSnapshot(next),
        onAnnotationsUpdate: (nodes) => setAnnotations(nodes),
        onRealmClick: (realm, subCategory, originAct) => {
          setPortalCurtainLabel(null);
          setPavilionState({
            realm,
            sub: subCategory ?? realm.subs[0],
            originAct: originAct ?? 2,
          });
        },
        onActChange: (act) => {
          soundscape.setAct(act);
        },
        onGateChange: () => {
          soundscape.playWoodClick();
        },
        onReady: () => {
          setPreloaderProgress(100);
        },
        onContextStatusChange: (lost) => {
          setWebglLost(lost);
        },
      },
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
      soundscape.dispose();
      audioRef.current = null;
    };
  }, []);

  // Narrative Preloader choreography (concise 1.2s reveal)
  useEffect(() => {
    if (preloaderDone) return;
    const t1 = window.setTimeout(() => setPreloaderProgress(62), 160);
    const t2 = window.setTimeout(() => setPreloaderProgress(100), 620);
    const t3 = window.setTimeout(() => setPreloaderDone(true), 1250);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [preloaderDone]);

  // Custom desktop lagging cursor (automatically disabled on touch devices)
  useEffect(() => {
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (!isFinePointer) return;

    document.body.classList.add('custom-cursor-enabled');
    let rawX = window.innerWidth / 2;
    let rawY = window.innerHeight / 2;
    let ringX = rawX;
    let ringY = rawY;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      rawX = e.clientX;
      rawY = e.clientY;
      if (cursorDotRef.current) {
        cursorDotRef.current.style.transform = `translate3d(${rawX}px, ${rawY}px, 0) translate(-50%, -50%)`;
      }
      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(target?.closest('button, a, [role="button"]'));
      setCursorHovered(isInteractive);
    };

    const tick = () => {
      ringX += (rawX - ringX) * 0.16;
      ringY += (rawY - ringY) * 0.16;
      if (cursorRingRef.current) {
        cursorRingRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove);
    rafId = requestAnimationFrame(tick);

    return () => {
      document.body.classList.remove('custom-cursor-enabled');
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(rafId);
    };
  }, []);

  // Keyboard shortcut 'H' to toggle Act 4 bottom control dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'h' || e.key === 'H') && snapshot.act === 4) {
        setAct4DockOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snapshot.act]);

  const handleToggleAudio = useCallback(() => {
    if (!audioRef.current) return;
    const enabled = audioRef.current.toggle();
    setAudioEnabled(enabled);
    if (enabled) {
      audioRef.current.setAct(snapshot.act);
      audioRef.current.playGuqinNote(329.63, 0.08);
    }
  }, [snapshot.act]);

  const handleSelectArtifact = useCallback((idx: number) => {
    setSelectedArtifactIdx(idx);
    engineRef.current?.selectArtifact(idx);
    audioRef.current?.playWoodClick();
  }, []);

  const handleEnterHallGate = useCallback(
    (realm: RealmItem, subCategory?: string) => {
      audioRef.current?.playTempleBell();
      setPortalCurtainLabel(
        subCategory
          ? `穿门步入 · ${realm.name} / ${subCategory}`
          : `穿门步入 · ${realm.name}总览`,
      );
      engineRef.current?.enterGate(realm, subCategory);
    },
    [],
  );

  const handleClosePavilion = useCallback(() => {
    const origin = pavilionState?.originAct ?? 5;
    setPavilionState(null);
    if (origin === 5) {
      engineRef.current?.returnFromPortal();
    }
  }, [pavilionState]);

  const activeRealm = REALMS[snapshot.closestRealmIdx] ?? REALMS[0];
  const activeScrollChapter =
    SCROLL_CHAPTERS[snapshot.scrollChapterIdx] ?? SCROLL_CHAPTERS[0];
  const activeArtifact = ARTIFACT_META[selectedArtifactIdx] ?? ARTIFACT_META[0];
  const activeGateRealm = REALMS[snapshot.gateIdx] ?? REALMS[0];

  // Determine active meridian right-rail index
  const getActiveMeridianIdx = (): number => {
    if (snapshot.act === 1) return 0;
    if (snapshot.act === 2) return 1 + snapshot.closestRealmIdx;
    if (snapshot.act === 3) return 9;
    if (snapshot.act === 4) return 10;
    return 11;
  };
  const activeMeridianIdx = getActiveMeridianIdx();

  // Act 1 typography dive transform (scale 1 -> 1.55, tracking widens, blurs & fades)
  const act1Scale = 1 + snapshot.act1Progress * 0.52;
  const act1Opacity = Math.max(0, 1 - snapshot.act1Progress * 1.45);
  const act1Blur = snapshot.act1Progress * 12;

  const isSilk = snapshot.isSilkTheme;
  const cursorLabel = anyModalOpen
    ? ''
    : snapshot.hoveredMonolithRealm
      ? '细赏'
      : snapshot.isDragging
        ? '旋转中'
        : snapshot.isDragMode && !cursorHovered
          ? snapshot.act === 5
            ? '环视'
            : '360°'
          : '';

  return (
    <div className="relative w-full">
      {/* Persistent Single Full-Screen Three.js WebGL Canvas Container */}
      <div ref={canvasHostRef} aria-hidden="true" />

      {/* Graceful WebGL Context-Lost Fallback Backdrop */}
      {webglLost && (
        <div className="fixed inset-0 z-[5] flex flex-col items-center justify-center bg-[#0D0B0A] px-6 text-center">
          <div className="seal-badge grid h-12 w-12 place-items-center text-lg font-semibold">
            华
          </div>
          <p className="mt-5 text-base tracking-[0.28em] text-[#F4EFE6]">
            三维画境渲染暂歇
          </p>
          <p className="mt-2 max-w-md text-xs leading-6 text-[#F4EFE6]/65">
            图形上下文正在恢复，您仍可直接打开顶部「时空胶囊」「朱砂印匣」或下方展厅继续游历。
          </p>
        </div>
      )}

      {/* Subtle Vignette & Xuan Paper Grain Overlays */}
      <div className="vignette-layer" />
      <div className="film-grain-layer" />

      {/* Transition Curtain 1: Act 3 -> Act 4 Dark Iris */}
      <div
        className="pointer-events-none fixed inset-0 z-[43]"
        style={{
          background:
            'radial-gradient(circle at center, #0C0D10 0%, #060608 100%)',
          opacity: snapshot.darkIrisOpacity,
        }}
      />

      {/* Transition Curtain 2: Act 4 -> Act 5 Celestial Skylight Golden Overexposure */}
      <div
        className="pointer-events-none fixed inset-0 z-[45]"
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(255, 240, 206, 0.96) 0%, rgba(212, 178, 120, 0.85) 38%, rgba(12, 9, 7, 0.95) 100%)',
          opacity: snapshot.hallFlashOpacity,
        }}
      />

      {/* Portal Dive-In Curtain (Act 5 -> Realm Pavilion) */}
      <div
        className={`pointer-events-none fixed inset-0 z-[140] flex flex-col items-center justify-center bg-[#090807] transition-opacity duration-500 ${
          portalCurtainLabel ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="grid h-12 w-12 place-items-center border border-[#B5312A] text-lg font-semibold text-[#B5312A]">
          {activeGateRealm.sealChar}
        </div>
        <div className="mt-6 text-lg tracking-[0.38em] text-[#D4B278]">
          {portalCurtainLabel}
        </div>
      </div>

      {/* Narrative Opening Preloader */}
      {!preloaderDone && (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#050507] px-6 text-center transition-opacity duration-700">
          <div className="grid h-12 w-12 place-items-center border border-[#B5312A] text-lg font-semibold text-[#B5312A]">
            华
          </div>
          <div className="mt-6 text-sm tracking-[0.52em] text-[#D4B278]">
            华夏八境
          </div>
          <p className="mt-3 text-xs tracking-[0.32em] text-[#F4EFE6]/60">
            观天地之大美 · 溯华夏之八境
          </p>
          <div className="mt-7 h-px w-40 overflow-hidden bg-[#D4B278]/20">
            <div
              className="h-full bg-[#D4B278] transition-all duration-500 ease-out"
              style={{ width: `${preloaderProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* Persistent Top Exhibition Header HUD                                  */}
      {/* ===================================================================== */}
      <header
        data-ui-interactive="true"
        className={`fixed inset-x-0 top-0 z-[80] flex items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-500 md:gap-8 md:px-[4vw] md:py-4 ${
          isSilk
            ? 'border-b border-[#1A1916]/10 bg-[#F2EADA]/78 backdrop-blur-md'
            : snapshot.act <= 2
              ? 'border-b border-[#EFECE6]/8 bg-[#080809]/72 backdrop-blur-md'
              : 'border-b border-[#D4B278]/10 bg-[#0A0908]/64 backdrop-blur-md'
        }`}
      >
        <button
          type="button"
          onClick={() => engineRef.current?.scrollToProgress(0, 2.0)}
          className="inline-flex shrink-0 items-center gap-3 whitespace-nowrap text-left transition-opacity hover:opacity-80"
        >
          <span className="seal-badge grid h-6 w-6 place-items-center text-[11px] font-semibold">
            华
          </span>
          <span
            className={`text-sm tracking-[0.4em] transition-colors duration-500 ${
              isSilk ? 'text-[#1A1916]' : 'text-[#F4EFE6]'
            }`}
          >
            华夏八境
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2.5 md:gap-3.5">
          <div
            className={`hidden items-center gap-3 text-xs tracking-[0.16em] transition-colors duration-500 xl:flex ${
              isSilk ? 'text-[#1A1916]/72' : 'text-[#F4EFE6]/62'
            }`}
          >
            <span
              className={
                isSilk ? 'font-medium text-[#2E5A58]' : 'text-[#D4B278]'
              }
            >
              {ACT_TITLES[snapshot.act]}
            </span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span className="font-mono-sc text-[11px]">{snapshot.hudDepthLabel}</span>
          </div>

          {/* Global Entry 1: Dynasty Time Capsule (朝代时空胶囊) */}
          <button
            type="button"
            onClick={() => setCapsuleOpen(true)}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-3 py-1.5 text-xs tracking-[0.14em] transition-all duration-200 ${
              isSilk
                ? 'border-[#1A1916]/16 bg-[#F7F1E5]/90 text-[#1A1916] hover:border-[#2E5A58]/50 hover:text-[#2E5A58]'
                : 'border-[#D4B278]/20 bg-[#16120F]/75 text-[#F4EFE6]/90 hover:border-[#D4B278]/55 hover:bg-[#1E1914] hover:text-[#D4B278]'
            }`}
          >
            <Clock className="h-3.5 w-3.5 text-[#D4B278]" />
            <span>时空胶囊</span>
          </button>

          {/* Global Entry 2: Agarwood Cinnabar Seal Vault (电子朱砂印匣) */}
          <button
            type="button"
            onClick={() => setVaultOpen(true)}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-3 py-1.5 text-xs tracking-[0.14em] transition-all duration-200 ${
              isSilk
                ? 'border-[#B5312A]/32 bg-[#F7F1E5]/90 text-[#B5312A] hover:border-[#B5312A]/65 hover:bg-[#B5312A]/8'
                : 'border-[#B5312A]/45 bg-[#22110F]/80 text-[#F4EFE6] hover:border-[#B5312A]/85 hover:bg-[#B5312A]/24'
            }`}
          >
            <Stamp className="h-3.5 w-3.5 text-[#D44840]" />
            <span>朱砂印匣</span>
            <span className="font-mono-sc text-[10px] opacity-80">
              {sealVault.unlockedSeals.length}/8
            </span>
          </button>

          {/* Spatial Web Audio Soundscape Toggle */}
          <button
            type="button"
            onClick={handleToggleAudio}
            aria-label={audioEnabled ? '关闭空间音景' : '开启空间音景'}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-2.5 py-1.5 text-xs tracking-[0.12em] transition-all duration-200 ${
              isSilk
                ? 'border-[#1A1916]/16 bg-[#F7F1E5]/75 text-[#1A1916]/80 hover:border-[#2E5A58]/50 hover:text-[#2E5A58]'
                : 'border-[#F4EFE6]/12 bg-[#16120F]/65 text-[#F4EFE6]/80 hover:border-[#D4B278]/45 hover:text-[#D4B278]'
            }`}
          >
            {audioEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#D4B278]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 opacity-65" />
            )}
            <span className="hidden md:inline">
              {audioEnabled ? '音景开' : '音景静'}
            </span>
          </button>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* ACT 1 UI: 《八方浑天》 (Scroll 0% - 9%)                                */}
      {/* ===================================================================== */}
      {snapshot.act === 1 && (
        <>
          <section
            aria-label="第一幕 八方浑天"
            className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center px-6 text-center"
            style={{
              opacity: act1Opacity,
              transform: `scale(${act1Scale})`,
              filter: act1Blur > 0.2 ? `blur(${act1Blur}px)` : 'none',
            }}
          >
            <div className="mb-5 text-xs tracking-[0.46em] text-[#B8A27D]/82">
              盛世博物志 · 中华文明八大雅境
            </div>
            <h1
              className="font-light text-[#EFECE6]"
              style={{
                fontSize: 'clamp(3.2rem, 8vw, 7.2rem)',
                letterSpacing: `${0.34 + snapshot.act1Progress * 0.36}em`,
                paddingLeft: `${0.34 + snapshot.act1Progress * 0.36}em`,
                lineHeight: 1.12,
                textWrap: 'balance',
              }}
            >
              华夏八境
            </h1>
            <p className="mt-7 text-xs tracking-[0.38em] text-[#EFECE6]/58 md:text-sm">
              华服 · 丹青 · 梨园 · 神话 · 岁时 · 营造 · 珍馐 · 百工
            </p>
          </section>

          <div
            className="pointer-events-none fixed bottom-9 left-1/2 z-25 flex -translate-x-1/2 flex-col items-center gap-3 transition-opacity duration-300"
            style={{ opacity: Math.max(0, 1 - snapshot.act1Progress * 2.5) }}
          >
            <span className="whitespace-nowrap text-[11px] tracking-[0.34em] text-[#B8A27D]/78">
              向下滑动 · 步入八境
            </span>
            <div className="meridian-drop-line relative h-10 w-px overflow-hidden bg-[#B8A27D]/20" />
          </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* ACT 2 UI: 《八境巡礼》 (Scroll 9% - 34%)                               */}
      {/* ===================================================================== */}
      <section
        aria-label="第二幕 八境巡礼"
        data-ui-interactive="true"
        className={`fixed bottom-10 left-6 z-30 max-w-md transition-all duration-500 md:bottom-12 md:left-[4vw] ${
          snapshot.act === 2
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-4 opacity-0'
        }`}
      >
        <div className="mb-2.5 flex items-center gap-2.5 text-xs tracking-[0.22em] text-[#D4B278]">
          <span
            className="inline-block h-2.5 w-2.5 rounded-[2px] border border-white/25"
            style={{ backgroundColor: activeRealm.color }}
          />
          <span>
            第 {activeRealm.id} 境 · {activeRealm.dynastySpan}
          </span>
        </div>
        <h2 className="text-3xl font-normal tracking-[0.26em] text-[#F4EFE6] md:text-5xl">
          {activeRealm.name}
        </h2>
        <div className="mt-3 text-xs tracking-[0.22em] text-[#F4EFE6]/72 md:text-sm">
          {activeRealm.subs.join(' · ')}
        </div>
        <p className="mt-2 text-xs tracking-[0.16em] text-[#D4B278]/85">
          「 {activeRealm.motto} 」
        </p>
        <div className="mt-5 flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              audioRef.current?.playGuqinNote(392.0, 0.08);
              setPavilionState({
                realm: activeRealm,
                sub: activeRealm.subs[0],
                originAct: 2,
              });
            }}
            className="lacquer-glass inline-flex items-center gap-2 whitespace-nowrap px-4 py-2 text-xs tracking-[0.22em] text-[#F4EFE6] transition-all duration-200 hover:border-[#D4B278]/65 hover:text-[#D4B278]"
          >
            <span>步入{activeRealm.name}展厅</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#D4B278]" />
          </button>
          <span className="hidden text-[11px] tracking-[0.14em] text-[#F4EFE6]/45 sm:inline">
            点击悬浮画屏亦可直达
          </span>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* ACT 3 UI: 《咫尺千里》 (Scroll 39% - 60%)                              */}
      {/* ===================================================================== */}
      <section
        aria-label="第三幕 咫尺千里"
        className={`fixed inset-0 z-35 transition-opacity duration-700 ${
          snapshot.act === 3
            ? 'pointer-events-none opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      >
        {/* Top-left vertical classical scroll inscription */}
        <div className="xuan-surface fixed left-6 top-20 flex items-start gap-4 px-4 py-3.5 md:left-[4vw] md:top-24">
          <div className="writing-vertical border-r border-[#1A1916]/16 pr-3.5 text-2xl font-normal tracking-[0.38em] text-[#1A1916] md:text-3xl">
            咫尺千里
          </div>
          <div className="writing-vertical pt-1 text-xs tracking-[0.32em] text-[#1A1916]/70">
            移步换景 · 散点透视数字长卷
          </div>
          <div className="seal-badge writing-vertical px-1 py-2 text-[11px] font-semibold tracking-[0.2em]">
            八境全图
          </div>
        </div>

        {/* Bottom-left Antique Xuan-Silk Curatorial Caption Card */}
        <div
          data-ui-interactive="true"
          className={`xuan-surface fixed bottom-24 left-6 max-w-md p-5 md:bottom-24 md:left-[4vw] md:p-6 ${
            snapshot.act === 3 ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div className="text-[11px] font-medium tracking-[0.22em] text-[#2E5A58]">
            {activeScrollChapter.tag}
          </div>
          <h3 className="mt-2 text-xl font-medium tracking-[0.18em] text-[#1A1916] md:text-2xl">
            {activeScrollChapter.title}
          </h3>
          <p className="mt-2.5 text-xs leading-6 tracking-[0.04em] text-[#1A1916]/78 md:text-sm md:leading-7">
            {activeScrollChapter.desc}
          </p>
        </div>

        {/* Bottom Scroll Ruler (卷轴进度尺) */}
        <div
          data-ui-interactive="true"
          className={`xuan-surface fixed bottom-5 left-1/2 w-[min(780px,92vw)] -translate-x-1/2 px-5 py-3 ${
            snapshot.act === 3 ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div className="relative h-px w-full bg-[#1A1916]/20">
            <div
              className="h-full bg-[#2E5A58] transition-all duration-150"
              style={{ width: `${snapshot.scrollRulerPct * 100}%` }}
            />
            <div
              className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#B5312A] bg-[#F5EFE2]"
              style={{ left: `${snapshot.scrollRulerPct * 100}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 overflow-x-auto">
            {SCROLL_CHAPTERS.map((ch, idx) => {
              const active = idx === snapshot.scrollChapterIdx;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    audioRef.current?.playGuqinNote(329.63 + idx * 45, 0.07);
                    engineRef.current?.scrollToProgress(ch.scrollPct, 1.4);
                  }}
                  className={`whitespace-nowrap text-[11px] tracking-[0.14em] transition-colors md:text-xs ${
                    active
                      ? 'font-semibold text-[#B5312A]'
                      : 'text-[#1A1916]/68 hover:text-[#1A1916]'
                  }`}
                >
                  {ch.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* ACT 4 UI: 《格物·匠心解构》 (Scroll 65% - 85%)                         */}
      {/* ===================================================================== */}
      {/* Real-Time 3D Projected Part Callout Leader Lines */}
      {snapshot.act === 4 && (
        <div className="pointer-events-none fixed inset-0 z-[36]" aria-hidden="true">
          {annotations.map((node) => (
            <div
              key={node.id}
              className="artifact-anno"
              style={{
                opacity: node.opacity,
                transform: `translate3d(${node.x}px, ${node.y}px, 0)`,
              }}
            >
              <div className="flex items-start gap-2.5">
                <div className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#D4B278]" />
                <div className="h-px w-8 shrink-0 translate-y-2 bg-[#D4B278]/65" />
                <div className="lacquer-glass px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-sc text-[10px] text-[#D4B278]">
                      {node.code}
                    </span>
                    <span className="whitespace-nowrap text-xs font-medium tracking-[0.16em] text-[#F4EFE6]">
                      {node.label}
                    </span>
                  </div>
                  <div className="mt-0.5 whitespace-nowrap text-[10px] tracking-[0.06em] text-[#F4EFE6]/65">
                    {node.detail}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Act 4 Top-Left Minimal Artifact Caption + Collapsible Bottom Dock */}
      <section
        aria-label="第四幕 格物匠心解构"
        className={`fixed inset-0 z-38 transition-opacity duration-500 ${
          snapshot.act === 4
            ? 'pointer-events-none opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      >
        {/* Top-left specimen metadata (clear of central 3D artifact) */}
        <div className="fixed left-6 top-20 max-w-sm md:left-[4vw] md:top-24">
          <div className="text-xs tracking-[0.22em] text-[#D4B278]">
            {activeArtifact.eyebrow}
          </div>
          <h2 className="mt-2 text-2xl font-normal tracking-[0.22em] text-[#F4EFE6] md:text-4xl">
            {activeArtifact.title}
          </h2>
          <div className="mt-2 flex items-center gap-2 text-xs text-[#F4EFE6]/55">
            <span>{activeArtifact.dynasty}</span>
            <span aria-hidden="true">·</span>
            <span>{activeArtifact.material}</span>
          </div>
          <p className="mt-3 hidden text-xs leading-6 tracking-[0.04em] text-[#F4EFE6]/70 md:block">
            {activeArtifact.desc}
          </p>
        </div>

        {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
        <div
          data-ui-interactive="true"
          className={`fixed bottom-5 left-1/2 w-[min(920px,94vw)] -translate-x-1/2 ${
            snapshot.act === 4 ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setAct4DockOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-t-[4px] border border-b-0 border-[#D4B278]/18 bg-[#120F0D]/90 px-3.5 py-1 text-[11px] tracking-[0.18em] text-[#D4B278] backdrop-blur-md transition-colors hover:text-[#F4EFE6]"
            >
              {act4DockOpen ? (
                <>
                  <ChevronDown className="h-3 w-3" />
                  <span>收起器物台</span>
                </>
              ) : (
                <>
                  <ChevronUp className="h-3 w-3" />
                  <span>展开器物台</span>
                </>
              )}
            </button>
          </div>

          {act4DockOpen && (
            <div className="lacquer-glass px-4 py-3.5 md:px-6">
              <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
                {/* 3 Artifact Switcher Tabs */}
                <div className="flex flex-wrap items-center gap-2">
                  {ARTIFACT_META.map((art, idx) => {
                    const active = idx === selectedArtifactIdx;
                    return (
                      <button
                        key={art.code}
                        type="button"
                        onClick={() => handleSelectArtifact(idx)}
                        className={`whitespace-nowrap rounded-[4px] border px-3 py-2 text-left transition-all duration-200 ${
                          active
                            ? 'border-[#D4B278]/65 bg-[#D4B278]/14 text-[#F4EFE6]'
                            : 'border-[#F4EFE6]/10 bg-[#0C0A09]/45 text-[#F4EFE6]/62 hover:border-[#D4B278]/35 hover:text-[#F4EFE6]'
                        }`}
                      >
                        <span className="mr-2 font-mono-sc text-[10px] text-[#D4B278]">
                          0{idx + 1}
                        </span>
                        <span className="text-xs tracking-[0.14em]">{art.tabLabel}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Explode Meter + Toggle Explode + Rotate Controls */}
                <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
                  <div className="flex items-center gap-2.5 text-xs tracking-[0.12em] text-[#F4EFE6]/70">
                    <span>拆解进度</span>
                    <div className="h-1 w-20 overflow-hidden rounded-full bg-[#F4EFE6]/14">
                      <div
                        className="h-full rounded-full bg-[#D4B278]"
                        style={{ width: `${Math.round(snapshot.explodePct * 100)}%` }}
                      />
                    </div>
                    <span className="w-8 text-right font-mono-sc text-[11px] text-[#D4B278]">
                      {String(Math.round(snapshot.explodePct * 100)).padStart(2, '0')}%
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        audioRef.current?.playWoodClick();
                        engineRef.current?.toggleExplode();
                      }}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-[#D4B278]/45 bg-[#D4B278]/12 px-3.5 py-2 text-xs tracking-[0.16em] text-[#F4EFE6] transition-colors hover:bg-[#D4B278]/22"
                    >
                      <Layers className="h-3.5 w-3.5 text-[#D4B278]" />
                      <span>一键拆解 / 合拢</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => engineRef.current?.nudgeArtifact(Math.PI / 3)}
                      aria-label="旋转器物"
                      title="旋转器物视角"
                      className="inline-flex items-center justify-center rounded-[4px] border border-[#F4EFE6]/12 p-2 text-[#F4EFE6]/75 transition-colors hover:border-[#D4B278]/50 hover:text-[#D4B278]"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* ACT 5 UI: 《穹宇重楼 · 八方藻井》 (Scroll 87% - 100%)                  */}
      {/* ===================================================================== */}
      <section
        aria-label="第五幕 穹宇重楼 八方藻井"
        className={`fixed inset-0 z-40 transition-opacity duration-700 ${
          snapshot.act === 5
            ? 'pointer-events-none opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      >
        {/* Top Gilded Imperial Plaque (烫金匾额) */}
        <div className="fixed left-1/2 top-16 flex -translate-x-1/2 flex-col items-center text-center md:top-20">
          <div className="lacquer-glass px-9 py-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
            <div className="border-x border-[#D4B278]/25 px-6 py-0.5 text-2xl font-normal tracking-[0.42em] text-[#F4EFE6] md:text-3xl">
              {activeGateRealm.name}
            </div>
          </div>
          <div className="mt-2.5 whitespace-nowrap rounded-[4px] bg-[#0D0A08]/72 px-4 py-1 text-xs tracking-[0.2em] text-[#D4B278] backdrop-blur-sm">
            {activeGateRealm.motto}
            <span className="hidden md:inline">
              {' '}
              · 左右拖拽环视八门 / 上拖仰望藻井
            </span>
          </div>
        </div>

        {/* Left / Right Gate Switcher Arrows */}
        <div
          data-ui-interactive="true"
          className="pointer-events-none fixed inset-x-4 top-1/2 flex -translate-y-1/2 items-center justify-between md:inset-x-10"
        >
          <button
            type="button"
            onClick={() => engineRef.current?.nudgeGate(-1)}
            aria-label="上一扇文化门洞"
            className={`lacquer-glass grid h-11 w-11 place-items-center text-[#D4B278] transition-all duration-200 hover:border-[#D4B278]/60 hover:bg-[#D4B278]/14 ${
              snapshot.act === 5 ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => engineRef.current?.nudgeGate(1)}
            aria-label="下一扇文化门洞"
            className={`lacquer-glass grid h-11 w-11 place-items-center text-[#D4B278] transition-all duration-200 hover:border-[#D4B278]/60 hover:bg-[#D4B278]/14 ${
              snapshot.act === 5 ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Bottom 24-Subcategory Couplet Bar + 8-Gate Index Bar */}
        <div
          data-ui-interactive="true"
          className={`fixed bottom-5 left-1/2 flex w-[min(980px,94vw)] -translate-x-1/2 flex-col items-center gap-3.5 ${
            snapshot.act === 5 ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {/* Active Gate's 3 Subcategories + Enter Portal CTA */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {activeGateRealm.subs.map((sub, i) => (
              <button
                key={sub}
                type="button"
                onClick={() => handleEnterHallGate(activeGateRealm, sub)}
                className="lacquer-glass whitespace-nowrap px-4 py-2 text-xs tracking-[0.18em] text-[#F4EFE6] transition-all duration-200 hover:border-[#D4B278]/60 hover:text-[#D4B278] md:px-5 md:text-sm"
              >
                <span className="mr-1.5 font-mono-sc text-[10px] text-[#D4B278]">
                  0{i + 1}
                </span>
                {sub}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleEnterHallGate(activeGateRealm)}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] border border-[#B5312A] bg-[#B5312A]/92 px-5 py-2 text-xs font-medium tracking-[0.22em] text-[#F4EFE6] shadow-lg transition-all duration-200 hover:bg-[#C73931] md:text-sm"
            >
              <span>穿门入境</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 8-Gate Horizontal Rail + Gaze Dome + Replay */}
          <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-[#D4B278]/14 pt-3">
            <nav
              aria-label="八门导航"
              className="flex flex-1 items-center gap-1.5 overflow-x-auto pb-1 md:pb-0"
            >
              {REALMS.map((r, i) => {
                const active = i === snapshot.gateIdx;
                return (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => engineRef.current?.focusGate(i)}
                    className={`whitespace-nowrap px-2.5 py-1.5 text-xs tracking-[0.16em] transition-colors ${
                      active
                        ? 'border-b border-[#D4B278] text-[#D4B278]'
                        : 'text-[#F4EFE6]/52 hover:text-[#F4EFE6]'
                    }`}
                  >
                    <span className="mr-1 font-mono-sc text-[10px] opacity-70">
                      {r.id}
                    </span>
                    {r.name}
                  </button>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.lookAtDome()}
                className="lacquer-glass inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs tracking-[0.16em] text-[#D4B278] transition-colors hover:border-[#D4B278]/55 hover:text-[#F4EFE6]"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>仰望藻井</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.scrollToProgress(0, 2.4)}
                className="lacquer-glass inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs tracking-[0.16em] text-[#F4EFE6]/80 transition-colors hover:border-[#D4B278]/45 hover:text-[#D4B278]"
              >
                <span>重游八境</span>
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* Right-Edge Global Spatial Meridian Navigation Rail                    */}
      {/* ===================================================================== */}
      <aside
        aria-label="五幕空间导航"
        data-ui-interactive="true"
        className="fixed right-4 top-1/2 z-[75] hidden -translate-y-1/2 flex-col items-end gap-2.5 md:right-7 md:flex"
      >
        {[
          { label: '序 · 浑天', pct: 0 },
          ...REALMS.map((r, i) => ({
            label: `${r.id} ${r.name}`,
            pct: 0.11 + (i / (REALMS.length - 1)) * 0.21,
          })),
          { label: '卷 · 咫尺千里', pct: 0.42 },
          { label: '器 · 匠心解构', pct: 0.74 },
          { label: '殿 · 穹宇重楼', pct: 0.96 },
        ].map((item, idx) => {
          const active = idx === activeMeridianIdx;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => engineRef.current?.scrollToProgress(item.pct, 1.65)}
              className="group flex items-center gap-3 py-0.5 text-right"
            >
              <span
                className={`whitespace-nowrap text-[11px] tracking-[0.18em] transition-all duration-300 ${
                  active
                    ? isSilk
                      ? 'font-medium text-[#B5312A] opacity-100'
                      : 'text-[#D4B278] opacity-100'
                    : isSilk
                      ? 'text-[#1A1916]/60 opacity-0 group-hover:opacity-100'
                      : 'text-[#F4EFE6]/60 opacity-0 group-hover:opacity-100'
                }`}
              >
                {item.label}
              </span>
              <span
                className={`block transition-all duration-300 ${
                  active
                    ? isSilk
                      ? 'h-2.5 w-2.5 bg-[#B5312A]'
                      : 'h-2.5 w-2.5 bg-[#D4B278]'
                    : isSilk
                      ? 'h-1.5 w-1.5 bg-[#1A1916]/30 group-hover:bg-[#1A1916]'
                      : 'h-1.5 w-1.5 bg-[#F4EFE6]/30 group-hover:bg-[#D4B278]'
                }`}
              />
            </button>
          );
        })}
      </aside>

      {/* ===================================================================== */}
      {/* Realm Curatorial Pavilion Modal (8 Interactive Labs + 24 Sub-Dossiers) */}
      {/* ===================================================================== */}
      {pavilionState && (
        <RealmPavilionModal
          realm={pavilionState.realm}
          activeSub={pavilionState.sub}
          originAct={pavilionState.originAct}
          soundscape={audioRef.current}
          unlockedSeals={sealVault.unlockedSeals}
          onUnlockSeal={sealVault.unlockSeal}
          onOpenCapsule={() => setCapsuleOpen(true)}
          onOpenVault={() => setVaultOpen(true)}
          onSelectSub={(sub) =>
            setPavilionState((prev) => (prev ? { ...prev, sub } : null))
          }
          onSwitchRealm={(nextRealm) => {
            const idx = REALMS.findIndex((r) => r.code === nextRealm.code);
            if (idx >= 0 && pavilionState.originAct === 5) {
              engineRef.current?.focusGate(idx);
            }
            setPavilionState((prev) =>
              prev
                ? { ...prev, realm: nextRealm, sub: nextRealm.subs[0] }
                : null,
            );
          }}
          onClose={handleClosePavilion}
          disableEsc={capsuleOpen || vaultOpen}
        />
      )}

      {/* ===================================================================== */}
      {/* Global Feature A: Dynasty Time Capsule (朝代时空胶囊)                  */}
      {/* ===================================================================== */}
      <DynastyCapsuleModal
        isOpen={capsuleOpen}
        onClose={() => setCapsuleOpen(false)}
        onJumpToRealm={handleJumpToRealm}
        unlockedSeals={sealVault.unlockedSeals}
      />

      {/* ===================================================================== */}
      {/* Global Feature B: Agarwood Cinnabar Seal Vault & Song-Yuan Poster     */}
      {/* ===================================================================== */}
      <SealVaultModal
        isOpen={vaultOpen}
        onClose={() => setVaultOpen(false)}
        unlockedSeals={sealVault.unlockedSeals}
        stampedOnScroll={sealVault.stampedOnScroll}
        previewAllMode={sealVault.previewAllMode}
        onTogglePreviewAll={sealVault.setPreviewAllMode}
        travelerName={sealVault.travelerName}
        epigraph={sealVault.epigraph}
        onChangeTravelerName={sealVault.setTravelerName}
        onChangeEpigraph={sealVault.setEpigraph}
        onStampSeal={sealVault.stampSeal}
        onAutoStamp={sealVault.autoStampAvailable}
        onRemoveStamp={sealVault.removeStamp}
        onClearStamps={sealVault.clearStamps}
        onResetVault={sealVault.resetVault}
        onPlayStampThud={playStampThud}
        onJumpToRealm={handleJumpToRealm}
      />

      {/* Discreet Seal Unlocked Toast Notification */}
      {sealVault.toastSealCode && (() => {
        const toastRealm = REALMS.find((r) => r.code === sealVault.toastSealCode);
        if (!toastRealm) return null;
        return (
          <div
            data-ui-interactive="true"
            className="animate-silk-content lacquer-glass fixed bottom-6 right-6 z-[185] flex items-center gap-4 border-[#B5312A]/60 bg-[#1B100E]/95 px-4 py-3 text-[#F4EFE6]"
          >
            <span className="seal-badge grid h-9 w-9 shrink-0 place-items-center text-base font-semibold">
              {toastRealm.sealChar}
            </span>
            <div>
              <div className="text-xs font-medium tracking-[0.18em] text-[#D4B278]">
                已解锁【{toastRealm.name}】电子朱砂篆印
              </div>
              <button
                type="button"
                onClick={() => {
                  sealVault.dismissToast();
                  setVaultOpen(true);
                }}
                className="mt-1 inline-flex items-center gap-1 text-[11px] tracking-[0.14em] text-[#F4EFE6]/85 underline underline-offset-4 hover:text-[#D4B278]"
              >
                <span>打开印匣于宋元手札落印</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <button
              type="button"
              onClick={sealVault.dismissToast}
              aria-label="关闭提示"
              className="p-1 text-[#F4EFE6]/50 hover:text-[#F4EFE6]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })()}

      {/* Custom Lagging Desktop Cursor (hidden while inside full-screen interactive modals) */}
      <div
        ref={cursorDotRef}
        className={`cursor-dot hidden md:block ${anyModalOpen ? 'opacity-0' : 'opacity-100'}`}
      />
      <div
        ref={cursorRingRef}
        className={`cursor-ring hidden md:flex ${anyModalOpen ? 'opacity-0' : 'opacity-100'} ${
          cursorHovered || snapshot.hoveredMonolithRealm ? 'is-hover' : ''
        } ${
          snapshot.isDragMode && !cursorHovered && !anyModalOpen
            ? 'is-drag-mode'
            : ''
        } ${snapshot.isDragging ? 'is-dragging' : ''}`}
      >
        <span>{cursorLabel}</span>
      </div>

      {/* Scroll-Driven Master Track (2700vh powering the 5-Act continuous one-take journey) */}
      <div
        ref={scrollTrackRef}
        className="pointer-events-none relative z-[4] w-full"
        style={{ height: '2700vh' }}
      />
    </div>
  );
}
