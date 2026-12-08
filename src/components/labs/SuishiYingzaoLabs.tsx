import React, { useMemo, useState } from 'react';
import { Compass, Eye, Layers, Sparkles } from 'lucide-react';

interface LabProps {
  onUnlockSeal: () => void;
}

/* ============================================================================ */
/* 05 岁时实验室: 24 节气实时天文罗盘 + 四大节与人生礼仪长河                       */
/* ============================================================================ */

interface SolarTermItem {
  name: string;
  season: '春' | '夏' | '秋' | '冬';
  approxMonth: number;
  approxDay: number;
  color: string;
  phenology: string;
  poem: string;
  custom: string;
}

const SOLAR_TERMS: SolarTermItem[] = [
  { name: '立春', season: '春', approxMonth: 2, approxDay: 4, color: '#86A873', phenology: '东风解冻 · 蛰虫始振 · 鱼陟负冰', poem: '律回岁晚冰霜少，春到人间草木知。', custom: '咬春食春饼、鞭春牛、佩春胜。' },
  { name: '雨水', season: '春', approxMonth: 2, approxDay: 19, color: '#6E9B84', phenology: '獭祭鱼 · 鸿雁来 · 草木萌动', poem: '好雨知时节，当春乃发生。', custom: '回娘家送罐罐肉、拉保保祈福。' },
  { name: '惊蛰', season: '春', approxMonth: 3, approxDay: 6, color: '#5E8E7E', phenology: '桃始华 · 仓庚鸣 · 鹰化为鸠', poem: '微雨众卉新，一雷惊蛰始。', custom: '吃梨润肺、炒虫祈丰年、蒙鼓惊蛰。' },
  { name: '春分', season: '春', approxMonth: 3, approxDay: 21, color: '#97B07A', phenology: '玄鸟至 · 雷乃发声 · 始电', poem: '日月阳阴两均天，玄鸟不辞桃花寒。', custom: '竖蛋游戏、放纸鸢、祭日踏青。' },
  { name: '清明', season: '春', approxMonth: 4, approxDay: 5, color: '#5E9174', phenology: '桐始华 · 田鼠化为鴽 · 虹始见', poem: '梨花风起正清明，游子寻春半出城。', custom: '扫墓祭祖、插柳戴柳、食青团踏青。' },
  { name: '谷雨', season: '春', approxMonth: 4, approxDay: 20, color: '#4E826D', phenology: '萍始生 · 鸣鸠拂其羽 · 戴胜降于桑', poem: '正是江南好风景，落花时节又逢君。', custom: '采谷雨明前新茶、赏牡丹、祭仓颉。' },
  { name: '立夏', season: '夏', approxMonth: 5, approxDay: 6, color: '#C66A4B', phenology: '蝼蝈鸣 · 蚯蚓出 · 王瓜生', poem: '绿树阴浓夏日长，楼台倒影入池塘。', custom: '斗蛋挂蛋袋、称人祈安康、食立夏饭。' },
  { name: '小满', season: '夏', approxMonth: 5, approxDay: 21, color: '#C48447', phenology: '苦菜秀 · 靡草死 · 麦秋至', poem: '最爱垄头麦，迎风笑落红。', custom: '祭车神、食苦菜、祈蚕桑丰收。' },
  { name: '芒种', season: '夏', approxMonth: 6, approxDay: 6, color: '#BA8B44', phenology: '螳螂生 · 鵙始鸣 · 反舌无声', poem: '时雨及芒种，四野皆插秧。', custom: '煮梅解暑、送花神、安苗祈丰。' },
  { name: '夏至', season: '夏', approxMonth: 6, approxDay: 21, color: '#B53B2A', phenology: '鹿角解 · 蜩始鸣 · 半夏生', poem: '昼晷已云极，宵漏自此长。', custom: '食夏至凉面、祭地神、消夏避伏。' },
  { name: '小暑', season: '夏', approxMonth: 7, approxDay: 7, color: '#B85535', phenology: '温风至 · 蟋蟀居宇 · 鹰始鸷', poem: '倏忽温风至，因循小暑来。', custom: '食新米、晒书画衣物、食藕解暑。' },
  { name: '大暑', season: '夏', approxMonth: 7, approxDay: 23, color: '#A63A28', phenology: '腐草为萤 · 土润溽暑 · 大雨时行', poem: '桂轮开子夜，萤火照空时。', custom: '饮伏茶、送大暑船、观流萤纳凉。' },
  { name: '立秋', season: '秋', approxMonth: 8, approxDay: 8, color: '#C99E4E', phenology: '凉风至 · 白露生 · 寒蝉鸣', poem: '一叶梧桐一报秋，稻花田里话丰收。', custom: '贴秋膘、啃秋瓜、晒秋丰景。' },
  { name: '处暑', season: '秋', approxMonth: 8, approxDay: 23, color: '#B98D44', phenology: '鹰乃祭鸟 · 天地始肃 · 禾乃登', poem: '离离暑云散，袅袅凉风起。', custom: '放河灯、吃鸭子、迎秋开渔。' },
  { name: '白露', season: '秋', approxMonth: 9, approxDay: 8, color: '#9CA698', phenology: '鸿雁来 · 玄鸟归 · 群鸟养羞', poem: '露从今夜白，月是故乡明。', custom: '收清露、酿米酒、品白露秋茶。' },
  { name: '秋分', season: '秋', approxMonth: 9, approxDay: 23, color: '#C48A3E', phenology: '雷始收声 · 蛰虫坯户 · 水始涸', poem: '金气秋分，风清露冷秋期半。', custom: '祭月坛、竖蛋、食秋菜送秋牛。' },
  { name: '寒露', season: '秋', approxMonth: 10, approxDay: 8, color: '#A26D3B', phenology: '鸿雁来宾 · 雀入大水为蛤 · 菊有黄华', poem: '袅袅凉风动，凄凄寒露零。', custom: '登高赏红叶、饮菊花酒、食重阳糕。' },
  { name: '霜降', season: '秋', approxMonth: 10, approxDay: 24, color: '#944D36', phenology: '豺乃祭兽 · 草木黄落 · 蛰虫咸俯', poem: '停车坐爱枫林晚，霜叶红于二月花。', custom: '吃红柿御寒、赏菊花、煲老鸭汤。' },
  { name: '立冬', season: '冬', approxMonth: 11, approxDay: 7, color: '#536A78', phenology: '水始冰 · 地始冻 · 雉入大水为蜃', poem: '冻笔新诗懒写，寒炉美酒时温。', custom: '交子之时食饺子、贺冬酿黄酒。' },
  { name: '小雪', season: '冬', approxMonth: 11, approxDay: 22, color: '#637887', phenology: '虹藏不见 · 天气上升 · 闭塞而成冬', poem: '晚来天欲雪，能饮一杯无。', custom: '腌腊肉、晒鱼干、围炉温酒。' },
  { name: '大雪', season: '冬', approxMonth: 12, approxDay: 7, color: '#4B6274', phenology: '鹖鴠不鸣 · 虎始交 · 荔挺出', poem: '孤舟蓑笠翁，独钓寒江雪。', custom: '观封河冰戏、进补红薯粥、腌肉。' },
  { name: '冬至', season: '冬', approxMonth: 12, approxDay: 22, color: '#3E5568', phenology: '蚯蚓结 · 麋角解 · 水泉动', poem: '天时人事日相催，冬至阳生春又来。', custom: '画九九消寒图、北食饺子南食汤圆。' },
  { name: '小寒', season: '冬', approxMonth: 1, approxDay: 6, color: '#566A7A', phenology: '雁北乡 · 鹊始巢 · 雉始雊', poem: '旧岁近暮，新岁登场，腊梅吐芳。', custom: '煮腊八粥、探腊梅、冰戏滑冰。' },
  { name: '大寒', season: '冬', approxMonth: 1, approxDay: 20, color: '#6D7F8C', phenology: '鸡乳 · 征鸟厉疾 · 水泽腹坚', poem: '大寒岁底庆团圆，扫尘贴符迎新春。', custom: '尾牙祭、扫尘糊窗、准备年货。' },
];

