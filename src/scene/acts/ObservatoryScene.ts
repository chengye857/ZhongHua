import * as THREE from 'three';
import {
  ActContext,
  ActUpdateParams,
  DemoActModule,
  DemoActStatus,
  ObservatoryTelemetry,
} from './types';
import { createTextSprite, disposeObject3D } from './actHelpers';
import {
  createDunhuangSkyDomeMaterial,
  createSpectralStarPoints,
} from './Act0Starfield';

interface StarSectorInfo {
  quadrant: string;
  mansion: string;
  solarTerm: string;
  realmName: string;
  realmCode: string;
  raAngle: number; // radians around polar axis
  decAngle: number; // radians declination offset
  polarDist: string;
  entryDeg: string;
  desc: string;
  color: string;
}

const SECTORS: StarSectorInfo[] = [
  {
    quadrant: '东方苍龙七宿',
    mansion: '角宿 · 苍龙之首',
    solarTerm: '春分 · 清明',
    realmName: '丹青',
    realmCode: 'danqing',
    raAngle: 0,
    decAngle: 0.18,
    polarDist: '91.4°',
    entryDeg: '角宿 12.1°',
    desc: '龙角初升东方苍穹，石青与孔雀绿染透云岚，应华夏青绿丹青与生机气韵。',
    color: '#46B2AA',
  },
  {
    quadrant: '东方苍龙七宿',
    mansion: '心宿 · 大火星',
    solarTerm: '小满 · 芒种',
    realmName: '岁时',
    realmCode: 'suishi',
    raAngle: Math.PI * 0.25,
    decAngle: -0.22,
    polarDist: '116.2°',
    entryDeg: '心宿 05.4°',
    desc: '七月流火定四时，心宿赤辉高悬仲夏夜空，标定农耕节气与万家岁时礼俗。',
    color: '#D8A24A',
  },
  {
    quadrant: '南方朱雀七宿',
    mansion: '井宿 · 天河津梁',
    solarTerm: '夏至 · 小暑',
    realmName: '营造',
    realmCode: 'yingzao',
    raAngle: Math.PI * 0.5,
    decAngle: 0.28,
    polarDist: '69.8°',
    entryDeg: '井宿 30.2°',
    desc: '东井象水衡法度，古人营国建城法天象地，斗拱重楼皆依规矩准绳而生。',
    color: '#8EA8B5',
  },
  {
    quadrant: '南方朱雀七宿',
    mansion: '星宿 · 朱雀七曜',
    solarTerm: '大暑 · 立秋',
    realmName: '梨园',
    realmCode: 'liyuan',
    raAngle: Math.PI * 0.75,
    decAngle: -0.14,
    polarDist: '98.5°',
    entryDeg: '星宿 06.8°',
    desc: '朱鸟振翼南天，炽烈银朱光影如梨园锦幕初启，演绎千古声腔与写意舞台。',
    color: '#DF5A47',
  },
  {
    quadrant: '西方白虎七宿',
    mansion: '毕宿 · 昴毕金气',
    solarTerm: '秋分 · 寒露',
    realmName: '华服',
    realmCode: 'huafu',
    raAngle: Math.PI,
    decAngle: 0.24,
    polarDist: '73.5°',
    entryDeg: '毕宿 16.5°',
    desc: '西方金气澄明，织金锦绣与冕服玉佩严循礼制，彰“有章服之美谓之华”。',
    color: '#C7586E',
  },
  {
    quadrant: '西方白虎七宿',
    mansion: '参宿 · 参商三星',
    solarTerm: '霜降 · 立冬',
    realmName: '百工',
    realmCode: 'baigong',
    raAngle: Math.PI * 1.25,
    decAngle: -0.1,
    polarDist: '94.2°',
    entryDeg: '参宿 09.3°',
    desc: '白虎司金铁冶铸，陶冶窑火与琢玉百工凝练天工开物之精密匠心。',
    color: '#7EA89D',
  },
  {
    quadrant: '北方玄武七宿',
    mansion: '斗宿 · 南斗六星',
    solarTerm: '冬至 · 小寒',
    realmName: '珍馐',
    realmCode: 'zhenxiu',
    raAngle: Math.PI * 1.5,
    decAngle: -0.26,
    polarDist: '115.6°',
    entryDeg: '斗宿 23.8°',
    desc: '冬藏烹茶温酒，南斗司岁禄饮食，于寒夜茶烟与八方佳肴间安顿人间烟火。',
    color: '#C98344',
  },
  {
    quadrant: '北方玄武七宿',
    mansion: '危宿 · 紫微星海',
    solarTerm: '大寒 · 立春',
    realmName: '神话',
    realmCode: 'myth',
    raAngle: Math.PI * 1.75,
    decAngle: 0.16,
    polarDist: '82.1°',
    entryDeg: '危宿 15.7°',
    desc: '玄武玄溟接昆仑星汉，女娲补天与山海灵兽皆起于先民仰观星象的浪漫想象。',
    color: '#9B7AD0',
  },
];

