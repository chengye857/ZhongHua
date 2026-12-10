import * as THREE from 'three';
import { BROCADE_YUNJIN_URL, REALMS } from '../../data/realms';
import { ArtifactModelSet, buildAllArtifacts } from '../artifacts';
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

function createSilkBrocadeShader(map: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uProgress: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uProgress;
      varying vec2 vUv;
      varying float vWave;

      void main() {
        vUv = uv;
        vec3 pos = position;

        // Multi-harmonic hanging brocade drape waves
        float w1 = sin(pos.x * 0.42 + uTime * 1.15 + uProgress * 4.0) * 0.65;
        float w2 = cos(pos.y * 0.55 - uTime * 0.85 + pos.x * 0.22) * 0.35;
        float w3 = sin((pos.x + pos.y) * 0.9 - uTime * 1.6) * 0.14;

        // Interactive pointer silk ripple
        vec2 mPos = uMouse * vec2(11.0, 6.5);
        float d = length(pos.xy - mPos);
        float ripple = sin(d * 1.8 - uTime * 4.5) * exp(-d * 0.24) * 0.85;

        // Pin top edge subtly so it hangs like a regal imperial curtain
        float drapeWeight = smoothstep(7.2, -4.5, pos.y) * 0.85 + 0.15;
        float disp = (w1 + w2 + w3 + ripple) * drapeWeight;
        pos.z += disp;

        vWave = disp;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      varying vec2 vUv;
      varying float vWave;

      void main() {
        vec4 tex = texture2D(uMap, vUv);

        // Anisotropic silk sheen & gold-thread specular catch on wave crests
        float crest = smoothstep(-0.35, 0.95, vWave);
        vec3 crimsonTint = vec3(0.55, 0.14, 0.22);
        vec3 goldSheen = vec3(0.96, 0.82, 0.48);

        vec3 col = mix(tex.rgb * 0.56, tex.rgb * 1.15, crest);
        col += crimsonTint * (1.0 - crest) * 0.18;

        // Shimmering brocade gold thread highlights
        float goldMask = smoothstep(0.45, 0.88, tex.r * 0.5 + tex.g * 0.4 - tex.b * 0.3);
        col += goldSheen * goldMask * pow(crest, 2.2) * 0.52;

        // Soft edge vignette into darkroom crimson void
        float edgeX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float edgeY = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        float alpha = edgeX * edgeY * 0.92;

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
  });
}

export class Act5Huafu implements DemoActModule {
  public id = 'huafu' as const;
  public backgroundHex = '#11070A';
  public fogDensity = 0.012;
  public bloomStrength = 0.42;
  public bloomThreshold = 0.72;
  public exposure = 1.06;
  public isLightTheme = false;
  public supportsDrag = true;
  public group = new THREE.Group();

  private initialized = false;
  private silkMat!: THREE.ShaderMaterial;
  private crown!: ArtifactModelSet;
  private crownPivot = new THREE.Group();
  private robeFrame!: THREE.Group;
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
    this.group.add(new THREE.HemisphereLight(0xffe7d4, 0x260c14, 0.78));
    const key = new THREE.DirectionalLight(0xffe6ba, 2.35);
    key.position.set(6, 10, 10);
    this.group.add(key);

    const crimsonRim = new THREE.PointLight(0xc2445c, 3.2, 34);
    crimsonRim.position.set(-8, 3, -5);
    this.group.add(crimsonRim);

    const jadeRim = new THREE.PointLight(0x3baea8, 2.1, 28);
    jadeRim.position.set(7, -3, 4);
    this.group.add(jadeRim);

