import * as THREE from 'three';
import { REALMS } from '../../data/realms';
import { createFlowingMistShaderMaterial } from '../shaders';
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
import { createSpectralStarPoints } from './Act0Starfield';

const JADE_SLIP_TEXTS = [
  '盘古开天', '女娲补天', '昆仑悬圃', '扶桑若木',
  '夸父逐日', '精卫填海', '大禹治水', '山海经纬',
  '青龙苍穹', '朱雀南明', '白虎西极', '玄武北溟',
];

function createJadeSlipTexture(label: string): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(62, 44, 88, 0.92)');
  grad.addColorStop(0.5, 'rgba(34, 24, 52, 0.96)');
  grad.addColorStop(1, 'rgba(20, 14, 34, 0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 512);

  ctx.strokeStyle = 'rgba(232, 198, 130, 0.85)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 112, 496);

  ctx.fillStyle = '#F5DFAA';
  ctx.font = '500 44px "Noto Serif SC", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < label.length; i++) {
    ctx.fillText(label[i], 64, 110 + i * 96);
  }

  // Vermilion dot seal at bottom
  ctx.strokeStyle = '#C83E2B';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(46, 448, 36, 36);
  ctx.fillStyle = '#E65A48';
  ctx.font = '600 20px "Noto Serif SC", serif';
  ctx.fillText('神', 64, 466);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createKunlunPeakLayer(
  width: number,
  height: number,
  seed: number,
  fillHex: string,
  rimHex: string,
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 512);

  ctx.beginPath();
  ctx.moveTo(0, 512);
  for (let x = 0; x <= 1024; x += 8) {
    const t = x / 1024;
    const ridge =
      Math.pow(Math.sin(t * Math.PI), 0.75) * 260 +
      Math.sin(t * Math.PI * 3.4 + seed) * 78 +
      Math.cos(t * Math.PI * 7.2 + seed * 1.7) * 32 +
      Math.sin(t * Math.PI * 15.0 + seed * 2.5) * 10;
    const y = 512 - Math.max(24, ridge * (height / 14));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(1024, 512);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, 120, 0, 512);
  grad.addColorStop(0, fillHex);
  grad.addColorStop(0.65, '#130D21');
  grad.addColorStop(1, 'rgba(10, 7, 18, 0.96)');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = rimHex;
  ctx.lineWidth = 3;
  ctx.shadowColor = rimHex;
  ctx.shadowBlur = 14;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Act1Myth implements DemoActModule {
  public id = 'myth' as const;
  public backgroundHex = '#0C0816';
  public fogDensity = 0.015;
  public bloomStrength = 0.44;
  public bloomThreshold = 0.7;
  public exposure = 1.06;
  public isLightTheme = false;
  public supportsDrag = false;
  public group = new THREE.Group();

  private initialized = false;
  private starMat!: THREE.ShaderMaterial;
  private mistMats: THREE.ShaderMaterial[] = [];
  private haloRingOuter!: THREE.Mesh;
  private haloRingInner!: THREE.Mesh;
  private slipGroup = new THREE.Group();
  private slips: Array<{ mesh: THREE.Mesh; angle: number; radius: number; baseY: number }> = [];
  private steleGroup!: THREE.Group;

  public onEnter(ctx: ActContext): void {
    if (!this.initialized) {
      this.build(ctx.maxAniso);
      this.initialized = true;
    }
    ctx.camera.fov = 48;
    ctx.camera.updateProjectionMatrix();
  }

  public onExit(): void {}

  private build(maxAniso: number): void {
    // Lighting: Amethyst zenith + warm celestial gold rim
    this.group.add(new THREE.HemisphereLight(0xa382d6, 0x160c24, 0.75));
    const key = new THREE.DirectionalLight(0xffe2ad, 2.0);
    key.position.set(8, 12, 12);
    this.group.add(key);

    const purpleGlow = new THREE.PointLight(0x8856c8, 3.5, 45);
    purpleGlow.position.set(0, 4, -14);
    this.group.add(purpleGlow);

    // 1. Starfield Canopy
    const stars = createSpectralStarPoints(1800, 38, 88);
    this.starMat = stars.material;
    this.group.add(stars.points);

    // 2. Giant Celestial Halo / Mythic Solar-Lunar Disc behind Kunlun
    const discMat = new THREE.MeshBasicMaterial({
      color: 0xf0d49c,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
    });
    const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(7.2, 64), discMat);
    moonDisc.position.set(0, 3.4, -26);
    this.group.add(moonDisc);

    const ringGoldMat = new THREE.MeshStandardMaterial({
      color: 0xe6be72,
      metalness: 0.9,
      roughness: 0.22,
      emissive: new THREE.Color(0x523b12),
      emissiveIntensity: 0.55,
    });
    this.haloRingOuter = new THREE.Mesh(
      new THREE.TorusGeometry(8.6, 0.045, 10, 128),
      ringGoldMat,
    );
    this.haloRingOuter.position.set(0, 3.4, -24.5);
    this.group.add(this.haloRingOuter);

    this.haloRingInner = new THREE.Mesh(
      new THREE.TorusGeometry(6.4, 0.032, 10, 96),
      new THREE.MeshBasicMaterial({
        color: 0xa982e8,
        transparent: true,
        opacity: 0.55,
      }),
    );
    this.haloRingInner.position.set(0, 3.4, -23.5);
    this.group.add(this.haloRingInner);

    // 3. Layered Floating Kunlun Peaks with Gilded Ridges
    const peakConfigs = [
      { z: -29, y: -3.2, w: 46, h: 15, seed: 1.1, fill: '#2B1D44', rim: 'rgba(242, 201, 125, 0.65)' },
      { z: -20, y: -4.6, w: 38, h: 12.5, seed: 3.4, fill: '#201533', rim: 'rgba(182, 140, 238, 0.55)' },
      { z: -11, y: -5.8, w: 30, h: 10, seed: 5.9, fill: '#140E21', rim: 'rgba(218, 178, 108, 0.42)' },
    ];
    peakConfigs.forEach((cfg) => {
      const tex = createKunlunPeakLayer(cfg.w, cfg.h, cfg.seed, cfg.fill, cfg.rim);
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(cfg.w, cfg.h),
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
        }),
      );
      plane.position.set(0, cfg.y, cfg.z);
      this.group.add(plane);
    });

    // 4. Flowing Amethyst-Gold Celestial Sea of Clouds
    const mistConfigs = [
      { hex: 0x6f4fa0, speed: 0.024, op: 0.36, y: -3.6, z: -16, w: 54, h: 9 },
      { hex: 0xd9b36c, speed: -0.018, op: 0.22, y: -5.2, z: -8, w: 42, h: 6.5 },
    ];
    mistConfigs.forEach((c) => {
      const m = createFlowingMistShaderMaterial(c.hex, c.speed, c.op);
      this.mistMats.push(m);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(c.w, c.h), m);
      mesh.position.set(0, c.y, c.z);
      this.group.add(mesh);
    });

    // 5. Central Suspended Mythic Exhibition Stele (real realm_myth image)
    const mythRealm = REALMS.find((r) => r.code === 'myth')!;
    const artTex = loadArtTexture(mythRealm.imageUrl!, maxAniso);
    this.steleGroup = createFramedArtworkPanel(artTex, 4.8, 6.6, 0xc8a468);
    this.steleGroup.position.set(0, 0.7, -14.5);
    this.group.add(this.steleGroup);

    // 6. 12 Orbiting 《山海经》 Jade Slips forming a Sacred Spiral Corridor
    JADE_SLIP_TEXTS.forEach((text, i) => {
      const tex = createJadeSlipTexture(text);
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 3.6),
        new THREE.MeshStandardMaterial({
          map: tex,
          emissive: new THREE.Color(0x3a2554),
          emissiveIntensity: 0.35,
          roughness: 0.42,
          metalness: 0.35,
          side: THREE.DoubleSide,
        }),
      );
      const angle = (i / JADE_SLIP_TEXTS.length) * Math.PI * 2;
      const radius = 8.4 + (i % 3) * 1.4;
      const baseY = -1.6 + Math.sin(angle * 2) * 2.1;
      mesh.position.set(Math.cos(angle) * radius, baseY, -14.5 + Math.sin(angle) * radius);
      mesh.lookAt(0, baseY, -14.5);
      this.slipGroup.add(mesh);
      this.slips.push({ mesh, angle, radius, baseY });
    });
    this.group.add(this.slipGroup);
  }

  public update(p: ActUpdateParams): DemoActStatus {
    this.starMat.uniforms.uTime.value = p.elapsed;
    this.mistMats.forEach((m) => (m.uniforms.uTime.value = p.elapsed));

    this.haloRingOuter.rotation.z = p.elapsed * 0.08;
    this.haloRingInner.rotation.z = -p.elapsed * 0.14;
    this.haloRingInner.rotation.x = Math.sin(p.elapsed * 0.3) * 0.25;

    // Gentle hover of the central mythic stele
    this.steleGroup.position.y = 0.7 + Math.sin(p.elapsed * 0.9) * 0.18;
    this.steleGroup.rotation.y = p.mouseX * 0.14;

    // Orbiting jade slips
    const spin = p.elapsed * 0.12 + p.progress * Math.PI * 1.1;
    this.slips.forEach((s, idx) => {
      const a = s.angle + spin;
      s.mesh.position.set(
        Math.cos(a) * s.radius,
        s.baseY + Math.sin(p.elapsed * 1.2 + idx) * 0.25,
        -14.5 + Math.sin(a) * s.radius,
      );
      s.mesh.lookAt(0, s.mesh.position.y, -14.5);
    });

    // Camera glides through Kunlun peaks toward the mythic sanctuary
    const camZ = THREE.MathUtils.lerp(7.5, -5.2, p.progress);
    const camX = Math.sin(p.progress * Math.PI) * 1.8 + p.mouseX * 1.3;
    const camY = THREE.MathUtils.lerp(-0.3, 1.3, p.progress) - p.mouseY * 0.75;
    p.camera.position.set(camX, camY, camZ);
    p.camera.lookAt(p.mouseX * 0.4, 0.75, -16);

    const chapter =
      p.progress < 0.35
        ? '创世与自然神话 · 盘古女娲'
        : p.progress < 0.7
          ? '上古英雄与典籍 · 《山海经》'
          : '民俗神仙 · 昆仑瑶池';

    return {
      eyebrow: '第 01 幕 · 神话 MYTH',
      title: '山海肇始 · 昆仑星海',
      subtitle: chapter,
      progressLabel: `昆仑穿峰 ${String(Math.round(p.progress * 100)).padStart(2, '0')}%`,
      hint: '滑动滚轮穿过昆仑悬峰与山海玉简环带 · 移动鼠标触发景深视差',
      isLightTheme: false,
      supportsDrag: false,
      extraBadge: '紫檀玄 × 鎏金星海',
    };
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