const FESTIVALS_AND_RITES = [
  { group: '四大节', name: '春节 · 岁首团圆', note: '桃符春联、守岁屠苏、社火龙舞，一元复始万象更新。' },
  { group: '四大节', name: '清明 · 慎终追远', note: '寒食禁火、踏青插柳，兼具自然节气与人文祭祖双重深意。' },
  { group: '四大节', name: '端午 · 辟邪安康', note: '龙舟竞渡、悬艾佩兰、五色丝缕，纪念屈原亦顺应仲夏养生。' },
  { group: '四大节', name: '中秋 · 拜月清辉', note: '燃灯赏桂、观钱塘潮、团圆月饼，千里共婵娟。' },
  { group: '人生礼', name: '抓周 · 周岁试晬', note: '罗列笔墨书卷算盘印章，寄托长辈对稚子志向的温情祝愿。' },
  { group: '人生礼', name: '冠笄 · 成人加礼', note: '男子二十加冠、女子十五及笄，自此肩负家国与家族之责。' },
  { group: '人生礼', name: '六礼 · 凤冠霞帔', note: '纳采问名至亲迎合卺，庄重典雅的东方缔结婚姻盟约。' },
  { group: '人生礼', name: '寿诞 · 颂龄祈福', note: '挂寿幛、食长寿面、行拜寿礼，铭刻尊老敬亲的人伦温情。' },
];

