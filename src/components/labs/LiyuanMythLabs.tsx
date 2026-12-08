import React, { useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, Sparkles, Volume2 } from 'lucide-react';
import { SoundscapeEngine } from '../../utils/audioEngine';

interface LiyuanLabProps {
  soundscape: SoundscapeEngine | null;
  onUnlockSeal: () => void;
}

interface MythLabProps {
  onUnlockSeal: () => void;
}

/* ============================================================================ */
/* 03 梨园实验室: 声画共振数字戏台 (Live Web Audio FFT Ink-Wash Canvas) + 行当图谱 */
/* ============================================================================ */

const OPERA_EXCERPTS = [
  {
    id: 'jingju',
    genre: '京剧 · 梅派青衣',
    title: '《贵妃醉酒》海岛冰轮',
    gongche: '合 四 乙 上 尺 工 凡 六',
    lyric: '海岛冰轮初转腾，见玉兔，玉兔又早东升。',
    notes: [329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66],
    tempo: 0.44,
    timbre: 'triangle' as OscillatorType,
    motif: 'sleeve' as const,
  },
  {
    id: 'kunqu',
    genre: '昆曲 · 水磨清音',
    title: '《牡丹亭·游园》皂罗袍',
    gongche: '工 尺 上 乙 四 合 上 尺',
    lyric: '原来姹紫嫣红开遍，似这般都付与断井颓垣。',
    notes: [392.0, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 329.63],
    tempo: 0.52,
    timbre: 'sine' as OscillatorType,
    motif: 'sleeve' as const,
  },
  {
    id: 'yueju',
    genre: '越剧 · 江南清婉',
    title: '《梁祝·十八相送》',
    gongche: '上 尺 工 六 五 六 工 尺',
    lyric: '书房门前一枝梅，树上鸟儿对打对。',
    notes: [293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63],
    tempo: 0.38,
    timbre: 'sine' as OscillatorType,
    motif: 'mask' as const,
  },
  {
    id: 'huangmei',
    genre: '黄梅戏 · 采茶明快',
    title: '《天仙配》夫妻双双把家还',
    gongche: '尺 工 六 尺 工 上 尺 工',
    lyric: '树上的鸟儿成双对，绿水青山带笑颜。',
    notes: [329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 392.0, 440.0],
    tempo: 0.34,
    timbre: 'triangle' as OscillatorType,
    motif: 'mask' as const,
  },
  {
    id: 'piying',
    genre: '皮影 · 华县碗碗腔',
    title: '《挑灯看剑》光影偶戏',
    gongche: '六 五 尺 工 凡 六 工 尺',
    lyric: '一口道尽千古事，双手对舞百万兵。',
    notes: [440.0, 523.25, 587.33, 440.0, 392.0, 523.25, 440.0, 329.63],
    tempo: 0.32,
    timbre: 'sawtooth' as OscillatorType,
    motif: 'shadow' as const,
  },
];

const OPERA_ROLES = [
  {
    role: '生 · 老生 / 小生',
    gesture: '云手与剑指',
    detail: '儒雅持重或英气勃发，剑指一扬，三五步间便是万里山河。',
  },
  {
    role: '旦 · 青衣 / 花旦',
    gesture: '兰花指与水袖功',
    detail: '中指微曲如兰吐蕊，七尺水袖抖、扬、收、抛皆传递幽微心绪。',
  },
  {
    role: '净 · 铜锤花脸',
    gesture: '勾脸与工架亮相',
    detail: '红忠紫孝黑直白奸，声如洪钟、定格亮相气吞斗牛。',
  },
  {
    role: '丑 · 文丑 / 武丑',
    gesture: '矮子功与扇子功',
    detail: '鼻梁一点豆腐块白粉，插科打诨却往往点破全剧世态玄机。',
  },
];

