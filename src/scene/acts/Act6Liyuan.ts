import * as THREE from 'three';
import { REALMS } from '../../data/realms';
import { createGodRayMaterial } from '../shaders';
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

function createWaterSleeveShader(
  colorHex: string,
  edgeGoldHex: string,
  phaseOffset: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uProgress: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uEdgeColor: { value: new THREE.Color(edgeGoldHex) },
      uPhase: { value: phaseOffset },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uProgress;
      uniform float uPhase;
      varying vec2 vUv;
      varying float vTwist;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float t = uTime * 1.45 + uPhase + uProgress * 5.0;
        float u = uv.x; // 0 (wrist) -> 1 (flowing tip)

        // Flowing Kunqu water-sleeve figure-8 S-curve trajectory
        float amp = smoothstep(0.0, 0.85, u);
        pos.y += sin(u * 6.8 - t) * 1.95 * amp + cos(u * 3.2 - t * 0.7) * 0.8 * amp;
        pos.z += cos(u * 5.2 - t * 1.15) * 2.4 * amp;

        // Twist ribbon around its spine like real silk catching air
        float twist = sin(u * 4.5 - t * 0.9) * 1.1 * amp;
        float localY = pos.y - (sin(u * 6.8 - t) * 1.95 * amp + cos(u * 3.2 - t * 0.7) * 0.8 * amp);
        pos.y += localY * (cos(twist) - 1.0);
        pos.z += localY * sin(twist);

        // Pointer choreography influence
        pos.y += uMouse.y * 1.4 * amp;
        pos.x += uMouse.x * 0.9 * amp;

        vTwist = sin(u * 5.2 - t * 1.15);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uEdgeColor;
      varying vec2 vUv;
      varying float vTwist;

      void main() {
        // Translucent silk ribbon with luminous gold-embroidered borders
        float border = smoothstep(0.14, 0.0, vUv.y) + smoothstep(0.86, 1.0, vUv.y);
        float sheen = 0.55 + 0.45 * smoothstep(-0.8, 0.9, vTwist);

        vec3 col = mix(uColor * sheen, uEdgeColor * 1.35, clamp(border, 0.0, 1.0));
        float tipFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        float alpha = (0.34 + border * 0.52 + sheen * 0.25) * tipFade;

        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

export class Act6Liyuan implements DemoActModule {
  public id = 'liyuan' as const;
  public backgroundHex = '#0C0607';
  public fogDensity = 0.014;
  public bloomStrength = 0.54;
  public bloomThreshold = 0.64;
  public exposure = 1.04;
  public isLightTheme = false;
  public supportsDrag = false;
  public group = new THREE.Group();

  private initialized = false;
  private godRayMat!: THREE.ShaderMaterial;
  private sleeveMats: THREE.ShaderMaterial[] = [];
  private stageDust!: THREE.Points;
  private backdropPanel!: THREE.Group;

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
    const glowTex = createGlowTexture(245, 200, 140, 0.6);

    // 1. Theatrical High-Contrast Spotlighting
    this.group.add(new THREE.HemisphereLight(0xffd8be, 0x160708, 0.42));
    const spot = new THREE.SpotLight(0xffe6cc, 4.8, 42, Math.PI / 4.2, 0.72, 1);
    spot.position.set(0, 11, 2);
    spot.target.position.set(0, -2.5, -2);
    this.group.add(spot, spot.target);

    const vermilionBack = new THREE.PointLight(0xd93e2b, 3.6, 36);
    vermilionBack.position.set(0, 2.5, -10);
    this.group.add(vermilionBack);

    // 2. Polished Lacquer Stage Floor + Minimalist "一桌二椅" (One Table & Two Chairs)
    const stageFloor = new THREE.Mesh(
      new THREE.CircleGeometry(15, 64),
      new THREE.MeshStandardMaterial({
        color: 0x120909,
        roughness: 0.22,
        metalness: 0.48,
      }),
    );
    stageFloor.rotation.x = -Math.PI / 2;
    stageFloor.position.y = -3.1;
    this.group.add(stageFloor);

    const stageRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.025, 8, 96),
      new THREE.MeshBasicMaterial({
        color: 0xd4b278,
        transparent: true,
        opacity: 0.35,
      }),
    );
    stageRing.rotation.x = Math.PI / 2;
    stageRing.position.y = -3.06;
    this.group.add(stageRing);

    const lacquerMat = new THREE.MeshStandardMaterial({
      color: 0x42100e,
      roughness: 0.32,
      metalness: 0.22,
    });
    const goldEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xdcb972,
      roughness: 0.24,
      metalness: 0.88,
    });

    // Minimalist Opera Table (居中条案)
    const tableGroup = new THREE.Group();
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.3), lacquerMat);
    tableTop.position.set(0, -1.6, -2.8);
    tableGroup.add(tableTop);
    const tableTrim = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.04, 1.36), goldEdgeMat);
    tableTrim.position.set(0, -1.68, -2.8);
    tableGroup.add(tableTrim);
    [[-1.4, -0.5], [1.4, -0.5], [-1.4, 0.5], [1.4, 0.5]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.5, 0.11), lacquerMat);
      leg.position.set(lx, -2.35, -2.8 + lz);
      tableGroup.add(leg);
    });

    // Two Symmetrical Ming-Style Opera Chairs (左右官帽椅剪影)
    [-2.8, 2.8].forEach((cx) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.1, 1.05), lacquerMat);
      seat.position.set(cx, -2.15, -2.5);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.45, 0.09), lacquerMat);
      back.position.set(cx, -1.42, -3.0);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 0.12), goldEdgeMat);
      crest.position.set(cx, -0.68, -3.0);
      tableGroup.add(seat, back, crest);
    });
    this.group.add(tableGroup);

    // 3. GLSL Volumetric Stage Spotlight Cone (丁达尔戏台追光)
    this.godRayMat = createGodRayMaterial('#FFE3BE', 0.42);
    const spotlightCone = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 6.4, 15.5, 36, 1, true),
      this.godRayMat,
    );
    spotlightCone.position.set(0, 4.2, -1.2);
    this.group.add(spotlightCone);

    // 4. Twin Dynamic 3D Silk Water-Sleeves (翻飞水袖)
    const crimsonSleeveMat = createWaterSleeveShader('#D93A2B', '#F7D28B', 0.0);
    const ivorySleeveMat = createWaterSleeveShader('#F2E5CF', '#E88B68', 2.4);
    this.sleeveMats.push(crimsonSleeveMat, ivorySleeveMat);

    const sleeveGeo1 = new THREE.PlaneGeometry(14.5, 1.35, 84, 8);
    const sleeve1 = new THREE.Mesh(sleeveGeo1, crimsonSleeveMat);
    sleeve1.position.set(-0.6, 0.6, -0.4);
    sleeve1.rotation.z = 0.12;
    this.group.add(sleeve1);

    const sleeveGeo2 = new THREE.PlaneGeometry(13.8, 1.15, 84, 8);
    const sleeve2 = new THREE.Mesh(sleeveGeo2, ivorySleeveMat);
    sleeve2.position.set(0.5, -0.2, 0.6);
    sleeve2.rotation.z = -0.16;
    sleeve2.rotation.y = Math.PI;
    this.group.add(sleeve2);

    // 5. Backlit Opera & Shadow-Puppet Screens (real realm_liyuan image)
    const liyuan = REALMS.find((r) => r.code === 'liyuan')!;
    const artTex = loadArtTexture(liyuan.imageUrl!, maxAniso);
    this.backdropPanel = createFramedArtworkPanel(artTex, 5.2, 7.0, 0xd14a38);
    this.backdropPanel.position.set(0, 0.8, -8.8);
    this.group.add(this.backdropPanel);

    // Flanking translucent shadow-theater screens
    [-5.8, 5.8].forEach((sx, idx) => {
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(3.8, 6.4),
        new THREE.MeshBasicMaterial({
          color: idx === 0 ? 0x3b1310 : 0x2e140e,
          transparent: true,
          opacity: 0.52,
          side: THREE.DoubleSide,
        }),
      );
      screen.position.set(sx, 0.5, -7.8);
      screen.rotation.y = idx === 0 ? 0.32 : -0.32;
      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(3.84, 6.44)),
        new THREE.LineBasicMaterial({ color: 0xd4b278, transparent: true, opacity: 0.4 }),
      );
      screen.add(border);
      this.group.add(screen);
    });

    // 6. Floating Golden Theater Motes
    const dCount = 260;
    const dPos = new Float32Array(dCount * 3);
    for (let i = 0; i < dCount; i++) {
      dPos[i * 3] = (Math.random() - 0.5) * 16;
      dPos[i * 3 + 1] = -2.6 + Math.random() * 11;
      dPos[i * 3 + 2] = -7 + Math.random() * 11;
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    this.stageDust = new THREE.Points(
      dGeo,
      new THREE.PointsMaterial({
        color: 0xf6cf92,
        size: 0.16,
        map: glowTex,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.group.add(this.stageDust);
  }

  public update(p: ActUpdateParams): DemoActStatus {
    this.godRayMat.uniforms.uTime.value = p.elapsed;
    this.sleeveMats.forEach((m) => {
      m.uniforms.uTime.value = p.elapsed;
      m.uniforms.uMouse.value.set(p.mouseX, p.mouseY);
      m.uniforms.uProgress.value = p.progress;
    });
    this.stageDust.rotation.y = p.elapsed * 0.04;

    const camAngle = (p.progress - 0.5) * 0.58 + p.mouseX * 0.16;
    const dist = 10.6 - Math.sin(p.progress * Math.PI) * 1.6;
    p.camera.position.set(
      Math.sin(camAngle) * dist,
      0.55 - p.mouseY * 0.45,
      Math.cos(camAngle) * dist - 1.2,
    );
    p.camera.lookAt(0, 0.05, -2.5);

    const sub =
      p.progress < 0.34
        ? '五大剧种 · 皮黄越音铿锵'
        : p.progress < 0.68
          ? '古典与地方戏 · 昆曲水磨清音'
          : '曲艺与偶戏 · 光影悬丝剧场';

    return {
      eyebrow: '第 06 幕 · 梨园 LIYUAN',
      title: '粉墨梨园 · 虚实戏台',
      subtitle: sub,
      progressLabel: `声腔韵律 ${String(Math.round(p.progress * 100)).padStart(2, '0')}%`,
      hint: '移动鼠标牵引双色水袖翩跹 · 滑动滚轮环绕一桌二椅戏台',
      isLightTheme: false,
      supportsDrag: false,
      extraBadge: '剧场追光 × 动态 3D 水袖',
    };
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