const SOLAR_TERMS_24 = [
  '立春', '雨水', '惊蛰', '春分', '清明', '谷雨',
  '立夏', '小满', '芒种', '夏至', '小暑', '大暑',
  '立秋', '处暑', '白露', '秋分', '寒露', '霜降',
  '立冬', '小雪', '大雪', '冬至', '小寒', '大寒',
];

function createInscriptionBandTexture(
  labels: string[],
  maxAniso: number,
  bgHex: string,
  textHex: string,
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const w = 2048;
  const h = 128;

  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d')!;

  const eCv = document.createElement('canvas');
  eCv.width = w;
  eCv.height = h;
  const eCtx = eCv.getContext('2d')!;

  // Deep cloisonné azurite enamel band with gold edges
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#E8C479';
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);
  eCtx.fillStyle = '#7A5F2D';
  eCtx.fillRect(0, 0, w, 6);
  eCtx.fillRect(0, h - 6, w, 6);

  const step = w / labels.length;
  for (let i = 0; i < labels.length; i++) {
    const x = i * step + step * 0.5;
    // Fine ancient degree graduation ticks
    for (let t = 0; t < 5; t++) {
      const tx = i * step + (t / 5) * step;
      const tickH = t === 0 ? 28 : 14;
      ctx.fillStyle = '#D9B66C';
      ctx.fillRect(tx - 1, 12, 2, tickH);
      ctx.fillRect(tx - 1, h - 12 - tickH, 2, tickH);
      if (t === 0) {
        eCtx.fillStyle = '#E5BE6D';
        eCtx.fillRect(tx - 1, 12, 2, tickH);
      }
    }

    ctx.fillStyle = textHex;
    ctx.font = '600 32px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[i], x, h * 0.52);

    eCtx.fillStyle = '#F7D88B';
    eCtx.font = '600 32px "Noto Serif SC", "Songti SC", serif';
    eCtx.textAlign = 'center';
    eCtx.textBaseline = 'middle';
    eCtx.fillText(labels[i], x, h * 0.52);
  }

  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = Math.min(8, maxAniso);

  const emissiveMap = new THREE.CanvasTexture(eCv);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.anisotropy = Math.min(8, maxAniso);

  return { map, emissiveMap };
}

function createSolidBandRing(
  radius: number,
  radialWidth: number,
  thickness: number,
  mat: THREE.Material,
  edgeGoldMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius + radialWidth * 0.5, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, radius - radialWidth * 0.5, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 96,
  });
  geo.center();
  const body = new THREE.Mesh(geo, mat);
  g.add(body);

  // Outer & inner inlaid gold filigree bevel rings
  const outerTrim = new THREE.Mesh(
    new THREE.TorusGeometry(radius + radialWidth * 0.5 + 0.015, 0.022, 8, 128),
    edgeGoldMat,
  );
  const innerTrim = new THREE.Mesh(
    new THREE.TorusGeometry(radius - radialWidth * 0.5 - 0.015, 0.018, 8, 128),
    edgeGoldMat,
  );
  g.add(outerTrim, innerTrim);
  return g;
}

export class ObservatoryScene implements DemoActModule {
  public id = 'observatory' as const;
  public backgroundHex = '#050814';
  public fogDensity = 0.0;
  public bloomStrength = 0.48;
  public bloomThreshold = 0.68;
  public exposure = 1.08;
  public isLightTheme = false;
  public supportsDrag = true;
  public group = new THREE.Group();

  private initialized = false;
  private skyMat!: THREE.ShaderMaterial;
  private starMat!: THREE.ShaderMaterial;

