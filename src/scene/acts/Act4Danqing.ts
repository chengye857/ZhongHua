import * as THREE from 'three';
import {
  DANQING_ARTWORK_URL,
  SHANSHUI_PANORAMA_URL,
} from '../../data/realms';
import {
  createFlowingMistShaderMaterial,
  createScrollLayerMaterial,
} from '../shaders';
import {
  createForegroundPineTexture,
  createScrollTableauTexture,
} from '../textures';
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

interface DanqingStop {
  tag: string;
  title: string;
  desc: string;
  worldX: number;
  worldY: number;
  accent: string;
}

const DANQING_STOPS: DanqingStop[] = [
  {
    tag: '丹青 · 卷首 · 石窟与壁画',
    title: '敦煌岩彩 · 丝路飞天',
    desc: '青金石、孔雀石与朱砂铺陈大漠石窟，矿物颜料历经千年仍折射庄严慈悲。',
    worldX: -19,
    worldY: 0.9,
    accent: '#2F5C6E',
  },
  {
    tag: '丹青 · 卷中 · 国画与书法',
    title: '千里青绿 · 散点游观',
    desc: '“外师造化，中得心源”，青绿重彩与留白水墨交融，步移景异于绢素长卷。',
    worldX: 0,
    worldY: 0.4,
    accent: '#2E5A58',
  },
  {
    tag: '丹青 · 卷尾 · 传统雕塑',
    title: '东方微笑 · 衣纹流韵',
    desc: '云冈石刻雄浑、麦积山彩塑温润，以流动线条与神情气韵写照千年风骨。',
    worldX: 19,
    worldY: 1.0,
    accent: '#9E4B3A',
  },
];

export class Act4Danqing implements DemoActModule {
  public id = 'danqing' as const;
  public backgroundHex = '#EAE2D0';
  public fogDensity = 0.0055;
  public bloomStrength = 0.0;
  public bloomThreshold = 0.95;
  public exposure = 1.04;
  public isLightTheme = true;
  public supportsDrag = false;
  public group = new THREE.Group();

  private initialized = false;
  private scrollShaderMats: THREE.ShaderMaterial[] = [];
  private mistMats: THREE.ShaderMaterial[] = [];
  private tableaus: Array<{ obj: THREE.Object3D; baseY: number }> = [];
  private qiyunRings: THREE.Mesh[] = [];

  public onEnter(ctx: ActContext): void {
    if (!this.initialized) {
      this.build(ctx.maxAniso);
      this.initialized = true;
    }
    ctx.camera.fov = 46;
    ctx.camera.updateProjectionMatrix();
  }

  public onExit(): void {}

  private build(maxAniso: number): void {
    this.group.add(new THREE.HemisphereLight(0xfff9ee, 0xd4c7ad, 1.15));

    // 1. Far Panoramic Song Blue-Green Shanshui Scroll (z = -30)
    const panoTex = loadArtTexture(SHANSHUI_PANORAMA_URL, maxAniso, {
      repeatX: 2.2,
      mirror: true,
    });
    const panoMat = createScrollLayerMaterial(panoTex, 1.0);
    this.scrollShaderMats.push(panoMat);
    const farBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(116, 36), panoMat);
    farBackdrop.position.set(0, 0.5, -30);
    this.group.add(farBackdrop);

    // 2. Midground 3 Curated Danqing Stops (Real Danqing centerpiece + 2 Silk Tableaus)
    const danqingArtTex = loadArtTexture(DANQING_ARTWORK_URL, maxAniso);

    DANQING_STOPS.forEach((stop, idx) => {
      let obj: THREE.Object3D;
      if (idx === 1) {
        obj = createFramedArtworkPanel(danqingArtTex, 6.2, 8.2, 0x2e5a58);
        obj.position.set(stop.worldX, stop.worldY, -11.8);
      } else {
        const tbTex = createScrollTableauTexture(
          idx === 0 ? 0 : 3,
          stop.title.split('·')[0].trim(),
          stop.tag,
          stop.accent,
          maxAniso,
        );
        const tbMat = createScrollLayerMaterial(tbTex, 0.94);
        this.scrollShaderMats.push(tbMat);
        obj = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 8.4), tbMat);
        obj.position.set(stop.worldX, stop.worldY, -12.6);
      }
      this.group.add(obj);
      this.tableaus.push({ obj, baseY: stop.worldY });

