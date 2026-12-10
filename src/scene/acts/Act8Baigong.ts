import * as THREE from 'three';
import { REALMS } from '../../data/realms';
import { ArtifactModelSet, buildAllArtifacts } from '../artifacts';
import { createGlowTexture } from '../textures';
import {
  ActContext,
  ActProjectedCallout,
  ActUpdateParams,
  DemoActModule,
  DemoActStatus,
} from './types';
import {
  createFramedArtworkPanel,
  disposeObject3D,
  loadArtTexture,
  spreadCalloutsVertically,
} from './actHelpers';

function createKilnRingShader(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHeat: { value: 0 }, // 0 = 800C red-amber -> 0.55 = 1280C white-gold -> 1.0 = Sky-Blue Celadon
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeat;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float angle = atan(p.y, p.x);

        float ring1 = exp(-pow((r - 0.84) * 18.0, 2.0));
        float ring2 = exp(-pow((r - 0.58) * 22.0, 2.0)) * 0.65;
        float flicker = 0.78 + 0.22 * sin(angle * 8.0 + uTime * 2.6) * cos(angle * 5.0 - uTime * 1.8);

        vec3 colEmber   = vec3(0.92, 0.28, 0.14); // 800°C 素烧炭红
        vec3 colKilnGold= vec3(0.98, 0.74, 0.32); // 1280°C 窑火鎏金
        vec3 colCeladon = vec3(0.49, 0.72, 0.68); // 雨过天青

        vec3 col = uHeat < 0.5
          ? mix(colEmber, colKilnGold, uHeat * 2.0)
          : mix(colKilnGold, colCeladon, (uHeat - 0.5) * 2.0);

        float alpha = (ring1 + ring2) * flicker * 0.88;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col * 1.25, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

export class Act8Baigong implements DemoActModule {
  public id = 'baigong' as const;
  public backgroundHex = '#090D0E';
  public fogDensity = 0.012;
  public bloomStrength = 0.44;
  public bloomThreshold = 0.72;
  public exposure = 1.06;
  public isLightTheme = false;
  public supportsDrag = true;
  public group = new THREE.Group();

  private initialized = false;
  private celadonVase!: ArtifactModelSet;
  private vasePivot = new THREE.Group();
  private kilnRingMat!: THREE.ShaderMaterial;
  private kilnLight!: THREE.PointLight;
  private embers!: THREE.Points;
  private emberMat!: THREE.PointsMaterial;
  private artFrame!: THREE.Group;
  private manualExplode: number | null = null;
  private smoothExplode = 0;
  private _v = new THREE.Vector3();
  private _vProj = new THREE.Vector3();
  private _c1 = new THREE.Color('#E84D28');
  private _c2 = new THREE.Color('#F2BA5A');
  private _c3 = new THREE.Color('#7AB8AE');
  private _tmp = new THREE.Color();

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
    const glowTex = createGlowTexture(255, 224, 175, 0.65);

    this.group.add(new THREE.HemisphereLight(0xeef5f4, 0x16191a, 0.72));
    const topKey = new THREE.DirectionalLight(0xf6f0e4, 2.0);
    topKey.position.set(6, 10, 9);
    this.group.add(topKey);

    // Dynamic Kiln-Temperature Side Light (shifts 800C Ember -> 1280C Gold -> Sky-Blue Celadon)
    this.kilnLight = new THREE.PointLight(0xe84d28, 4.2, 34);
    this.kilnLight.position.set(-5.5, -1.5, 4.5);
    this.group.add(this.kilnLight);

    const celadonBack = new THREE.PointLight(0x7ca8a0, 2.6, 30);
    celadonBack.position.set(5, 4, -6);
    this.group.add(celadonBack);

    // 1. Centerpiece: Ru-Ware Sky-Blue Celadon Long-Neck Vase (汝窑天青长颈瓶)
    const allArtifacts = buildAllArtifacts(maxAniso);
    this.celadonVase = allArtifacts[1];
    disposeObject3D(allArtifacts[0].group);
    disposeObject3D(allArtifacts[2].group);

    this.vasePivot.position.set(-1.1, 0.05, 0.3);
    this.vasePivot.add(this.celadonVase.group);
    this.group.add(this.vasePivot);

    // 2. GLSL Kiln Transformation Thermal Ring beneath the Vase
    this.kilnRingMat = createKilnRingShader();
    const kilnDisk = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), this.kilnRingMat);
    kilnDisk.rotation.x = -Math.PI / 2;
    kilnDisk.position.set(-1.1, -3.25, 0.3);
    this.group.add(kilnDisk);

    // 3. Rising Kiln Sparks -> Cool Jade Dust
    const eCount = 180;
    const ePos = new Float32Array(eCount * 3);
    for (let i = 0; i < eCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.4 + Math.random() * 4.2;
      ePos[i * 3] = -1.1 + Math.cos(a) * r;
      ePos[i * 3 + 1] = -3.2 + Math.random() * 8.5;
      ePos[i * 3 + 2] = 0.3 + Math.sin(a) * r;
    }
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    this.emberMat = new THREE.PointsMaterial({
      color: 0xe84d28,
      size: 0.18,
      map: glowTex,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.embers = new THREE.Points(eGeo, this.emberMat);
    this.group.add(this.embers);

    // 4. Right-Side Craftsmanship Stele (real realm_baigong image)
    const baigong = REALMS.find((r) => r.code === 'baigong')!;
    const artTex = loadArtTexture(baigong.imageUrl!, maxAniso);
    this.artFrame = createFramedArtworkPanel(artTex, 4.3, 5.9, 0x7c948a);
    this.artFrame.position.set(5.4, 0.2, -3.0);
    this.artFrame.rotation.y = -0.34;
    this.group.add(this.artFrame);
  }

  public update(p: ActUpdateParams): DemoActStatus {
    const damp = 1 - Math.exp(-7 * p.delta);
    this.kilnRingMat.uniforms.uTime.value = p.elapsed;
    this.kilnRingMat.uniforms.uHeat.value = p.progress;

    // Shift kiln side light & ember particles through the firing cycle
    if (p.progress < 0.5) {
      this._tmp.lerpColors(this._c1, this._c2, p.progress * 2);
    } else {
      this._tmp.lerpColors(this._c2, this._c3, (p.progress - 0.5) * 2);
    }
    this.kilnLight.color.copy(this._tmp);
    this.emberMat.color.copy(this._tmp);

    // Rising kiln sparks
    const posAttr = this.embers.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      let y = posAttr.getY(i) + (0.65 - p.progress * 0.35) * p.delta;
      if (y > 5.3) y = -3.2;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;

    const targetE = this.manualExplode !== null ? this.manualExplode : p.progress;
    this.smoothExplode += (targetE - this.smoothExplode) * damp;

    this.vasePivot.rotation.y = 0.3 + p.dragYaw + p.elapsed * 0.2;
    this.vasePivot.rotation.x = THREE.MathUtils.clamp(0.12 + p.dragPitch, -0.9, 0.9);
    this.vasePivot.position.y = 0.05 + Math.sin(p.elapsed * 1.0) * 0.1;

    this.artFrame.position.y = 0.2 + Math.cos(p.elapsed * 0.85) * 0.12;

    p.camera.position.set(p.mouseX * 0.45, 0.4 - p.mouseY * 0.3, 10.2);
    p.camera.lookAt(0.3, 0.0, -0.5);

    const rawCallouts: ActProjectedCallout[] = [];
    for (const piece of this.celadonVase.pieces) {
      this._v.copy(piece.basePos).addScaledVector(piece.explodeOffset, this.smoothExplode);
      piece.mesh.position.copy(this._v);

      if (piece.annotation && this.smoothExplode > 0.24) {
        piece.mesh.getWorldPosition(this._vProj);
        this._vProj.project(p.camera);
        const sx = (this._vProj.x * 0.5 + 0.5) * p.viewportW;
        const sy = (-this._vProj.y * 0.5 + 0.5) * p.viewportH;
        const op = THREE.MathUtils.clamp((this.smoothExplode - 0.24) * 2.5, 0, 1);
        rawCallouts.push({
          id: `baigong-${piece.annotation.code}`,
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

    const kilnStage =
      p.progress < 0.33
        ? '800℃ · 素烧炭火初起'
        : p.progress < 0.68
          ? '1280℃ · 窑火鎏金釉化'
          : '雨过天青 · 冰裂开片定型';

    return {
      eyebrow: '第 08 幕 · 百工 BAIGONG',
      title: '窑火琢玉 · 格物百工',
      subtitle: `${kilnStage} · 汝窑天青长颈瓶`,
      progressLabel: `窑变进程 ${String(Math.round(p.progress * 100)).padStart(2, '0')}%`,
      hint: '滑动滚轮体验 800℃→1280℃→雨过天青窑变并拆解瓷胎 · 360° 拖拽端详',
      isLightTheme: false,
      supportsDrag: true,
      extraBadge: kilnStage,
      callouts,
    };
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
