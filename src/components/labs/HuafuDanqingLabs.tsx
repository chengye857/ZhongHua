import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Focus,
  Maximize2,
  Minimize2,
  Move,
  ScanEye,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { SHANSHUI_PANORAMA_URL } from '../../data/realms';

interface LabProps {
  onUnlockSeal: () => void;
}

/* ============================================================================ */
/* 01 华服实验室: 形制卷帘对比器 + 4× 玉框织锦微距镜 + 妆奁长案                     */
/* ============================================================================ */

interface GarmentSpec {
  id: string;
  dynasty: string;
  name: string;
  palette: [string, string, string];
  silhouetteType: 'tang' | 'ming' | 'han' | 'song';
  anchors: Array<{ x: number; y: number; title: string; note: string }>;
}

const GARMENT_PAIRS: Array<{ label: string; left: GarmentSpec; right: GarmentSpec }> = [
  {
    label: '盛唐齐胸襦裙 vs 明代马面立领',
    left: {
      id: 'tang-ruqun',
      dynasty: '盛唐 · 丰腴瑰丽',
      name: '齐胸襦裙与大袖披帛',
      palette: ['#B5312A', '#D4B278', '#3B6A66'],
      silhouetteType: 'tang',
      anchors: [
        { x: 34, y: 27, title: '坦领系带', note: '裙头高系于胸上，线条舒展飘逸，尽显盛唐自信气度。' },
        { x: 22, y: 49, title: '轻纱披帛', note: '二米余长轻罗披帛搭于双臂，行步间如《簪花仕女图》飞动。' },
        { x: 33, y: 74, title: '间色破裙', note: '多幅织锦拼缝成散尾褶裙，石榴红与石绿相间灿若云霞。' },
      ],
    },
    right: {
      id: 'ming-mamian',
      dynasty: '明代 · 端庄仪度',
      name: '立领长袄与织金马面裙',
      palette: ['#2F4F5E', '#D4B278', '#8C3B4A'],
      silhouetteType: 'ming',
      anchors: [
        { x: 66, y: 23, title: '立领子母扣', note: '明中晚期确立的金属子母扣立领，颈部挺拔利落、端庄威仪。' },
        { x: 76, y: 46, title: '琵琶宽袖', note: '袖口收窄而肘部宽绰如琵琶，内藏暗纹织金云肩。' },
        { x: 68, y: 76, title: '马面光面与褶裥', note: '前后平光如城墙马面，两侧密打深褶，膝襕织金蟒鹤祥纹。' },
      ],
    },
  },
  {
    label: '汉代曲裾深衣 vs 宋代直领褙子',
    left: {
      id: 'han-shenyi',
      dynasty: '两汉 · 礼制庄肃',
      name: '曲裾绕襟深衣',
      palette: ['#6E2924', '#C9A25B', '#1C1A19'],
      silhouetteType: 'han',
      anchors: [
        { x: 34, y: 27, title: '交领右衽', note: '左襟压右襟呈“y”字交领，乃华夏衣冠数千年核心礼制标识。' },
        { x: 35, y: 58, title: '续衽钩边', note: '衣襟螺旋绕身至后背，行走稳重而不露足踝，合《礼记》深衣法度。' },
        { x: 23, y: 44, title: '云气锦缘', note: '领口、袖缘镶宽幅汉锦云气纹，朱墨相映气势沉雄。' },
      ],
    },
    right: {
      id: 'song-beizi',
      dynasty: '两宋 · 清雅瘦劲',
      name: '直领对襟长褙子',
      palette: ['#7C948A', '#EAE2D0', '#50646B'],
      silhouetteType: 'song',
      anchors: [
        { x: 66, y: 24, title: '直领对襟', note: '领缘平直垂落，不施系带，自然露出内搭抹胸与珍珠项链。' },
        { x: 75, y: 58, title: '腋下开衩', note: '两胁自腋下直开至摆尾，步履轻盈间衣袂翻飞如鹤羽。' },
        { x: 67, y: 78, title: '素罗百迭裙', note: '色调取天青、藕荷、柳烟等淡雅间色，崇尚宋人极简文心。' },
      ],
    },
  },
];

const BROCADE_TEXTILES = [
  {
    id: 'yunjin',
    name: '南京云锦 · 海水江崖妆花',
    origin: '江苏南京 · 大花楼木织机',
    threadNote: '通经断纬 · 捻金线与孔雀羽线逐花挖织，寸锦寸金',
    base: '#3D1518',
    gold: '#D8B36C',
    accent: '#2D6068',
    pattern: 'wave' as const,
  },
  {
    id: 'suxiu',
    name: '苏绣 · 缠枝宝相莲纹',
    origin: '江苏苏州 · 劈丝十六分之一',
    threadNote: '平齐细密和光顺匀，丝线劈至发丝十六分之一以晕染花瓣明暗',
    base: '#1D3338',
    gold: '#E5CFA0',
    accent: '#B55B66',
    pattern: 'lotus' as const,
  },
  {
    id: 'miaoxiu',
    name: '苗绣 · 蝴蝶妈妈破线绣',
    origin: '黔东南 · 非遗几何图腾',
    threadNote: '破线绣与马尾绣相融，针脚铭刻族群迁徙史诗与山河神灵',
    base: '#192234',
    gold: '#E2A64B',
    accent: '#C43E32',
    pattern: 'butterfly' as const,
  },
];

