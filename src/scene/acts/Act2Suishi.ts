import * as THREE from 'three';
import { REALMS } from '../../data/realms';
import { createGlowTexture } from '../textures';
import {
  ActContext,
  ActUpdateParams,
  DemoActModule,
  DemoActStatus,
} from './types';
import {
  createFramedArtworkPanel,
  disposeObject3D,
  loadArtTexture,
} from './actHelpers';

interface SeasonConfig {
  name: string;
  sub: string;
  bgHex: string;
  lightHex: number;
  particleHex: number;
  lanternSpeed: number;
}

const SEASONS: SeasonConfig[] = [
  {
    name: '春 · 清明上巳',
    sub: '曲水流觞 · 柳色萤火',
    bgHex: '#0A1315',
    lightHex: 0x90d9b8,
    particleHex: 0xb7f2c9,
    lanternSpeed: 0.42,
  },
  {
    name: '夏 · 端午竞渡',
    sub: '碧水荷灯 · 艾香长夏',
    bgHex: '#0B1618',
    lightHex: 0x5cc4b8,
    particleHex: 0xf4dc8e,
    lanternSpeed: 0.56,
  },
  {
    name: '秋 · 中秋拜月',
    sub: '皓月当空 · 万灯映水',
    bgHex: '#120E0A',
    lightHex: 0xf5cc7a,
    particleHex: 0xffd784,
    lanternSpeed: 0.68,
  },
  {
    name: '冬 · 岁除守岁',
    sub: '红梅瑞雪 · 万家灯火',
    bgHex: '#150C0D',
    lightHex: 0xe66551,
    particleHex: 0xfff3e6,
    lanternSpeed: 0.5,
  },
];

const TERMS_24 = [
  '立春', '雨水', '惊蛰', '春分', '清明', '谷雨',
  '立夏', '小满', '芒种', '夏至', '小暑', '大暑',
  '立秋', '处暑', '白露', '秋分', '寒露', '霜降',
  '立冬', '小雪', '大雪', '冬至', '小寒', '大寒',
];