  // Instrument hierarchy: Polar tilt (~32° Nanjing latitude) -> Fixed Liuhe + Rotating Sanchen + Rotating Siyou + Sighting Tube
  private instrumentRoot = new THREE.Group();
  private polarFrame = new THREE.Group();
  private sanchenGroup = new THREE.Group(); // Middle 3-celestial ring assembly (rotates slowly around polar axis)
  private siyouGroup = new THREE.Group();   // Inner 4-movement ring (rotates in RA)
  private sightingPivot = new THREE.Group();// Pitch pivot inside Siyou holding the sighting tube (窥管)
  private sightlineBeam!: THREE.Mesh;
  private sightlinePulse!: THREE.Mesh;
  private targetRipple!: THREE.Mesh;
  private targetStarGlow!: THREE.Mesh;

  private sightlineVisible = true;
  private lockedQuadrantIdx: number | null = null;
  private introTimer = 0;
  private introActive = true;
  private currentRa = 0;
  private currentDec = 0.15;

  public onEnter(ctx: ActContext): void {
    if (!this.initialized) {
      this.build(ctx.maxAniso);
      this.initialized = true;
    }
    this.introTimer = 0;
    this.introActive = true;
    ctx.camera.fov = 54;
    ctx.camera.updateProjectionMatrix();
  }

  public onExit(): void {}

  public triggerAction(action: string, payload?: unknown): void {
    if (action === 'replayIntro') {
      this.introTimer = 0;
      this.introActive = true;
    } else if (action === 'toggleSightline') {
      this.sightlineVisible = !this.sightlineVisible;
    } else if (action === 'focusSector') {
      const idx = typeof payload === 'number' ? payload : null;
      this.lockedQuadrantIdx = idx;
    }
  }