    // 1. Monumental Flowing Gold-Brocade Silk Backdrop (GLSL vertex wave shader)
    const brocadeTex = loadArtTexture(BROCADE_YUNJIN_URL, maxAniso);
    this.silkMat = createSilkBrocadeShader(brocadeTex);
    const silkMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(25, 14.5, 96, 64),
      this.silkMat,
    );
    silkMesh.position.set(-1.5, 0.4, -7.8);
    this.group.add(silkMesh);

    // 2. Centerpiece: 3D Gilded Kingfisher Phoenix Crown (鎏金点翠凤冠)
    const allArtifacts = buildAllArtifacts(maxAniso);
    this.crown = allArtifacts[2];
    disposeObject3D(allArtifacts[0].group);
    disposeObject3D(allArtifacts[1].group);

    this.crownPivot.position.set(-1.4, 0.1, 0.5);
    this.crownPivot.scale.setScalar(1.08);
    this.crownPivot.add(this.crown.group);
    this.group.add(this.crownPivot);

    // 3. Right-Side Museum Darkroom Imperial Robe Frame (real realm_huafu image)
    const huafu = REALMS.find((r) => r.code === 'huafu')!;
    const robeTex = loadArtTexture(huafu.imageUrl!, maxAniso);
    this.robeFrame = createFramedArtworkPanel(robeTex, 4.2, 5.8, 0xd8b46d);
    this.robeFrame.position.set(5.6, 0.25, -2.6);
    this.robeFrame.rotation.y = -0.34;
    this.group.add(this.robeFrame);
  }

  public update(p: ActUpdateParams): DemoActStatus {
    const damp = 1 - Math.exp(-7 * p.delta);
    this.silkMat.uniforms.uTime.value = p.elapsed;
    this.silkMat.uniforms.uMouse.value.set(p.mouseX, p.mouseY);
    this.silkMat.uniforms.uProgress.value = p.progress;

    const targetE = this.manualExplode !== null ? this.manualExplode : p.progress;
    this.smoothExplode += (targetE - this.smoothExplode) * damp;

    this.crownPivot.rotation.y = 0.25 + p.dragYaw + p.elapsed * 0.22;
    this.crownPivot.rotation.x = THREE.MathUtils.clamp(0.14 + p.dragPitch, -0.9, 0.9);
    this.crownPivot.position.y = 0.1 + Math.sin(p.elapsed * 1.1) * 0.12;

    this.robeFrame.position.y = 0.25 + Math.cos(p.elapsed * 0.85) * 0.12;

    p.camera.position.set(p.mouseX * 0.55, 0.35 - p.mouseY * 0.35, 9.8);
    p.camera.lookAt(0.4, 0.15, -1);

    const rawCallouts: ActProjectedCallout[] = [];
    for (const piece of this.crown.pieces) {
      this._v.copy(piece.basePos).addScaledVector(piece.explodeOffset, this.smoothExplode);
      piece.mesh.position.copy(this._v);

      if (piece.annotation && this.smoothExplode > 0.24) {
        piece.mesh.getWorldPosition(this._vProj);
        this._vProj.project(p.camera);
        const sx = (this._vProj.x * 0.5 + 0.5) * p.viewportW;
        const sy = (-this._vProj.y * 0.5 + 0.5) * p.viewportH;
        const op = THREE.MathUtils.clamp((this.smoothExplode - 0.24) * 2.5, 0, 1);
        rawCallouts.push({
          id: `huafu-${piece.annotation.code}`,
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

    const era =
      p.progress < 0.25
        ? '周汉深衣 · 曲裾交领'
        : p.progress < 0.5
          ? '盛唐襦裙 · 披帛流光'
          : p.progress < 0.75
            ? '大宋褙子 · 清雅百迭'
            : '大明织金 · 点翠凤冠';

    return {
      eyebrow: '第 05 幕 · 华服 HUAFU',
      title: '经纬华章 · 云锦霓裳',
      subtitle: era,
      progressLabel: `冠服细赏 ${String(Math.round(this.smoothExplode * 100)).padStart(2, '0')}%`,
      hint: '划动鼠标激起云锦丝绸波纹 · 360° 拖拽端详点翠凤冠 · 滚轮拆解冠饰',
      isLightTheme: false,
      supportsDrag: true,
      extraBadge: '织金云锦 Shader × 3D 点翠凤冠',
      callouts,
    };
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
