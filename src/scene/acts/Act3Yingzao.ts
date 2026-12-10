import * as THREE from 'three';
import { GARDEN_JIANGNAN_URL } from '../../data/realms';
import { ArtifactModelSet, buildAllArtifacts } from '../artifacts';
import { createWoodTextures } from '../textures';
import {
  ActContext,
  ActProjectedCallout,
  ActUpdateParams,
  DemoActModule,
  DemoActStatus,
} from './types';
import {
  disposeObject3D,
  loadArtTexture,
  spreadCalloutsVertically,
} from './actHelpers';

export class Act3Yingzao implements DemoActModule {
  public id = 'yingzao' as const;
  public backgroundHex = '#0C0E10';
  public fogDensity = 0.012;
  public bloomStrength = 0.32;
  public bloomThreshold = 0.78;
  public exposure = 1.08;
  public isLightTheme = false;
  public supportsDrag = true;
  public group = new THREE.Group();

  private initialized = false;
  private dougong!: ArtifactModelSet;
  private artifactPivot = new THREE.Group();
  private ringOuter!: THREE.Mesh;
  private ringInner!: THREE.Mesh;
  private moonGateGroup = new THREE.Group();
  private gardenBackdrop!: THREE.Mesh;
  private manualExplode: number | null = null;
  private smoothExplode = 0;
  private _v = new THREE.Vector3();
  private _vProj = new THREE.Vector3();

  public onEnter(ctx: ActContext): void {
    if (!this.initialized) {
      this.build(ctx.maxAniso);
      this.initialized = true;
    }
    ctx.camera.fov = 46;
    ctx.camera.updateProjectionMatrix();
  }

  public onExit(): void {}

  public triggerAction(action: string): void {
    if (action === 'toggleExplode') {
      if (this.manualExplode === null) {
        this.manualExplode = this.smoothExplode > 0.5 ? 0 : 1;
      } else {
        this.manualExplode = this.manualExplode > 0.5 ? 0 : 1;
      }
    }
  }