  private build(maxAniso: number): void {
    // 1. Deep Dunhuang Sky Dome & 3,500 Spectral Stars
    this.skyMat = createDunhuangSkyDomeMaterial();
    this.group.add(new THREE.Mesh(new THREE.SphereGeometry(118, 48, 32), this.skyMat));

    const stars = createSpectralStarPoints(3500, 50, 102);
    this.starMat = stars.material;
    this.group.add(stars.points);

    // 2. Museum Studio + Celestial Dual-Tone Lighting Rig
    this.group.add(new THREE.HemisphereLight(0xa8d6f5, 0x2a1810, 0.72));

    const goldKey = new THREE.DirectionalLight(0xffe6ba, 2.6);
    goldKey.position.set(10, 12, 14);
    this.group.add(goldKey);

    const azuriteRim = new THREE.PointLight(0x45a9c9, 3.2, 42);
    azuriteRim.position.set(-11, 5, -9);
    this.group.add(azuriteRim);

    const vermilionFill = new THREE.PointLight(0xd96144, 1.5, 30);
    vermilionFill.position.set(8, -8, 6);
    this.group.add(vermilionFill);

    // 3. Cloisonné Azurite + Gold-Inlaid Bronze Materials
    const cloisonneMat = new THREE.MeshStandardMaterial({
      color: 0x163c54, // 深石青掐丝珐琅
      metalness: 0.74,
      roughness: 0.28,
      envMapIntensity: 1.15,
    });
    const darkBronzeMat = new THREE.MeshStandardMaterial({
      color: 0x2d241b,
      metalness: 0.86,
      roughness: 0.3,
      envMapIntensity: 1.05,
    });
    const goldInlayMat = new THREE.MeshStandardMaterial({
      color: 0xecc779, // 错金鎏金
      metalness: 0.95,
      roughness: 0.18,
      emissive: new THREE.Color(0x523b12),
      emissiveIntensity: 0.35,
      envMapIntensity: 1.35,
    });

    const solarTex = createInscriptionBandTexture(
      SOLAR_TERMS_24,
      maxAniso,
      '#153A52',
      '#F8DDA0',
    );
    const eclipticBandMat = new THREE.MeshStandardMaterial({
      map: solarTex.map,
      emissiveMap: solarTex.emissiveMap,
      emissive: new THREE.Color(0xf4cb77),
      emissiveIntensity: 0.75,
      metalness: 0.65,
      roughness: 0.26,
      side: THREE.DoubleSide,
    });

    // =========================================================================
    // LAYER 1: 六合仪 (Liuhe Outer Stationary Cage) — Rigid & Fixed in Space
    // =========================================================================
    const liuheGroup = new THREE.Group();

    // 地平单环 (Horizon Ring, flat XZ)
    const horizonRing = createSolidBandRing(4.95, 0.28, 0.12, darkBronzeMat, goldInlayMat);
    horizonRing.rotation.x = Math.PI / 2;
    liuheGroup.add(horizonRing);

    // 天元子午双环 (Meridian Double Ring, vertical YZ plane)
    [-0.14, 0.14].forEach((offset) => {
      const mRing = createSolidBandRing(4.82, 0.22, 0.08, cloisonneMat, goldInlayMat);
      mRing.rotation.y = Math.PI / 2;
      mRing.position.x = offset;
      liuheGroup.add(mRing);
    });

    // Four cardinal gilt cloud-brackets locking Horizon & Meridian rings
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const bracket = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.38, 0.38),
        goldInlayMat,
      );
      bracket.position.set(Math.sin(a) * 4.88, 0, Math.cos(a) * 4.88);
      bracket.rotation.y = a;
      liuheGroup.add(bracket);
    }

    this.instrumentRoot.add(liuheGroup);

    // Tilt polar axis by 32° latitude (Purple Mountain Observatory, Nanjing)
    this.polarFrame.rotation.x = -(Math.PI / 2 - THREE.MathUtils.degToRad(32));
    this.instrumentRoot.add(this.polarFrame);

    // 天常赤道单环 (Stationary Equatorial Ring anchored perpendicular to Polar Axis)
    const fixedEq = createSolidBandRing(4.52, 0.24, 0.1, cloisonneMat, goldInlayMat);
    fixedEq.rotation.x = Math.PI / 2;
    this.polarFrame.add(fixedEq);

    // 南北极轴 (North-South Polar Axis piercing cleanly through center toward Polaris)
    const polarAxis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 10.6, 16),
      goldInlayMat,
    );
    this.polarFrame.add(polarAxis);

    // Polaris Zenith Star directly along the North Polar Axis extension
    const polaris = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 14),
      new THREE.MeshBasicMaterial({ color: 0xfff5d6 }),
    );
    polaris.position.set(0, 26, 0);
    this.polarFrame.add(polaris);

    const polarisLabel = createTextSprite('北极星 · 紫微帝座', '#F5D692', 24);
    polarisLabel.position.set(0, 23.2, 0);
    polarisLabel.scale.set(7.5, 2.7, 1);
    this.polarFrame.add(polarisLabel);

    // Faint golden polar sight thread from north pivot to Polaris
    const poleThread = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 5.3, 0),
        new THREE.Vector3(0, 25.5, 0),
      ]),
      new THREE.LineBasicMaterial({
        color: 0xf2c97d,
        transparent: true,
        opacity: 0.32,
      }),
    );
    this.polarFrame.add(poleThread);

    // =========================================================================
    // LAYER 2: 三辰仪 (Sanchen Middle Assembly — Locked 23.44° Obliquity)
    // =========================================================================
    // 游旋赤道环 (Rotating Equatorial Ring)
    const rotEq = createSolidBandRing(3.96, 0.22, 0.09, cloisonneMat, goldInlayMat);
    rotEq.rotation.x = Math.PI / 2;
    this.sanchenGroup.add(rotEq);

    // 黄道双环 + 二十四节气发光铭文带 (Ecliptic Band tilted 23.44° locked to Sanchen)
    const eclipticHolder = new THREE.Group();
    eclipticHolder.rotation.z = THREE.MathUtils.degToRad(23.44);

    const eclipticDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(3.86, 3.86, 0.36, 96, 1, true),
      eclipticBandMat,
    );
    eclipticHolder.add(eclipticDrum);

    [-0.19, 0.19].forEach((yOff) => {
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(3.88, 0.025, 8, 128),
        goldInlayMat,
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = yOff;
      eclipticHolder.add(rim);
    });
    this.sanchenGroup.add(eclipticHolder);

    // 二至双环 & 二分单环 (Solstitial & Equinoctial Colures)
    const colure1 = createSolidBandRing(3.84, 0.16, 0.06, darkBronzeMat, goldInlayMat);
    const colure2 = createSolidBandRing(3.84, 0.16, 0.06, darkBronzeMat, goldInlayMat);
    colure2.rotation.y = Math.PI / 2;
    this.sanchenGroup.add(colure1, colure2);

    this.polarFrame.add(this.sanchenGroup);

    // =========================================================================
    // LAYER 3: 四游仪 + 窥管 (Siyou Inner Sighting Ring & Brass Tube)
    // =========================================================================
    [-0.1, 0.1].forEach((off) => {
      const siyouRing = createSolidBandRing(3.15, 0.18, 0.06, cloisonneMat, goldInlayMat);
      siyouRing.position.z = off;
      this.siyouGroup.add(siyouRing);
    });

    // Central brass axis sphere
    const coreHub = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), goldInlayMat);
    this.siyouGroup.add(coreHub);

    // 窥管 / 望筒 (Sighting Tube pivoting in declination inside Siyou)
    const tubeGeo = new THREE.CylinderGeometry(0.11, 0.14, 5.4, 20, 1, true);
    tubeGeo.rotateZ(Math.PI / 2); // Align tube along +X axis
    const tubeMesh = new THREE.Mesh(tubeGeo, goldInlayMat);
    this.sightingPivot.add(tubeMesh);

    // Decorative bronze collar rings along sighting tube
    [-2.4, -1.1, 1.1, 2.4].forEach((xOff) => {
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.145, 0.026, 8, 24),
        cloisonneMat,
      );
      collar.rotation.y = Math.PI / 2;
      collar.position.x = xOff;
      this.sightingPivot.add(collar);
    });

    // Golden Observation Sightline Beam projecting from the tube out to the star chart
    const beamLen = 28;
    const beamGeo = new THREE.CylinderGeometry(0.015, 0.065, beamLen, 12, 1, true);
    beamGeo.rotateZ(-Math.PI / 2);
    beamGeo.translate(beamLen * 0.5 + 2.7, 0, 0);
    this.sightlineBeam = new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf7d88b,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.sightingPivot.add(this.sightlineBeam);

    // Travelling golden pulse bead along the sightline
    this.sightlinePulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xfff5cf,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.sightingPivot.add(this.sightlinePulse);

    // Expanding target ripple ring at the end of the sightline
    this.targetRipple = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.54, 32),
      new THREE.MeshBasicMaterial({
        color: 0xf7d88b,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.targetRipple.rotation.y = Math.PI / 2;
    this.targetRipple.position.set(22, 0, 0);
    this.sightingPivot.add(this.targetRipple);

    this.targetStarGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff5d4 }),
    );
    this.targetStarGlow.position.set(22, 0, 0);
    this.sightingPivot.add(this.targetStarGlow);

    this.siyouGroup.add(this.sightingPivot);
    this.polarFrame.add(this.siyouGroup);

    // 4. Surrounding 28-Mansion Celestial Star Ring centered on Polar Frame
    const celestialR = 22;
    const eqPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      eqPts.push(new THREE.Vector3(Math.cos(a) * celestialR, 0, Math.sin(a) * celestialR));
    }
    this.polarFrame.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(eqPts),
        new THREE.LineBasicMaterial({
          color: 0x5cc4c0,
          transparent: true,
          opacity: 0.24,
        }),
      ),
    );

    // 8 Sector Constellation Markers around the star ring
    SECTORS.forEach((sec) => {
      const x = Math.cos(sec.raAngle) * Math.cos(sec.decAngle) * celestialR;
      const y = Math.sin(sec.decAngle) * celestialR;
      const z = -Math.sin(sec.raAngle) * Math.cos(sec.decAngle) * celestialR;

      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 12, 10),
        new THREE.MeshBasicMaterial({ color: sec.color }),
      );
      dot.position.set(x, y, z);
      this.polarFrame.add(dot);

      const label = createTextSprite(`${sec.mansion.split('·')[0].trim()} · ${sec.realmName}`, sec.color, 22);
      label.position.set(x * 1.07, y + 1.15, z * 1.07);
      label.scale.set(5.4, 2.0, 1);
      this.polarFrame.add(label);
    });

    this.group.add(this.instrumentRoot);
  }

  public update(p: ActUpdateParams): DemoActStatus {
    this.skyMat.uniforms.uTime.value = p.elapsed;
    this.starMat.uniforms.uTime.value = p.elapsed;

    if (p.isDragging) {
      this.introActive = false;
    }

    // 1. Sanchen middle assembly precesses serenely around polar axis
    this.sanchenGroup.rotation.y = p.elapsed * 0.14 + p.progress * Math.PI * 2;

    // 2. Determine active star sector (by locked sector, scroll progress, or smooth auto-cycle)
    const activeIdx =
      this.lockedQuadrantIdx !== null
        ? this.lockedQuadrantIdx
        : p.progress > 0.01
          ? Math.min(7, Math.floor(p.progress * 8))
          : Math.floor((p.elapsed * 0.18) % 8);
    const sec = SECTORS[activeIdx];

    // Shortest-angle smooth tracking for Siyou RA & Sighting Tube Declination
    const diffRa =
      (((sec.raAngle - this.currentRa + Math.PI) % (Math.PI * 2)) + Math.PI * 2) %
        (Math.PI * 2) -
      Math.PI;
    const damp = 1 - Math.exp(-3.4 * p.delta);
    this.currentRa += diffRa * damp;
    this.currentDec += (sec.decAngle - this.currentDec) * damp;

    this.siyouGroup.rotation.y = this.currentRa;
    this.sightingPivot.rotation.z = this.currentDec;

    // Sightline pulse & target star ripple animation
    this.sightlineBeam.visible = this.sightlineVisible;
    this.sightlinePulse.visible = this.sightlineVisible;
    this.targetRipple.visible = this.sightlineVisible;
    this.targetStarGlow.visible = this.sightlineVisible;

    if (this.sightlineVisible) {
      const pulsePhase = (p.elapsed * 0.55) % 1;
      this.sightlinePulse.position.set(2.8 + pulsePhase * 19.2, 0, 0);
      const rScale = 0.65 + pulsePhase * 2.1;
      this.targetRipple.scale.setScalar(rScale);
      (this.targetRipple.material as THREE.MeshBasicMaterial).opacity =
        (1 - pulsePhase) * 0.85;
    }

    // 3. 2.65s Low-Angle Close-Up Pull-Back Intro Camera vs Interactive Orbit
    if (this.introActive && this.introTimer < 2.65) {
      this.introTimer += p.delta;
      const u = Math.min(1, this.introTimer / 2.65);
      const ease = 1 - Math.pow(1 - u, 4);
      const angle = THREE.MathUtils.lerp(-0.95, 0.36, ease);
      const dist = THREE.MathUtils.lerp(6.8, 13.8, ease);
      const elev = THREE.MathUtils.lerp(-2.2, 2.6, ease);

      p.camera.position.set(Math.sin(angle) * dist, elev, Math.cos(angle) * dist);
      p.camera.lookAt(0, 0.15, 0);
      p.camera.fov = THREE.MathUtils.lerp(54, 46, ease);
      p.camera.updateProjectionMatrix();
    } else {
      this.introActive = false;
      const orbitYaw = 0.36 + p.dragYaw + p.mouseX * 0.12;
      const orbitPitch = THREE.MathUtils.clamp(0.18 + p.dragPitch - p.mouseY * 0.08, -0.85, 1.05);
      const dist = 13.8;
      p.camera.position.set(
        Math.sin(orbitYaw) * Math.cos(orbitPitch) * dist,
        Math.sin(orbitPitch) * dist,
        Math.cos(orbitYaw) * Math.cos(orbitPitch) * dist,
      );
      p.camera.lookAt(0, 0.1, 0);
    }

    const telemetry: ObservatoryTelemetry = {
      sectorIndex: activeIdx,
      quadrant: sec.quadrant,
      mansion: sec.mansion,
      solarTerm: sec.solarTerm,
      realmName: sec.realmName,
      realmCode: sec.realmCode,
      polarDist: sec.polarDist,
      entryDeg: sec.entryDeg,
      desc: sec.desc,
      color: sec.color,
      sightlineVisible: this.sightlineVisible,
    };

    return {
      eyebrow: '独立观象台 · 明代三层嵌套浑仪',
      title: '星穹浑仪',
      subtitle: '六合定宇 · 三辰司时 · 四游窥星',
      progressLabel: `${sec.quadrant} · ${sec.mansion.split('·')[0].trim()}`,
      hint: '360° 拖拽观览浑仪机械 · 滑动滚轮切换瞄准星宿 · 点击下方切换四象',
      isLightTheme: false,
      supportsDrag: true,
      observatory: telemetry,
    };
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