export const LiyuanLab: React.FC<LiyuanLabProps> = ({ soundscape, onUnlockSeal }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeNoteIdx, setActiveNoteIdx] = useState<number>(-1);
  const [activeRoleIdx, setActiveRoleIdx] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playTimeoutRef = useRef<number | null>(null);
  const noteIntervalRef = useRef<number | null>(null);

  const excerpt = OPERA_EXCERPTS[activeIdx];
  const gongcheTokens = excerpt.gongche.split(' ');
  const lyricLines = excerpt.lyric.split('，');

  const stopPlayback = () => {
    soundscape?.stopOperaPhrase();
    setIsPlaying(false);
    setActiveNoteIdx(-1);
    if (playTimeoutRef.current !== null) {
      window.clearTimeout(playTimeoutRef.current);
      playTimeoutRef.current = null;
    }
    if (noteIntervalRef.current !== null) {
      window.clearInterval(noteIntervalRef.current);
      noteIntervalRef.current = null;
    }
  };

  const triggerPlay = (idx: number, allowToggleStop = false) => {
    if (allowToggleStop && isPlaying && idx === activeIdx) {
      stopPlayback();
      return;
    }
    stopPlayback();
    const item = OPERA_EXCERPTS[idx];
    setActiveIdx(idx);
    setIsPlaying(true);
    setActiveNoteIdx(0);
    onUnlockSeal();
    soundscape?.playOperaPhrase(item.notes, item.tempo, item.timbre);

    let step = 0;
    noteIntervalRef.current = window.setInterval(() => {
      step += 1;
      if (step >= item.notes.length) {
        if (noteIntervalRef.current !== null) window.clearInterval(noteIntervalRef.current);
        noteIntervalRef.current = null;
      } else {
        setActiveNoteIdx(step);
      }
    }, item.tempo * 1000);

    playTimeoutRef.current = window.setTimeout(
      () => {
        setIsPlaying(false);
        setActiveNoteIdx(-1);
      },
      item.notes.length * item.tempo * 1000 + 350,
    );
  };

  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, []);

  // Real-time Ink-Wash Water-Sleeve & FFT Spectrum Visualizer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let t = 0;

    // Seed obsidian stage immediately to avoid transparent flash on first paint
    ctx.fillStyle = '#0D0909';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const render = () => {
      t += isPlaying ? 0.045 : 0.014;
      const w = canvas.width;
      const h = canvas.height;
      const energy = soundscape?.getOperaSpectrumEnergy() ?? { bass: 0, treble: 0 };
      const amp = isPlaying ? Math.max(0.28, energy.bass * 1.4 + energy.treble * 0.9) : 0.08;

      // Dark obsidian-vermilion stage fade
      ctx.fillStyle = 'rgba(13, 9, 9, 0.24)';
      ctx.fillRect(0, 0, w, h);

      // Subtle gilded theatrical stage horizon
      ctx.strokeStyle = 'rgba(212, 178, 120, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(24, h * 0.78);
      ctx.lineTo(w - 24, h * 0.78);
      ctx.stroke();

      // Flowing silk water-sleeve ribbons reacting to live FFT energy
      const ribbons = [
        { color: 'rgba(184, 59, 42, 0.72)', phase: 0, width: 3.2 },
        { color: 'rgba(212, 178, 120, 0.65)', phase: 1.4, width: 2.2 },
        { color: 'rgba(244, 239, 230, 0.45)', phase: 2.8, width: 1.4 },
      ];

      ribbons.forEach((rb, rIdx) => {
        ctx.beginPath();
        for (let x = 24; x <= w - 24; x += 6) {
          const norm = x / w;
          const wave =
            Math.sin(norm * 6.5 + t * 2.1 + rb.phase) * (26 + amp * 92) +
            Math.cos(norm * 12.0 - t * 1.5 + rIdx) * (10 + amp * 34);
          const y = h * 0.48 + wave * Math.sin(norm * Math.PI);
          if (x === 24) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = rb.color;
        ctx.lineWidth = rb.width;
        ctx.stroke();
      });

      // Center symbolic motif (mask rings / shadow lantern)
      ctx.save();
      ctx.translate(w * 0.5, h * 0.48);
      const radius = 34 + amp * 52;
      ctx.strokeStyle =
        excerpt.motif === 'shadow'
          ? 'rgba(226, 166, 75, 0.42)'
          : 'rgba(184, 59, 42, 0.36)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, soundscape, excerpt.motif]);

  return (
    <div className="border border-[#D4B278]/25 bg-[#120D0D]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4B278]/18 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <Music className="h-4 w-4 text-[#B83B2A]" />
          <span className="text-sm tracking-[0.2em] text-[#F4EFE6]">
            一境一交互 · 梨园声画共振数字戏台
          </span>
        </div>
        <span className="font-mono-sc text-[11px] text-[#D4B278]/85">
          点击唱段触发 Web Audio 戏曲音阶与实时水袖墨韵波形
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12">
        {/* Live FFT Stage Canvas */}
        <div className="relative overflow-hidden border border-[#D4B278]/25 bg-[#0D0909] lg:col-span-8">
          <canvas ref={canvasRef} width={680} height={310} className="block h-[310px] w-full" />

          {/* Vertical Classical Libretto & Live Synced Gongche Notation Overlay */}
          <div className="pointer-events-none absolute left-4 top-4 flex items-start gap-3 border border-[#D4B278]/25 bg-[#0D0909]/88 px-3.5 py-3">
            <div className="flex flex-col items-center gap-1 text-xs leading-none">
              {gongcheTokens.map((tok, i) => (
                <span
                  key={`${tok}-${i}`}
                  className={`transition-colors ${
                    activeNoteIdx === i
                      ? 'font-semibold text-[#E8584E]'
                      : 'text-[#D4B278]/75'
                  }`}
                >
                  {tok}
                </span>
              ))}
            </div>
            <div className="flex gap-2 border-l border-[#D4B278]/20 pl-2.5">
              {lyricLines.map((line, li) => (
                <div
                  key={line}
                  className="writing-vertical text-[13px] tracking-[0.2em] text-[#F4EFE6]"
                >
                  {line}
                  {li < lyricLines.length - 1 ? '，' : ''}
                </div>
              ))}
            </div>
          </div>

          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-mono-sc text-[10px] tracking-[0.18em] text-[#D4B278]">
                {excerpt.genre}
              </div>
              <div className="text-sm tracking-[0.16em] text-[#F4EFE6]">{excerpt.title}</div>
            </div>
            <button
              type="button"
              onClick={() => triggerPlay(activeIdx, true)}
              className="inline-flex items-center gap-2 border border-[#B83B2A] bg-[#B83B2A] px-4 py-2 text-xs tracking-[0.18em] text-[#F4EFE6] hover:opacity-90"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlaying ? '暂停唱段' : '点戏听腔'}</span>
            </button>
          </div>
        </div>

        {/* 5 Opera Repertoire Selector */}
        <div className="flex flex-col gap-2 lg:col-span-4">
          <div className="font-mono-sc text-[10px] tracking-[0.22em] text-[#D4B278]">
            REPERTOIRE · 五大声腔点播
          </div>
          {OPERA_EXCERPTS.map((item, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => triggerPlay(idx)}
                className={`flex items-center justify-between border px-3.5 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-[#B83B2A] bg-[#B83B2A]/18 text-[#F4EFE6]'
                    : 'border-[#F4EFE6]/12 bg-[#0B0909] text-[#F4EFE6]/70 hover:border-[#D4B278]/50 hover:text-[#F4EFE6]'
                }`}
              >
                <div>
                  <div className="text-xs font-medium tracking-[0.14em]">{item.title}</div>
                  <div className="mt-0.5 text-[10px] text-[#D4B278]/80">{item.genre}</div>
                </div>
                <Volume2 className={`h-3.5 w-3.5 ${active ? 'text-[#B83B2A]' : 'opacity-45'}`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* 生旦净丑行当图谱 */}
      <div className="border-t border-[#D4B278]/18 bg-[#0E0A0A] px-5 py-4">
        <div className="mb-3 font-mono-sc text-[10px] tracking-[0.22em] text-[#D4B278]">
          FOUR ARCHETYPES · 生旦净丑行当身段
        </div>
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
          {OPERA_ROLES.map((r, i) => (
            <button
              key={r.role}
              type="button"
              onClick={() => {
                setActiveRoleIdx(i);
                onUnlockSeal();
              }}
              className={`border p-3 text-left transition-colors ${
                activeRoleIdx === i
                  ? 'border-[#D4B278] bg-[#D4B278]/12'
                  : 'border-[#F4EFE6]/10 bg-[#140E0E] hover:border-[#D4B278]/45'
              }`}
            >
              <div className="text-xs font-medium tracking-[0.14em] text-[#F4EFE6]">{r.role}</div>
              <div className="mt-0.5 font-mono-sc text-[10px] text-[#D4B278]">{r.gesture}</div>
              <p className="mt-1.5 text-[11px] leading-5 text-[#F4EFE6]/65">{r.detail}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================ */
/* 04 神话实验室: 可拖拽星图神系网络图 + 《山海经》3D 古今翻转图鉴卡牌              */
/* ============================================================================ */

interface DeityNode {
  id: string;
  name: string;
  group: '创世神' | '上古英雄' | '民俗神仙';
  x: number;
  y: number;
  title: string;
  lore: string;
  color: string;
}

const INITIAL_DEITIES: DeityNode[] = [
  { id: 'pangu', name: '盘古', group: '创世神', x: 18, y: 28, title: '开天辟地 · 化身山川', lore: '持巨斧劈开混沌清浊，气息为风、双目为日月、血脉为江河。', color: '#D4B278' },
  { id: 'nvwa', name: '女娲', group: '创世神', x: 40, y: 24, title: '抟土造人 · 炼石补天', lore: '化生人类并采五色石修补苍穹，定四极、止洪水，乃华夏始祖母神。', color: '#C97B63' },
  { id: 'fuxi', name: '伏羲', group: '创世神', x: 32, y: 50, title: '仰观俯察 · 画演八卦', lore: '结网罟以渔猎、画先天八卦定阴阳秩序，与女娲人首蛇身交尾相伴。', color: '#8A7CB8' },
  { id: 'huangdi', name: '黄帝', group: '上古英雄', x: 56, y: 40, title: '人文初祖 · 垂衣而治', lore: '统合诸部、制衣冠、造舟车、定律历，奠定华夏文明大统。', color: '#D4B278' },
  { id: 'yandi', name: '炎帝', group: '上古英雄', x: 52, y: 68, title: '神农尝草 · 播植百谷', lore: '教民农耕、遍尝百草辨药性，与黄帝共尊为炎黄二祖。', color: '#B55B4A' },
  { id: 'xiwangmu', name: '西王母', group: '民俗神仙', x: 76, y: 22, title: '昆仑瑶池 · 司掌不死药', lore: '居昆仑悬圃，执不死灵药，汉代升仙信仰核心主神。', color: '#9E8AC9' },
  { id: 'houyi', name: '后羿', group: '上古英雄', x: 74, y: 48, title: '彤弓射日 · 除害安民', lore: '挽雕弓射落九日、斩猰貐封豨，救苍生于焦灼旱灾之中。', color: '#C96B4B' },
  { id: 'change', name: '嫦娥', group: '民俗神仙', x: 88, y: 36, title: '奔月广寒 · 桂影清辉', lore: '服西王母灵药飞升月宫，与玉兔吴刚共映中秋千年清梦。', color: '#A5C2D4' },
  { id: 'jingwei', name: '精卫', group: '上古英雄', x: 64, y: 84, title: '衔木填海 · 矢志不渝', lore: '炎帝幼女化精卫鸟，日日衔西山木石以堙东海，象征百折不挠。', color: '#7C948A' },
  { id: 'dayu', name: '大禹', group: '上古英雄', x: 34, y: 78, title: '疏川导滞 · 划定九州', lore: '三过家门而不入，改堵为疏平息滔天洪水，铸九鼎定九州。', color: '#6E95A8' },
  { id: 'mazu', name: '妈祖', group: '民俗神仙', x: 84, y: 74, title: '天妃护航 · 慈济四海', lore: '生于宋代湄洲，踏浪护佑海上丝路商船安澜，遍及四海华人。', color: '#6FA39A' },
];

const DEITY_EDGES: Array<[string, string, string]> = [
  ['pangu', 'nvwa', '创世接续'],
  ['nvwa', 'fuxi', '兄妹共治'],
  ['fuxi', 'huangdi', '礼乐传承'],
  ['huangdi', 'yandi', '炎黄共祖'],
  ['yandi', 'jingwei', '父女羁绊'],
  ['huangdi', 'dayu', '圣王脉络'],
  ['xiwangmu', 'houyi', '赐不死药'],
  ['houyi', 'change', '夫妻仙缘'],
  ['xiwangmu', 'change', '瑶池月宫'],
  ['dayu', 'mazu', '治水护海'],
];

const SHANHAI_BEASTS = [
  {
    name: '九尾狐',
    origin: '《南山经 · 青丘之山》',
    classical: '有兽焉，其状如狐而九尾，其音如婴儿，能食人，食者不蛊。',
    modern: '栖于青丘之山的祥瑞灵兽，周汉时期被视为国泰民安、子孙昌盛之瑞兆。',
    glyph: '狐',
  },
  {
    name: '应龙',
    origin: '《大荒东经》',
    classical: '应龙处南极，杀蚩尤与夸父，不得复上，故下数旱，旱而为应龙之状，乃得大雨。',
    modern: '生有双翼的司雨神龙，曾助黄帝战蚩尤、以尾画地助大禹疏导江河入海。',
    glyph: '龙',
  },
  {
    name: '凤凰',
    origin: '《南山经 · 丹穴之山》',
    classical: '有鸟焉，其状如鸡，五采而文，名曰凤皇，首文曰德，翼文曰义，见则天下安宁。',
    modern: '身负德、义、礼、仁、信五彩羽纹的百鸟之王，非梧桐不栖，见则天下大安。',
    glyph: '凤',
  },
  {
    name: '白泽',
    origin: '《云笈七签 · 轩辕本纪》',
    classical: '东望山有兽名白泽，能言语，达于万物之情，帝令图写之以示天下。',
    modern: '通晓天下万千鬼神精怪名姓与趋避之法的瑞兽，曾于东海之滨授黄帝《白泽图》。',
    glyph: '泽',
  },
];

export const MythLab: React.FC<MythLabProps> = ({ onUnlockSeal }) => {
  const [nodes, setNodes] = useState<DeityNode[]>(INITIAL_DEITIES);
  const [selectedId, setSelectedId] = useState<string>('nvwa');
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});
  const graphRef = useRef<SVGSVGElement | null>(null);
  const dragIdRef = useRef<string | null>(null);

  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];
  const connectedIds = new Set<string>([selectedId]);
  DEITY_EDGES.forEach(([a, b]) => {
    if (a === selectedId) connectedIds.add(b);
    if (b === selectedId) connectedIds.add(a);
  });

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragIdRef.current || !graphRef.current) return;
    const svg = graphRef.current;
    const ctm = svg.getScreenCTM();
    let nx = 50;
    let ny = 50;
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const svgPt = pt.matrixTransform(ctm.inverse());
      nx = Math.max(8, Math.min(92, svgPt.x / 2));
      ny = Math.max(10, Math.min(86, svgPt.y));
    } else {
      const rect = svg.getBoundingClientRect();
      nx = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
      ny = Math.max(10, Math.min(86, ((e.clientY - rect.top) / rect.height) * 100));
    }
    setNodes((prev) =>
      prev.map((n) => (n.id === dragIdRef.current ? { ...n, x: nx, y: ny } : n)),
    );
  };

  return (
    <div className="border border-[#D4B278]/25 bg-[#110D16]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4B278]/18 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-4 w-4 text-[#D4B278]" />
          <span className="text-sm tracking-[0.2em] text-[#F4EFE6]">
            一境一交互 · 华夏神话星图关系网与《山海经》灵兽翻牌
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono-sc text-[11px] text-[#D4B278]/85">
            点击或拖拽任意星宿神明节点
          </span>
          <button
            type="button"
            onClick={() => setNodes(INITIAL_DEITIES)}
            className="border border-[#D4B278]/35 px-2.5 py-1 text-[11px] tracking-[0.14em] text-[#D4B278] hover:bg-[#D4B278]/12"
          >
            复位星图
          </button>
        </div>
      </div>

      {/* Constellation Graph + Selected Deity Dossier */}
      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12">
        <div className="relative overflow-hidden border border-[#D4B278]/25 bg-[#0A0810] lg:col-span-8">
          <svg
            ref={graphRef}
            viewBox="0 0 200 100"
            preserveAspectRatio="xMidYMid meet"
            onPointerMove={handlePointerMove}
            onPointerUp={() => {
              dragIdRef.current = null;
            }}
            onPointerLeave={() => {
              dragIdRef.current = null;
            }}
            className="h-[320px] w-full touch-none select-none"
          >
            {/* Subtle celestial rings (true circles in 200x100 coordinate space) */}
            <circle cx="100" cy="50" r="42" fill="none" stroke="#D4B278" strokeOpacity="0.11" strokeWidth="0.4" />
            <circle cx="100" cy="50" r="24" fill="none" stroke="#D4B278" strokeOpacity="0.13" strokeWidth="0.35" strokeDasharray="1.5 2" />

            {/* Mythic Edges */}
            {DEITY_EDGES.map(([aId, bId, rel]) => {
              const a = nodes.find((n) => n.id === aId);
              const b = nodes.find((n) => n.id === bId);
              if (!a || !b) return null;
              const isHighlighted = aId === selectedId || bId === selectedId;
              const ax = a.x * 2;
              const bx = b.x * 2;
              return (
                <g key={`${aId}-${bId}`}>
                  <line
                    x1={ax}
                    y1={a.y}
                    x2={bx}
                    y2={b.y}
                    stroke={isHighlighted ? '#D4B278' : '#7E7299'}
                    strokeOpacity={isHighlighted ? 0.85 : 0.24}
                    strokeWidth={isHighlighted ? 0.75 : 0.4}
                  />
                  {isHighlighted && (
                    <text
                      x={(ax + bx) / 2}
                      y={(a.y + b.y) / 2 - 1.5}
                      fill="#D4B278"
                      fontSize="3.4"
                      textAnchor="middle"
                    >
                      {rel}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Draggable Deity Star Nodes */}
            {nodes.map((node) => {
              const isSelected = node.id === selectedId;
              const isRelated = connectedIds.has(node.id);
              const nx = node.x * 2;
              return (
                <g
                  key={node.id}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    dragIdRef.current = node.id;
                    setSelectedId(node.id);
                    onUnlockSeal();
                  }}
                  style={{ cursor: 'grab' }}
                  opacity={isRelated ? 1 : 0.36}
                >
                  <circle
                    cx={nx}
                    cy={node.y}
                    r={isSelected ? 5.6 : 4.1}
                    fill={isSelected ? node.color : '#161221'}
                    stroke={node.color}
                    strokeWidth={isSelected ? 0.85 : 0.55}
                  />
                  <text
                    x={nx}
                    y={node.y + 9.5}
                    fill={isSelected ? '#F4EFE6' : '#D4B278'}
                    fontSize={isSelected ? '4.4' : '3.8'}
                    textAnchor="middle"
                  >
                    {node.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Deity Card */}
        <div className="flex flex-col justify-between border border-[#D4B278]/20 bg-[#16111F] p-5 lg:col-span-4">
          <div>
            <div className="font-mono-sc text-[10px] tracking-[0.22em] text-[#D4B278]">
              {selectedNode.group} · DEITY ARCHIVE
            </div>
            <h4 className="mt-2 text-2xl font-normal tracking-[0.22em] text-[#F4EFE6]">
              {selectedNode.name}
            </h4>
            <div className="mt-1 text-xs tracking-[0.16em] text-[#D4B278]">
              {selectedNode.title}
            </div>
            <p className="mt-4 text-xs leading-7 text-[#F4EFE6]/78">{selectedNode.lore}</p>
          </div>

          <div className="mt-5 border-t border-[#D4B278]/15 pt-4">
            <div className="font-mono-sc text-[10px] tracking-[0.18em] text-[#F4EFE6]/50">
              关联神系脉络
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DEITY_EDGES.filter(([a, b]) => a === selectedId || b === selectedId).map(
                ([a, b, rel]) => {
                  const otherId = a === selectedId ? b : a;
                  const other = nodes.find((n) => n.id === otherId);
                  if (!other) return null;
                  return (
                    <button
                      key={`${a}-${b}`}
                      type="button"
                      onClick={() => setSelectedId(other.id)}
                      className="border border-[#D4B278]/35 px-2.5 py-1 text-[11px] text-[#F4EFE6]/85 hover:border-[#D4B278] hover:text-[#D4B278]"
                    >
                      {other.name} · {rel}
                    </button>
                  );
                },
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 《山海经》3D Flip Cards */}
      <div className="border-t border-[#D4B278]/18 bg-[#0C0911] px-5 py-4">
        <div className="mb-3 font-mono-sc text-[10px] tracking-[0.22em] text-[#D4B278]">
          CLASSIC OF MOUNTAINS AND SEAS · 《山海经》古今翻转卡（点击翻面）
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SHANHAI_BEASTS.map((beast) => {
            const flipped = Boolean(flippedCards[beast.name]);
            return (
              <button
                key={beast.name}
                type="button"
                onClick={() => {
                  setFlippedCards((prev) => ({ ...prev, [beast.name]: !prev[beast.name] }));
                  onUnlockSeal();
                }}
                className="group h-52 w-full text-left [perspective:900px]"
              >
                <div
                  className={`relative h-full w-full transition-transform duration-500 [transform-style:preserve-3d] ${
                    flipped ? '[transform:rotateY(180deg)]' : ''
                  }`}
                >
                  {/* Front: Woodblock Illustration Card */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center border border-[#D4B278]/30 bg-[#16111F] p-4 text-center [backface-visibility:hidden]">
                    <div className="grid h-14 w-14 place-items-center border border-[#D4B278]/50 text-2xl font-light text-[#D4B278]">
                      {beast.glyph}
                    </div>
                    <div className="mt-3 text-sm tracking-[0.24em] text-[#F4EFE6]">
                      {beast.name}
                    </div>
                    <div className="mt-1 font-mono-sc text-[10px] text-[#F4EFE6]/55">
                      {beast.origin}
                    </div>
                  </div>
                  {/* Back: Classical + Modern Translation */}
                  <div className="absolute inset-0 flex flex-col justify-between border border-[#D4B278] bg-[#1E162B] p-4 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                    <div>
                      <div className="text-xs font-medium tracking-[0.16em] text-[#D4B278]">
                        {beast.name} · 古文原典
                      </div>
                      <p className="mt-1.5 text-[11px] leading-5 text-[#F4EFE6]/90">
                        「{beast.classical}」
                      </p>
                    </div>
                    <p className="border-t border-[#D4B278]/20 pt-2 text-[10px] leading-4 text-[#F4EFE6]/68">
                      {beast.modern}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