      // Pulsing Vermilion Qiyun Seal Node (气韵印点)
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.4, 0.5, 32),
        new THREE.MeshBasicMaterial({
          color: 0xb5312a,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
        }),
      );
      ring.position.set(stop.worldX + 3.85, stop.worldY - 2.6, -9.8);
      const core = new THREE.Mesh(
        new THREE.CircleGeometry(0.18, 24),
        new THREE.MeshBasicMaterial({ color: 0xb5312a }),
      );
      core.position.set(stop.worldX + 3.85, stop.worldY - 2.6, -9.76);
      this.group.add(ring, core);
      this.qiyunRings.push(ring);
    });

    // 3. GLSL Flowing Cloud Sea & Mineral River Shimmer
    const cloudFar = createFlowingMistShaderMaterial(0xf5efe2, 0.022, 0.58);
    this.mistMats.push(cloudFar);
    const cloudFarMesh = new THREE.Mesh(new THREE.PlaneGeometry(114, 12), cloudFar);
    cloudFarMesh.position.set(0, -1.8, -16.5);
    this.group.add(cloudFarMesh);

    const riverMat = createFlowingMistShaderMaterial(0x5b918d, -0.03, 0.36);
    this.mistMats.push(riverMat);
    const riverMesh = new THREE.Mesh(new THREE.PlaneGeometry(116, 7.2), riverMat);
    riverMesh.position.set(0, -8.0, -13.2);
    this.group.add(riverMesh);

    const cloudNear = createFlowingMistShaderMaterial(0xeee6d5, 0.036, 0.44);
    this.mistMats.push(cloudNear);
    const cloudNearMesh = new THREE.Mesh(new THREE.PlaneGeometry(110, 6.8), cloudNear);
    cloudNearMesh.position.set(0, 4.9, -8.6);
    this.group.add(cloudNearMesh);

    // 4. Foreground Ink Pine & Scholar Rock Parallax Silhouettes
    const pineTex = createForegroundPineTexture(maxAniso);
    const pineMat = createScrollLayerMaterial(pineTex, 0.74);
    this.scrollShaderMats.push(pineMat);
    [-25, 0, 25].forEach((xPos) => {
      const fg = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.2), pineMat);
      fg.position.set(xPos, -6.1, -4.5);
      this.group.add(fg);
    });
  }

  public update(p: ActUpdateParams): DemoActStatus {
    this.mistMats.forEach((m) => (m.uniforms.uTime.value = p.elapsed));
    this.scrollShaderMats.forEach((m) => (m.uniforms.uTime.value = p.elapsed));

    this.tableaus.forEach((tb, idx) => {
      tb.obj.position.y = tb.baseY + Math.sin(p.elapsed * 0.8 + idx * 1.4) * 0.16;
    });
    this.qiyunRings.forEach((ring, idx) => {
      ring.scale.setScalar(1 + Math.sin(p.elapsed * 2.2 + idx * 1.3) * 0.15);
    });

    // Horizontal pan left-to-right across the blue-green Shanshui scroll
    const scrollX = THREE.MathUtils.lerp(-24, 24, p.progress);
    p.camera.position.set(scrollX + p.mouseX * 1.35, -p.mouseY * 0.65, 8.6);
    p.camera.lookAt(scrollX + p.mouseX * 0.35, 0.1, -14);

    const stopIdx = p.progress < 0.34 ? 0 : p.progress < 0.68 ? 1 : 2;
    const stop = DANQING_STOPS[stopIdx];

    return {
      eyebrow: '第 04 幕 · 丹青 DANQING（专属长卷）',
      title: '咫尺千里 · 青绿长卷',
      subtitle: `${stop.title} — ${stop.desc}`,
      progressLabel: `长卷游观 ${String(Math.round(p.progress * 100)).padStart(2, '0')}%`,
      hint: '滑动滚轮如展开古画般横向游览 · 体验散点透视多层 3D 视差',
      isLightTheme: true,
      supportsDrag: false,
      extraBadge: stop.tag,
    };
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