  private build(maxAniso: number): void {
    // 1. Architectural Museum Lighting
    this.group.add(new THREE.HemisphereLight(0xf6eedf, 0x1b2024, 0.72));
    const key = new THREE.DirectionalLight(0xffebd0, 2.2);
    key.position.set(7, 11, 10);
    this.group.add(key);

    const coolRim = new THREE.PointLight(0x88aab5, 3.0, 36);
    coolRim.position.set(-9, 5, -7);
    this.group.add(coolRim);

    const warmUnder = new THREE.PointLight(0xdca864, 1.8, 26);
    warmUnder.position.set(4, -5, 5);
    this.group.add(warmUnder);

    // 2. Reuse High-Detail 10-Piece Song Timber Dougong
    const allArtifacts = buildAllArtifacts(maxAniso);
    this.dougong = allArtifacts[0];
    // Dispose unused artifacts 1 & 2 cleanly
    disposeObject3D(allArtifacts[1].group);
    disposeObject3D(allArtifacts[2].group);

    this.artifactPivot.add(this.dougong.group);
    this.group.add(this.artifactPivot);

    // 3. Architectural Plan Pedestal Rings
    this.ringOuter = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.016, 8, 128),
      new THREE.MeshBasicMaterial({
        color: 0xd4b278,
        transparent: true,
        opacity: 0.36,
      }),
    );
    this.ringOuter.rotation.x = Math.PI / 2;
    this.ringOuter.position.y = -3.2;
    this.group.add(this.ringOuter);

    this.ringInner = new THREE.Mesh(
      new THREE.TorusGeometry(2.8, 0.012, 8, 8),
      new THREE.MeshBasicMaterial({
        color: 0x8ea2ad,
        transparent: true,
        opacity: 0.32,
      }),
    );
    this.ringInner.rotation.x = Math.PI / 2;
    this.ringInner.position.y = -3.2;
    this.group.add(this.ringInner);

    // 4. Background Chinese Octagonal Framed Garden View (框景借景 · 江南园林)
    const gardenTex = loadArtTexture(GARDEN_JIANGNAN_URL, maxAniso);
    this.gardenBackdrop = new THREE.Mesh(
      new THREE.CircleGeometry(6.2, 8),
      new THREE.MeshStandardMaterial({
        map: gardenTex,
        roughness: 0.78,
        metalness: 0.05,
        emissive: new THREE.Color(0x283536),
        emissiveIntensity: 0.25,
      }),
    );
    this.gardenBackdrop.rotation.z = Math.PI / 8;
    this.gardenBackdrop.position.set(0, 0.4, -12.8);
    this.moonGateGroup.add(this.gardenBackdrop);

    const woodTex = createWoodTextures('#332016', '#170E09', maxAniso);
    const frameWoodMat = new THREE.MeshStandardMaterial({
      map: woodTex.map,
      bumpMap: woodTex.bumpMap,
      bumpScale: 0.02,
      roughness: 0.55,
      metalness: 0.14,
    });
    const giltMat = new THREE.MeshStandardMaterial({
      color: 0xd8b46d,
      roughness: 0.24,
      metalness: 0.9,
    });

    const octRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.35, 0.34, 8, 8),
      frameWoodMat,
    );
    octRing.rotation.z = Math.PI / 8;
    octRing.position.set(0, 0.4, -12.4);
    this.moonGateGroup.add(octRing);

    const octGoldRim = new THREE.Mesh(
      new THREE.TorusGeometry(6.05, 0.045, 8, 8),
      giltMat,
    );
    octGoldRim.rotation.z = Math.PI / 8;
    octGoldRim.position.set(0, 0.4, -12.1);
    this.moonGateGroup.add(octGoldRim);

    this.group.add(this.moonGateGroup);
  }

  public update(p: ActUpdateParams): DemoActStatus {
    const damp = 1 - Math.exp(-7 * p.delta);

    // Phase 0..0.72: Explode Dougong; 0.72..1.0: Ascend & frame garden moon gate
    const scrollExplode = THREE.MathUtils.clamp(p.progress / 0.68, 0, 1);
    const ascend = THREE.MathUtils.clamp((p.progress - 0.74) / 0.26, 0, 1);
    const targetE = this.manualExplode !== null ? this.manualExplode : scrollExplode;
    this.smoothExplode += (targetE - this.smoothExplode) * damp;

    this.artifactPivot.rotation.y = 0.45 + p.dragYaw + p.elapsed * 0.14;
    this.artifactPivot.rotation.x = THREE.MathUtils.clamp(0.16 + p.dragPitch, -0.95, 0.95);
    this.artifactPivot.position.y = Math.sin(p.elapsed * 1.0) * 0.1 + ascend * 2.8;
    this.artifactPivot.scale.setScalar(1 + ascend * 0.55);

    this.ringOuter.rotation.z = p.elapsed * 0.12;
    this.ringInner.rotation.z = -p.elapsed * 0.18;

    const camZ = THREE.MathUtils.lerp(10.2, 6.2, ascend);
    p.camera.position.set(p.mouseX * 0.45, 0.45 - p.mouseY * 0.3, camZ);
    p.camera.lookAt(0, 0.2 + ascend * 0.5, -2);

    const totalSpread = this.smoothExplode + ascend * 1.1;
    const rawCallouts: ActProjectedCallout[] = [];
    for (const piece of this.dougong.pieces) {
      this._v.copy(piece.basePos).addScaledVector(piece.explodeOffset, totalSpread);
      piece.mesh.position.copy(this._v);

      if (piece.annotation && this.smoothExplode > 0.22 && ascend < 0.2) {
        piece.mesh.getWorldPosition(this._vProj);
        this._vProj.project(p.camera);
        const sx = (this._vProj.x * 0.5 + 0.5) * p.viewportW;
        const sy = (-this._vProj.y * 0.5 + 0.5) * p.viewportH;
        const op = THREE.MathUtils.clamp((this.smoothExplode - 0.22) * 2.5, 0, 1);
        rawCallouts.push({
          id: `yingzao-${piece.annotation.code}`,
          code: piece.annotation.code,
          label: piece.annotation.label,
          detail: piece.annotation.detail,
          x: Math.max(40, Math.min(p.viewportW - 240, sx)),
          y: sy,
          opacity: op,
        });
      }
    }

    const callouts = spreadCalloutsVertically(rawCallouts, 58, 100, p.viewportH - 140);

    return {
      eyebrow: '第 03 幕 · 营造 YINGZAO',
      title: '天工木构 · 斗拱起楼',
      subtitle: '宋《营造法式》五铺作双抄斗拱 · 八角漏窗借景江南',
      progressLabel: `榫卯拆解 ${String(Math.round(this.smoothExplode * 100)).padStart(2, '0')}%`,
      hint: '360° 拖拽端详榫卯咬合 · 滑动滚轮逐层拆解并步入园林漏窗',
      isLightTheme: false,
      supportsDrag: true,
      extraBadge: '宫殿礼制 · 古典园林 · 特色民居',
      callouts,
    };
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