function detectCurrentSolarTermIndex(): number {
  const now = new Date();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const curVal = m * 100 + d;

  // Map calendar date against sorted terms
  let bestIdx = 0;
  let minDiff = Infinity;
  SOLAR_TERMS.forEach((term, idx) => {
    const tVal = term.approxMonth * 100 + term.approxDay;
    let diff = curVal - tVal;
    if (diff < 0) diff += 1231;
    if (diff < minDiff) {
      minDiff = diff;
      bestIdx = idx;
    }
  });
  return bestIdx;
}

export const SuishiLab: React.FC<LabProps> = ({ onUnlockSeal }) => {
  const todayIdx = useMemo(() => detectCurrentSolarTermIndex(), []);
  const [selectedIdx, setSelectedIdx] = useState<number>(todayIdx);
  const [dialAngle, setDialAngle] = useState<number>(-(todayIdx * 15));
  const [riteTab, setRiteTab] = useState<'四大节' | '人生礼'>('四大节');

  const selectTermIndex = (nextIdx: number) => {
    const normalized = ((nextIdx % 24) + 24) % 24;
    let delta = normalized - selectedIdx;
    if (delta > 12) delta -= 24;
    if (delta < -12) delta += 24;
    setSelectedIdx(normalized);
    setDialAngle((prev) => prev - delta * 15);
    onUnlockSeal();
  };

  const term = SOLAR_TERMS[selectedIdx];

  return (
    <div className="border border-[#D4B278]/25 bg-[#12100C]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4B278]/18 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <Compass className="h-4 w-4 text-[#C99E4E]" />
          <span className="text-sm tracking-[0.2em] text-[#F4EFE6]">
            一境一交互 · 二十四节气实时天文罗盘
          </span>
        </div>
        <span className="font-mono-sc text-[11px] text-[#D4B278]">
          今日实时历法定位：{SOLAR_TERMS[todayIdx].name} · 点击盘面或滑块拨转四时
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12">
        {/* Rotatable 24 Solar Terms Celestial Compass */}
        <div className="flex flex-col items-center justify-center border border-[#D4B278]/20 bg-[#0B0A08] p-4 lg:col-span-7">
          <div className="relative h-[300px] w-[300px] sm:h-[330px] sm:w-[330px]">
            {/* Fixed Top Pointer Needle */}
            <div className="pointer-events-none absolute left-1/2 top-1 z-10 h-4 w-0.5 -translate-x-1/2 bg-[#B5312A]" />

            <svg
              viewBox="0 0 360 360"
              className="h-full w-full transition-transform duration-500 ease-out"
              style={{ transform: `rotate(${dialAngle}deg)` }}
            >
              <circle cx="180" cy="180" r="168" fill="none" stroke="#D4B278" strokeOpacity="0.28" strokeWidth="1" />
              <circle cx="180" cy="180" r="118" fill="none" stroke="#D4B278" strokeOpacity="0.2" strokeWidth="1" />
              <circle cx="180" cy="180" r="72" fill={term.color} fillOpacity="0.16" stroke={term.color} strokeOpacity="0.65" strokeWidth="1.2" />

              {SOLAR_TERMS.map((item, idx) => {
                const rad = ((idx * 15 - 90) * Math.PI) / 180;
                const tx = 180 + Math.cos(rad) * 144;
                const ty = 180 + Math.sin(rad) * 144;
                const ix = 180 + Math.cos(rad) * 118;
                const iy = 180 + Math.sin(rad) * 118;
                const ox = 180 + Math.cos(rad) * 126;
                const oy = 180 + Math.sin(rad) * 126;
                const isSelected = idx === selectedIdx;
                return (
                  <g
                    key={item.name}
                    onClick={() => selectTermIndex(idx)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle cx={tx} cy={ty} r="13" fill="transparent" />
                    <line
                      x1={ix}
                      y1={iy}
                      x2={ox}
                      y2={oy}
                      stroke={isSelected ? '#B5312A' : '#D4B278'}
                      strokeWidth={isSelected ? 2.2 : 1}
                    />
                    <text
                      x={tx}
                      y={ty}
                      fill={isSelected ? '#F4EFE6' : 'rgba(244,239,230,0.62)'}
                      fontSize={isSelected ? '12.5' : '10.5'}
                      fontWeight={isSelected ? 600 : 400}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${idx * 15}, ${tx}, ${ty})`}
                    >
                      {item.name}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Center Upright Season Emblem */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <div
                className="font-mono-sc text-[10px] tracking-[0.22em]"
                style={{ color: term.color }}
              >
                {term.season}季 · {String(term.approxMonth).padStart(2, '0')}月{String(term.approxDay).padStart(2, '0')}日前后
              </div>
              <div className="mt-1 text-3xl font-light tracking-[0.28em] text-[#F4EFE6]">
                {term.name}
              </div>
              {selectedIdx === todayIdx && (
                <div className="mt-1 font-mono-sc text-[10px] text-[#B5312A]">当令节气</div>
              )}
            </div>
          </div>

          {/* Smooth 24-term scrub slider + prev/next controls */}
          <div className="mt-4 flex w-full items-center gap-3 px-2">
            <button
              type="button"
              onClick={() => selectTermIndex(selectedIdx - 1)}
              className="border border-[#D4B278]/35 px-2.5 py-1 text-[11px] text-[#D4B278] hover:bg-[#D4B278]/15"
            >
              上一候
            </button>
            <input
              type="range"
              min={0}
              max={23}
              value={selectedIdx}
              onChange={(e) => selectTermIndex(Number(e.target.value))}
              aria-label="拨转二十四节气天文罗盘"
              className="h-1 flex-1 cursor-pointer accent-[#C99E4E]"
            />
            <button
              type="button"
              onClick={() => selectTermIndex(selectedIdx + 1)}
              className="border border-[#D4B278]/35 px-2.5 py-1 text-[11px] text-[#D4B278] hover:bg-[#D4B278]/15"
            >
              下一候
            </button>
          </div>
        </div>

        {/* Active Solar Term Phenology, Poetry & Food Customs */}
        <div
          className="flex flex-col justify-between border border-[#D4B278]/20 p-6 lg:col-span-5"
          style={{
            background: `linear-gradient(155deg, ${term.color}22 0%, #12100C 60%)`,
          }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-sc text-[10px] tracking-[0.22em] text-[#D4B278]">
                SEVENTY-TWO PENTADS · 七十二候物候
              </span>
              <span
                className="inline-block h-3 w-3 border border-white/25"
                style={{ backgroundColor: term.color }}
              />
            </div>

            <h4 className="mt-3 text-3xl font-normal tracking-[0.26em] text-[#F4EFE6]">
              {term.name}
            </h4>
            <div className="mt-2 text-xs tracking-[0.16em]" style={{ color: term.color }}>
              {term.phenology}
            </div>

            <blockquote className="mt-5 border-y border-[#D4B278]/20 py-4 text-sm leading-7 tracking-[0.08em] text-[#F4EFE6]/90">
              「 {term.poem} 」
            </blockquote>

            <div className="mt-5">
              <div className="font-mono-sc text-[10px] tracking-[0.2em] text-[#D4B278]">
                岁时食俗与风尚
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[#F4EFE6]/78">{term.custom}</p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-[#D4B278]/15 pt-3">
            <button
              type="button"
              onClick={() => selectTermIndex(todayIdx)}
              className="border border-[#D4B278]/40 px-3 py-1.5 text-[11px] tracking-[0.14em] text-[#D4B278] hover:bg-[#D4B278]/15"
            >
              回到今日节气 ({SOLAR_TERMS[todayIdx].name})
            </button>
            <span className="font-mono-sc text-[11px] text-[#F4EFE6]/50">
              {String(selectedIdx + 1).padStart(2, '0')} / 24
            </span>
          </div>
        </div>
      </div>

      {/* 四大节与人生礼仪切换长河 */}
      <div className="border-t border-[#D4B278]/18 bg-[#0D0B09] px-5 py-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono-sc text-[10px] tracking-[0.22em] text-[#D4B278]">
            FESTIVALS & LIFE RITES · 节庆与人生仪轨
          </span>
          <div className="flex gap-2">
            {(['四大节', '人生礼'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setRiteTab(tab);
                  onUnlockSeal();
                }}
                className={`border px-3 py-1 text-[11px] tracking-[0.16em] ${
                  riteTab === tab
                    ? 'border-[#C99E4E] bg-[#C99E4E]/15 text-[#F4EFE6]'
                    : 'border-[#F4EFE6]/15 text-[#F4EFE6]/60'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {FESTIVALS_AND_RITES.filter((x) => x.group === riteTab).map((item) => (
            <div key={item.name} className="border border-[#F4EFE6]/10 bg-[#14110E] p-3">
              <div className="text-xs font-medium tracking-[0.14em] text-[#F4EFE6]">
                {item.name}
              </div>
              <p className="mt-1.5 text-[11px] leading-5 text-[#F4EFE6]/65">{item.note}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================ */
/* 06 营造实验室: 榫卯斗拱爆炸力学实验室 + 江南园林漏窗视差框景画框                 */
/* ============================================================================ */

const TIMBER_STRUCTURES = [
  {
    id: 'dougong',
    name: '宋式五铺作斗拱',
    parts: [
      { id: 'ludou', label: '坐斗 (栌斗)', role: '承托整朵斗拱重量，直落柱头枋心。' },
      { id: 'hua', label: '华拱出跳', role: '垂直于檐面层层外挑，如弹簧臂支撑深远屋檐。' },
      { id: 'ang', label: '下昂杠杆', role: '斜置长木如杠杆，以屋身自重平衡飞檐外悬荷载。' },
      { id: 'shua', label: '耍头与令拱', role: '顶部收束交接撩檐枋，地震时通过摩擦消耗能量。' },
    ],
  },
  {
    id: 'yanwei',
    name: '燕尾榫卯咬合',
    parts: [
      { id: 'sun', label: '燕尾榫头', role: '梯形榫头外宽内窄，受力越拉越紧，绝不脱出。' },
      { id: 'mao', label: '梯形卯眼', role: '精准凿刻的承接凹槽，预留微毫米伸缩余量顺应干湿。' },
      { id: 'xiao', label: '木楔暗销', role: '锁死垂直位移，通体无一根铁钉却可屹立数百年。' },
    ],
  },
];

const GARDEN_WINDOWS = [
  { id: 'haitang', name: '海棠纹漏窗', garden: '苏州拙政园 · 远香堂', sceneBg: '#253D3A', highlight: '#7C948A', note: '粉墙黛瓦间嵌一扇海棠花窗，引荷风竹影入画。' },
  { id: 'binglei', name: '冰裂纹花窗', garden: '苏州留园 · 曲溪楼', sceneBg: '#2D383D', highlight: '#9FB3B8', note: '碎冰肌理分割远山松影，步移景异、尺幅千里。' },
  { id: 'bajiao', name: '八角月洞窗', garden: '徽派马头墙 · 天井', sceneBg: '#2E2B26', highlight: '#D4B278', note: '马头高墙防火防风，八角窗洞框取四时流云天光。' },
];

export const YingzaoLab: React.FC<LabProps> = ({ onUnlockSeal }) => {
  const [mode, setMode] = useState<'mortise' | 'garden'>('mortise');
  const [structIdx, setStructIdx] = useState(0);
  const [explode, setExplode] = useState(45);
  const [selectedPartIdx, setSelectedPartIdx] = useState(0);

  // Garden Lattice-Window Parallax
  const [winIdx, setWinIdx] = useState(0);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const structure = TIMBER_STRUCTURES[structIdx];
  const activePart = structure.parts[selectedPartIdx] ?? structure.parts[0];
  const activeWin = GARDEN_WINDOWS[winIdx];
  const gap = explode * 0.42;

  return (
    <div className="border border-[#D4B278]/25 bg-[#121314]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4B278]/18 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <Layers className="h-4 w-4 text-[#D4B278]" />
          <span className="text-sm tracking-[0.2em] text-[#F4EFE6]">
            一境一交互 · 榫卯爆炸拆解与江南漏窗框景
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode('mortise')}
            className={`border px-3.5 py-1.5 text-xs tracking-[0.16em] ${
              mode === 'mortise'
                ? 'border-[#D4B278] bg-[#D4B278]/15 text-[#F4EFE6]'
                : 'border-[#F4EFE6]/15 text-[#F4EFE6]/60 hover:text-[#F4EFE6]'
            }`}
          >
            榫卯爆炸力学台
          </button>
          <button
            type="button"
            onClick={() => setMode('garden')}
            className={`border px-3.5 py-1.5 text-xs tracking-[0.16em] ${
              mode === 'garden'
                ? 'border-[#D4B278] bg-[#D4B278]/15 text-[#F4EFE6]'
                : 'border-[#F4EFE6]/15 text-[#F4EFE6]/60 hover:text-[#F4EFE6]'
            }`}
          >
            江南漏窗框景
          </button>
        </div>
      </div>

      {mode === 'mortise' ? (
        <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12">
          {/* Interactive Explodable Isometric Timber Blueprint */}
          <div className="flex flex-col justify-between border border-[#D4B278]/20 bg-[#0B0C0D] p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                {TIMBER_STRUCTURES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setStructIdx(idx);
                      setSelectedPartIdx(0);
                      onUnlockSeal();
                    }}
                    className={`border px-3 py-1 text-xs tracking-[0.14em] ${
                      structIdx === idx
                        ? 'border-[#D4B278] text-[#D4B278]'
                        : 'border-[#F4EFE6]/15 text-[#F4EFE6]/60'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
              <span className="font-mono-sc text-[11px] text-[#D4B278]">
                EXPLODE {explode}%
              </span>
            </div>

            <svg viewBox="0 0 460 270" className="my-2 h-[240px] w-full">
              {/* Isometric guide lines */}
              <line x1="230" y1="20" x2="230" y2="250" stroke="#D4B278" strokeOpacity="0.18" strokeDasharray="3 4" />

              {structIdx === 0 ? (
                <g>
                  {/* Layer 0: Base Ludou (栌斗) */}
                  <g
                    transform={`translate(0, ${gap * 0.8})`}
                    onClick={() => {
                      setSelectedPartIdx(0);
                      onUnlockSeal();
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <polygon
                      points="180,192 280,192 268,224 192,224"
                      fill={selectedPartIdx === 0 ? '#C99E4E' : '#8C6239'}
                      stroke="#D4B278"
                      strokeWidth="1.4"
                    />
                    <text x="315" y="212" fill="#D4B278" fontSize="11">01 坐斗</text>
                  </g>

                  {/* Layer 1: Huagong (华拱) */}
                  <g
                    transform={`translate(0, ${gap * 0.15})`}
                    onClick={() => {
                      setSelectedPartIdx(1);
                      onUnlockSeal();
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <path
                      d="M126 156 L334 156 L322 182 L252 182 L244 170 L216 170 L208 182 L138 182 Z"
                      fill={selectedPartIdx === 1 ? '#D4B278' : '#A6784B'}
                      stroke="#F4EFE6"
                      strokeOpacity="0.45"
                      strokeWidth="1.2"
                    />
                    <text x="350" y="172" fill="#D4B278" fontSize="11">02 华拱</text>
                  </g>

                  {/* Layer 2: Xia'ang Lever Beam (下昂) */}
                  <g
                    transform={`translate(0, ${-gap * 0.45})`}
                    onClick={() => {
                      setSelectedPartIdx(2);
                      onUnlockSeal();
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <polygon
                      points="90,136 370,114 374,134 94,154"
                      fill={selectedPartIdx === 2 ? '#B5312A' : '#7A4F2C'}
                      stroke="#D4B278"
                      strokeWidth="1.3"
                    />
                    <text x="380" y="128" fill="#D4B278" fontSize="11">03 下昂</text>
                  </g>

                  {/* Layer 3: Shuatou & Linggong (耍头与令拱) */}
                  <g
                    transform={`translate(0, ${-gap * 1.05})`}
                    onClick={() => {
                      setSelectedPartIdx(3);
                      onUnlockSeal();
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      x="110"
                      y="78"
                      width="240"
                      height="24"
                      fill={selectedPartIdx === 3 ? '#D4B278' : '#946B43'}
                      stroke="#F4EFE6"
                      strokeOpacity="0.5"
                      strokeWidth="1.2"
                    />
                    <text x="362" y="94" fill="#D4B278" fontSize="11">04 令拱</text>
                  </g>
                </g>
              ) : (
                <g>
                  {/* True Locking Dovetail Mortise Socket (左木块梯形卯眼：外窄内宽，合拢于 x=230) */}
                  <g
                    transform={`translate(${-gap * 1.05}, 0)`}
                    onClick={() => {
                      setSelectedPartIdx(1);
                      onUnlockSeal();
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <path
                      d="M92 94 L230 94 L230 132 L196 118 L196 176 L230 162 L230 200 L92 200 Z"
                      fill={selectedPartIdx === 1 ? '#C99E4E' : '#7E5A38'}
                      stroke="#D4B278"
                      strokeWidth="1.4"
                    />
                    <text x="112" y="151" fill="#F4EFE6" fontSize="12">梯形卯眼</text>
                  </g>

                  {/* True Locking Dovetail Tenon (右木块燕尾榫：颈窄尾宽，合拢严丝合缝咬合于 x=196..230) */}
                  <g
                    transform={`translate(${gap * 1.05}, 0)`}
                    onClick={() => {
                      setSelectedPartIdx(0);
                      onUnlockSeal();
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <path
                      d="M230 94 L368 94 L368 200 L230 200 L230 162 L196 176 L196 118 L230 132 Z"
                      fill={selectedPartIdx === 0 ? '#B5312A' : '#A6784B'}
                      stroke="#F4EFE6"
                      strokeOpacity="0.65"
                      strokeWidth="1.4"
                    />
                    <text x="276" y="151" fill="#F4EFE6" fontSize="12">燕尾榫头</text>
                  </g>

                  {/* Locking Timber Wedge (木楔暗销：落位于卯眼正中锁死垂直位移) */}
                  <g
                    transform={`translate(0, ${-gap * 0.95})`}
                    onClick={() => {
                      setSelectedPartIdx(2);
                      onUnlockSeal();
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <polygon
                      points="206,54 220,54 217,112 209,112"
                      fill="#D4B278"
                      fillOpacity={selectedPartIdx === 2 ? 1 : 0.72}
                      stroke="#F4EFE6"
                      strokeOpacity="0.45"
                      strokeWidth="1"
                    />
                    <text x="228" y="76" fill="#D4B278" fontSize="11">木楔暗销</text>
                  </g>
                </g>
              )}
            </svg>

            <div className="flex items-center gap-4">
              <span className="text-xs text-[#F4EFE6]/65">合拢咬合</span>
              <input
                type="range"
                min={0}
                max={100}
                value={explode}
                onChange={(e) => {
                  setExplode(Number(e.target.value));
                  onUnlockSeal();
                }}
                aria-label="拆解榫卯结构比例"
                className="h-1 flex-1 cursor-pointer accent-[#D4B278]"
              />
              <span className="text-xs text-[#F4EFE6]/65">爆炸透视</span>
            </div>
          </div>

          {/* Part Mechanics Explanation */}
          <div className="flex flex-col justify-between border border-[#D4B278]/20 bg-[#17181A] p-5 lg:col-span-4">
            <div>
              <div className="font-mono-sc text-[10px] tracking-[0.22em] text-[#D4B278]">
                STRUCTURAL MECHANICS · 传力解构
              </div>
              <div className="mt-3 flex flex-col gap-2">
                {structure.parts.map((part, idx) => (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => {
                      setSelectedPartIdx(idx);
                      onUnlockSeal();
                    }}
                    className={`border px-3 py-2.5 text-left transition-colors ${
                      selectedPartIdx === idx
                        ? 'border-[#D4B278] bg-[#D4B278]/14 text-[#F4EFE6]'
                        : 'border-[#F4EFE6]/12 text-[#F4EFE6]/65 hover:text-[#F4EFE6]'
                    }`}
                  >
                    <div className="text-xs font-medium tracking-[0.14em]">{part.label}</div>
                    <p className="mt-1 text-[11px] leading-5 text-[#F4EFE6]/70">{part.role}</p>
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 border-t border-[#D4B278]/15 pt-3 text-[11px] text-[#D4B278]/85">
              当前构件：{activePart.label}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {GARDEN_WINDOWS.map((gw, idx) => (
                <button
                  key={gw.id}
                  type="button"
                  onClick={() => {
                    setWinIdx(idx);
                    onUnlockSeal();
                  }}
                  className={`border px-3 py-1.5 text-xs tracking-[0.14em] ${
                    winIdx === idx
                      ? 'border-[#D4B278] text-[#D4B278]'
                      : 'border-[#F4EFE6]/15 text-[#F4EFE6]/65'
                  }`}
                >
                  {gw.name} · {gw.garden}
                </button>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono-sc text-[11px] text-[#D4B278]">
              <Eye className="h-3.5 w-3.5" />
              <span>移动指针体验江南漏窗“移步换景”视差框景</span>
            </span>
          </div>

          {/* Multi-layer Parallax Garden Window Stage */}
          <div
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const nx = (e.clientX - rect.left) / rect.width - 0.5;
              const ny = (e.clientY - rect.top) / rect.height - 0.5;
              setParallax({ x: nx * 36, y: ny * 22 });
              onUnlockSeal();
            }}
            onPointerLeave={() => setParallax({ x: 0, y: 0 })}
            className="relative h-[320px] w-full touch-none overflow-hidden border border-[#D4B278]/30 bg-[#EAE2D0]"
          >
            {/* Background Garden Scenery Layer (moves opposite pointer) */}
            <svg
              viewBox="0 0 700 340"
              className="absolute inset-0 h-full w-full transition-transform duration-150 ease-out"
              style={{
                backgroundColor: activeWin.sceneBg,
                transform: `translate3d(${-parallax.x}px, ${-parallax.y}px, 0) scale(1.16)`,
              }}
            >
              {/* Misty moonlight & garden mountains */}
              <circle cx="490" cy="96" r="34" fill="#F4EFE6" fillOpacity="0.82" />
              <path d="M0 245 Q170 155 340 225 T700 215 L700 340 L0 340 Z" fill="#172422" />
              <path d="M0 278 Q220 212 430 265 T700 250 L700 340 L0 340 Z" fill={activeWin.highlight} fillOpacity="0.45" />
              {/* Stylized bamboo stalks */}
              {[180, 210, 520, 548].map((bx) => (
                <g key={bx} stroke="#0E1513" strokeWidth="3.5" strokeOpacity="0.72">
                  <line x1={bx} y1="340" x2={bx - 12} y2="65" />
                  <line x1={bx - 6} y1="165" x2={bx + 28} y2="145" strokeWidth="1.5" />
                  <line x1={bx - 9} y1="120" x2={bx - 38} y2="104" strokeWidth="1.5" />
                </g>
              ))}
            </svg>

            {/* Foreground Whitewashed Suzhou Wall with Pierced Lattice Window Cutout */}
            <svg
              viewBox="0 0 700 340"
              preserveAspectRatio="xMidYMid slice"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                <mask id={`lattice-${activeWin.id}`}>
                  <rect x="-400" y="-200" width="1500" height="740" fill="white" />
                  {activeWin.id === 'haitang' && (
                    <g fill="black">
                      <circle cx="350" cy="170" r="88" />
                      <circle cx="275" cy="170" r="56" />
                      <circle cx="425" cy="170" r="56" />
                      <circle cx="350" cy="108" r="52" />
                      <circle cx="350" cy="232" r="52" />
                    </g>
                  )}
                  {activeWin.id === 'binglei' && (
                    <rect x="195" y="60" width="310" height="220" rx="14" fill="black" />
                  )}
                  {activeWin.id === 'bajiao' && (
                    <polygon points="295,55 405,55 468,118 468,222 405,285 295,285 232,222 232,118" fill="black" />
                  )}
                </mask>
              </defs>

              {/* Whitewashed Garden Wall (粉墙) */}
              <rect
                x="-400"
                y="-200"
                width="1500"
                height="740"
                fill="#EAE2D0"
                mask={`url(#lattice-${activeWin.id})`}
              />

              {/* Dark Grey Tile Mullions (黛瓦冰裂纹/花窗棂) */}
              {activeWin.id === 'binglei' && (
                <g stroke="#2C2A27" strokeWidth="4" fill="none">
                  <rect x="195" y="60" width="310" height="220" rx="14" />
                  <path d="M195 140 L310 175 L270 280 M310 175 L415 120 L505 155 M415 120 L385 60 M310 175 L430 230 L505 215" />
                </g>
              )}
              {activeWin.id === 'haitang' && (
                <g stroke="#2C2A27" strokeWidth="4.5" fill="none">
                  <path d="M298 114 A52 52 0 0 1 402 114 A56 56 0 0 1 402 226 A52 52 0 0 1 298 226 A56 56 0 0 1 298 114 Z" />
                  <circle cx="350" cy="170" r="34" strokeWidth="3" strokeOpacity="0.85" />
                  <line x1="226" y1="170" x2="316" y2="170" strokeWidth="3" />
                  <line x1="384" y1="170" x2="474" y2="170" strokeWidth="3" />
                  <line x1="350" y1="62" x2="350" y2="136" strokeWidth="3" />
                  <line x1="350" y1="204" x2="350" y2="278" strokeWidth="3" />
                </g>
              )}
              {activeWin.id === 'bajiao' && (
                <polygon
                  points="295,55 405,55 468,118 468,222 405,285 295,285 232,222 232,118"
                  fill="none"
                  stroke="#2C2A27"
                  strokeWidth="6"
                />
              )}
            </svg>

            <div className="pointer-events-none absolute bottom-3 left-4 border border-[#1A1916]/25 bg-[#F2EADA]/92 px-3 py-1.5 text-xs text-[#1A1916]">
              <Sparkles className="mr-1.5 inline h-3 w-3 text-[#2E5A58]" />
              {activeWin.garden} · {activeWin.note}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
