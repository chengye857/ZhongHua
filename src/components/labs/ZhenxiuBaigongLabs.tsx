import React, { useEffect, useRef, useState } from 'react';
import { Flame, MapPin, Palette, Sparkles, Utensils } from 'lucide-react';

interface LabProps {
  onUnlockSeal: () => void;
}

/* ============================================================================ */
/* 07 珍馐实验室: 宣纸中国风味地图 + 五味雷达图 + 四季茶酒药膳药柜抽屉              */
/* ============================================================================ */

interface CuisineSpec {
  id: string;
  name: string;
  region: string;
  x: number;
  y: number;
  // 5-flavor radar [酸, 甜, 苦, 辣, 咸鲜] 0..100
  flavors: [number, number, number, number, number];
  dishes: string;
  snacks: string;
  quote: string;
}

const EIGHT_CUISINES: CuisineSpec[] = [
  {
    id: 'lu',
    name: '鲁菜',
    region: '齐鲁 · 山东',
    x: 70,
    y: 34,
    flavors: [35, 30, 15, 22, 95],
    dishes: '葱烧海参 · 九转大肠 · 糖醋鲤鱼',
    snacks: '济南油旋 · 烟台焖子',
    quote: '清汤奶汤制鲜之极，爆扒溜炒见北方宫廷气象。',
  },
  {
    id: 'chuan',
    name: '川菜',
    region: '巴蜀 · 四川',
    x: 38,
    y: 59,
    flavors: [55, 38, 20, 98, 80],
    dishes: '麻婆豆腐 · 开水白菜 · 宫保鸡丁',
    snacks: '担担面 · 钟水饺 · 龙抄手',
    quote: '一菜一格，百菜百味；麻辣鲜香背后实藏清鲜功底。',
  },
  {
    id: 'yue',
    name: '粤菜',
    region: '岭南 · 广东',
    x: 61,
    y: 86,
    flavors: [32, 58, 28, 15, 96],
    dishes: '白切鸡 · 烧鹅 · 老火靓汤',
    snacks: '虾饺皇 · 干炒牛河 · 肠粉',
    quote: '不时不食，清而不淡、鲜而不俗，尽显山海本味。',
  },
  {
    id: 'su',
    name: '苏菜',
    region: '淮扬 · 江苏',
    x: 82,
    y: 48,
    flavors: [40, 72, 12, 15, 92],
    dishes: '松鼠鳜鱼 · 文思豆腐 · 蟹粉狮子头',
    snacks: '蟹黄汤包 · 阳春面 · 桂花糖藕',
    quote: '刀工细腻如发，炖焖煨焐中和南北，平和清雅。',
  },
  {
    id: 'zhe',
    name: '浙菜',
    region: '吴越 · 浙江',
    x: 84,
    y: 63,
    flavors: [58, 65, 18, 12, 90],
    dishes: '西湖醋鱼 · 龙井虾仁 · 东坡肉',
    snacks: '定胜糕 · 宁波汤圆 · 葱包桧',
    quote: '选料讲究时令鲜活，如江南水墨画般清丽爽口。',
  },
  {
    id: 'min',
    name: '闽菜',
    region: '八闽 · 福建',
    x: 78,
    y: 78,
    flavors: [62, 66, 20, 18, 94],
    dishes: '佛跳墙 · 荔枝肉 · 醉排骨',
    snacks: '沙茶面 · 福州鱼丸 · 土笋冻',
    quote: '善用红糟与山珍海味慢煨成汤，酸甜微酵余韵悠长。',
  },
  {
    id: 'xiang',
    name: '湘菜',
    region: '潇湘 · 湖南',
    x: 55,
    y: 70,
    flavors: [60, 22, 18, 94, 86],
    dishes: '剁椒鱼头 · 东安子鸡 · 腊味合蒸',
    snacks: '长沙臭豆腐 · 糖油粑粑',
    quote: '油重色浓、熏腊焦香，酸辣直爽映照湖湘热忱风骨。',
  },
  {
    id: 'hui',
    name: '徽菜',
    region: '徽州 · 安徽',
    x: 66,
    y: 55,
    flavors: [35, 42, 22, 36, 92],
    dishes: '臭鳜鱼 · 黄山炖鸽 · 毛豆腐',
    snacks: '黄山烧饼 · 徽州挞粿',
    quote: '重油重色重火功，采黄山野菌山珍入馔，淳厚绵长。',
  },
];

const FLAVOR_AXES = ['酸', '甜', '苦', '辣', '咸鲜'];

