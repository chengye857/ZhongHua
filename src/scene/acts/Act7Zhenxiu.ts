import * as THREE from 'three';
import { REALMS } from '../../data/realms';
import { createWoodTextures } from '../textures';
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

const CUISINES_8 = [
  '鲁菜 · 咸鲜醇厚',
  '川菜 · 百菜百味',
  '粤菜 · 清鲜本味',
  '苏菜 · 炖焖煨焐',
  '浙菜 · 清香嫩滑',
  '闽菜 · 山海汤韵',
  '湘菜 · 香辣焦麻',
  '徽菜 · 火功重油',
];

function createTeaSteamShader(phase: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uPhase: { value: phase },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uPhase;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float h = uv.y; // 0 (cup) -> 1 (dissipated top)
        float t = uTime * 0.85 + uPhase;

        // Organic rising curl of tea steam
        pos.x += sin(h * 5.2 - t) * 0.55 * h + uMouse.x * 1.35 * h * h;
        pos.z += cos(h * 4.4 - t * 0.8) * 0.45 * h + uMouse.y * 0.8 * h * h;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vec2(vUv.x * 3.2, vUv.y * 2.8 - uTime * 0.36 + uPhase);
        float n = fbm(uv);
        float n2 = fbm(uv * 1.9 + vec2(n * 0.8, -uTime * 0.18));

        float horizMask = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
        float vertMask = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
        float wisp = smoothstep(0.32, 0.78, n2) * horizMask * vertMask;

        vec3 steamCol = mix(vec3(0.92, 0.84, 0.72), vec3(0.76, 0.86, 0.82), vUv.y);
        gl_FragColor = vec4(steamCol, wisp * 0.44);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

function createFlavorDialTexture(): THREE.CanvasTexture {
  const size = 1024;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);
  [468, 360, 250].forEach((r, idx) => {
    ctx.strokeStyle = idx === 0 ? 'rgba(214, 152, 86, 0.55)' : 'rgba(214, 152, 86, 0.22)';
    ctx.lineWidth = idx === 0 ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  CUISINES_8.forEach((label, i) => {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = 'rgba(214, 152, 86, 0.25)';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 250, cy + Math.sin(a) * 250);
    ctx.lineTo(cx + Math.cos(a) * 468, cy + Math.sin(a) * 468);
    ctx.stroke();

    const midA = a + Math.PI / 8;
    ctx.save();
    ctx.translate(cx + Math.cos(midA) * 412, cy + Math.sin(midA) * 412);
    ctx.rotate(midA + Math.PI / 2);
    ctx.fillStyle = '#F2D5A5';
    ctx.font = '500 26px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.split('·')[0].trim(), 0, 0);
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Act7Zhenxiu implements DemoActModule {
  public id = 'zhenxiu' as const;
  public backgroundHex = '#110C08';
  public fogDensity = 0.014;
  public bloomStrength = 0.34;
  public bloomThreshold = 0.76;
  public exposure = 1.05;
  public isLightTheme = false;
  public supportsDrag = false;
  public group = new THREE.Group();

  private initialized = false;
  private steamMats: THREE.ShaderMaterial[] = [];
  private flavorDial!: THREE.Mesh;
  private teaAssembly = new THREE.Group();
  private artFrame!: THREE.Group;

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
    // Warm Song-Dynasty Tea-House Lighting
    this.group.add(new THREE.HemisphereLight(0xffe9c7, 0x1d130b, 0.72));
    const candleKey = new THREE.PointLight(0xffcb85, 3.6, 30);
    candleKey.position.set(4.5, 5.5, 5.5);
    this.group.add(candleKey);

    const jadeRim = new THREE.PointLight(0x7ca69c, 2.2, 28);
    jadeRim.position.set(-6, 3, -5);
    this.group.add(jadeRim);

    // 1. Dark Rosewood Lacquer Tea Tray
    const wood = createWoodTextures('#3A2315', '#1B0F09', maxAniso);
    const tray = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.1, 0.32, 48),
      new THREE.MeshStandardMaterial({
        map: wood.map,
        bumpMap: wood.bumpMap,
        bumpScale: 0.02,
        roughness: 0.42,
        metalness: 0.14,
      }),
    );
    tray.position.y = -1.65;
    this.teaAssembly.add(tray);

    // 2. Sculpted Jian-Ware Tea Bowl (建盏茶碗) via LatheGeometry
    const cupPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.72, 0.0),
      new THREE.Vector2(0.84, 0.24),
      new THREE.Vector2(1.42, 0.96),
      new THREE.Vector2(1.64, 1.56),
      new THREE.Vector2(1.56, 1.6),
      new THREE.Vector2(1.32, 0.94),
      new THREE.Vector2(0.68, 0.22),
      new THREE.Vector2(0.0, 0.18),
    ];
    const cupMat = new THREE.MeshStandardMaterial({
      color: 0x1e1815, // 兔毫建盏深釉
      roughness: 0.18,
      metalness: 0.52,
      envMapIntensity: 1.25,
    });
    const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 48), cupMat);
    cup.position.set(-0.6, -1.48, 0.4);
    this.teaAssembly.add(cup);

    // Gilded cup rim trim
    const cupRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.6, 0.025, 10, 64),
      new THREE.MeshStandardMaterial({
        color: 0xdab46c,
        metalness: 0.92,
        roughness: 0.2,
      }),
    );
    cupRim.rotation.x = Math.PI / 2;
    cupRim.position.set(-0.6, 0.1, 0.4);
    this.teaAssembly.add(cupRim);

    // Amber-jade tea liquid surface inside cup
    const teaSurface = new THREE.Mesh(
      new THREE.CircleGeometry(1.4, 40),
      new THREE.MeshStandardMaterial({
        color: 0x8f5b28,
        emissive: new THREE.Color(0x4a280b),
        emissiveIntensity: 0.42,
        roughness: 0.08,
        metalness: 0.35,
      }),
    );
    teaSurface.rotation.x = -Math.PI / 2;
    teaSurface.position.set(-0.6, -0.18, 0.4);
    this.teaAssembly.add(teaSurface);

    // Small accompanying celadon tea caddy (青瓷茶罐)
    const caddy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.56, 1.42, 32),
      new THREE.MeshStandardMaterial({
        color: 0x6f8f86,
        roughness: 0.22,
        metalness: 0.18,
      }),
    );
    caddy.position.set(1.85, -0.78, -0.8);
    const caddyLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.64, 0.28, 32),
      new THREE.MeshStandardMaterial({ color: 0x2f1d12, roughness: 0.45 }),
    );
    caddyLid.position.set(1.85, 0.06, -0.8);
    this.teaAssembly.add(caddy, caddyLid);

    // 3. Three Intersecting GLSL Volumetric Rising Tea Steam Ribbons
    [0, 1.05, 2.1].forEach((rotY, idx) => {
      const sMat = createTeaSteamShader(idx * 2.1);
      this.steamMats.push(sMat);
      const steamPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 6.4, 16, 48),
        sMat,
      );
      steamPlane.position.set(-0.6, 3.05, 0.4);
      steamPlane.rotation.y = rotY;
      this.teaAssembly.add(steamPlane);
    });

    this.teaAssembly.position.set(-1.3, -0.2, 0.6);
    this.group.add(this.teaAssembly);

    // 4. Flat Engraved 8-Cuisine Flavor Compass Dial resting beneath tray
    this.flavorDial = new THREE.Mesh(
      new THREE.PlaneGeometry(14.8, 14.8),
      new THREE.MeshBasicMaterial({
        map: createFlavorDialTexture(),
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    this.flavorDial.rotation.x = -Math.PI / 2;
    this.flavorDial.position.set(-1.3, -1.86, 0.6);
    this.group.add(this.flavorDial);

    // 5. Right-Side Banquet Curatorial Frame (real realm_zhenxiu image)
    const zhenxiu = REALMS.find((r) => r.code === 'zhenxiu')!;
    const artTex = loadArtTexture(zhenxiu.imageUrl!, maxAniso);
    this.artFrame = createFramedArtworkPanel(artTex, 4.4, 6.0, 0xc27d42);
    this.artFrame.position.set(5.4, 0.4, -3.2);
    this.artFrame.rotation.y = -0.36;
    this.group.add(this.artFrame);
  }

  public update(p: ActUpdateParams): DemoActStatus {
    this.steamMats.forEach((m) => {
      m.uniforms.uTime.value = p.elapsed;
      m.uniforms.uMouse.value.set(p.mouseX, p.mouseY);
    });

    this.flavorDial.rotation.z = p.progress * Math.PI * 2 + p.elapsed * 0.05;
    this.artFrame.position.y = 0.4 + Math.sin(p.elapsed * 0.8) * 0.12;

    const camElev = THREE.MathUtils.lerp(2.2, 4.2, p.progress) - p.mouseY * 0.55;
    const camZ = THREE.MathUtils.lerp(9.6, 7.2, p.progress);
    p.camera.position.set(p.mouseX * 0.85, camElev, camZ);
    p.camera.lookAt(0.2, 0.1, -0.5);

    const cIdx = Math.min(7, Math.floor(p.progress * 8));

    return {
      eyebrow: '第 07 幕 · 珍馐 ZHENXIU',
      title: '食韵茶烟 · 雅宴寻味',
      subtitle: `${CUISINES_8[cIdx]} · 茶酒药膳与宋式点茶`,
      progressLabel: `八系味盘 ${String(Math.round(p.progress * 100)).padStart(2, '0')}%`,
      hint: '轻拂鼠标扰动袅袅茶烟 · 滑动滚轮旋转八大菜系风味星盘',
      isLightTheme: false,
      supportsDrag: false,
      extraBadge: CUISINES_8[cIdx],
    };
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
