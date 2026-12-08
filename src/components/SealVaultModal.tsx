import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Download,
  Eraser,
  Lock,
  RotateCcw,
  Sparkles,
  Stamp,
  X,
} from 'lucide-react';
import { REALMS } from '../data/realms';
import { StampedSealItem } from '../hooks/useSealVault';

interface SealVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  unlockedSeals: string[];
  stampedOnScroll: StampedSealItem[];
  previewAllMode: boolean;
  onTogglePreviewAll: (enabled: boolean) => void;
  travelerName: string;
  epigraph: string;
  onChangeTravelerName: (name: string) => void;
  onChangeEpigraph: (text: string) => void;
  onStampSeal: (code: string, xPct: number, yPct: number) => void;
  onAutoStamp: (codes: string[]) => void;
  onRemoveStamp: (code: string) => void;
  onClearStamps: () => void;
  onResetVault: () => void;
  onPlayStampThud: () => void;
  onJumpToRealm: (realmCode: string) => void;
}

const PRESET_EPIGRAPHS = [
  '移步换景，观天地大美，溯华夏八境。',
  '雨过天青云破处，山河万里入绢素。',
  '一印一境，藏千年风雅于寸纸之间。',
];

function formatChineseDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `岁次 ${y} · ${m} · ${d}`;
}

/**
 * Draws the complete Song-Yuan vertical Xuan-paper travel scroll (900x1600)
 * Pure procedural HTML5 Canvas so preview and PNG download are identical & zero-CORS.
 */