const SEASONAL_DRAWERS = [
  {
    season: '春 · 升发养肝',
    tea: '明前西湖龙井（绿茶）',
    wine: '苏州桂花米露',
    tonic: '枸杞春笋鲫鱼汤',
    note: '春饮绿茶清芬散郁，佐以嫩笋时蔬顺应草木萌发之气。',
  },
  {
    season: '夏 · 清心解暑',
    tea: '福鼎老白茶 / 凤凰单丛',
    wine: '梅子青酿',
    tonic: '莲子百合荷叶老鸭盅',
    note: '苦味入心、清茶生津，暑气蒸腾间以温润药膳护脾胃。',
  },
  {
    season: '秋 · 润燥收敛',
    tea: '武夷大红袍（岩茶）',
    wine: '绍兴十年花雕黄酒',
    tonic: '南北杏雪梨川贝炖瘦肉',
    note: '秋风起蟹脚痒，半发酵乌龙岩韵配温热黄酒驱寒润燥。',
  },
  {
    season: '冬 · 藏精温补',
    tea: '云南陈年熟普洱 / 正山小种',
    wine: '温烫老糟烧酒',
    tonic: '当归生姜羊肉暖炉',
    note: '围炉煮熟普暖胃舒心，冬令温补以藏来年盎然生机。',
  },
];

function computeRadarCoords(
  values: [number, number, number, number, number],
  rMax: number,
): Array<[number, number]> {
  return values.map((val, i) => {
    const angle = ((i * 72 - 90) * Math.PI) / 180;
    const r = (val / 100) * rMax;
    return [110 + Math.cos(angle) * r, 110 + Math.sin(angle) * r];
  });
}

function computeRadarPoints(values: [number, number, number, number, number], rMax: number): string {
  return computeRadarCoords(values, rMax)
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
}