const MAKEUP_ARTICLES = [
  { name: '点翠凤冠', era: '明代宫廷', detail: '金丝累作流云冠胎，嵌翠羽、东珠与红蓝宝石，行步微颤。' },
  { name: '金步摇钗', era: '汉晋风华', detail: '以金丝编枝垂叶，“步则摇动”以节制仕女行姿仪态。' },
  { name: '梅花花钿', era: '盛唐妆容', detail: '金箔或翠钿贴于眉心，与斜红、面靥同构盛唐明丽容仪。' },
  { name: '三白珍珠妆', era: '北宋风雅', detail: '额、鼻、颔轻敷铅粉，鬓角与酒窝点缀鱼鳔胶粘珍珠。' },
];

const GarmentDiagram: React.FC<{
  spec: GarmentSpec;
  activeAnchorIdx: number | null;
  onSelectAnchor: (idx: number) => void;
}> = ({ spec, activeAnchorIdx, onSelectAnchor }) => {
  const [c1, c2, c3] = spec.palette;
  return (
    <div className="relative h-full w-full select-none bg-[#120F0E]">
      <svg viewBox="0 0 400 460" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id={`glow-${spec.id}`} cx="50%" cy="42%" r="55%">
            <stop offset="0%" stopColor={c1} stopOpacity="0.34" />
            <stop offset="100%" stopColor="#0D0B0A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="460" fill={`url(#glow-${spec.id})`} />
        {/* Architectural grid & measurement hairline */}
        <line x1="200" y1="24" x2="200" y2="436" stroke="#D4B278" strokeOpacity="0.14" strokeDasharray="3 5" />
        <circle cx="200" cy="64" r="22" fill="none" stroke="#D4B278" strokeOpacity="0.45" strokeWidth="1.2" />

        {spec.silhouetteType === 'tang' && (
          <g>
            {/* Flowing Silk Pibo */}
            <path
              d="M115 110 C60 150, 62 270, 92 365 M285 110 C342 155, 340 270, 308 365"
              fill="none"
              stroke={c2}
              strokeWidth="9"
              strokeOpacity="0.45"
              strokeLinecap="round"
            />
            {/* Wide Sleeves */}
            <path
              d="M168 102 L92 146 L108 232 L162 192 Z M232 102 L308 146 L292 232 L238 192 Z"
              fill={c3}
              fillOpacity="0.45"
              stroke={c2}
              strokeWidth="1.2"
            />
            {/* High-waisted Chest-tie Skirt */}
            <path
              d="M166 130 L234 130 L278 410 L122 410 Z"
              fill={c1}
              fillOpacity="0.72"
              stroke={c2}
              strokeWidth="1.4"
            />
            {/* Pleat stripes */}
            {[-48, -28, -10, 10, 28, 48].map((dx) => (
              <line
                key={dx}
                x1={200 + dx * 0.45}
                y1="132"
                x2={200 + dx * 1.35}
                y2="408"
                stroke={c2}
                strokeOpacity="0.35"
                strokeWidth="1"
              />
            ))}
            {/* Chest ribbon */}
            <rect x="164" y="124" width="72" height="10" fill={c2} fillOpacity="0.85" />
            <path d="M196 134 L182 260 M204 134 L218 268" stroke={c2} strokeWidth="2.5" strokeOpacity="0.8" />
          </g>
        )}

        {spec.silhouetteType === 'ming' && (
          <g>
            {/* Stand collar & Pipa sleeves Jacket */}
            <path
              d="M188 88 L212 88 L212 104 L188 104 Z"
              fill={c2}
              fillOpacity="0.75"
              stroke={c2}
            />
            <path
              d="M162 104 L238 104 L298 158 C312 204, 294 236, 260 228 L244 268 L156 268 L140 228 C106 236, 88 204, 102 158 Z"
              fill={c1}
              fillOpacity="0.8"
              stroke={c2}
              strokeWidth="1.4"
            />
            {/* Cloud collar ornament */}
            <path
              d="M158 110 Q200 156 242 110 Q200 132 158 110 Z"
              fill={c2}
              fillOpacity="0.45"
            />
            {/* Mamian Skirt: flat front panel + side deep pleats */}
            <path
              d="M156 268 L244 268 L272 412 L128 412 Z"
              fill={c3}
              fillOpacity="0.78"
              stroke={c2}
              strokeWidth="1.4"
            />
            {/* Flat front Mamian door */}
            <path d="M182 268 L218 268 L224 412 L176 412 Z" fill={c3} stroke={c2} strokeWidth="1.3" />
            {/* Gold brocade knee band (膝襕) */}
            <rect x="137" y="362" width="126" height="28" fill={c2} fillOpacity="0.4" stroke={c2} strokeWidth="1" />
          </g>
        )}

        {spec.silhouetteType === 'han' && (
          <g>
            {/* Wide Han sleeves */}
            <path
              d="M162 104 L88 148 L96 242 L158 214 Z M238 104 L312 148 L304 242 L242 214 Z"
              fill={c1}
              fillOpacity="0.72"
              stroke={c2}
              strokeWidth="1.8"
            />
            {/* Curved-hem Quju body */}
            <path
              d="M160 104 L240 104 L268 412 L132 412 Z"
              fill={c1}
              fillOpacity="0.82"
              stroke={c2}
              strokeWidth="1.6"
            />
            {/* Cross collar right lapel (交领右衽) + helical wrap */}
            <path
              d="M174 102 L222 158 L148 256 L252 346"
              fill="none"
              stroke={c2}
              strokeWidth="6"
              strokeOpacity="0.82"
            />
            <rect x="155" y="198" width="90" height="16" fill={c3} stroke={c2} strokeWidth="1.2" />
          </g>
        )}

        {spec.silhouetteType === 'song' && (
          <g>
            {/* Slender straight-collar Beizi */}
            <path
              d="M166 104 L112 152 L120 228 L164 202 Z M234 104 L288 152 L280 228 L236 202 Z"
              fill={c1}
              fillOpacity="0.58"
              stroke={c2}
              strokeWidth="1.2"
            />
            {/* Inner Bai-die pleated skirt */}
            <path
              d="M166 168 L234 168 L258 412 L142 412 Z"
              fill={c2}
              fillOpacity="0.28"
              stroke={c2}
              strokeWidth="1.1"
            />
            {/* Open front straight-collar panels */}
            <path d="M164 104 L194 104 L188 378 L148 378 Z" fill={c1} fillOpacity="0.72" stroke={c2} strokeWidth="1.3" />
            <path d="M206 104 L236 104 L252 378 L212 378 Z" fill={c1} fillOpacity="0.72" stroke={c2} strokeWidth="1.3" />
          </g>
        )}
      </svg>

      {/* Interactive Garment Anatomy Anchors */}
      {spec.anchors.map((a, idx) => {
        const active = activeAnchorIdx === idx;
        return (
          <button
            key={a.title}
            type="button"
            onClick={() => onSelectAnchor(idx)}
            style={{ left: `${a.x}%`, top: `${a.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 border px-2 py-0.5 text-[11px] tracking-[0.14em] transition-colors ${
              active
                ? 'border-[#D4B278] bg-[#D4B278] text-[#0B0A09]'
                : 'border-[#D4B278]/70 bg-[#0B0A09]/88 text-[#F4EFE6] hover:border-[#D4B278]'
            }`}
          >
            {a.title}
          </button>
        );
      })}

      {/* Top dynasty corner caption */}
      <div className="pointer-events-none absolute left-4 top-4 border border-[#D4B278]/25 bg-[#0B0A09]/85 px-3 py-1.5">
        <div className="font-mono-sc text-[10px] tracking-[0.2em] text-[#D4B278]">
          {spec.dynasty}
        </div>
        <div className="text-xs tracking-[0.16em] text-[#F4EFE6]">{spec.name}</div>
      </div>
    </div>
  );
};

function drawBrocadeCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  textile: (typeof BROCADE_TEXTILES)[number],
) {
  ctx.fillStyle = textile.base;
  ctx.fillRect(0, 0, w, h);

  // Fine silk warp & weft cross-weave texture
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 4) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Intricate repeating brocade motifs
  const step = 76;
  for (let gy = 0; gy <= h + step; gy += step) {
    for (let gx = 0; gx <= w + step; gx += step) {
      const ox = gx + (Math.floor(gy / step) % 2 === 0 ? 0 : step / 2);
      ctx.save();
      ctx.translate(ox, gy);

      if (textile.pattern === 'wave') {
        // Sea-cliff & wave gold-thread motif (海水江崖)
        for (let r = 34; r >= 10; r -= 8) {
          ctx.beginPath();
          ctx.arc(0, 0, r, Math.PI, Math.PI * 2);
          ctx.strokeStyle = r === 34 ? textile.gold : textile.accent;
          ctx.lineWidth = r === 34 ? 2.2 : 1.5;
          ctx.stroke();
        }
        ctx.fillStyle = textile.gold;
        ctx.beginPath();
        ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (textile.pattern === 'lotus') {
        // Interlocking lotus (缠枝宝相莲)
        for (let p = 0; p < 8; p++) {
          ctx.save();
          ctx.rotate((p * Math.PI) / 4);
          ctx.beginPath();
          ctx.ellipse(0, -17, 6, 13, 0, 0, Math.PI * 2);
          ctx.fillStyle = p % 2 === 0 ? textile.accent : textile.gold;
          ctx.globalAlpha = 0.65;
          ctx.fill();
          ctx.strokeStyle = textile.gold;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = textile.gold;
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Miao geometric butterfly totem
        ctx.strokeStyle = textile.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.lineTo(24, 0);
        ctx.lineTo(0, 24);
        ctx.lineTo(-24, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = textile.accent;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(-18, -10);
        ctx.lineTo(0, 0);
        ctx.lineTo(-18, 10);
        ctx.closePath();
        ctx.moveTo(18, -10);
        ctx.lineTo(0, 0);
        ctx.lineTo(18, 10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

export const HuafuLab: React.FC<LabProps> = ({ onUnlockSeal }) => {
  const [mode, setMode] = useState<'compare' | 'loupe'>('compare');
  const [pairIdx, setPairIdx] = useState(0);
  const [splitPct, setSplitPct] = useState(50);
  const [activeAnchor, setActiveAnchor] = useState<{
    side: 'left' | 'right';
    idx: number;
  }>({ side: 'left', idx: 0 });

  const [textileIdx, setTextileIdx] = useState(0);
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loupePos, setLoupePos] = useState<{
    x: number;
    y: number;
    maxW: number;
    maxH: number;
    visible: boolean;
  }>({
    x: 360,
    y: 150,
    maxW: 720,
    maxH: 300,
    visible: true,
  });
  const splitBoxRef = useRef<HTMLDivElement | null>(null);
  const splitDraggingRef = useRef(false);

  const pair = GARMENT_PAIRS[pairIdx];
  const textile = BROCADE_TEXTILES[textileIdx];
  const activeNote =
    activeAnchor.side === 'left'
      ? pair.left.anchors[activeAnchor.idx] ?? pair.left.anchors[0]
      : pair.right.anchors[activeAnchor.idx] ?? pair.right.anchors[0];

  const updateSplitFromClientX = (clientX: number) => {
    const box = splitBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const pct = Math.max(8, Math.min(92, Math.round(((clientX - rect.left) / rect.width) * 100)));
    setSplitPct(pct);
    onUnlockSeal();
  };

  const renderLoupeSample = (clientX?: number, clientY?: number) => {
    const canvas = baseCanvasRef.current;
    const loupe = loupeCanvasRef.current;
    if (!canvas || !loupe) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX !== undefined ? Math.max(0, Math.min(rect.width, clientX - rect.left)) : rect.width * 0.5;
    const y = clientY !== undefined ? Math.max(0, Math.min(rect.height, clientY - rect.top)) : rect.height * 0.5;
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);

    setLoupePos({ x, y, maxW: rect.width, maxH: rect.height, visible: true });

    const lctx = loupe.getContext('2d');
    if (!lctx) return;
    const srcW = 46;
    const srcH = 46;
    lctx.clearRect(0, 0, loupe.width, loupe.height);
    lctx.imageSmoothingEnabled = false;
    lctx.drawImage(
      canvas,
      Math.max(0, Math.min(canvas.width - srcW, x * scaleX - srcW / 2)),
      Math.max(0, Math.min(canvas.height - srcH, y * scaleY - srcH / 2)),
      srcW,
      srcH,
      0,
      0,
      loupe.width,
      loupe.height,
    );
    // Fine golden optical crosshair inside 4x jade loupe
    lctx.strokeStyle = 'rgba(212, 178, 120, 0.45)';
    lctx.lineWidth = 1;
    lctx.beginPath();
    lctx.moveTo(loupe.width / 2 - 10, loupe.height / 2);
    lctx.lineTo(loupe.width / 2 + 10, loupe.height / 2);
    lctx.moveTo(loupe.width / 2, loupe.height / 2 - 10);
    lctx.lineTo(loupe.width / 2, loupe.height / 2 + 10);
    lctx.stroke();
  };

  useEffect(() => {
    if (mode !== 'loupe') return;
    const canvas = baseCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawBrocadeCanvas(ctx, canvas.width, canvas.height, textile);
    renderLoupeSample();
  }, [mode, textile]);

  const handleLoupePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    renderLoupeSample(e.clientX, e.clientY);
    onUnlockSeal();
  };

  return (
    <div className="border border-[#D4B278]/25 bg-[#120F0E]">
      {/* Lab Top Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4B278]/18 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="h-4 w-4 text-[#D4B278]" />
          <span className="text-sm tracking-[0.2em] text-[#F4EFE6]">
            一境一交互 · 华服形制对比与织锦微距镜
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('compare')}
            className={`border px-3.5 py-1.5 text-xs tracking-[0.16em] transition-colors ${
              mode === 'compare'
                ? 'border-[#D4B278] bg-[#D4B278]/15 text-[#F4EFE6]'
                : 'border-[#F4EFE6]/15 text-[#F4EFE6]/60 hover:text-[#F4EFE6]'
            }`}
          >
            形制卷帘对比
          </button>
          <button
            type="button"
            onClick={() => setMode('loupe')}
            className={`border px-3.5 py-1.5 text-xs tracking-[0.16em] transition-colors ${
              mode === 'loupe'
                ? 'border-[#D4B278] bg-[#D4B278]/15 text-[#F4EFE6]'
                : 'border-[#F4EFE6]/15 text-[#F4EFE6]/60 hover:text-[#F4EFE6]'
            }`}
          >
            4× 玉框微距镜
          </button>
        </div>
      </div>

      {mode === 'compare' ? (
        <div className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {GARMENT_PAIRS.map((gp, i) => (
                <button
                  key={gp.label}
                  type="button"
                  onClick={() => {
                    setPairIdx(i);
                    setActiveAnchor({ side: 'left', idx: 0 });
                    onUnlockSeal();
                  }}
                  className={`border px-3 py-1.5 text-xs tracking-[0.14em] ${
                    pairIdx === i
                      ? 'border-[#D4B278] text-[#D4B278]'
                      : 'border-[#F4EFE6]/15 text-[#F4EFE6]/60 hover:text-[#F4EFE6]'
                  }`}
                >
                  {gp.label}
                </button>
              ))}
            </div>
            <span className="font-mono-sc text-[11px] tracking-[0.14em] text-[#D4B278]/80">
              拖动鎏金分割轴对比朝代廓形 · 点击部位看结构考据
            </span>
          </div>

          {/* Interactive Split-Curtain Garment Viewport (supports direct drag + slider) */}
          <div
            ref={splitBoxRef}
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              splitDraggingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              updateSplitFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (!splitDraggingRef.current) return;
              updateSplitFromClientX(e.clientX);
            }}
            onPointerUp={() => {
              splitDraggingRef.current = false;
            }}
            onPointerCancel={() => {
              splitDraggingRef.current = false;
            }}
            className="relative h-[400px] w-full cursor-ew-resize touch-none overflow-hidden border border-[#D4B278]/25"
          >
            {/* Base Right Layer */}
            <div className="absolute inset-0">
              <GarmentDiagram
                spec={pair.right}
                activeAnchorIdx={activeAnchor.side === 'right' ? activeAnchor.idx : null}
                onSelectAnchor={(idx) => {
                  setActiveAnchor({ side: 'right', idx });
                  onUnlockSeal();
                }}
              />
            </div>

            {/* Clipped Left Layer */}
            <div
              className="absolute inset-0"
              style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
            >
              <GarmentDiagram
                spec={pair.left}
                activeAnchorIdx={activeAnchor.side === 'left' ? activeAnchor.idx : null}
                onSelectAnchor={(idx) => {
                  setActiveAnchor({ side: 'left', idx });
                  onUnlockSeal();
                }}
              />
            </div>

            {/* Gilded Vertical Divider Line */}
            <div
              className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-[#D4B278]"
              style={{ left: `${splitPct}%` }}
            >
              <div className="absolute left-1/2 top-1/2 grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center border border-[#D4B278] bg-[#0B0A09] text-[#D4B278]">
                <Move className="h-3.5 w-3.5" />
              </div>
            </div>

            {/* Right caption badge */}
            <div className="pointer-events-none absolute right-4 top-4 border border-[#D4B278]/25 bg-[#0B0A09]/85 px-3 py-1.5 text-right">
              <div className="font-mono-sc text-[10px] tracking-[0.2em] text-[#D4B278]">
                {pair.right.dynasty}
              </div>
              <div className="text-xs tracking-[0.16em] text-[#F4EFE6]">{pair.right.name}</div>
            </div>
          </div>

          {/* Split Slider */}
          <div className="mt-4 flex items-center gap-4">
            <span className="text-xs tracking-[0.14em] text-[#F4EFE6]/70">{pair.left.name}</span>
            <input
              type="range"
              min={8}
              max={92}
              value={splitPct}
              onChange={(e) => {
                setSplitPct(Number(e.target.value));
                onUnlockSeal();
              }}
              aria-label="拖动对比两代华服形制"
              className="h-1 flex-1 cursor-pointer accent-[#D4B278]"
            />
            <span className="text-xs tracking-[0.14em] text-[#F4EFE6]/70">{pair.right.name}</span>
          </div>

          {activeNote && (
            <div className="mt-4 border border-[#D4B278]/30 bg-[#0B0A09] px-4 py-3 text-xs leading-6">
              <span className="mr-2 font-semibold tracking-[0.16em] text-[#D4B278]">
                【{activeNote.title}】
              </span>
              <span className="text-[#F4EFE6]/82">{activeNote.note}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {BROCADE_TEXTILES.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTextileIdx(idx);
                    onUnlockSeal();
                  }}
                  className={`border px-3 py-1.5 text-xs tracking-[0.14em] ${
                    textileIdx === idx
                      ? 'border-[#D4B278] text-[#D4B278]'
                      : 'border-[#F4EFE6]/15 text-[#F4EFE6]/60 hover:text-[#F4EFE6]'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>
            <span className="font-mono-sc text-[11px] text-[#D4B278]/85">
              移动指针启动 4× 玉框微距镜观察金线经纬
            </span>
          </div>

          <div className="relative overflow-hidden border border-[#D4B278]/25">
            <canvas
              ref={baseCanvasRef}
              width={720}
              height={320}
              onPointerDown={handleLoupePointer}
              onPointerMove={handleLoupePointer}
              className="block h-[300px] w-full cursor-crosshair touch-none object-cover"
            />

            {/* Circular Jade-Framed 4x Loupe */}
            <div
              className={`pointer-events-none absolute overflow-hidden rounded-full border-2 border-[#7C948A] shadow-[0_0_28px_rgba(0,0,0,0.8)] transition-opacity ${
                loupePos.visible ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                width: 148,
                height: 148,
                left: Math.max(12, Math.min(loupePos.x - 74, Math.max(12, loupePos.maxW - 160))),
                top: Math.max(12, Math.min(loupePos.y - 74, Math.max(12, loupePos.maxH - 160))),
              }}
            >
              <canvas ref={loupeCanvasRef} width={148} height={148} className="h-full w-full" />
              <div className="absolute inset-x-0 bottom-1 text-center font-mono-sc text-[9px] tracking-[0.2em] text-[#D4B278]">
                4.0× MACRO
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F4EFE6]/72">
            <span className="text-[#D4B278]">{textile.origin}</span>
            <span>{textile.threadNote}</span>
          </div>
        </div>
      )}

      {/* Bottom 妆奁长案 (Jewelry & Cosmetics Strip) */}
      <div className="border-t border-[#D4B278]/18 bg-[#0E0C0B] px-5 py-4">
        <div className="mb-3 font-mono-sc text-[10px] tracking-[0.22em] text-[#D4B278]">
          DRESSING TABLE · 妆奁长案（配饰与妆容）
        </div>
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
          {MAKEUP_ARTICLES.map((item) => (
            <div
              key={item.name}
              className="border border-[#F4EFE6]/10 bg-[#141110] p-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium tracking-[0.14em] text-[#F4EFE6]">
                  {item.name}
                </span>
                <span className="font-mono-sc text-[10px] text-[#D4B278]">{item.era}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-5 text-[#F4EFE6]/62">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================ */
/* 02 丹青实验室: 4K 画卷深潜器 (Pan/Zoom/Minimap/Hotspots) + 雕塑暗室聚光灯       */
/* ============================================================================ */

const SCROLL_HOTSPOTS = [
  {
    id: 'peak',
    title: '主峰青绿皴法',
    xPct: 26,
    yPct: 36,
    zoom: 2.3,
    note: '以石青、石绿层层罩染赭石底色，披麻皴与斧劈皴交错，造就北宋青绿山水堂皇气度。',
  },
  {
    id: 'pavilion',
    title: '山腰殿阁界画',
    xPct: 50,
    yPct: 48,
    zoom: 2.6,
    note: '隐现于松岚之间的木构飞檐采用精微界画技法，虽仅寸许却斗拱廊柱历历可辨。',
  },
  {
    id: 'bridge',
    title: '长桥舟楫点景',
    xPct: 68,
    yPct: 64,
    zoom: 2.5,
    note: '散点透视引导观者视线沿江岸游走，拱桥高士与扁舟渡客令千里山河顿生烟火生机。',
  },
  {
    id: 'colophon',
    title: '远岫云海留白',
    xPct: 84,
    yPct: 38,
    zoom: 2.1,
    note: '以绢本原色“计白当黑”表现浩渺云水，留给观者无穷的呼吸余韵与卧游想象。',
  },
];

export const DanqingLab: React.FC<LabProps> = ({ onUnlockSeal }) => {
  const [mode, setMode] = useState<'scroll' | 'sculpture'>('scroll');
  const [zoom, setZoom] = useState(1.25);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDraggingScroll, setIsDraggingScroll] = useState(false);
  const [activeSpotId, setActiveSpotId] = useState<string>(SCROLL_HOTSPOTS[0].id);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });

  // Sculpture Darkroom Spotlight Canvas
  const sculptCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [lightPos, setLightPos] = useState({ x: 0.42, y: 0.36 });

  const clampPan = (nx: number, ny: number, targetZoom: number) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    const w = rect?.width ?? 900;
    const h = rect?.height ?? 360;
    const maxX = Math.max(0, (w * (targetZoom - 1)) / 2);
    const maxY = Math.max(0, (h * (targetZoom - 1)) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny)),
    };
  };

  const focusHotspot = (spot: (typeof SCROLL_HOTSPOTS)[number]) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    const w = rect?.width ?? 900;
    const h = rect?.height ?? 360;
    setActiveSpotId(spot.id);
    setZoom(spot.zoom);
    const rawX = ((50 - spot.xPct) / 100) * w * spot.zoom;
    const rawY = ((50 - spot.yPct) / 100) * h * spot.zoom;
    setPan(clampPan(rawX, rawY, spot.zoom));
    onUnlockSeal();
  };

  useEffect(() => {
    if (mode !== 'sculpture') return;
    const canvas = sculptCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#070709';
    ctx.fillRect(0, 0, w, h);

    const lx = lightPos.x * w;
    const ly = lightPos.y * h;

    // Museum dramatic cone spotlight
    const beam = ctx.createRadialGradient(lx, ly, 12, lx, ly, 290);
    beam.addColorStop(0, 'rgba(232, 200, 146, 0.42)');
    beam.addColorStop(0.45, 'rgba(130, 108, 82, 0.16)');
    beam.addColorStop(1, 'rgba(7, 7, 9, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, w, h);

    // Draw Longmen / Dunhuang Bodhisattva stone relief sculpture shaded relative to lightPos
    const cx = w * 0.5;
    const cy = h * 0.54;
    const dx = (lx - cx) / w;
    const dy = (ly - cy) / h;

    ctx.save();
    ctx.translate(cx, cy);

    // Lotus Mandorla Nimbus (背光)
    ctx.strokeStyle = `rgba(212, 178, 120, ${0.22 + Math.max(0, 0.35 - Math.hypot(dx, dy))})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -18, 122, 152, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -18, 96, 122, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Stone body directional gradient controlled by spotlight offset
    const stoneGrad = ctx.createLinearGradient(dx * 180, dy * 180 - 90, -dx * 160, -dy * 160 + 130);
    stoneGrad.addColorStop(0, '#D9C5A3');
    stoneGrad.addColorStop(0.45, '#7A6E5E');
    stoneGrad.addColorStop(1, '#1C1917');

    // Shoulders & draped robe silhouette
    ctx.fillStyle = stoneGrad;
    ctx.beginPath();
    ctx.moveTo(-98, 140);
    ctx.quadraticCurveTo(-86, 26, -34, -8);
    ctx.lineTo(34, -8);
    ctx.quadraticCurveTo(86, 26, 98, 140);
    ctx.closePath();
    ctx.fill();

    // Head & Ushnisha
    ctx.beginPath();
    ctx.ellipse(0, -58, 34, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -104, 15, 0, Math.PI * 2);
    ctx.fill();

    // Flowing Tang drapery ridge lines ("曹衣出水 / 吴带当风")
    ctx.strokeStyle = `rgba(244, 232, 204, ${0.32 + Math.max(0, 0.35 - Math.abs(dx))})`;
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      ctx.moveTo(-64 + k * 4, 24 + k * 19);
      ctx.quadraticCurveTo(dx * 30, 56 + k * 21, 64 - k * 4, 24 + k * 19);
      ctx.stroke();
    }

    // Serene downcast brows & smile
    ctx.strokeStyle = 'rgba(34, 28, 22, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-12, -58, 8, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, -58, 8, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -40, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    ctx.restore();

    // Subtle darkroom spotlight target ring around (lx, ly)
    ctx.strokeStyle = 'rgba(232, 200, 146, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(lx, ly, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(232, 200, 146, 0.8)';
    ctx.beginPath();
    ctx.arc(lx, ly, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }, [mode, lightPos]);

  const activeSpot = SCROLL_HOTSPOTS.find((s) => s.id === activeSpotId) ?? SCROLL_HOTSPOTS[0];

  return (
    <div className="border border-[#D4B278]/25 bg-[#120F0E]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4B278]/18 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <ScanEye className="h-4 w-4 text-[#D4B278]" />
          <span className="text-sm tracking-[0.2em] text-[#F4EFE6]">
            一境一交互 · 超清画卷深潜器与雕塑暗室聚光灯
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('scroll')}
            className={`border px-3.5 py-1.5 text-xs tracking-[0.16em] ${
              mode === 'scroll'
                ? 'border-[#D4B278] bg-[#D4B278]/15 text-[#F4EFE6]'
                : 'border-[#F4EFE6]/15 text-[#F4EFE6]/60 hover:text-[#F4EFE6]'
            }`}
          >
            画卷深潜器
          </button>
          <button
            type="button"
            onClick={() => setMode('sculpture')}
            className={`border px-3.5 py-1.5 text-xs tracking-[0.16em] ${
              mode === 'sculpture'
                ? 'border-[#D4B278] bg-[#D4B278]/15 text-[#F4EFE6]'
                : 'border-[#F4EFE6]/15 text-[#F4EFE6]/60 hover:text-[#F4EFE6]'
            }`}
          >
            雕塑暗室聚光灯
          </button>
        </div>
      </div>

      {mode === 'scroll' ? (
        <div className="p-5">
          {/* Interactive Pan & Zoom Painting Canvas */}
          <div
            ref={viewportRef}
            className="relative h-[360px] w-full cursor-grab touch-none overflow-hidden border border-[#D4B278]/25 bg-[#09090B] active:cursor-grabbing"
            onWheel={(e) => {
              e.preventDefault();
              const delta = e.deltaY < 0 ? 0.25 : -0.25;
              const nextZ = Math.max(1, Math.min(3.4, Number((zoom + delta).toFixed(2))));
              setZoom(nextZ);
              setPan((p) => clampPan(p.x, p.y, nextZ));
              onUnlockSeal();
            }}
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setIsDraggingScroll(true);
              draggingRef.current = {
                active: true,
                sx: e.clientX,
                sy: e.clientY,
                ox: pan.x,
                oy: pan.y,
              };
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current.active) return;
              const dx = e.clientX - draggingRef.current.sx;
              const dy = e.clientY - draggingRef.current.sy;
              setPan(clampPan(draggingRef.current.ox + dx, draggingRef.current.oy + dy, zoom));
            }}
            onPointerUp={() => {
              draggingRef.current.active = false;
              setIsDraggingScroll(false);
            }}
            onPointerCancel={() => {
              draggingRef.current.active = false;
              setIsDraggingScroll(false);
            }}
          >
            <div
              className={`relative h-full w-full ${
                isDraggingScroll ? '' : 'transition-transform duration-300 ease-out'
              }`}
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              }}
            >
              <img
                src={SHANSHUI_PANORAMA_URL}
                alt="青绿山水长卷高清鉴赏"
                draggable={false}
                className="h-full w-full select-none object-cover"
              />
              {SCROLL_HOTSPOTS.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    focusHotspot(spot);
                  }}
                  style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 border px-2 py-0.5 text-[10px] tracking-[0.14em] ${
                    activeSpotId === spot.id
                      ? 'border-[#B5312A] bg-[#B5312A] text-[#F4EFE6]'
                      : 'border-[#D4B278] bg-[#0B0A09]/85 text-[#D4B278]'
                  }`}
                >
                  {spot.title}
                </button>
              ))}
            </div>

            {/* Zoom Toolbar */}
            <div className="absolute left-3 top-3 flex items-center gap-1.5 border border-[#D4B278]/30 bg-[#0B0A09]/90 px-2 py-1">
              <button
                type="button"
                onClick={() => {
                  const nextZ = Math.max(1, Number((zoom - 0.35).toFixed(2)));
                  setZoom(nextZ);
                  setPan((p) => clampPan(p.x, p.y, nextZ));
                }}
                aria-label="缩小画卷"
                className="p-1 text-[#F4EFE6]/75 hover:text-[#D4B278]"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-sc text-[11px] text-[#D4B278]">
                {zoom.toFixed(1)}×
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextZ = Math.min(3.4, Number((zoom + 0.35).toFixed(2)));
                  setZoom(nextZ);
                  setPan((p) => clampPan(p.x, p.y, nextZ));
                  onUnlockSeal();
                }}
                aria-label="放大画卷"
                className="p-1 text-[#F4EFE6]/75 hover:text-[#D4B278]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1.1);
                  setPan({ x: 0, y: 0 });
                }}
                className="ml-1 border-l border-[#D4B278]/20 pl-2 text-[10px] tracking-[0.14em] text-[#F4EFE6]/70 hover:text-[#D4B278]"
              >
                复位
              </button>
            </div>

            {/* Bottom-Right Live Minimap */}
            <div className="pointer-events-none absolute bottom-3 right-3 h-14 w-32 overflow-hidden border border-[#D4B278]/50 bg-[#09090B]">
              <img
                src={SHANSHUI_PANORAMA_URL}
                alt="画卷鹰眼缩略图"
                className="h-full w-full object-cover opacity-65"
              />
              {(() => {
                const vw = viewportRef.current?.clientWidth || 900;
                const vh = viewportRef.current?.clientHeight || 360;
                const boxW = Math.min(100, 100 / zoom);
                const boxH = Math.min(100, 100 / zoom);
                const leftPct = Math.max(0, Math.min(100 - boxW, 50 - boxW / 2 - (pan.x / (vw * zoom)) * 100));
                const topPct = Math.max(0, Math.min(100 - boxH, 50 - boxH / 2 - (pan.y / (vh * zoom)) * 100));
                return (
                  <div
                    className="absolute border border-[#B5312A] bg-[#B5312A]/20"
                    style={{
                      width: `${boxW}%`,
                      height: `${boxH}%`,
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                    }}
                  />
                );
              })()}
            </div>
          </div>

          {/* Hotspot Quick Jump & Curatorial Commentary */}
          <div className="mt-4 flex flex-wrap gap-2">
            {SCROLL_HOTSPOTS.map((spot) => (
              <button
                key={spot.id}
                type="button"
                onClick={() => focusHotspot(spot)}
                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs tracking-[0.14em] ${
                  activeSpotId === spot.id
                    ? 'border-[#D4B278] bg-[#D4B278]/15 text-[#F4EFE6]'
                    : 'border-[#F4EFE6]/15 text-[#F4EFE6]/65 hover:text-[#F4EFE6]'
                }`}
              >
                <Focus className="h-3 w-3 text-[#D4B278]" />
                <span>{spot.title}</span>
              </button>
            ))}
          </div>

          <div className="mt-3 border border-[#D4B278]/20 bg-[#0B0A09] px-4 py-3 text-xs leading-6 text-[#F4EFE6]/82">
            <span className="mr-2 font-semibold text-[#D4B278]">【{activeSpot.title}】</span>
            {activeSpot.note}
          </div>
        </div>
      ) : (
        <div className="p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F4EFE6]/70">
            <span className="inline-flex items-center gap-1.5 text-[#D4B278]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>石窟彩塑暗室鉴赏 · 龙门卢舍那法相意象</span>
            </span>
            <span className="font-mono-sc text-[11px]">移动手电光束探照石刻衣纹与东方微笑</span>
          </div>
          <canvas
            ref={sculptCanvasRef}
            width={720}
            height={360}
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setLightPos({
                x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
                y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
              });
              onUnlockSeal();
            }}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setLightPos({
                x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
                y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
              });
              onUnlockSeal();
            }}
            className="block h-[340px] w-full cursor-crosshair touch-none border border-[#D4B278]/25 bg-[#070709]"
          />
          <div className="mt-3 flex items-center gap-2 text-xs text-[#F4EFE6]/68">
            <Compass className="h-3.5 w-3.5 text-[#D4B278]" />
            <span>
              以暗室侧逆光细观北魏至盛唐石窟造像，衣纹如曹衣出水、吴带当风，沉静光影之间显东方造像神韵。
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
