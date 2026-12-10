import * as THREE from 'three';

export type DemoActId =
  | 'starfield'
  | 'observatory'
  | 'myth'
  | 'suishi'
  | 'yingzao'
  | 'danqing'
  | 'huafu'
  | 'liyuan'
  | 'zhenxiu'
  | 'baigong';

export interface ActProjectedCallout {
  id: string;
  code: string;
  label: string;
  detail: string;
  x: number;
  y: number;
  opacity: number;
}

export interface ObservatoryTelemetry {
  sectorIndex: number;
  quadrant: string;
  mansion: string;
  solarTerm: string;
  realmName: string;
  realmCode: string;
  polarDist: string;
  entryDeg: string;
  desc: string;
  color: string;
  sightlineVisible: boolean;
}

export interface DemoActStatus {
  eyebrow: string;
  title: string;
  subtitle: string;
  progressLabel: string;
  hint: string;
  isLightTheme: boolean;
  supportsDrag: boolean;
  extraBadge?: string;
  observatory?: ObservatoryTelemetry;
  callouts?: ActProjectedCallout[];
}

export interface ActContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  maxAniso: number;
}

export interface ActUpdateParams {
  delta: number;
  elapsed: number;
  progress: number;
  mouseX: number;
  mouseY: number;
  dragYaw: number;
  dragPitch: number;
  isDragging: boolean;
  camera: THREE.PerspectiveCamera;
  viewportW: number;
  viewportH: number;
}

export interface DemoActModule {
  id: DemoActId;
  backgroundHex: string;
  fogDensity: number;
  bloomStrength: number;
  bloomThreshold: number;
  exposure: number;
  isLightTheme: boolean;
  supportsDrag: boolean;
  group: THREE.Group;
  onEnter(ctx: ActContext): void;
  onExit(): void;
  update(params: ActUpdateParams): DemoActStatus;
  triggerAction?(action: string, payload?: unknown): void;
  dispose(): void;
}

export interface DemoCatalogEntry {
  id: DemoActId;
  orderLabel: string;
  name: string;
  title: string;
  accent: string;
  realmCode?: string;
  tag: string;
}

export const DEMO_CATALOG: DemoCatalogEntry[] = [
  {
    id: 'starfield',
    orderLabel: '序',
    name: '绚烂星空',
    title: '穹宇星河 · 序章',
    accent: '#4C9ED9',
    tag: '首屏主视觉 + 右下角微缩浑仪入口',
  },
  {
    id: 'observatory',
    orderLabel: '仪',
    name: '星穹浑仪',
    title: '星穹浑仪 · 观象台',
    accent: '#F2C97D',
    tag: '点击右下角浑仪进入 · 明代三层嵌套真实浑仪',
  },
  {
    id: 'myth',
    orderLabel: '01',
    name: '神话',
    title: '山海肇始 · 昆仑星海',
    accent: '#8B68B8',
    realmCode: 'myth',
    tag: '昆仑悬峰 · 四象星轨 · 山海玉简',
  },
  {
    id: 'suishi',
    orderLabel: '02',
    name: '岁时',
    title: '四时流年 · 灯火人间',
    accent: '#C99E4E',
    realmCode: 'suishi',
    tag: '夜水天灯 · 二十四节气天轮 · 四季流转',
  },
  {
    id: 'yingzao',
    orderLabel: '03',
    name: '营造',
    title: '天工木构 · 斗拱起楼',
    accent: '#8EA2AD',
    realmCode: 'yingzao',
    tag: '3D 宋式斗拱拆解 · 八角漏窗借景园林',
  },
  {
    id: 'danqing',
    orderLabel: '04',
    name: '丹青',
    title: '咫尺千里 · 青绿长卷',
    accent: '#2F5C6E',
    realmCode: 'danqing',
    tag: '专属明宣长卷 · 散点透视 · 流动云海',
  },
  {
    id: 'huafu',
    orderLabel: '05',
    name: '华服',
    title: '经纬华章 · 云锦霓裳',
    accent: '#B54B5F',
    realmCode: 'huafu',
    tag: 'GLSL 物理垂坠织金云锦 · 3D 点翠凤冠',
  },
  {
    id: 'liyuan',
    orderLabel: '06',
    name: '梨园',
    title: '粉墨梨园 · 虚实戏台',
    accent: '#D14A38',
    realmCode: 'liyuan',
    tag: '剧场追光 · 动态 3D 水袖 · 皮影光屏',
  },
  {
    id: 'zhenxiu',
    orderLabel: '07',
    name: '珍馐',
    title: '食韵茶烟 · 雅宴寻味',
    accent: '#C27D42',
    realmCode: 'zhenxiu',
    tag: '宋式茶席 · GLSL 流体茶烟 · 八系味盘',
  },
  {
    id: 'baigong',
    orderLabel: '08',
    name: '百工',
    title: '窑火琢玉 · 格物百工',
    accent: '#7C948A',
    realmCode: 'baigong',
    tag: '汝窑天青 3D 解构 · 800℃→1280℃ 窑变光环',
  },
];