export const ZhenxiuLab: React.FC<LabProps> = ({ onUnlockSeal }) => {
  const [activeId, setActiveId] = useState<string>('su');
  const [openDrawerIdx, setOpenDrawerIdx] = useState<number>(0);

  const cuisine = EIGHT_CUISINES.find((c) => c.id === activeId) ?? EIGHT_CUISINES[0];
  const drawer = SEASONAL_DRAWERS[openDrawerIdx];

  // Smooth rAF interpolation for the 5-flavor SVG radar polygon
  const [animatedFlavors, setAnimatedFlavors] = useState<[number, number, number, number, number]>(
    cuisine.flavors,
  );
  const currentFlavorsRef = useRef<[number, number, number, number, number]>(cuisine.flavors);

  useEffect(() => {
    const startVals = [...currentFlavorsRef.current] as [number, number, number, number, number];
    const targetVals = cuisine.flavors;
    const startTime = performance.now();
    const duration = 280;
    let rafId = 0;

    const step = (now: number) => {
      const rawT = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - rawT, 3);
      const next = startVals.map((s, i) => s + (targetVals[i] - s) * ease) as [
        number,
        number,
        number,
        number,
        number,
      ];
      currentFlavorsRef.current = next;
      setAnimatedFlavors(next);
      if (rawT < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [cuisine.flavors]);

  const radarVertices = computeRadarCoords(animatedFlavors, 78);

  return (
    <div className="lacquer-panel overflow-hidden rounded-[6px]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4B278]/14 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <Utensils className="h-4 w-4 text-[#D4B278]" />
          <span className="text-sm tracking-[0.2em] text-[#F4EFE6]">
            宣纸风味地图与五味动态雷达
          </span>
        </div>
        <span className="text-[11px] tracking-[0.12em] text-[#D4B278]/82">
          点选八大菜系风味地标 · 实时形变五味雷达与开启四季药柜
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12">
        {/* Stylized Xuan-Paper China Map with 8 Cuisine Beacons */}
        <div className="xuan-surface relative overflow-hidden rounded-[5px] p-4 text-[#1A1916] lg:col-span-7">
          <div className="flex items-center justify-between">
            <span className="text-[11px] tracking-[0.2em] text-[#2E5A58]">
              八大菜系水墨舆图
            </span>
            <span className="text-xs font-medium tracking-[0.16em] text-[#9E6334]">
              当前：{cuisine.name}（{cuisine.region}）
            </span>
          </div>

          <div className="relative mt-2 h-[270px] w-full">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
              <defs>
                <radialGradient id="ink-land" cx="55%" cy="52%" r="48%">
                  <stop offset="0%" stopColor="#2E5A58" stopOpacity="0.22" />
                  <stop offset="65%" stopColor="#5D786E" stopOpacity="0.13" />
                  <stop offset="100%" stopColor="#8E7B5E" stopOpacity="0.08" />
                </radialGradient>
                <radialGradient id="ink-mountain" cx="35%" cy="55%" r="28%">
                  <stop offset="0%" stopColor="#7C5E3E" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#7C5E3E" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft coastal water ripples on east & south sea */}
              <path
                d="M84,26 Q91,34 89,45 M89,52 Q95,62 88,73 M70,91 Q80,93 90,87"
                fill="none"
                stroke="rgba(46, 90, 88, 0.22)"
                strokeWidth="0.45"
                strokeDasharray="1.8 1.5"
              />

              {/* Painterly Xuan-paper ink contour of China landmass + Hainan & Taiwan */}
              <path
                d="M11,44 C14,32 24,25 36,26 C46,27 56,22 65,16 C73,10 83,10 89,18 C91,24 85,29 80,31 C76,33 78,37 82,40 C86,44 88,52 88,61 C86,70 80,79 70,84 C62,88 53,86 45,84 C36,83 26,77 18,68 C11,60 9,52 11,44 Z"
                fill="url(#ink-land)"
                stroke="rgba(26, 25, 22, 0.34)"
                strokeWidth="0.6"
              />
              <ellipse cx="36" cy="54" rx="22" ry="16" fill="url(#ink-mountain)" />

              {/* Hainan & Taiwan islands */}
              <ellipse cx="60" cy="92" rx="2.6" ry="1.8" fill="rgba(46, 90, 88, 0.24)" stroke="rgba(26, 25, 22, 0.3)" strokeWidth="0.42" />
              <ellipse cx="86.5" cy="79" rx="1.6" ry="3.8" transform="rotate(14 86.5 79)" fill="rgba(46, 90, 88, 0.24)" stroke="rgba(26, 25, 22, 0.3)" strokeWidth="0.42" />

              {/* Yellow River & Yangtze ink strokes */}
              <path
                d="M28,45 Q44,33 56,41 T75,36"
                fill="none"
                stroke="rgba(158, 99, 52, 0.5)"
                strokeWidth="0.65"
                strokeDasharray="1.5 1.2"
              />
              <path
                d="M25,56 Q44,64 60,57 T84,52"
                fill="none"
                stroke="rgba(46, 90, 88, 0.58)"
                strokeWidth="0.75"
              />
            </svg>

            {/* 8 Interactive Cuisine Beacons */}
            {EIGHT_CUISINES.map((c) => {
              const active = c.id === activeId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveId(c.id);
                    onUnlockSeal();
                  }}
                  style={{ left: `${c.x}%`, top: `${c.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-[3px] border px-2 py-0.5 text-xs tracking-[0.14em] shadow-sm transition-all ${
                    active
                      ? 'z-10 scale-110 border-[#B5312A] bg-[#B5312A] font-medium text-[#F4EFE6] shadow-md'
                      : 'border-[#1A1916]/26 bg-[#F8F2E7]/94 text-[#1A1916] hover:border-[#9E6334]'
                  }`}
                >
                  <MapPin className="mr-0.5 inline h-2.5 w-2.5" />
                  {c.name}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {EIGHT_CUISINES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setActiveId(c.id);
                  onUnlockSeal();
                }}
                className={`rounded-[3px] border px-2.5 py-1 text-[11px] tracking-[0.14em] transition-colors ${
                  c.id === activeId
                    ? 'border-[#B5312A] bg-[#B5312A] text-[#F4EFE6]'
                    : 'border-[#1A1916]/18 bg-[#F8F2E7] text-[#1A1916]/75 hover:border-[#1A1916]/50'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Live Morphing 5-Flavor SVG Radar Chart + Recipe Card */}
        <div className="lacquer-subcard flex flex-col justify-between rounded-[5px] p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] tracking-[0.2em] text-[#D4B278]">
                五味调和谱
              </div>
              <h4 className="mt-1 text-2xl font-normal tracking-[0.22em] text-[#F4EFE6]">
                {cuisine.name}
                <span className="ml-2 text-xs text-[#D4B278]">{cuisine.region}</span>
              </h4>
            </div>
          </div>

          <div className="my-2 flex justify-center">
            <svg viewBox="0 0 220 220" className="h-[195px] w-[195px]">
              <defs>
                <radialGradient id="flavor-fill" cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor="#D4B278" stopOpacity="0.48" />
                  <stop offset="65%" stopColor="#B5312A" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#8E221D" stopOpacity="0.28" />
                </radialGradient>
              </defs>

              {[25, 50, 75, 100].map((r) => (
                <polygon
                  key={r}
                  points={computeRadarPoints([r, r, r, r, r], 78)}
                  fill="none"
                  stroke="#D4B278"
                  strokeOpacity={r === 100 ? 0.28 : 0.16}
                  strokeWidth="0.9"
                />
              ))}
              {FLAVOR_AXES.map((label, i) => {
                const angle = ((i * 72 - 90) * Math.PI) / 180;
                const lx = 110 + Math.cos(angle) * 95;
                const ly = 110 + Math.sin(angle) * 95;
                const ex = 110 + Math.cos(angle) * 78;
                const ey = 110 + Math.sin(angle) * 78;
                return (
                  <g key={label}>
                    <line x1="110" y1="110" x2={ex} y2={ey} stroke="#D4B278" strokeOpacity="0.2" />
                    <text
                      x={lx}
                      y={ly}
                      fill="#F4EFE6"
                      fontSize="11"
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}

              {/* Smoothly Interpolated 5-Flavor Data Polygon */}
              <polygon
                points={computeRadarPoints(animatedFlavors, 78)}
                fill="url(#flavor-fill)"
                stroke="#E4C488"
                strokeWidth="1.8"
              />
              {radarVertices.map(([vx, vy], idx) => (
                <circle
                  key={idx}
                  cx={vx}
                  cy={vy}
                  r="2.8"
                  fill="#F0D8A8"
                  stroke="#B5312A"
                  strokeWidth="1"
                />
              ))}
            </svg>
          </div>

          <div className="mb-3 grid grid-cols-5 gap-1 border-t border-[#D4B278]/12 pt-2 text-center font-mono-sc text-[10px]">
            {FLAVOR_AXES.map((label, idx) => (
              <div key={label} className="rounded-[3px] bg-[#120E0B]/90 py-1.5">
                <span className="text-[#F4EFE6]/55">{label}</span>
                <div className="text-[#D4B278]">{Math.round(cuisine.flavors[idx])}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-[#D4B278]/14 pt-3 text-xs">
            <div>
              <span className="text-[#D4B278]">名馔代表：</span>
              <span className="text-[#F4EFE6]/85">{cuisine.dishes}</span>
            </div>
            <div>
              <span className="text-[#D4B278]">市井小吃：</span>
              <span className="text-[#F4EFE6]/80">{cuisine.snacks}</span>
            </div>
            <p className="pt-1 text-[11px] leading-5 text-[#D4B278]/85">「 {cuisine.quote} 」</p>
          </div>
        </div>
      </div>

      {/* 四季茶酒与药膳 · 古木药柜抽屉 */}
      <div className="border-t border-[#D4B278]/14 bg-[#0E0B09]/75 px-5 py-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] tracking-[0.22em] text-[#D4B278]">
            四季茶酒药膳百子柜（点击拉出抽屉）
          </span>
          <div className="flex flex-wrap gap-2">
            {SEASONAL_DRAWERS.map((d, idx) => (
              <button
                key={d.season}
                type="button"
                onClick={() => {
                  setOpenDrawerIdx(idx);
                  onUnlockSeal();
                }}
                className={`rounded-[4px] border px-3 py-1 text-xs tracking-[0.14em] transition-colors ${
                  openDrawerIdx === idx
                    ? 'border-[#D4B278]/65 bg-[#D4B278]/16 text-[#F4EFE6]'
                    : 'border-[#F4EFE6]/12 text-[#F4EFE6]/60 hover:border-[#D4B278]/35 hover:text-[#F4EFE6]'
                }`}
              >
                {d.season}
              </button>
            ))}
          </div>
        </div>

        <div
          key={drawer.season}
          className="lacquer-subcard animate-silk-content grid grid-cols-1 gap-3 rounded-[4px] p-4 md:grid-cols-3"
        >
          <div>
            <div className="text-[10px] tracking-[0.16em] text-[#D4B278]">应季清茗</div>
            <div className="mt-1 text-sm text-[#F4EFE6]">{drawer.tea}</div>
          </div>
          <div>
            <div className="text-[10px] tracking-[0.16em] text-[#D4B278]">风物佳酿</div>
            <div className="mt-1 text-sm text-[#F4EFE6]">{drawer.wine}</div>
          </div>
          <div>
            <div className="text-[10px] tracking-[0.16em] text-[#D4B278]">医食同源药膳</div>
            <div className="mt-1 text-sm text-[#F4EFE6]">{drawer.tonic}</div>
          </div>
          <p className="border-t border-[#D4B278]/14 pt-2.5 text-xs text-[#F4EFE6]/74 md:col-span-3">
            {drawer.note}
          </p>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================ */
/* 08 百工实验室: 制瓷六步演进动态画布 + 草木染/窑变实验室 + 文房四宝长案            */
/* ============================================================================ */

const CERAMIC_STEPS = [
  {
    step: '01',
    name: '练泥淘洗',
    quote: '《天工开物》：澄泥既净，揉踩如脂，去尽砂砾气泡。',
    desc: '高岭土与瓷石经淘洗、陈腐、反复揉炼，使泥胎致密柔韧如膏。',
  },
  {
    step: '02',
    name: '拉坯成形',
    quote: '《天工开物》：陶车急转，掌心微扶，器形随指而生。',
    desc: '在飞旋陶车上以双掌气韵提拉出宋代长颈瓶的修长玉立曲线。',
  },
  {
    step: '03',
    name: '利坯修足',
    quote: '《天工开物》：坯干半湿，以钢刀旋削，薄如蛋壳。',
    desc: '坯体半干后精修外壁与圈足，使胎骨匀称轻盈、线条挺拔。',
  },
  {
    step: '04',
    name: '蘸釉施彩',
    quote: '玛瑙入釉，浸蘸荡釉，厚薄分毫决于匠人手腕。',
    desc: '将碾碎玛瑙粉末调入天青釉浆，均匀覆于香灰胎骨表面。',
  },
  {
    step: '05',
    name: '满窑烈火',
    quote: '松柴大火烧至 1300℃，还原焰中涅槃化玉。',
    desc: '器物入匣钵码放龙窑，经数十小时松柴烈火煅烧，泥土彻底玻璃化。',
  },
  {
    step: '06',
    name: '开窑窑变',
    quote: '“雨过天青云破处，这般颜色做将来。”',
    desc: '冷却出窑之际，天青釉面自然迸裂细密金丝蟹爪冰裂纹，温润胜玉。',
  },
];

const DYE_AND_GLAZE = {
  dye: [
    { name: '板蓝根 · 靛蓝', low: '#B9CCD4', high: '#1B3654', note: '草木反复浸染氧化，由月白渐入深邃缥碧与藏蓝。' },
    { name: '茜草根 · 绯红', low: '#E3B4A8', high: '#9E2A22', note: '先秦礼服正红之源，越浸越显沉静朱砂与绛红。' },
    { name: '栀子果 · 鹅黄', low: '#F0E3A8', high: '#C78E28', note: '天然直染丝帛，明朗温柔如春日初绽杏黄。' },
  ],
  glaze: [
    { name: '汝窑 · 雨过天青', low: '#A3B0A8', high: '#6E9599', note: '1260°C–1300°C 还原焰烧就似玉非玉的雨过天青釉色。' },
    { name: '钧窑 · 霞紫窑变', low: '#6D8596', high: '#7D3B5E', note: '入窑一色、出窑万彩，微量铜元素在高温下幻化海棠紫红。' },
    { name: '官窑 · 祭红霁蓝', low: '#9A6B5C', high: '#8E1D1B', note: '高温铜红极难烧成，千窑难得一宝，色如初凝朱霞。' },
  ],
};

const FOUR_TREASURES = [
  { name: '湖笔', origin: '浙江湖州善琏', detail: '尖齐圆健四德兼备，以山羊锋毫写尽提按顿挫。' },
  { name: '徽墨', origin: '安徽徽州古法', detail: '松烟桐油烟入麝香冰片，落纸如漆、历经千年不褪。' },
  { name: '宣纸', origin: '安徽泾县青檀', detail: '青檀皮配沙田稻草百道捞制，润墨生韵寿逾千年。' },
  { name: '端砚', origin: '广东肇庆端溪', detail: '石质细腻幼嫩如婴儿肌肤，发墨如油、贮水不涸。' },
];

function lerpHexColor(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1).toUpperCase()}`;
}

export const BaigongLab: React.FC<LabProps> = ({ onUnlockSeal }) => {
  const [stepIdx, setStepIdx] = useState(5);
  const [autoPlaySteps, setAutoPlaySteps] = useState(false);
  const [labTab, setLabTab] = useState<'dye' | 'glaze'>('glaze');
  const [swatchIdx, setSwatchIdx] = useState(0);
  const [intensity, setIntensity] = useState(76);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!autoPlaySteps) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % CERAMIC_STEPS.length);
    }, 1700);
    return () => window.clearInterval(timer);
  }, [autoPlaySteps]);

  const activeStep = CERAMIC_STEPS[stepIdx];
  const paletteList = DYE_AND_GLAZE[labTab];
  const activeSwatch = paletteList[swatchIdx] ?? paletteList[0];
  const mixedColor = lerpHexColor(activeSwatch.low, activeSwatch.high, intensity / 100);

  // Live animated Volumetric Ceramic Craft Evolution Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let phase = 0;

    const render = () => {
      phase += 0.038;
      const w = canvas.width;
      const h = canvas.height;

      // Studio kiln backdrop
      ctx.fillStyle = stepIdx === 4 ? '#190C07' : '#0D1010';
      ctx.fillRect(0, 0, w, h);

      // Soft studio directional backlight
      const glow = ctx.createRadialGradient(w * 0.48, h * 0.46, 12, w * 0.5, h * 0.5, 185);
      glow.addColorStop(
        0,
        stepIdx === 4 ? 'rgba(232, 108, 38, 0.36)' : 'rgba(130, 168, 164, 0.22)',
      );
      glow.addColorStop(1, 'rgba(13, 16, 16, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const baseY = h * 0.8;

      ctx.save();

      // Potter's Wheel Pedestal with 3D rim shading
      const wheelGrad = ctx.createLinearGradient(cx - 98, baseY, cx + 98, baseY + 24);
      wheelGrad.addColorStop(0, '#2B251F');
      wheelGrad.addColorStop(0.45, '#1D1915');
      wheelGrad.addColorStop(1, '#110E0C');
      ctx.fillStyle = wheelGrad;
      ctx.strokeStyle = 'rgba(212, 178, 120, 0.36)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 12, 96, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating spoke glint during throwing/trimming
      if (stepIdx <= 2) {
        ctx.strokeStyle = 'rgba(212, 178, 120, 0.42)';
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(phase * 2.4) * 78, baseY + 12 + Math.sin(phase * 2.4) * 14);
        ctx.lineTo(cx - Math.cos(phase * 2.4) * 78, baseY + 12 - Math.sin(phase * 2.4) * 14);
        ctx.stroke();
      }

      // Cast contact shadow under vessel foot
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.beginPath();
      ctx.ellipse(cx + 4, baseY + 3, 44, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vessel silhouette evolving across steps 0..5
      const wobble = stepIdx === 1 ? Math.sin(phase * 3) * 2.8 : 0;
      const neckW = stepIdx === 0 ? 44 : 18 + wobble * 0.3;
      const bellyW = stepIdx === 0 ? 60 : 58 + wobble;
      const vesselH = stepIdx === 0 ? 74 : 158;

      const paletteStops: Record<number, [string, string, string, string]> = {
        0: ['#A4907B', '#887461', '#56473B', '#2A221C'], // Raw clay
        1: ['#AF9B87', '#8F7B68', '#5B4C3F', '#2C241E'], // Throwing
        2: ['#C2B2A0', '#A49382', '#6C5E50', '#332C26'], // Leather-hard trimmed
        3: ['#CBE0DB', '#9FB8B3', '#66827E', '#2A3837'], // Raw liquid celadon glaze
        4: ['#FFE299', '#EE8B3B', '#B83F1D', '#4A180D'], // Glowing 1300°C kiln heat
        5: ['#BDE0E3', '#82B2B6', '#4E797E', '#1F3438'], // Finished Ru sky-blue celadon
      };
      const [cHi, cMid, cShad, cDeep] = paletteStops[stepIdx] ?? paletteStops[5];

      const traceVessel = () => {
        ctx.beginPath();
        ctx.moveTo(cx - neckW, baseY - vesselH);
        ctx.bezierCurveTo(
          cx - neckW * 1.12,
          baseY - vesselH * 0.54,
          cx - bellyW * 1.25,
          baseY - vesselH * 0.42,
          cx - 33,
          baseY,
        );
        ctx.quadraticCurveTo(cx, baseY + 6, cx + 33, baseY);
        ctx.bezierCurveTo(
          cx + bellyW * 1.25,
          baseY - vesselH * 0.42,
          cx + neckW * 1.12,
          baseY - vesselH * 0.54,
          cx + neckW,
          baseY - vesselH,
        );
        ctx.closePath();
      };

      // Volumetric horizontal 3D ceramic shading
      const bodyGrad = ctx.createLinearGradient(cx - bellyW * 1.1, baseY - vesselH * 0.5, cx + bellyW * 1.1, baseY - vesselH * 0.4);
      bodyGrad.addColorStop(0, cShad);
      bodyGrad.addColorStop(0.24, cHi);
      bodyGrad.addColorStop(0.54, cMid);
      bodyGrad.addColorStop(0.84, cDeep);
      bodyGrad.addColorStop(1, cShad);

      traceVessel();
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // Clip inside vessel for specular sheen, glaze wave, and Ru-ware ice crackles
      ctx.save();
      traceVessel();
      ctx.clip();

      // Soft curved ceramic specular highlight strip along left shoulder
      const specGrad = ctx.createLinearGradient(cx - bellyW * 0.55, baseY - vesselH, cx - bellyW * 0.15, baseY);
      specGrad.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
      specGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
      specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = specGrad;
      ctx.beginPath();
      ctx.ellipse(cx - bellyW * 0.36, baseY - vesselH * 0.48, 12, vesselH * 0.42, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Step 3: Liquid Glaze Dipping Wave
      if (stepIdx === 3) {
        const waveY = baseY - 76 + Math.sin(phase * 2.1) * 14;
        ctx.fillStyle = 'rgba(218, 240, 236, 0.24)';
        ctx.beginPath();
        ctx.moveTo(cx - 80, waveY);
        ctx.quadraticCurveTo(cx, waveY + Math.cos(phase * 2.1) * 12, cx + 80, waveY);
        ctx.lineTo(cx + 80, baseY + 12);
        ctx.lineTo(cx - 80, baseY + 12);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(235, 248, 246, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - 60, waveY);
        ctx.quadraticCurveTo(cx, waveY + Math.cos(phase * 2.1) * 12, cx + 60, waveY);
        ctx.stroke();
      }

      // Step 5: Fine Branching Golden Ice Crackle Network + Pearlescent Sheen
      if (stepIdx === 5) {
        const sheen = 0.34 + Math.sin(phase * 1.4) * 0.16;
        ctx.strokeStyle = `rgba(244, 228, 188, ${sheen.toFixed(2)})`;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(cx - 24, baseY - 122);
        ctx.lineTo(cx - 4, baseY - 94);
        ctx.lineTo(cx - 22, baseY - 66);
        ctx.lineTo(cx - 8, baseY - 34);
        ctx.moveTo(cx - 4, baseY - 94);
        ctx.lineTo(cx + 22, baseY - 78);
        ctx.lineTo(cx + 8, baseY - 46);
        ctx.lineTo(cx + 26, baseY - 22);
        ctx.moveTo(cx - 22, baseY - 66);
        ctx.lineTo(cx - 40, baseY - 52);
        ctx.moveTo(cx + 22, baseY - 78);
        ctx.lineTo(cx + 42, baseY - 64);
        ctx.stroke();
      }
      ctx.restore();

      // Subtle rim outline
      traceVessel();
      ctx.strokeStyle = stepIdx === 4 ? 'rgba(255, 214, 138, 0.6)' : 'rgba(244, 239, 230, 0.34)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // 3D Elliptical Vessel Mouth Opening
      ctx.fillStyle = stepIdx === 4 ? '#7A250F' : '#131717';
      ctx.strokeStyle = 'rgba(244, 239, 230, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - vesselH, neckW, Math.max(4, neckW * 0.24), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Step 4: Layered Roaring Dragon-Kiln Flames & Floating Embers
      if (stepIdx === 4) {
        for (let f = 0; f < 9; f++) {
          const fx = cx - 82 + f * 20.5;
          const fh = 42 + Math.sin(phase * 3.8 + f * 1.3) * 18;
          const flameGrad = ctx.createLinearGradient(fx, baseY + 16, fx, baseY - fh);
          flameGrad.addColorStop(0, 'rgba(225, 76, 26, 0.62)');
          flameGrad.addColorStop(0.55, 'rgba(245, 166, 56, 0.45)');
          flameGrad.addColorStop(1, 'rgba(255, 232, 152, 0)');
          ctx.fillStyle = flameGrad;
          ctx.beginPath();
          ctx.moveTo(fx - 10, baseY + 18);
          ctx.quadraticCurveTo(fx + Math.sin(phase * 2 + f) * 6, baseY - fh, fx + 10, baseY + 18);
          ctx.fill();
        }
        // Rising glowing kiln sparks
        for (let s = 0; s < 10; s++) {
          const prog = (phase * 0.45 + s * 0.13) % 1;
          const sx = cx - 70 + ((s * 37) % 140) + Math.sin(phase * 2 + s) * 8;
          const sy = baseY - prog * 175;
          ctx.fillStyle = `rgba(255, 224, 148, ${(1 - prog) * 0.78})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [stepIdx]);

  return (
    <div className="lacquer-panel overflow-hidden rounded-[6px]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4B278]/14 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <Flame className="h-4 w-4 text-[#7C948A]" />
          <span className="text-sm tracking-[0.2em] text-[#F4EFE6]">
            制瓷六步工坊与草木染 · 古窑色卡
          </span>
        </div>
        <span className="text-[11px] tracking-[0.12em] text-[#D4B278]/82">
          步进体验制瓷工艺演进 · 调配东方草木与窑变釉色
        </span>
      </div>

      {/* Top Section: 6-Step Ceramic Craft Evolution */}
      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12">
        <div className="rounded-[5px] border border-[#D4B278]/18 bg-[#0D1010] p-4 lg:col-span-6">
          <canvas ref={canvasRef} width={440} height={240} className="block h-[220px] w-full rounded-[4px]" />
          <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {CERAMIC_STEPS.map((st, idx) => (
              <button
                key={st.step}
                type="button"
                onClick={() => {
                  setAutoPlaySteps(false);
                  setStepIdx(idx);
                  onUnlockSeal();
                }}
                className={`rounded-[4px] border py-1.5 text-center text-[11px] tracking-[0.1em] transition-all ${
                  stepIdx === idx
                    ? 'border-[#7C948A] bg-[#7C948A]/22 text-[#F4EFE6]'
                    : 'border-[#F4EFE6]/10 text-[#F4EFE6]/58 hover:border-[#D4B278]/35 hover:text-[#F4EFE6]'
                }`}
              >
                <div className="font-mono-sc text-[9px] text-[#D4B278]">{st.step}</div>
                <div>{st.name.slice(0, 2)}</div>
              </button>
            ))}
          </div>
          <div className="mt-3 border-t border-[#D4B278]/14 pt-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-medium tracking-[0.16em] text-[#D4B278]">
                工序 {activeStep.step} · {activeStep.name}
              </div>
              <button
                type="button"
                onClick={() => {
                  setAutoPlaySteps((v) => !v);
                  onUnlockSeal();
                }}
                className={`rounded-[4px] border px-2.5 py-1 text-[11px] tracking-[0.14em] transition-colors ${
                  autoPlaySteps
                    ? 'border-[#C64738] bg-[#B5312A]/22 text-[#F4EFE6]'
                    : 'border-[#D4B278]/38 text-[#D4B278] hover:bg-[#D4B278]/12'
                }`}
              >
                {autoPlaySteps ? '暂停自动演进' : '自动演进六步'}
              </button>
            </div>
            <p className="mt-1.5 text-xs leading-6 text-[#F4EFE6]/82">{activeStep.desc}</p>
            <p className="mt-1 text-[11px] text-[#8FB0A8]">{activeStep.quote}</p>
          </div>
        </div>

        {/* Right Section: Botanical Dye & Ancient Kiln Glaze Color Lab */}
        <div className="lacquer-subcard flex flex-col justify-between rounded-[5px] p-5 lg:col-span-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] text-[#D4B278]">
                <Palette className="h-3.5 w-3.5" />
                <span>染缸与窑火调色</span>
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setLabTab('glaze');
                    setSwatchIdx(0);
                    onUnlockSeal();
                  }}
                  className={`rounded-[4px] border px-2.5 py-1 text-[11px] tracking-[0.14em] transition-colors ${
                    labTab === 'glaze'
                      ? 'border-[#D4B278]/65 bg-[#D4B278]/15 text-[#F4EFE6]'
                      : 'border-[#F4EFE6]/12 text-[#F4EFE6]/60 hover:border-[#D4B278]/35'
                  }`}
                >
                  古窑火候
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLabTab('dye');
                    setSwatchIdx(0);
                    onUnlockSeal();
                  }}
                  className={`rounded-[4px] border px-2.5 py-1 text-[11px] tracking-[0.14em] transition-colors ${
                    labTab === 'dye'
                      ? 'border-[#D4B278]/65 bg-[#D4B278]/15 text-[#F4EFE6]'
                      : 'border-[#F4EFE6]/12 text-[#F4EFE6]/60 hover:border-[#D4B278]/35'
                  }`}
                >
                  草木染缸
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {paletteList.map((sw, idx) => (
                <button
                  key={sw.name}
                  type="button"
                  onClick={() => {
                    setSwatchIdx(idx);
                    onUnlockSeal();
                  }}
                  className={`rounded-[4px] border px-3 py-1.5 text-xs tracking-[0.14em] transition-colors ${
                    swatchIdx === idx
                      ? 'border-[#D4B278]/65 bg-[#D4B278]/10 text-[#D4B278]'
                      : 'border-[#F4EFE6]/12 text-[#F4EFE6]/65 hover:border-[#D4B278]/35'
                  }`}
                >
                  {sw.name}
                </button>
              ))}
            </div>

            {/* Live Blended Swatch Preview Plate */}
            <div
              className="mt-4 flex h-32 items-end justify-between rounded-[5px] border border-[#F4EFE6]/16 p-4 shadow-inner transition-colors duration-200"
              style={{
                backgroundColor: mixedColor,
                backgroundImage:
                  'radial-gradient(circle at 22% 18%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 58%)',
              }}
            >
              <div className="lacquer-glass rounded-[4px] px-3 py-1.5">
                <div className="text-xs font-medium tracking-[0.16em] text-[#F4EFE6]">
                  {activeSwatch.name}
                </div>
                <div className="font-mono-sc text-[10px] text-[#D4B278]">
                  {labTab === 'glaze'
                    ? `窑温 ${Math.round(1120 + intensity * 2.1)}°C · ${mixedColor}`
                    : `浸染复色 ${Math.max(1, Math.round(intensity / 12))} 遍 · ${mixedColor}`}
                </div>
              </div>
              <Sparkles className="h-4 w-4 text-[#F4EFE6]/80" />
            </div>

            <div className="mt-4 flex items-center gap-3">
              <span className="text-xs text-[#F4EFE6]/65">
                {labTab === 'glaze' ? '低温浅釉' : '初浸月白'}
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={intensity}
                onChange={(e) => {
                  setIntensity(Number(e.target.value));
                  onUnlockSeal();
                }}
                aria-label="调节古窑温度或草木浸染遍数"
                className="gilded-range flex-1"
              />
              <span className="text-xs text-[#F4EFE6]/65">
                {labTab === 'glaze' ? '1330°C 窑变' : '九染深醇'}
              </span>
            </div>
          </div>

          <p className="mt-4 border-t border-[#D4B278]/14 pt-3 text-xs leading-6 text-[#F4EFE6]/74">
            {activeSwatch.note}
          </p>
        </div>
      </div>

      {/* Bottom 文房四宝宣纸长案 */}
      <div className="xuan-surface border-t border-[#D4B278]/18 px-5 py-4 text-[#1A1916]">
        <div className="mb-3 text-[11px] tracking-[0.22em] text-[#2E5A58]">
          文房四宝宣纸长案
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {FOUR_TREASURES.map((item) => (
            <div key={item.name} className="rounded-[4px] border border-[#1A1916]/14 bg-[#F8F2E7]/90 p-3.5 shadow-sm">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium tracking-[0.18em] text-[#1A1916]">
                  {item.name}
                </span>
                <span className="text-[10px] tracking-[0.1em] text-[#2E5A58]">{item.origin}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-5 text-[#1A1916]/72">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
