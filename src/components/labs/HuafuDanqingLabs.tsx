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
import {
  BROCADE_YUNJIN_URL,
  DANQING_ARTWORK_URL,
  SHANSHUI_PANORAMA_URL,
} from '../../data/realms';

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
  const uid = spec.id;
  return (
    <div className="relative h-full w-full select-none bg-[#100D0B]">
      <svg viewBox="0 0 400 460" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id={`aura-${uid}`} cx="50%" cy="44%" r="54%">
            <stop offset="0%" stopColor={c1} stopOpacity="0.34" />
            <stop offset="55%" stopColor={c3} stopOpacity="0.12" />
            <stop offset="100%" stopColor="#0D0B0A" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`silk-main-${uid}`} x1="0%" y1="0%" x2="100%" y2="20%">
            <stop offset="0%" stopColor={c1} stopOpacity="0.52" />
            <stop offset="32%" stopColor={c1} stopOpacity="0.92" />
            <stop offset="55%" stopColor="#F4EFE6" stopOpacity="0.22" />
            <stop offset="76%" stopColor={c1} stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0B0908" stopOpacity="0.72" />
          </linearGradient>
          <linearGradient id={`silk-body-${uid}`} x1="15%" y1="0%" x2="88%" y2="100%">
            <stop offset="0%" stopColor={c1} stopOpacity="0.95" />
            <stop offset="48%" stopColor={c1} stopOpacity="0.76" />
            <stop offset="100%" stopColor="#140F0D" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id={`silk-sec-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={c3} stopOpacity="0.85" />
            <stop offset="52%" stopColor={c3} stopOpacity="0.55" />
            <stop offset="100%" stopColor="#100D0C" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id={`gold-trim-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#A6824B" />
            <stop offset="50%" stopColor="#F0D7A1" />
            <stop offset="100%" stopColor="#9C7842" />
          </linearGradient>
          <linearGradient id={`pibo-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={c2} stopOpacity="0.82" />
            <stop offset="50%" stopColor="#F4E4BE" stopOpacity="0.48" />
            <stop offset="100%" stopColor={c2} stopOpacity="0.16" />
          </linearGradient>
          <filter id={`cloth-shadow-${uid}`} x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#000000" floodOpacity="0.55" />
          </filter>
        </defs>

        <rect width="400" height="460" fill={`url(#aura-${uid})`} />

        {/* Subtle museum drafting halo & vertical meridian */}
        <circle cx="200" cy="228" r="168" fill="none" stroke="#D4B278" strokeOpacity="0.08" strokeWidth="0.9" />
        <line x1="200" y1="26" x2="200" y2="434" stroke="#D4B278" strokeOpacity="0.14" strokeDasharray="3 5" />
        {/* Ground pedestal shadow */}
        <ellipse cx="200" cy="418" rx="92" ry="12" fill="#000000" fillOpacity="0.52" />
        {/* Stylised head halo */}
        <circle cx="200" cy="64" r="22" fill="none" stroke={`url(#gold-trim-${uid})`} strokeOpacity="0.52" strokeWidth="1.2" />
        <circle cx="200" cy="64" r="14" fill="#D4B278" fillOpacity="0.08" />

        {spec.silhouetteType === 'tang' && (
          <g filter={`url(#cloth-shadow-${uid})`}>
            {/* Flowing translucent silk Pibo */}
            <path
              d="M120 112 C62 152, 62 272, 92 368 M280 112 C338 152, 338 272, 308 368"
              fill="none"
              stroke={`url(#pibo-${uid})`}
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M120 112 C68 156, 70 268, 96 364 M280 112 C332 156, 330 268, 304 364"
              fill="none"
              stroke="#F4EFE6"
              strokeOpacity="0.28"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {/* Wide gauze sleeves */}
            <path
              d="M168 102 L90 148 Q98 198 108 236 L162 194 Z M232 102 L310 148 Q302 198 292 236 L238 194 Z"
              fill={`url(#silk-sec-${uid})`}
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="1.15"
            />
            {/* High-waisted Chest-tie Ruqun */}
            <path
              d="M165 128 L235 128 Q262 270 280 412 Q200 422 120 412 Q138 270 165 128 Z"
              fill={`url(#silk-body-${uid})`}
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="1.35"
            />
            {/* Silk sheen overlay */}
            <path
              d="M165 128 L235 128 Q262 270 280 412 Q200 422 120 412 Q138 270 165 128 Z"
              fill={`url(#silk-main-${uid})`}
              fillOpacity="0.45"
            />
            {/* Alternating pleated silk panels */}
            {[-46, -26, -8, 8, 26, 46].map((dx, i) => (
              <path
                key={dx}
                d={`M${200 + dx * 0.44} 132 Q${200 + dx * 0.88} 274 ${200 + dx * 1.4} 412`}
                fill="none"
                stroke={i % 2 === 0 ? '#F4E4BE' : '#220C0A'}
                strokeOpacity={i % 2 === 0 ? 0.34 : 0.38}
                strokeWidth={i % 2 === 0 ? 1.1 : 1.5}
              />
            ))}
            {/* Embroidered chest sash & fluttering ribbons */}
            <rect x="163" y="122" width="74" height="12" rx="2" fill={`url(#gold-trim-${uid})`} />
            <path
              d="M195 134 Q188 196 180 264 M205 134 Q212 204 220 272"
              fill="none"
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
        )}

        {spec.silhouetteType === 'ming' && (
          <g filter={`url(#cloth-shadow-${uid})`}>
            {/* Stand collar with twin gold clasps */}
            <rect x="187" y="88" width="26" height="16" rx="2" fill={`url(#gold-trim-${uid})`} />
            <circle cx="195" cy="96" r="1.8" fill="#1C1612" />
            <circle cx="205" cy="96" r="1.8" fill="#1C1612" />
            {/* Pipa wide-sleeve Ming jacket */}
            <path
              d="M162 104 L238 104 L298 158 C312 204, 294 236, 260 228 L244 268 L156 268 L140 228 C106 236, 88 204, 102 158 Z"
              fill={`url(#silk-body-${uid})`}
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="1.35"
            />
            {/* Cloud collar brocade ornament (云肩) */}
            <path
              d="M152 108 Q176 144 200 156 Q224 144 248 108 Q224 126 200 132 Q176 126 152 108 Z"
              fill={`url(#gold-trim-${uid})`}
              fillOpacity="0.58"
              stroke="#F4E4BE"
              strokeWidth="0.9"
            />
            {/* Mamian skirt base */}
            <path
              d="M156 268 L244 268 L274 412 Q200 419 126 412 Z"
              fill={`url(#silk-sec-${uid})`}
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="1.35"
            />
            {/* Side deep pleats */}
            {[-42, -32, -22, 22, 32, 42].map((dx) => (
              <line
                key={dx}
                x1={200 + dx * 0.72}
                y1="270"
                x2={200 + dx * 1.42}
                y2="411"
                stroke="#0B0908"
                strokeOpacity="0.42"
                strokeWidth="1.4"
              />
            ))}
            {/* Flat front Mamian panel */}
            <path
              d="M180 268 L220 268 L226 413 L174 413 Z"
              fill={c3}
              fillOpacity="0.9"
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="1.4"
            />
            {/* Gilded knee brocade band (膝襕) */}
            <rect
              x="136"
              y="362"
              width="128"
              height="28"
              fill={`url(#gold-trim-${uid})`}
              fillOpacity="0.45"
              stroke="#F4E4BE"
              strokeWidth="1"
            />
            <line x1="138" y1="369" x2="262" y2="369" stroke="#F4E4BE" strokeOpacity="0.5" strokeDasharray="4 4" />
            <line x1="136" y1="383" x2="264" y2="383" stroke="#F4E4BE" strokeOpacity="0.5" strokeDasharray="4 4" />
          </g>
        )}

        {spec.silhouetteType === 'han' && (
          <g filter={`url(#cloth-shadow-${uid})`}>
            {/* Wide Han sleeves */}
            <path
              d="M162 104 L88 148 L96 244 L158 214 Z M238 104 L312 148 L304 244 L242 214 Z"
              fill={`url(#silk-body-${uid})`}
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="1.6"
            />
            {/* Quju curved-hem robe */}
            <path
              d="M160 104 L240 104 L268 412 Q200 420 132 412 Z"
              fill={`url(#silk-body-${uid})`}
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="1.5"
            />
            {/* Cross-collar right lapel + helical wrap brocade band */}
            <path
              d="M174 102 L222 158 L148 258 L254 348"
              fill="none"
              stroke="#120E0D"
              strokeWidth="11"
              strokeLinecap="round"
            />
            <path
              d="M174 102 L222 158 L148 258 L254 348"
              fill="none"
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="5.2"
              strokeLinecap="round"
            />
            {/* Waist jade-accented belt */}
            <rect x="154" y="198" width="92" height="16" rx="2" fill="#181513" stroke={`url(#gold-trim-${uid})`} strokeWidth="1.2" />
            <circle cx="200" cy="206" r="4.5" fill={`url(#gold-trim-${uid})`} />
          </g>
        )}

        {spec.silhouetteType === 'song' && (
          <g filter={`url(#cloth-shadow-${uid})`}>
            {/* Slender Song sleeves */}
            <path
              d="M166 104 L112 152 L120 228 L164 202 Z M234 104 L288 152 L280 228 L236 202 Z"
              fill={`url(#silk-body-${uid})`}
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="1.15"
            />
            {/* Inner pleated silk skirt */}
            <path
              d="M166 168 L234 168 L258 412 Q200 418 142 412 Z"
              fill="#EAE2D0"
              fillOpacity="0.28"
              stroke="#D4B278"
              strokeOpacity="0.55"
              strokeWidth="1"
            />
            {[-28, -14, 0, 14, 28].map((dx) => (
              <line
                key={dx}
                x1={200 + dx * 0.7}
                y1="172"
                x2={200 + dx * 1.3}
                y2="410"
                stroke="#EAE2D0"
                strokeOpacity="0.22"
                strokeWidth="1"
              />
            ))}
            {/* Open-front straight-collar Beizi panels */}
            <path
              d="M164 104 L194 104 L188 380 L148 380 Z"
              fill={`url(#silk-body-${uid})`}
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="1.25"
            />
            <path
              d="M206 104 L236 104 L252 380 L212 380 Z"
              fill={`url(#silk-body-${uid})`}
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="1.25"
            />
            {/* Delicate pearl necklace */}
            <path d="M188 118 Q200 130 212 118" fill="none" stroke="#F4EFE6" strokeOpacity="0.72" strokeDasharray="2 3" strokeWidth="2" />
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
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-[3px] border px-2.5 py-0.5 text-[11px] tracking-[0.14em] shadow-md transition-all ${
              active
                ? 'border-[#D4B278] bg-[#D4B278] text-[#0B0A09]'
                : 'border-[#D4B278]/55 bg-[#0D0B0A]/86 text-[#F4EFE6] backdrop-blur-sm hover:border-[#D4B278]'
            }`}
          >
            {a.title}
          </button>
        );
      })}

      {/* Top dynasty corner caption */}
      <div className="lacquer-glass pointer-events-none absolute left-4 top-4 rounded-[4px] px-3 py-1.5">
        <div className="font-mono-sc text-[10px] tracking-[0.2em] text-[#D4B278]">
          {spec.dynasty}
        </div>
        <div className="text-xs tracking-[0.16em] text-[#F4EFE6]">{spec.name}</div>
      </div>
    </div>
  );
};

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) * 0.5;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) * 0.5;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

function drawBrocadeCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  textile: (typeof BROCADE_TEXTILES)[number],
  yunjinImg: HTMLImageElement | null,
) {
  ctx.clearRect(0, 0, w, h);

  // Layer 1: Genuine woven silk brocade photograph as physical textile base
  if (yunjinImg && yunjinImg.complete && yunjinImg.naturalWidth > 0) {
    drawCoverImage(ctx, yunjinImg, w, h);
    if (textile.pattern === 'wave') {
      // Enhance Nanjing Yunjin with subtle warm imperial silk sheen
      const sheen = ctx.createLinearGradient(0, 0, w, h);
      sheen.addColorStop(0, 'rgba(61, 21, 24, 0.16)');
      sheen.addColorStop(0.5, 'rgba(216, 179, 108, 0.08)');
      sheen.addColorStop(1, 'rgba(14, 10, 9, 0.28)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);
      return;
    }
    // Tint real silk weave for Su embroidery & Miao embroidery
    ctx.fillStyle = textile.pattern === 'lotus' ? 'rgba(22, 46, 52, 0.78)' : 'rgba(20, 28, 48, 0.8)';
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = textile.base;
    ctx.fillRect(0, 0, w, h);
  }

  // Fine silk warp & weft cross-weave relief
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.055)';
  ctx.lineWidth = 0.8;
  for (let x = 0; x < w; x += 3) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Layered painterly embroidery motifs for Su & Miao textiles (or fallback wave)
  const step = 84;
  for (let gy = 0; gy <= h + step; gy += step) {
    for (let gx = 0; gx <= w + step; gx += step) {
      const ox = gx + (Math.floor(gy / step) % 2 === 0 ? 0 : step / 2);
      ctx.save();
      ctx.translate(ox, gy);

      if (textile.pattern === 'wave') {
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
        // Su embroidery: fine silk-split shaded lotus petals
        for (let p = 0; p < 8; p++) {
          ctx.save();
          ctx.rotate((p * Math.PI) / 4);
          const grad = ctx.createLinearGradient(0, -32, 0, -4);
          grad.addColorStop(0, p % 2 === 0 ? '#E699A2' : '#F3DFB2');
          grad.addColorStop(1, p % 2 === 0 ? '#7D323E' : '#9B7D48');
          ctx.beginPath();
          ctx.ellipse(0, -18, 6.5, 14, 0, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.globalAlpha = 0.78;
          ctx.fill();
          // Fine silk stitch highlights
          ctx.strokeStyle = 'rgba(248, 238, 214, 0.55)';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(0, -28);
          ctx.lineTo(0, -8);
          ctx.stroke();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#E5CFA0';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Miao embroidery: braided horsehair & split-thread butterfly totem
        ctx.strokeStyle = textile.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -28);
        ctx.lineTo(28, 0);
        ctx.lineTo(0, 28);
        ctx.lineTo(-28, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(244, 239, 230, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -21);
        ctx.lineTo(21, 0);
        ctx.lineTo(0, 21);
        ctx.lineTo(-21, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = textile.accent;
        ctx.globalAlpha = 0.84;
        ctx.beginPath();
        ctx.moveTo(-20, -11);
        ctx.lineTo(0, 0);
        ctx.lineTo(-20, 11);
        ctx.closePath();
        ctx.moveTo(20, -11);
        ctx.lineTo(0, 0);
        ctx.lineTo(20, 11);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = textile.gold;
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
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
  const yunjinImgRef = useRef<HTMLImageElement | null>(null);
  const [yunjinLoaded, setYunjinLoaded] = useState(false);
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

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      yunjinImgRef.current = img;
      setYunjinLoaded(true);
    };
    img.src = BROCADE_YUNJIN_URL;
  }, []);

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
    lctx.imageSmoothingEnabled = true;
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
    // Subtle optical convex lens glint & golden crosshair
    const glint = lctx.createRadialGradient(
      loupe.width * 0.34,
      loupe.height * 0.28,
      4,
      loupe.width * 0.5,
      loupe.height * 0.5,
      loupe.width * 0.55,
    );
    glint.addColorStop(0, 'rgba(255, 252, 240, 0.14)');
    glint.addColorStop(0.7, 'rgba(0, 0, 0, 0)');
    glint.addColorStop(1, 'rgba(0, 0, 0, 0.26)');
    lctx.fillStyle = glint;
    lctx.fillRect(0, 0, loupe.width, loupe.height);

    lctx.strokeStyle = 'rgba(212, 178, 120, 0.5)';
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
    drawBrocadeCanvas(ctx, canvas.width, canvas.height, textile, yunjinImgRef.current);
    renderLoupeSample();
  }, [mode, textile, yunjinLoaded]);

  const handleLoupePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    renderLoupeSample(e.clientX, e.clientY);
    onUnlockSeal();
  };

  return (
    <div className="lacquer-panel overflow-hidden rounded-[6px]">
      {/* Lab Top Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4B278]/14 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="h-4 w-4 text-[#D4B278]" />
          <span className="text-sm tracking-[0.2em] text-[#F4EFE6]">
            华服形制对比与织锦微距镜
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('compare')}
            className={`rounded-[4px] border px-3.5 py-1.5 text-xs tracking-[0.16em] transition-all ${
              mode === 'compare'
                ? 'border-[#D4B278]/65 bg-[#D4B278]/14 text-[#F4EFE6]'
                : 'border-[#F4EFE6]/12 text-[#F4EFE6]/60 hover:border-[#D4B278]/35 hover:text-[#F4EFE6]'
            }`}
          >
            形制卷帘对比
          </button>
          <button
            type="button"
            onClick={() => setMode('loupe')}
            className={`rounded-[4px] border px-3.5 py-1.5 text-xs tracking-[0.16em] transition-all ${
              mode === 'loupe'
                ? 'border-[#D4B278]/65 bg-[#D4B278]/14 text-[#F4EFE6]'
                : 'border-[#F4EFE6]/12 text-[#F4EFE6]/60 hover:border-[#D4B278]/35 hover:text-[#F4EFE6]'
            }`}
          >
            4× 玉框微距镜
          </button>
        </div>
      </div>

      {mode === 'compare' ? (
        <div key="compare" className="animate-silk-content p-5">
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
                  className={`rounded-[4px] border px-3 py-1.5 text-xs tracking-[0.14em] transition-colors ${
                    pairIdx === i
                      ? 'border-[#D4B278]/65 bg-[#D4B278]/10 text-[#D4B278]'
                      : 'border-[#F4EFE6]/12 text-[#F4EFE6]/60 hover:border-[#D4B278]/35 hover:text-[#F4EFE6]'
                  }`}
                >
                  {gp.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] tracking-[0.12em] text-[#D4B278]/78">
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
            className="relative h-[400px] w-full cursor-ew-resize touch-none overflow-hidden rounded-[5px] border border-[#D4B278]/20 shadow-inner"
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
              className="pointer-events-none absolute inset-y-0 z-10 w-[1.5px] bg-[#D4B278]/90 shadow-[0_0_12px_rgba(212,178,120,0.45)]"
              style={{ left: `${splitPct}%` }}
            >
              <div className="absolute left-1/2 top-1/2 grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[#D4B278] bg-[#120F0E]/95 text-[#D4B278] shadow-lg">
                <Move className="h-3.5 w-3.5" />
              </div>
            </div>

            {/* Right caption badge */}
            <div className="lacquer-glass pointer-events-none absolute right-4 top-4 rounded-[4px] px-3 py-1.5 text-right">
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
              className="gilded-range flex-1"
            />
            <span className="text-xs tracking-[0.14em] text-[#F4EFE6]/70">{pair.right.name}</span>
          </div>

          {activeNote && (
            <div
              key={`${activeAnchor.side}-${activeNote.title}`}
              className="lacquer-subcard animate-silk-content mt-4 rounded-[4px] px-4 py-3 text-xs leading-6"
            >
              <span className="mr-2 font-medium tracking-[0.16em] text-[#D4B278]">
                【{activeNote.title}】
              </span>
              <span className="text-[#F4EFE6]/82">{activeNote.note}</span>
            </div>
          )}
        </div>
      ) : (
        <div key="loupe" className="animate-silk-content p-5">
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
                  className={`rounded-[4px] border px-3 py-1.5 text-xs tracking-[0.14em] transition-colors ${
                    textileIdx === idx
                      ? 'border-[#D4B278]/65 bg-[#D4B278]/10 text-[#D4B278]'
                      : 'border-[#F4EFE6]/12 text-[#F4EFE6]/60 hover:border-[#D4B278]/35 hover:text-[#F4EFE6]'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>
            <span className="text-[11px] tracking-[0.12em] text-[#D4B278]/82">
              移动指针启动 4× 玉框微距镜观察金线经纬
            </span>
          </div>

          <div className="relative overflow-hidden rounded-[5px] border border-[#D4B278]/20">
            <canvas
              ref={baseCanvasRef}
              width={720}
              height={320}
              onPointerDown={handleLoupePointer}
              onPointerMove={handleLoupePointer}
              className="block h-[300px] w-full cursor-crosshair touch-none object-cover"
            />

            {/* Circular Jade & Gold Framed 4x Loupe */}
            <div
              className={`pointer-events-none absolute overflow-hidden rounded-full border-2 border-[#7C948A] shadow-[0_0_0_2px_rgba(212,178,120,0.42),0_12px_32px_rgba(0,0,0,0.75)] transition-opacity ${
                loupePos.visible ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                width: 152,
                height: 152,
                left: Math.max(12, Math.min(loupePos.x - 76, Math.max(12, loupePos.maxW - 164))),
                top: Math.max(12, Math.min(loupePos.y - 76, Math.max(12, loupePos.maxH - 164))),
              }}
            >
              <canvas ref={loupeCanvasRef} width={152} height={152} className="h-full w-full" />
              <div className="absolute inset-x-0 bottom-1.5 text-center font-mono-sc text-[10px] tracking-[0.18em] text-[#F4EFE6] drop-shadow">
                4× 微距
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F4EFE6]/74">
            <span className="text-[#D4B278]">{textile.origin}</span>
            <span>{textile.threadNote}</span>
          </div>
        </div>
      )}

      {/* Bottom 妆奁长案 (Jewelry & Cosmetics Strip) */}
      <div className="border-t border-[#D4B278]/14 bg-[#0D0B0A]/75 px-5 py-4">
        <div className="mb-3 text-[11px] tracking-[0.22em] text-[#D4B278]">
          妆奁长案 · 配饰与妆容
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {MAKEUP_ARTICLES.map((item) => (
            <div
              key={item.name}
              className="lacquer-subcard rounded-[4px] p-3.5 transition-colors hover:border-[#D4B278]/32"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium tracking-[0.14em] text-[#F4EFE6]">
                  {item.name}
                </span>
                <span className="text-[10px] tracking-[0.12em] text-[#D4B278]">{item.era}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-5 text-[#F4EFE6]/64">{item.detail}</p>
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

  // Sculpture Darkroom Spotlight Canvas (real museum artwork illuminated by interactive darkroom lamp)
  const sculptCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const artworkImgRef = useRef<HTMLImageElement | null>(null);
  const [artworkLoaded, setArtworkLoaded] = useState(false);
  const [lightPos, setLightPos] = useState({ x: 0.48, y: 0.42 });

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      artworkImgRef.current = img;
      setArtworkLoaded(true);
    };
    img.src = DANQING_ARTWORK_URL;
  }, []);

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
    const lx = lightPos.x * w;
    const ly = lightPos.y * h;

    ctx.fillStyle = '#070709';
    ctx.fillRect(0, 0, w, h);

    // Draw real museum mural/grotto plate centered in the darkroom
    const img = artworkImgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      drawCoverImage(ctx, img, w, h);
    }

    // Apply velvety museum darkroom shadow mask leaving a warm illuminated beam around (lx, ly)
    const darkMask = ctx.createRadialGradient(lx, ly, 26, lx, ly, 245);
    darkMask.addColorStop(0, 'rgba(6, 5, 4, 0.04)');
    darkMask.addColorStop(0.42, 'rgba(7, 6, 5, 0.34)');
    darkMask.addColorStop(0.74, 'rgba(7, 6, 5, 0.84)');
    darkMask.addColorStop(1, 'rgba(6, 5, 5, 0.96)');
    ctx.fillStyle = darkMask;
    ctx.fillRect(0, 0, w, h);

    // Warm museum halogen beam glow over the lit focal zone
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const warmBeam = ctx.createRadialGradient(lx, ly, 6, lx, ly, 195);
    warmBeam.addColorStop(0, 'rgba(240, 208, 152, 0.28)');
    warmBeam.addColorStop(0.5, 'rgba(205, 162, 102, 0.1)');
    warmBeam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = warmBeam;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // Fine optical museum lamp target ring
    ctx.strokeStyle = 'rgba(232, 200, 146, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(lx, ly, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(232, 200, 146, 0.82)';
    ctx.beginPath();
    ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }, [mode, lightPos, artworkLoaded]);

  const activeSpot = SCROLL_HOTSPOTS.find((s) => s.id === activeSpotId) ?? SCROLL_HOTSPOTS[0];

  return (
    <div className="lacquer-panel overflow-hidden rounded-[6px]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4B278]/14 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <ScanEye className="h-4 w-4 text-[#D4B278]" />
          <span className="text-sm tracking-[0.2em] text-[#F4EFE6]">
            超清画卷深潜器与暗室手电鉴赏
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('scroll')}
            className={`rounded-[4px] border px-3.5 py-1.5 text-xs tracking-[0.16em] transition-all ${
              mode === 'scroll'
                ? 'border-[#D4B278]/65 bg-[#D4B278]/14 text-[#F4EFE6]'
                : 'border-[#F4EFE6]/12 text-[#F4EFE6]/60 hover:border-[#D4B278]/35 hover:text-[#F4EFE6]'
            }`}
          >
            画卷深潜器
          </button>
          <button
            type="button"
            onClick={() => setMode('sculpture')}
            className={`rounded-[4px] border px-3.5 py-1.5 text-xs tracking-[0.16em] transition-all ${
              mode === 'sculpture'
                ? 'border-[#D4B278]/65 bg-[#D4B278]/14 text-[#F4EFE6]'
                : 'border-[#F4EFE6]/12 text-[#F4EFE6]/60 hover:border-[#D4B278]/35 hover:text-[#F4EFE6]'
            }`}
          >
            暗室聚光鉴赏
          </button>
        </div>
      </div>

      {mode === 'scroll' ? (
        <div key="scroll" className="animate-silk-content p-5">
          {/* Interactive Pan & Zoom Painting Canvas */}
          <div
            ref={viewportRef}
            className="relative h-[360px] w-full cursor-grab touch-none overflow-hidden rounded-[5px] border border-[#D4B278]/20 bg-[#09090B] active:cursor-grabbing"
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
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-[3px] border px-2 py-0.5 text-[10px] tracking-[0.14em] shadow-md transition-colors ${
                    activeSpotId === spot.id
                      ? 'border-[#B5312A] bg-[#B5312A] text-[#F4EFE6]'
                      : 'border-[#D4B278]/70 bg-[#0D0B0A]/86 text-[#D4B278]'
                  }`}
                >
                  {spot.title}
                </button>
              ))}
            </div>

            {/* Zoom Toolbar */}
            <div className="lacquer-glass absolute left-3 top-3 flex items-center gap-1.5 rounded-[4px] px-2.5 py-1">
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
            <div className="pointer-events-none absolute bottom-3 right-3 h-14 w-32 overflow-hidden rounded-[3px] border border-[#D4B278]/45 bg-[#09090B] shadow-lg">
              <img
                src={SHANSHUI_PANORAMA_URL}
                alt="画卷鹰眼缩略图"
                className="h-full w-full object-cover opacity-70"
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
                    className="absolute border border-[#B5312A] bg-[#B5312A]/22"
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
                className={`inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs tracking-[0.14em] transition-colors ${
                  activeSpotId === spot.id
                    ? 'border-[#D4B278]/65 bg-[#D4B278]/14 text-[#F4EFE6]'
                    : 'border-[#F4EFE6]/12 text-[#F4EFE6]/65 hover:border-[#D4B278]/35 hover:text-[#F4EFE6]'
                }`}
              >
                <Focus className="h-3 w-3 text-[#D4B278]" />
                <span>{spot.title}</span>
              </button>
            ))}
          </div>

          <div
            key={activeSpot.id}
            className="lacquer-subcard animate-silk-content mt-3 rounded-[4px] px-4 py-3 text-xs leading-6 text-[#F4EFE6]/82"
          >
            <span className="mr-2 font-medium text-[#D4B278]">【{activeSpot.title}】</span>
            {activeSpot.note}
          </div>
        </div>
      ) : (
        <div key="sculpture" className="animate-silk-content p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F4EFE6]/72">
            <span className="inline-flex items-center gap-1.5 text-[#D4B278]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>石窟壁画暗室鉴赏 · 局部矿物颜料与金箔肌理</span>
            </span>
            <span className="text-[11px] tracking-[0.1em]">移动冷暖手电光束细观暗室细节</span>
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
            className="block h-[340px] w-full cursor-crosshair touch-none rounded-[5px] border border-[#D4B278]/20 bg-[#070709]"
          />
          <div className="mt-3 flex items-center gap-2 text-xs text-[#F4EFE6]/68">
            <Compass className="h-3.5 w-3.5 text-[#D4B278]" />
            <span>
              以博物暗室低照度光束缓扫壁画与造像原迹，石青朱砂与鎏金线描在明暗交错间浮现沉静东方神韵。
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
