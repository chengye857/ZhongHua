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
import { REALMS, SHANSHUI_PANORAMA_URL } from '../data/realms';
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
 * Composites real blue-green shanshui artwork softly faded into aged Xuan paper,
 * progressively deepening color richness as seals are stamped (0-2, 3-5, 6-8).
 */
function renderSongYuanScroll(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stamped: StampedSealItem[],
  travelerName: string,
  epigraph: string,
  shanshuiImg: HTMLImageElement | null,
): void {
  // 1. Aged Xuan paper base gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#F6F0E0');
  bg.addColorStop(0.55, '#EFE5CF');
  bg.addColorStop(1, '#E6D9BE');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle Xuan paper fibers & faint gold mica flecks
  for (let i = 0; i < 820; i++) {
    const seed = (i * 9301 + 49297) % 233280;
    const x = (seed / 233280) * w;
    const y = (((i * 4211 + 1723) % 233280) / 233280) * h;
    ctx.fillStyle =
      i % 23 === 0
        ? 'rgba(198, 162, 92, 0.24)'
        : 'rgba(110, 92, 65, 0.042)';
    ctx.fillRect(x, y, i % 23 === 0 ? 3.5 : 2, i % 23 === 0 ? 2 : 1.2);
  }

  const count = stamped.length;

  // 2. Real Song-Yuan Shanshui Panorama Layer (feathered softly into lower 52% of Xuan scroll)
  ctx.save();
  ctx.beginPath();
  ctx.rect(48, 48, w - 96, h - 96);
  ctx.clip();

  if (shanshuiImg && shanshuiImg.complete && shanshuiImg.naturalWidth > 0) {
    const imgAlpha = count >= 6 ? 0.82 : count >= 3 ? 0.56 : 0.34;
    const destY = h * 0.44;
    const destH = h * 0.54;
    const destW = w - 96;
    const srcAspect = shanshuiImg.naturalWidth / shanshuiImg.naturalHeight;
    const destAspect = destW / destH;
    let sx = 0;
    let sy = 0;
    let sw = shanshuiImg.naturalWidth;
    let sh = shanshuiImg.naturalHeight;
    if (srcAspect > destAspect) {
      sw = shanshuiImg.naturalHeight * destAspect;
      sx = (shanshuiImg.naturalWidth - sw) * 0.45;
    } else {
      sh = shanshuiImg.naturalWidth / destAspect;
      sy = (shanshuiImg.naturalHeight - sh) * 0.5;
    }

    ctx.save();
    ctx.globalAlpha = imgAlpha;
    if (count < 3) {
      ctx.filter = 'saturate(32%) contrast(92%)';
    } else if (count < 6) {
      ctx.filter = 'saturate(68%) contrast(98%)';
    } else {
      ctx.filter = 'saturate(102%) contrast(104%)';
    }
    ctx.drawImage(shanshuiImg, sx, sy, sw, sh, 48, destY, destW, destH);
    ctx.restore();

    // Feathered Xuan-paper cloud mist dissolving the top seam of the landscape smoothly
    const topFade = ctx.createLinearGradient(0, destY - 12, 0, destY + 260);
    topFade.addColorStop(0, 'rgba(241, 232, 212, 1)');
    topFade.addColorStop(0.45, 'rgba(241, 232, 212, 0.72)');
    topFade.addColorStop(1, 'rgba(241, 232, 212, 0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(48, destY - 12, destW, 272);

    // Bottom mist veil for archival date legibility
    const bottomFade = ctx.createLinearGradient(0, h - 220, 0, h - 48);
    bottomFade.addColorStop(0, 'rgba(232, 220, 196, 0)');
    bottomFade.addColorStop(0.65, 'rgba(232, 220, 196, 0.72)');
    bottomFade.addColorStop(1, 'rgba(230, 217, 190, 0.94)');
    ctx.fillStyle = bottomFade;
    ctx.fillRect(48, h - 220, destW, 172);
  } else {
    // Graceful ink-wash fallback before image finishes decoding
    const mist = ctx.createRadialGradient(w * 0.45, h * 0.76, 30, w * 0.45, h * 0.76, 420);
    mist.addColorStop(0, 'rgba(46, 90, 88, 0.24)');
    mist.addColorStop(1, 'rgba(235, 226, 206, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(48, h * 0.48, w - 96, h * 0.48);
  }

  // Stage C (>= 6 seals): delicate golden zenith constellation arc in upper-left breathing space
  if (count >= 6) {
    ctx.save();
    ctx.strokeStyle = 'rgba(176, 138, 68, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(205, 215, 92, 0.25, Math.PI * 1.42);
    ctx.stroke();
    const stars: Array<[number, number]> = [
      [148, 155],
      [194, 138],
      [238, 152],
      [272, 188],
      [242, 234],
      [180, 248],
      [134, 214],
    ];
    stars.forEach(([sx, sy], i) => {
      if (i > 0) {
        ctx.beginPath();
        ctx.moveTo(stars[i - 1][0], stars[i - 1][1]);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(176, 138, 68, 0.75)';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
  ctx.restore();

  // 3. Song-Yuan double hairline silk mounting frame (绫边界栏 + 四角细线)
  ctx.strokeStyle = 'rgba(72, 58, 40, 0.22)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(36, 36, w - 72, h - 72);
  ctx.strokeStyle = 'rgba(181, 49, 42, 0.24)';
  ctx.lineWidth = 1;
  ctx.strokeRect(48, 48, w - 96, h - 96);

  // Subtle corner square ornaments
  const cs = 12;
  ctx.strokeStyle = 'rgba(140, 108, 62, 0.35)';
  ctx.lineWidth = 1.2;
  [
    [36, 36],
    [w - 36 - cs, 36],
    [36, h - 36 - cs],
    [w - 36 - cs, h - 36 - cs],
  ].forEach(([cx, cy]) => {
    ctx.strokeRect(cx, cy, cs, cs);
  });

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
      ctx.fillText(ch, x - col * (lineHeight * 1.16), startY + row * lineHeight);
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
  ctx.strokeStyle = 'rgba(29, 27, 23, 0.16)';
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
  ctx.font = '500 16px "Noto Serif SC", "Songti SC", serif';
  ctx.fillStyle = 'rgba(29, 27, 23, 0.62)';
  ctx.textAlign = 'left';
  ctx.fillText(formatChineseDate(), 78, h - 76);
  ctx.textAlign = 'right';
  const stageLabel =
    count >= 6 ? '青绿全景 · 满境' : count >= 3 ? '水墨云岚 · 渐入佳境' : '淡墨初开 · 观境';
  ctx.fillText(`已钤 ${count} / 8 印 · ${stageLabel}`, w - 78, h - 76);
  ctx.restore();

  // 5. Render Stamped Cinnabar Seals with Authentic Stone-Carved Texture & Ink Bleed
  stamped.forEach((item) => {
    const realm = REALMS.find((r) => r.code === item.code);
    if (!realm) return;
    const cx = (item.xPct / 100) * w;
    const cy = (item.yPct / 100) * h;
    const size = 76;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((item.angle * Math.PI) / 180);

    // Soft radial vermilion ink soak halo
    const bleed = ctx.createRadialGradient(0, 0, size * 0.35, 0, 0, size * 0.72);
    bleed.addColorStop(0, 'rgba(181, 49, 42, 0.14)');
    bleed.addColorStop(1, 'rgba(181, 49, 42, 0)');
    ctx.fillStyle = bleed;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Slightly rounded stone-carved outer vermilion frame (朱文阳印)
    ctx.fillStyle = 'rgba(176, 44, 37, 0.9)';
    ctx.beginPath();
    ctx.roundRect(-size / 2, -size / 2, size, size, 4);
    ctx.fill();

    // Inner carved recess matching aged Xuan tone
    ctx.fillStyle = 'rgba(241, 232, 212, 0.94)';
    ctx.beginPath();
    ctx.roundRect(-size / 2 + 5, -size / 2 + 5, size - 10, size - 10, 2);
    ctx.fill();

    // Delicate inner vermilion border
    ctx.strokeStyle = 'rgba(176, 44, 37, 0.86)';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(-size / 2 + 8.5, -size / 2 + 8.5, size - 17, size - 17);

    // Carved seal character
    ctx.fillStyle = '#AE2B24';
    ctx.font = '700 40px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(realm.sealChar, 0, -1);

    // Organic stone-grain speckles & chipped edges for authentic hand-stamped feel
    ctx.fillStyle = 'rgba(241, 232, 212, 0.62)';
    const idSeed = realm.id.charCodeAt(1) * 17 + realm.id.charCodeAt(0) * 11;
    for (let s = 0; s < 34; s++) {
      const sx = (((s * 43 + idSeed) % 72) - 36);
      const sy = (((s * 61 + idSeed * 3) % 72) - 36);
      const rw = 1.6 + (s % 3) * 0.7;
      const rh = 1.4 + ((s + 1) % 2) * 0.8;
      ctx.fillRect(sx, sy, rw, rh);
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
  const shanshuiImgRef = useRef<HTMLImageElement | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [selectedSealCode, setSelectedSealCode] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);

  const availableSeals = useMemo(() => {
    if (previewAllMode) return REALMS.map((r) => r.code);
    return unlockedSeals;
  }, [previewAllMode, unlockedSeals]);

  // Preload real Song-Yuan panorama artwork for scroll compositing
  useEffect(() => {
    if (!isOpen) return;
    if (shanshuiImgRef.current?.complete) {
      setImgLoaded(true);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      shanshuiImgRef.current = img;
      setImgLoaded(true);
    };
    img.src = SHANSHUI_PANORAMA_URL;
  }, [isOpen]);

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

  // Re-render high-res Xuan-paper Song-Yuan canvas whenever state, fonts, or backdrop artwork loads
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
        shanshuiImgRef.current,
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
  }, [isOpen, stampedOnScroll, travelerName, epigraph, imgLoaded]);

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
      className="animate-silk-modal fixed inset-0 z-[175] flex flex-col overflow-hidden bg-[#100C0A] text-[#F4EFE6]"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 65% 42% at 30% 0%, rgba(181, 49, 42, 0.12) 0%, transparent 70%)',
      }}
    >
      {/* Top Bar */}
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[#D4B278]/12 bg-[#140F0C]/88 px-6 py-4 backdrop-blur-md md:px-10">
        <div className="flex items-center gap-3">
          <span className="seal-badge grid h-6 w-6 place-items-center text-[11px] font-semibold">
            印
          </span>
          <span className="text-sm tracking-[0.26em]">沉香木电子朱砂印匣</span>
          <span className="hidden text-xs tracking-[0.14em] text-[#D4B278]/85 sm:inline">
            · 已解锁 {unlockedSeals.length} / 8 枚 · 已钤印 {stampedOnScroll.length} / 8
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#D4B278]/20 px-3 py-1.5 text-xs tracking-[0.16em] text-[#F4EFE6]/85 transition-colors hover:border-[#D4B278]/55 hover:text-[#D4B278]"
        >
          <X className="h-3.5 w-3.5" />
          <span>合上印匣</span>
        </button>
      </div>

      {/* Main Two-Column Agarwood Vault & Xuan Paper Scroll */}
      <div className="flex-1 overflow-y-auto px-6 py-7 md:px-10">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT: 沉香木八格印匣 */}
          <div className="lacquer-panel flex flex-col justify-between p-6 md:p-7 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4B278]/14 pb-4">
                <div>
                  <div className="text-xs font-medium tracking-[0.22em] text-[#D4B278]">
                    沉香八格印匣 · 八境篆印
                  </div>
                  <p className="mt-1 text-xs leading-6 text-[#F4EFE6]/62">
                    在各境完成核心互动自动解锁篆印；亦可开启「试印体验」抢先执印落款。
                  </p>
                </div>

                {/* One-click Preview Toggle (试印体验) */}
                <button
                  type="button"
                  onClick={() => onTogglePreviewAll(!previewAllMode)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-3.5 py-2 text-xs tracking-[0.16em] transition-all ${
                    previewAllMode
                      ? 'border-[#B5312A]/80 bg-[#B5312A]/22 text-[#F4EFE6]'
                      : 'border-[#D4B278]/35 bg-[#D4B278]/8 text-[#D4B278] hover:border-[#D4B278]/65 hover:bg-[#D4B278]/16'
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
                      className={`flex flex-col justify-between rounded-[5px] border p-3.5 transition-all duration-200 ${
                        isSelected
                          ? 'border-[#B5312A]/75 bg-[#2A1613] shadow-[0_8px_20px_rgba(181,49,42,0.18)]'
                          : canUse
                            ? 'border-[#D4B278]/18 bg-[#15100C] hover:border-[#D4B278]/45'
                            : 'border-[#F4EFE6]/7 bg-[#100D0B]'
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
                          className={`grid h-14 w-14 place-items-center rounded-[3px] border-2 text-2xl font-semibold transition-transform ${
                            canUse
                              ? 'border-[#B5312A]/85 bg-[#B5312A]/16 text-[#E14A42]'
                              : 'border-[#F4EFE6]/12 text-[#F4EFE6]/25'
                          } ${isSelected ? 'scale-105' : ''}`}
                        >
                          {canUse ? realm.sealChar : <Lock className="h-4 w-4" />}
                        </div>

                        <div className="mt-2.5 text-xs tracking-[0.18em] text-[#F4EFE6]">
                          {realm.id} {realm.name}
                        </div>
                        <div className="mt-0.5 text-[11px] tracking-[0.1em] text-[#D4B278]/72">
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
                          className="mt-2.5 inline-flex items-center justify-center gap-1 border-t border-[#F4EFE6]/8 pt-2 text-[10px] tracking-[0.14em] text-[#D4B278]/78 hover:text-[#D4B278]"
                        >
                          <span>入此境</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      ) : isStamped ? (
                        <button
                          type="button"
                          onClick={() => onRemoveStamp(realm.code)}
                          className="mt-2.5 border-t border-[#D4B278]/12 pt-2 text-[10px] tracking-[0.14em] text-[#F4EFE6]/50 hover:text-[#E14A42]"
                        >
                          揭去此印
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {/* Active Seal Instruction & Batch Tools */}
              <div className="lacquer-subcard mt-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <Stamp className="h-4 w-4 text-[#D44840]" />
                  {selectedRealm ? (
                    <span className="tracking-[0.1em] text-[#F4EFE6]/85">
                      当前执印：【{selectedRealm.name} · {selectedRealm.sealChar}】— 点击右侧宣纸任意空白处落印
                    </span>
                  ) : (
                    <span className="tracking-[0.1em] text-[#F4EFE6]/60">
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
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#D4B278]/40 bg-[#D4B278]/12 px-3.5 py-2 text-xs tracking-[0.14em] text-[#F4EFE6] transition-colors hover:bg-[#D4B278]/22 disabled:opacity-40"
                >
                  <Stamp className="h-3.5 w-3.5 text-[#D4B278]" />
                  <span>一键雅致落印 ({availableSeals.length})</span>
                </button>
                <button
                  type="button"
                  onClick={onClearStamps}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#F4EFE6]/12 px-3 py-2 text-xs tracking-[0.14em] text-[#F4EFE6]/70 transition-colors hover:border-[#D4B278]/40 hover:text-[#F4EFE6]"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>清空纸面印迹</span>
                </button>
                <button
                  type="button"
                  onClick={onResetVault}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#F4EFE6]/12 px-3 py-2 text-xs tracking-[0.14em] text-[#F4EFE6]/55 transition-colors hover:border-[#B5312A]/60 hover:text-[#E14A42]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>重置集印记录</span>
                </button>
              </div>
            </div>

            {/* Traveler Inscription Customizer */}
            <div className="mt-6 border-t border-[#D4B278]/14 pt-5">
              <div className="text-xs font-medium tracking-[0.2em] text-[#D4B278]">
                手札题跋与落款
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="traveler-name-input"
                    className="block text-[11px] tracking-[0.14em] text-[#F4EFE6]/58"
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
                    className="mt-1.5 w-full rounded-[4px] border border-[#D4B278]/20 bg-[#100D0B] px-3 py-2 text-xs tracking-[0.12em] text-[#F4EFE6] outline-none transition-colors focus:border-[#D4B278]/65"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="epigraph-input"
                    className="block text-[11px] tracking-[0.14em] text-[#F4EFE6]/58"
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
                    className="mt-1.5 w-full rounded-[4px] border border-[#D4B278]/20 bg-[#100D0B] px-3 py-2 text-xs tracking-[0.08em] text-[#F4EFE6] outline-none transition-colors focus:border-[#D4B278]/65"
                  />
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {PRESET_EPIGRAPHS.map((line) => (
                  <button
                    key={line}
                    type="button"
                    onClick={() => onChangeEpigraph(line)}
                    className="rounded-[3px] border border-[#F4EFE6]/10 bg-[#120E0C] px-2.5 py-1 text-[11px] text-[#F4EFE6]/62 transition-colors hover:border-[#D4B278]/45 hover:text-[#D4B278]"
                  >
                    {line.slice(0, 10)}…
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: 宋元手札竖版宣纸游历海报 (Interactive Stamping + High-Res PNG Export) */}
          <div className="lacquer-panel flex flex-col items-center justify-between p-6 lg:col-span-6">
            <div className="flex w-full items-center justify-between gap-4 pb-3">
              <div>
                <div className="text-xs font-medium tracking-[0.2em] text-[#D4B278]">
                  宋元竖幅宣纸游历手札
                </div>
                <div className="mt-0.5 text-xs text-[#F4EFE6]/62">
                  印迹生长山水：0–2 印淡墨初开 · 3–5 印水墨云岚 · 6–8 印青绿全景
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownloadPoster}
                className="inline-flex shrink-0 items-center gap-2 rounded-[4px] border border-[#B5312A] bg-[#B5312A] px-4 py-2 text-xs font-medium tracking-[0.16em] text-[#F4EFE6] shadow-md transition-colors hover:bg-[#C73931]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>收藏手札 PNG</span>
              </button>
            </div>

            <div
              className={`relative mt-2 w-full max-w-[360px] overflow-hidden rounded-[3px] border border-[#D4B278]/25 shadow-[0_24px_54px_rgba(0,0,0,0.65)] transition-transform ${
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

            <p className="mt-3 text-center text-[11px] tracking-[0.14em] text-[#F4EFE6]/50">
              点击宣纸画心任意位置落印 · 导出 900×1600 高清宣纸手札
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