function createSolarWheelTexture(): THREE.CanvasTexture {
  const size = 1024;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle concentric rings
  [468, 412, 340, 260].forEach((r, idx) => {
    ctx.strokeStyle = idx === 1 ? 'rgba(235, 194, 114, 0.55)' : 'rgba(235, 194, 114, 0.24)';
    ctx.lineWidth = idx === 1 ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 24 radial divisions & solar term characters
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = i % 6 === 0 ? 'rgba(220, 90, 68, 0.65)' : 'rgba(235, 194, 114, 0.22)';
    ctx.lineWidth = i % 6 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 340, cy + Math.sin(a) * 340);
    ctx.lineTo(cx + Math.cos(a) * 468, cy + Math.sin(a) * 468);
    ctx.stroke();

    ctx.save();
    ctx.translate(cx + Math.cos(a) * 438, cy + Math.sin(a) * 438);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = i % 6 === 0 ? '#FFE2A0' : 'rgba(242, 214, 152, 0.8)';
    ctx.font = '500 22px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(TERMS_24[i], 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Act2Suishi implements DemoActModule {
  public id = 'suishi' as const;
  public backgroundHex = '#100D09';
  public fogDensity = 0.016;
  public bloomStrength = 0.58;
  public bloomThreshold = 0.65;
  public exposure = 1.05;
  public isLightTheme = false;
  public supportsDrag = false;
  public group = new THREE.Group();

  private initialized = false;
  private skyLanterns!: THREE.InstancedMesh;
  private lanternSeeds: Array<{ x: number; y: number; z: number; speed: number; phase: number; scale: number }> = [];
  private riverLanterns!: THREE.InstancedMesh;
  private riverSeeds: Array<{ x: number; z: number; phase: number; scale: number }> = [];
  private seasonParticles!: THREE.Points;
  private seasonParticleMat!: THREE.PointsMaterial;
  private solarWheel!: THREE.Mesh;
  private moonMesh!: THREE.Mesh;
  private seasonLight!: THREE.PointLight;
  private artworkFrame!: THREE.Group;
  private dummy = new THREE.Object3D();
  private seasonOverride: number | null = null;
  private tmpColor = new THREE.Color();

  public onEnter(ctx: ActContext): void {
    if (!this.initialized) {
      this.build(ctx.maxAniso);
      this.initialized = true;
    }
    ctx.camera.fov = 48;
    ctx.camera.updateProjectionMatrix();
  }

  public onExit(): void {}

  public triggerAction(action: string, payload?: unknown): void {
    if (action === 'setSeason') {
      this.seasonOverride = typeof payload === 'number' ? payload : null;
    }
  }

  private build(maxAniso: number): void {
    const glowTex = createGlowTexture(255, 214, 138, 0.65);

    this.group.add(new THREE.HemisphereLight(0xf6d9a2, 0x140d0a, 0.55));
    this.seasonLight = new THREE.PointLight(0xf5cc7a, 3.8, 52);
    this.seasonLight.position.set(0, 6.5, -14);
    this.group.add(this.seasonLight);

    // 1. Calm Mirror-Like Night Water Plane
    const waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 90),
      new THREE.MeshStandardMaterial({
        color: 0x0b0d11,
        roughness: 0.16,
        metalness: 0.72,
        envMapIntensity: 0.85,
      }),
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(0, -3.6, -24);
    this.group.add(waterMesh);

    // Soft water reflection shimmer under moon & lanterns
    const reflectDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 34),
      new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    reflectDisc.rotation.x = -Math.PI / 2;
    reflectDisc.position.set(0, -3.56, -18);
    this.group.add(reflectDisc);

    // 2. Full Harvest Moon & 24 Solar Terms Celestial Wheel
    this.moonMesh = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 48),
      new THREE.MeshBasicMaterial({ color: 0xfff0cc }),
    );
    this.moonMesh.position.set(0, 6.4, -34);
    this.group.add(this.moonMesh);

    this.solarWheel = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshBasicMaterial({
        map: createSolarWheelTexture(),
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.solarWheel.position.set(0, 5.2, -32);
    this.group.add(this.solarWheel);

    // 3. InstancedMesh: 160 Rising Warm Kongming Sky Lanterns
    const lanternCount = 160;
    const lanternGeo = new THREE.CylinderGeometry(0.24, 0.15, 0.56, 8, 1, false);
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffc66e,
      emissive: new THREE.Color(0xff9a38),
      emissiveIntensity: 1.55,
      roughness: 0.45,
      metalness: 0.05,
    });
    this.skyLanterns = new THREE.InstancedMesh(lanternGeo, lanternMat, lanternCount);
    for (let i = 0; i < lanternCount; i++) {
      this.lanternSeeds.push({
        x: (Math.random() - 0.5) * 36,
        y: -2.8 + Math.random() * 19,
        z: -6 - Math.random() * 34,
        speed: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        scale: 0.65 + Math.random() * 0.9,
      });
    }
    this.group.add(this.skyLanterns);

    // 4. InstancedMesh: 48 Drifting River Lotus Lanterns on Water Surface
    const riverCount = 48;
    const riverGeo = new THREE.ConeGeometry(0.32, 0.24, 7);
    riverGeo.rotateX(Math.PI);
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0xffb36b,
      emissive: new THREE.Color(0xf0783e),
      emissiveIntensity: 1.35,
      roughness: 0.38,
    });
    this.riverLanterns = new THREE.InstancedMesh(riverGeo, riverMat, riverCount);
    for (let i = 0; i < riverCount; i++) {
      this.riverSeeds.push({
        x: (Math.random() - 0.5) * 28,
        z: -4 - Math.random() * 28,
        phase: Math.random() * Math.PI * 2,
        scale: 0.75 + Math.random() * 0.65,
      });
    }
    this.group.add(this.riverLanterns);

    // 5. Seasonal Ambient Particles (Fireflies / Petals / Gold Osmanthus / Snowflakes)
    const pCount = 320;
    const pos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 34;
      pos[i * 3 + 1] = -3 + Math.random() * 16;
      pos[i * 3 + 2] = -2 - Math.random() * 28;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.seasonParticleMat = new THREE.PointsMaterial({
      color: 0xffd784,
      size: 0.22,
      map: glowTex,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.seasonParticles = new THREE.Points(pGeo, this.seasonParticleMat);
    this.group.add(this.seasonParticles);

    // 6. Side Curatorial Artwork Stele (real realm_suishi image)
    const suishi = REALMS.find((r) => r.code === 'suishi')!;
    const artTex = loadArtTexture(suishi.imageUrl!, maxAniso);
    this.artworkFrame = createFramedArtworkPanel(artTex, 4.4, 6.0, 0xc99e4e);
    this.artworkFrame.position.set(6.2, 0.3, -12.5);
    this.artworkFrame.rotation.y = -0.32;
    this.group.add(this.artworkFrame);
  }

  public update(p: ActUpdateParams): DemoActStatus {
    const seasonIdx =
      this.seasonOverride !== null
        ? this.seasonOverride
        : Math.min(3, Math.floor(p.progress * 4));
    const season = SEASONS[seasonIdx];

    // Smoothly shift lighting & seasonal particle color
    this.tmpColor.setHex(season.lightHex);
    this.seasonLight.color.lerp(this.tmpColor, 0.08);
    this.tmpColor.setHex(season.particleHex);
    this.seasonParticleMat.color.lerp(this.tmpColor, 0.08);

    // Rotate 24-solar-term wheel with scroll progress & gentle drift
    this.solarWheel.rotation.z = -p.progress * Math.PI * 1.5 - p.elapsed * 0.03;

    // Update rising sky lanterns
    for (let i = 0; i < this.lanternSeeds.length; i++) {
      const s = this.lanternSeeds[i];
      const y = ((s.y + p.elapsed * s.speed * season.lanternSpeed + 3) % 19) - 2.8;
      const swayX = s.x + Math.sin(p.elapsed * 0.7 + s.phase) * 0.45;
      this.dummy.position.set(swayX, y, s.z);
      this.dummy.rotation.set(
        Math.sin(p.elapsed * 0.8 + s.phase) * 0.06,
        p.elapsed * 0.2 + s.phase,
        Math.cos(p.elapsed * 0.6 + s.phase) * 0.06,
      );
      this.dummy.scale.setScalar(s.scale);
      this.dummy.updateMatrix();
      this.skyLanterns.setMatrixAt(i, this.dummy.matrix);
    }
    this.skyLanterns.instanceMatrix.needsUpdate = true;

    // Update drifting river lanterns
    for (let i = 0; i < this.riverSeeds.length; i++) {
      const r = this.riverSeeds[i];
      const bobY = -3.48 + Math.sin(p.elapsed * 1.4 + r.phase) * 0.05;
      const driftX = r.x + Math.sin(p.elapsed * 0.22 + r.phase) * 0.8;
      this.dummy.position.set(driftX, bobY, r.z);
      this.dummy.rotation.set(0, p.elapsed * 0.3 + r.phase, 0);
      this.dummy.scale.setScalar(r.scale);
      this.dummy.updateMatrix();
      this.riverLanterns.setMatrixAt(i, this.dummy.matrix);
    }
    this.riverLanterns.instanceMatrix.needsUpdate = true;

    // Gentle snow/firefly drift
    const posAttr = this.seasonParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
    const isWinter = seasonIdx === 3;
    for (let i = 0; i < posAttr.count; i++) {
      let y = posAttr.getY(i);
      y += (isWinter ? -0.95 : 0.32) * p.delta;
      if (y > 13) y = -2.8;
      if (y < -3) y = 12.8;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;

    this.artworkFrame.position.y = 0.3 + Math.sin(p.elapsed * 0.8) * 0.14;

    // Camera gently elevates over the reflecting water toward the moon & 24-term wheel
    const camZ = THREE.MathUtils.lerp(7.5, -1.8, p.progress);
    const camY = THREE.MathUtils.lerp(-0.4, 2.2, p.progress) - p.mouseY * 0.6;
    p.camera.position.set(p.mouseX * 1.35, camY, camZ);
    p.camera.lookAt(p.mouseX * 0.35, 1.5, -20);

    return {
      eyebrow: '第 02 幕 · 岁时 SUISHI',
      title: '四时流年 · 灯火人间',
      subtitle: `${season.name} · ${season.sub}`,
      progressLabel: `四时轮转 ${String(Math.round(p.progress * 100)).padStart(2, '0')}%`,
      hint: '滑动滚轮流转春夏秋冬四季灯火 · 点击下方可直切节令氛围',
      isLightTheme: false,
      supportsDrag: false,
      extraBadge: season.name,
    };
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