function renderSongYuanScroll(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stamped: StampedSealItem[],
  travelerName: string,
  epigraph: string,
): void {
  // 1. Aged Xuan paper base gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#F5EEDC');
  bg.addColorStop(0.55, '#EFE5CE');
  bg.addColorStop(1, '#E6D8BC');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle Xuan paper fiber speckles & faint gold mica flecks
  for (let i = 0; i < 650; i++) {
    const seed = (i * 9301 + 49297) % 233280;
    const x = (seed / 233280) * w;
    const y = (((i * 4211 + 1723) % 233280) / 233280) * h;
    ctx.fillStyle =
      i % 19 === 0
        ? 'rgba(202, 168, 102, 0.22)'
        : 'rgba(110, 92, 65, 0.045)';
    ctx.fillRect(x, y, i % 19 === 0 ? 3 : 2, i % 19 === 0 ? 3 : 1.5);
  }

  // 2. Song-Yuan double hairline mounting frame (绫边界栏)
  ctx.strokeStyle = 'rgba(72, 58, 40, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, w - 72, h - 72);
  ctx.strokeStyle = 'rgba(181, 49, 42, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(48, 48, w - 96, h - 96);

  const count = stamped.length;

  // 3. Dynamic Growing Song-Yuan Shanshui Artwork (leaves upper >=45% open breathing space)
  // Stage A (always visible): distant misty ink ridge (淡墨远山)
  const drawMountainLayer = (
    baseY: number,
    peaks: Array<[number, number]>,
    fillTop: string,
    fillBottom: string,
    strokeColor?: string,
  ) => {
    const grad = ctx.createLinearGradient(0, baseY - 340, 0, baseY + 120);
    grad.addColorStop(0, fillTop);
    grad.addColorStop(1, fillBottom);
    ctx.beginPath();
    ctx.moveTo(48, h - 48);
    ctx.lineTo(48, baseY);
    for (let i = 0; i < peaks.length; i++) {
      const [px, py] = peaks[i];
      if (i === 0) {
        ctx.quadraticCurveTo(px * 0.5, baseY - 25, px, py);
      } else {
        const [prevX, prevY] = peaks[i - 1];
        const midX = (prevX + px) * 0.5;
        const midY = (prevY + py) * 0.5;
        ctx.quadraticCurveTo(prevX, prevY, midX, midY);
      }
    }
    const last = peaks[peaks.length - 1];
    ctx.lineTo(last[0], last[1]);
    ctx.lineTo(w - 48, baseY + 20);
    ctx.lineTo(w - 48, h - 48);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    if (strokeColor) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  };

  // Distant pale misty range
  drawMountainLayer(
    h * 0.72,
    [
      [140, h * 0.65],
      [270, h * 0.58],
      [410, h * 0.64],
      [560, h * 0.56],
      [740, h * 0.66],
    ],
    'rgba(78, 92, 88, 0.22)',
    'rgba(235, 226, 206, 0.04)',
  );

  // Stage B (>= 3 seals): Layered Song-dynasty celadon peaks + waterside pavilion + river mist
  if (count >= 3) {
    drawMountainLayer(
      h * 0.78,
      [
        [120, h * 0.68],
        [235, h * 0.61],
        [365, h * 0.71],
        [490, h * 0.65],
        [635, h * 0.73],
        [790, h * 0.69],
      ],
      'rgba(46, 90, 88, 0.42)',
      'rgba(220, 208, 184, 0.08)',
      'rgba(46, 90, 88, 0.28)',
    );

    // Subtle Song timber pavilion silhouette on left promontory
    ctx.save();
    ctx.translate(215, h * 0.695);
    ctx.strokeStyle = 'rgba(42, 36, 28, 0.55)';
    ctx.fillStyle = 'rgba(42, 36, 28, 0.48)';
    ctx.lineWidth = 1.8;
    // Curved eaves roof
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.quadraticCurveTo(0, -18, 42, 0);
    ctx.lineTo(28, 6);
    ctx.lineTo(-28, 6);
    ctx.closePath();
    ctx.fill();
    // Columns & balustrade
    ctx.fillRect(-20, 6, 3, 24);
    ctx.fillRect(17, 6, 3, 24);
    ctx.fillRect(-26, 26, 52, 3);
    ctx.restore();
  }

  // Stage C (>= 6 seals): Full mineral blue-green foreground ridge + arched bridge + golden constellation
  if (count >= 6) {
    // Mineral azurite & malachite foreground ridge
    drawMountainLayer(
      h * 0.85,
      [
        [110, h * 0.77],
        [240, h * 0.82],
        [385, h * 0.74],
        [525, h * 0.81],
        [690, h * 0.76],
        [810, h * 0.82],
      ],
      'rgba(33, 76, 86, 0.62)',
      'rgba(182, 152, 98, 0.16)',
      'rgba(212, 178, 120, 0.42)',
    );

    // Winding misty water lines
    ctx.strokeStyle = 'rgba(245, 238, 220, 0.55)';
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 4; k++) {
      const ry = h * 0.865 + k * 20;
      ctx.beginPath();
      ctx.moveTo(90 + k * 25, ry);
      ctx.bezierCurveTo(300, ry - 10, 520, ry + 12, 790 - k * 30, ry - 4);
      ctx.stroke();
    }

    // Subtle golden zenith starlight arc at top-left
    ctx.save();
    ctx.strokeStyle = 'rgba(188, 148, 76, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(210, 210, 95, 0.2, Math.PI * 1.45);
    ctx.stroke();
    const stars: Array<[number, number]> = [
      [150, 150],
      [195, 132],
      [240, 148],
      [275, 186],
      [245, 232],
      [182, 248],
      [135, 212],
    ];
    stars.forEach(([sx, sy], i) => {
      if (i > 0) {
        ctx.beginPath();
        ctx.moveTo(stars[i - 1][0], stars[i - 1][1]);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(188, 148, 76, 0.7)';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // Soft ink mist veil near bottom border
  const mist = ctx.createLinearGradient(0, h * 0.88, 0, h - 48);
  mist.addColorStop(0, 'rgba(235, 225, 203, 0)');
  mist.addColorStop(1, 'rgba(235, 225, 203, 0.65)');
  ctx.fillStyle = mist;
  ctx.fillRect(48, h * 0.88, w - 96, h * 0.12 - 48);

  // 4. Classical Vertical Calligraphy Colophon (Right Side)
  const drawVerticalText = (
    text: string,
    x: number,
    startY: number,
    lineHeight: number,
    font: string,
    color: string,
    maxPerCol = 16,
  ) => {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = Array.from(text);
    chars.forEach((ch, idx) => {
      const col = Math.floor(idx / maxPerCol);
      const row = idx % maxPerCol;
      ctx.fillText(ch, x - col * (lineHeight * 1.15), startY + row * lineHeight);
    });
    ctx.restore();
  };

  // Main title column
  drawVerticalText(
    '华夏八境游历手札',
    w - 115,
    132,
    56,
    '500 44px "Noto Serif SC", "Songti SC", serif',
    '#1D1B17',
    10,
  );

  // Thin vertical hairline separator
  ctx.strokeStyle = 'rgba(29, 27, 23, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w - 165, 110);
  ctx.lineTo(w - 165, 620);
  ctx.stroke();

  // Epigraph vertical columns (dynamically offset signature column so long epigraphs never overlap)
  const epigraphText = epigraph || '移步换景，观天地大美，溯华夏八境。';
  const epigraphChars = Array.from(epigraphText);
  const epigraphCols = Math.max(1, Math.ceil(epigraphChars.length / 18));
  drawVerticalText(
    epigraphText,
    w - 208,
    136,
    30,
    '400 22px "Noto Serif SC", "Songti SC", serif',
    'rgba(29, 27, 23, 0.78)',
    18,
  );

  // Traveler name & date column
  const signature = `${travelerName || '观境雅士'} 题记`;
  const signatureX = w - 208 - epigraphCols * 38 - 16;
  drawVerticalText(
    signature,
    signatureX,
    176,
    30,
    '500 21px "Noto Serif SC", "Songti SC", serif',
    '#2E5A58',
    14,
  );

  // Bottom archival footer stamp line
  ctx.save();
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(29, 27, 23, 0.52)';
  ctx.textAlign = 'left';
  ctx.fillText(formatChineseDate(), 78, h - 76);
  ctx.textAlign = 'right';
  const stageLabel =
    count >= 6 ? '青绿全景 · 满境' : count >= 3 ? '水墨亭榭 · 渐入佳境' : '淡墨初开 · 观境';
  ctx.fillText(`已钤 ${count} / 8 印 · ${stageLabel}`, w - 78, h - 76);
  ctx.restore();

  // 5. Render Stamped Cinnabar Seals with Authentic Ink-Bleed Texture
  stamped.forEach((item) => {
    const realm = REALMS.find((r) => r.code === item.code);
    if (!realm) return;
    const cx = (item.xPct / 100) * w;
    const cy = (item.yPct / 100) * h;
    const size = 76;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((item.angle * Math.PI) / 180);

    // Soft cinnabar ink bleed halo
    ctx.fillStyle = 'rgba(181, 49, 42, 0.08)';
    ctx.fillRect(-size / 2 - 4, -size / 2 - 4, size + 8, size + 8);

    // Square vermilion border (阳文朱印)
    ctx.fillStyle = 'rgba(181, 49, 42, 0.92)';
    ctx.fillRect(-size / 2, -size / 2, size, size);

    // Carved inner negative cut
    ctx.fillStyle = '#EFE5CE';
    ctx.fillRect(-size / 2 + 5, -size / 2 + 5, size - 10, size - 10);

    // Inner cinnabar frame
    ctx.strokeStyle = 'rgba(181, 49, 42, 0.88)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-size / 2 + 8, -size / 2 + 8, size - 16, size - 16);

    // Seal character
    ctx.fillStyle = '#B5312A';
    ctx.font = '700 40px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(realm.sealChar, 0, -2);

    // Tiny Xuan paper grain speckles punched through seal for stone-carved authenticity
    ctx.fillStyle = 'rgba(239, 229, 206, 0.55)';
    for (let s = 0; s < 18; s++) {
      const sx = (((s * 37 + realm.id.charCodeAt(1) * 13) % 64) - 32);
      const sy = (((s * 53 + realm.id.charCodeAt(0) * 19) % 64) - 32);
      ctx.fillRect(sx, sy, 2.2, 1.8);
    }

    ctx.restore();
  });
}

export const SealVaultModal: React.FC<SealVaultModalProps> = ({
  isOpen,
  onClose,
  unlockedSeals,
  stampedOnScroll,
  previewAllMode,
  onTogglePreviewAll,
  travelerName,
  epigraph,
  onChangeTravelerName,
  onChangeEpigraph,
  onStampSeal,
  onAutoStamp,
  onRemoveStamp,
  onClearStamps,
  onResetVault,
  onPlayStampThud,
  onJumpToRealm,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedSealCode, setSelectedSealCode] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);

  const availableSeals = useMemo(() => {
    if (previewAllMode) return REALMS.map((r) => r.code);
    return unlockedSeals;
  }, [previewAllMode, unlockedSeals]);

  // Auto-select first available unstamped seal when opening or toggling preview
  useEffect(() => {
    if (!isOpen) return;
    if (selectedSealCode && availableSeals.includes(selectedSealCode)) return;
    const nextUnstamped = availableSeals.find(
      (code) => !stampedOnScroll.some((s) => s.code === code),
    );
    setSelectedSealCode(nextUnstamped ?? availableSeals[0] ?? null);
  }, [isOpen, availableSeals, stampedOnScroll, selectedSealCode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Re-render high-res Xuan-paper Song-Yuan canvas whenever state changes or web fonts finish loading
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const paint = () => {
      renderSongYuanScroll(
        ctx,
        canvas.width,
        canvas.height,
        stampedOnScroll,
        travelerName,
        epigraph,
      );
    };
    paint();

    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) paint();
      });
    }
    return () => {
      cancelled = true;
    };
  }, [isOpen, stampedOnScroll, travelerName, epigraph]);

  const triggerShake = useCallback(() => {
    setIsShaking(true);
    window.setTimeout(() => setIsShaking(false), 180);
  }, []);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!selectedSealCode) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const xPct = ((e.clientX - rect.left) / rect.width) * 100;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100;
      onStampSeal(selectedSealCode, xPct, yPct);
      onPlayStampThud();
      triggerShake();

      // Smoothly advance to the next unstamped available seal for effortless multi-stamping
      const nextUnstamped = availableSeals.find(
        (code) =>
          code !== selectedSealCode && !stampedOnScroll.some((s) => s.code === code),
      );
      if (nextUnstamped) {
        setSelectedSealCode(nextUnstamped);
      }
    },
    [selectedSealCode, availableSeals, stampedOnScroll, onStampSeal, onPlayStampThud, triggerShake],
  );

  const handleDownloadPoster = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `华夏八境-宋元游历手札-${travelerName || '观境雅士'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, [travelerName]);

  if (!isOpen) return null;

  const selectedRealm = REALMS.find((r) => r.code === selectedSealCode) ?? null;

  return (
    <div
      data-ui-interactive="true"
      role="dialog"
      aria-modal="true"
      aria-label="沉香木电子朱砂印匣与宋元手札"
      className="fixed inset-0 z-[175] flex flex-col overflow-hidden bg-[#120D0A] text-[#F4EFE6]"
    >
      {/* Top Bar */}
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[#D4B278]/20 bg-[#16100C] px-6 py-4 md:px-10">
        <div className="flex items-center gap-3">
          <span className="grid h-6 w-6 place-items-center border border-[#B5312A] text-[11px] font-semibold text-[#B5312A]">
            印
          </span>
          <span className="text-sm tracking-[0.26em]">沉香木电子朱砂印匣</span>
          <span className="hidden font-mono-sc text-[11px] tracking-[0.16em] text-[#D4B278] sm:inline">
            · 已解锁 {unlockedSeals.length} / 8 枚 · 已钤印 {stampedOnScroll.length} / 8
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 border border-[#D4B278]/30 px-3 py-1.5 text-xs tracking-[0.18em] text-[#F4EFE6]/85 transition-colors hover:border-[#D4B278] hover:text-[#D4B278]"
        >
          <X className="h-3.5 w-3.5" />
          <span>合上印匣</span>
        </button>
      </div>

      {/* Main Two-Column Agarwood Vault & Xuan Paper Scroll */}
      <div className="flex-1 overflow-y-auto px-6 py-7 md:px-10">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT: 沉香木八格印匣 */}
          <div className="flex flex-col justify-between border border-[#D4B278]/25 bg-[#1B130E] p-6 md:p-7 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4B278]/18 pb-4">
                <div>
                  <div className="font-mono-sc text-[11px] tracking-[0.24em] text-[#D4B278]">
                    AGARWOOD SEAL VAULT · 八境篆印
                  </div>
                  <p className="mt-1 text-xs leading-6 text-[#F4EFE6]/65">
                    在各境完成核心互动自动解锁篆印；亦可开启「试印体验」抢先执印落款。
                  </p>
                </div>

                {/* One-click Preview Toggle (试印体验) */}
                <button
                  type="button"
                  onClick={() => onTogglePreviewAll(!previewAllMode)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap border px-3.5 py-2 text-xs tracking-[0.16em] transition-colors ${
                    previewAllMode
                      ? 'border-[#B5312A] bg-[#B5312A]/20 text-[#F4EFE6]'
                      : 'border-[#D4B278]/45 text-[#D4B278] hover:bg-[#D4B278]/12'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{previewAllMode ? '退出试印体验' : '一键试印体验'}</span>
                </button>
              </div>

              {/* 2x4 Agarwood Compartments */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {REALMS.map((realm) => {
                  const isUnlocked = unlockedSeals.includes(realm.code);
                  const canUse = isUnlocked || previewAllMode;
                  const isSelected = selectedSealCode === realm.code;
                  const isStamped = stampedOnScroll.some((s) => s.code === realm.code);

                  return (
                    <div
                      key={realm.code}
                      className={`flex flex-col justify-between border p-3.5 transition-colors ${
                        isSelected
                          ? 'border-[#B5312A] bg-[#281612]'
                          : canUse
                            ? 'border-[#D4B278]/30 bg-[#140E0A] hover:border-[#D4B278]/65'
                            : 'border-[#F4EFE6]/10 bg-[#100C09]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (canUse) {
                            setSelectedSealCode(realm.code);
                          } else {
                            onClose();
                            onJumpToRealm(realm.code);
                          }
                        }}
                        className="flex flex-col items-center text-center"
                      >
                        <div
                          className={`grid h-14 w-14 place-items-center border-2 text-2xl font-semibold transition-transform ${
                            canUse
                              ? 'border-[#B5312A] bg-[#B5312A]/18 text-[#E14A42]'
                              : 'border-[#F4EFE6]/15 text-[#F4EFE6]/25'
                          } ${isSelected ? 'scale-105' : ''}`}
                        >
                          {canUse ? realm.sealChar : <Lock className="h-4 w-4" />}
                        </div>

                        <div className="mt-2.5 text-xs tracking-[0.2em] text-[#F4EFE6]">
                          {realm.id} {realm.name}
                        </div>
                        <div className="mt-0.5 font-mono-sc text-[10px] tracking-[0.12em] text-[#D4B278]/75">
                          {isStamped
                            ? '已落纸'
                            : isUnlocked
                              ? '已解锁'
                              : previewAllMode
                                ? '试印中'
                                : '前往解锁'}
                        </div>
                      </button>

                      {!canUse ? (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onJumpToRealm(realm.code);
                          }}
                          className="mt-2.5 inline-flex items-center justify-center gap-1 border-t border-[#F4EFE6]/10 pt-2 text-[10px] tracking-[0.14em] text-[#D4B278]/80 hover:text-[#D4B278]"
                        >
                          <span>入此境</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      ) : isStamped ? (
                        <button
                          type="button"
                          onClick={() => onRemoveStamp(realm.code)}
                          className="mt-2.5 border-t border-[#D4B278]/15 pt-2 text-[10px] tracking-[0.14em] text-[#F4EFE6]/50 hover:text-[#B5312A]"
                        >
                          揭去此印
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {/* Active Seal Instruction & Batch Tools */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border border-[#D4B278]/20 bg-[#120D0A] px-4 py-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <Stamp className="h-4 w-4 text-[#B5312A]" />
                  {selectedRealm ? (
                    <span className="tracking-[0.12em] text-[#F4EFE6]/85">
                      当前执印：【{selectedRealm.name} · {selectedRealm.sealChar}】— 点击右侧宣纸任意空白处落印
                    </span>
                  ) : (
                    <span className="tracking-[0.12em] text-[#F4EFE6]/60">
                      尚未解锁篆印，请进入展厅互动或开启「一键试印体验」
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={availableSeals.length === 0}
                  onClick={() => {
                    onAutoStamp(availableSeals);
                    onPlayStampThud();
                    triggerShake();
                  }}
                  className="inline-flex items-center gap-1.5 border border-[#D4B278]/45 bg-[#D4B278]/12 px-3.5 py-2 text-xs tracking-[0.16em] text-[#F4EFE6] transition-colors hover:bg-[#D4B278]/22 disabled:opacity-40"
                >
                  <Stamp className="h-3.5 w-3.5 text-[#D4B278]" />
                  <span>一键雅致落印 ({availableSeals.length})</span>
                </button>
                <button
                  type="button"
                  onClick={onClearStamps}
                  className="inline-flex items-center gap-1.5 border border-[#F4EFE6]/15 px-3 py-2 text-xs tracking-[0.14em] text-[#F4EFE6]/70 hover:border-[#D4B278]/45 hover:text-[#F4EFE6]"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>清空纸面印迹</span>
                </button>
                <button
                  type="button"
                  onClick={onResetVault}
                  className="inline-flex items-center gap-1.5 border border-[#F4EFE6]/15 px-3 py-2 text-xs tracking-[0.14em] text-[#F4EFE6]/55 hover:border-[#B5312A]/60 hover:text-[#E14A42]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>重置集印记录</span>
                </button>
              </div>
            </div>

            {/* Traveler Inscription Customizer */}
            <div className="mt-6 border-t border-[#D4B278]/20 pt-5">
              <div className="font-mono-sc text-[11px] tracking-[0.22em] text-[#D4B278]">
                COLOPHON INSCRIPTION · 题跋落款
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="traveler-name-input"
                    className="block text-[11px] tracking-[0.16em] text-[#F4EFE6]/60"
                  >
                    游历者雅号
                  </label>
                  <input
                    id="traveler-name-input"
                    type="text"
                    maxLength={8}
                    value={travelerName}
                    onChange={(e) => onChangeTravelerName(e.target.value)}
                    placeholder="观境雅士"
                    className="mt-1.5 w-full border border-[#D4B278]/25 bg-[#120D0A] px-3 py-2 text-xs tracking-[0.12em] text-[#F4EFE6] outline-none focus:border-[#D4B278]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="epigraph-input"
                    className="block text-[11px] tracking-[0.16em] text-[#F4EFE6]/60"
                  >
                    观展题跋（竖排印于宣纸）
                  </label>
                  <input
                    id="epigraph-input"
                    type="text"
                    maxLength={28}
                    value={epigraph}
                    onChange={(e) => onChangeEpigraph(e.target.value)}
                    placeholder="移步换景，观天地大美，溯华夏八境。"
                    className="mt-1.5 w-full border border-[#D4B278]/25 bg-[#120D0A] px-3 py-2 text-xs tracking-[0.08em] text-[#F4EFE6] outline-none focus:border-[#D4B278]"
                  />
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {PRESET_EPIGRAPHS.map((line) => (
                  <button
                    key={line}
                    type="button"
                    onClick={() => onChangeEpigraph(line)}
                    className="border border-[#F4EFE6]/12 px-2.5 py-1 text-[11px] text-[#F4EFE6]/60 transition-colors hover:border-[#D4B278]/50 hover:text-[#D4B278]"
                  >
                    {line.slice(0, 10)}…
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: 宋元手札竖版宣纸游历海报 (Interactive Stamping + High-Res PNG Export) */}
          <div className="flex flex-col items-center justify-between border border-[#D4B278]/25 bg-[#18120D] p-6 lg:col-span-6">
            <div className="flex w-full items-center justify-between gap-4 pb-3">
              <div>
                <div className="font-mono-sc text-[11px] tracking-[0.22em] text-[#D4B278]">
                  SONG-YUAN VERTICAL SCROLL · 宋元手札
                </div>
                <div className="mt-0.5 text-xs text-[#F4EFE6]/65">
                  印迹生长山水：0–2 印淡墨远山 · 3–5 印亭榭云岚 · 6–8 印青绿全景
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownloadPoster}
                className="inline-flex shrink-0 items-center gap-2 border border-[#B5312A] bg-[#B5312A] px-4 py-2 text-xs font-medium tracking-[0.18em] text-[#F4EFE6] transition-opacity hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" />
                <span>收藏手札 PNG</span>
              </button>
            </div>

            <div
              className={`relative mt-2 w-full max-w-[360px] overflow-hidden border border-[#D4B278]/35 shadow-2xl transition-transform ${
                isShaking ? 'stamp-shake' : ''
              }`}
            >
              <canvas
                ref={canvasRef}
                width={900}
                height={1600}
                onClick={handleCanvasClick}
                className={`block h-auto w-full ${
                  selectedSealCode ? 'cursor-crosshair' : 'cursor-default'
                }`}
              />
            </div>

            <p className="mt-3 text-center font-mono-sc text-[11px] tracking-[0.14em] text-[#F4EFE6]/50">
              点击宣纸画心任意位置落印 · 导出 900×1600 高清无损宣纸手札
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
