import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  REALMS,
  SCROLL_CHAPTERS,
  SHANSHUI_PANORAMA_URL,
  RealmItem,
} from '../data/realms';
import {
  createBlueBrickFloorTextures,
  createForegroundPineTexture,
  createGlowTexture,
  createLatticeDoorTexture,
  createRealmArtworkTexture,
  createScrollTableauTexture,
  createWoodTextures,
} from './textures';
import {
  createArmillaryParticleMaterial,
  createFlowingMistShaderMaterial,
  createGodRayMaterial,
  createInkTransitionMaterial,
  createScrollLayerMaterial,
} from './shaders';
import { ArtifactModelSet, buildAllArtifacts } from './artifacts';

gsap.registerPlugin(ScrollTrigger);

export interface ProjectedAnnotation {
  id: string;
  code: string;
  label: string;
  detail: string;
  x: number;
  y: number;
  opacity: number;
}

export interface EngineStateSnapshot {
  act: 1 | 2 | 3 | 4 | 5;
  progress: number;
  act1Progress: number; // 0..1 within Act 1 dive
  closestRealmIdx: number;
  scrollChapterIdx: number;
  scrollRulerPct: number; // 0..1 within Act 3
  explodePct: number; // 0..1
  ascendFactor: number; // 0..1
  darkIrisOpacity: number;
  hallFlashOpacity: number;
  gateIdx: number;
  hudDepthLabel: string;
  isSilkTheme: boolean;
  isDragging: boolean;
  isDragMode: boolean;
  hoveredMonolithRealm: RealmItem | null;
}

export interface HuaxiaEngineCallbacks {
  onStateChange: (snapshot: EngineStateSnapshot) => void;
  onAnnotationsUpdate: (nodes: ProjectedAnnotation[]) => void;
  onRealmClick: (realm: RealmItem, subCategory?: string, originAct?: 2 | 5) => void;
  onActChange: (act: 1 | 2 | 3 | 4 | 5) => void;
  onGateChange: (gateIdx: number) => void;
  onReady: () => void;
  onContextStatusChange?: (lost: boolean) => void;
}

const ACT3_Y = -500;
const ACT4_Y = -1000;
const ACT5_Y = -1500;
const HALL_R = 13.8;
const HALL_STEP = (Math.PI * 2) / 8;

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class HuaxiaEngine {
  private container: HTMLElement;
  private scrollTrackEl: HTMLElement;
  private callbacks: HuaxiaEngineCallbacks;

  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private inkScene!: THREE.Scene;
  private inkCamera!: THREE.OrthographicCamera;
  private inkMaterial!: THREE.ShaderMaterial;

  private lenis!: Lenis;
  private scrollTrigger: ScrollTrigger | null = null;

  private frameId = 0;
  private disposed = false;
  private renderPaused = false;
  private clock = new THREE.Clock();

  // Reusable zero-GC math helpers
  private _vec3 = new THREE.Vector3();
  private _vec3b = new THREE.Vector3();
  private _mouseNdc = new THREE.Vector2();
  private _raycaster = new THREE.Raycaster();
  private _act1Plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private _rayHit = new THREE.Vector3();
  private _baseDark = new THREE.Color('#080809');
  private _silkBg = new THREE.Color('#EAE2D0');
  private _hallBg = new THREE.Color('#0A0807');
  private _currentBg = new THREE.Color('#080809');
  private _targetBg = new THREE.Color('#080809');

  // Scene groups
  private act12Group = new THREE.Group();
  private act3Group = new THREE.Group();
  private act4Group = new THREE.Group();
  private act5Group = new THREE.Group();

  // Act 1 objects (Ultra-fine matte antique bronze armillary + subdued museum dust)
  private armillaryGroup = new THREE.Group();
  private ringObjects: Array<{ group: THREE.Group; sx: number; sz: number }> = [];
  private armillaryParticleMat!: THREE.ShaderMaterial;

  // Act 2 objects (Quiet darkroom gallery monoliths + tracking museum overhead spotlights)
  private act2MonolithsGroup = new THREE.Group();
  private gallerySpotPrimary!: THREE.SpotLight;
  private gallerySpotSecondary!: THREE.SpotLight;
  private monoliths: Array<{
    mesh: THREE.Mesh;
    frame: THREE.LineSegments;
    frameMat: THREE.LineBasicMaterial;
    baseY: number;
    z: number;
    realm: RealmItem;
  }> = [];

  // Act 3 objects
  private scrollShaderMats: THREE.ShaderMaterial[] = [];
  private scrollMistMats: THREE.ShaderMaterial[] = [];
  private scrollTableaus: Array<{ mesh: THREE.Mesh; baseY: number }> = [];
  private qiyunNodes: Array<{ ring: THREE.Mesh; core: THREE.Mesh; idx: number }> = [];

  // Act 4 objects
  private artifactPivot = new THREE.Group();
  private artifactModels: ArtifactModelSet[] = [];
  private pedestalRing!: THREE.Mesh;
  private pedestalRingInner!: THREE.Mesh;
  private currentModelIdx = 0;
  private scrollExplodeFactor = 0;
  private manualExplodeOverride: number | null = null;
  private smoothExplode = 0;
  private ascendFactor = 0;

  // Act 5 objects
  private domeGroup = new THREE.Group();
  private godRayMat!: THREE.ShaderMaterial;
  private hallDust!: THREE.Points;
  private hallGates: Array<{
    leftDoor: THREE.Mesh;
    rightDoor: THREE.Mesh;
    realm: RealmItem;
  }> = [];
  private hallState = {
    yaw: 0,
    targetYaw: 0,
    pitch: 0.08,
    targetPitch: 0.08,
    camOffsetX: 0,
    camOffsetZ: 0,
    gateIdx: 0,
    portalLocked: false,
  };

  // Global camera & scroll state
  private currentAct: 1 | 2 | 3 | 4 | 5 = 1;
  private masterProgress = 0;
  private camState = { z: 22, fov: 46, scrollX: -27, scrollZ: 8.5 };
  private closestRealmIdx = 0;
  private scrollChapterIdx = 0;
  private darkIrisOpacity = 0;
  private hallFlashOpacity = 0;
  private isSilkTheme = false;

  // Pointer & drag interaction state
  private mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  private drag = {
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    targetRotY: 0.45,
    targetRotX: 0.16,
    curRotY: 0.45,
    curRotX: 0.16,
  };
  private hallSnapTimer: number | null = null;
  private hoveredMonolithRealm: RealmItem | null = null;
  private lastRaycastTs = 0;
  private lastUiEmitTs = 0;

  // Bound event listeners for clean unmount
  private onResizeBound: () => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: () => void;
  private onClickBound: (e: MouseEvent) => void;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(
    container: HTMLElement,
    scrollTrackEl: HTMLElement,
    callbacks: HuaxiaEngineCallbacks,
  ) {
    this.container = container;
    this.scrollTrackEl = scrollTrackEl;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.onResizeBound = this.handleResize.bind(this);
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onClickBound = this.handleClick.bind(this);
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextStatusChange?.(true);
    };
    this.onContextRestoredBound = () => {
      this.handleResize();
      this.callbacks.onContextStatusChange?.(false);
    };

    this.initRendererAndScene();
    this.buildAct1And2();
    this.buildAct3();
    this.buildAct4();
    this.buildAct5();
    this.initInkOverlayPass();
    this.initLenisAndScrollTrigger();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.checkInitialReturnState();
    this.emitStateSnapshot(true);
    this.callbacks.onReady();
    this.startLoop();
  }

  private initRendererAndScene(): void {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(this._currentBg.getHex(), 0.0155);

    this.camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.1,
      360,
    );
    this.camera.position.set(0, 0, 22);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(this._currentBg, 1);
    this.renderer.shadowMap.enabled = false;
    this.renderer.autoClear = false;

    const canvas = this.renderer.domElement;
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.display = 'block';
    canvas.style.zIndex = '1';
    this.container.appendChild(canvas);

    // Mandatory studio environment map for PBR reflections on gold/celadon/lacquer
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Subtle selective Bloom on real GPUs (bypassed cleanly on software WebGL)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2),
        0.38,
        0.55,
        0.82,
      );
      this.composer.addPass(this.bloomPass);
    }

    this.scene.add(this.act12Group);
    this.act3Group.position.set(0, ACT3_Y, 0);
    this.act3Group.visible = false;
    this.scene.add(this.act3Group);

    this.act4Group.position.set(0, ACT4_Y, 0);
    this.act4Group.visible = false;
    this.scene.add(this.act4Group);

    this.act5Group.position.set(0, ACT5_Y, 0);
    this.act5Group.visible = false;
    this.scene.add(this.act5Group);
  }

  private initInkOverlayPass(): void {
    this.inkScene = new THREE.Scene();
    this.inkCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.inkMaterial = createInkTransitionMaterial();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.inkMaterial);
    this.inkScene.add(quad);
  }

  // ===========================================================================
  // Act 1 《八方浑天》 & Act 2 《八境巡礼》 (y = 0)
  // Quiet Darkroom Museum Architecture:
  // - Pure matte obsidian void (#080809) with calm negative space
  // - Act 1: Ultra-fine matte antique-bronze geometric armillary + subtle dust
  // - Act 2: Physical matte framed artworks illuminated solely by soft overhead
  //   museum track spotlights
  // ===========================================================================
  private buildAct1And2(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // 0. Quiet Museum Darkroom Lighting Rig (strictly scoped inside act12Group)
    // Minimal neutral ambient prevents crushed blacks while preserving darkroom stillness
    const darkroomAmbient = new THREE.AmbientLight(0xdcd6cb, 0.16);
    this.act12Group.add(darkroomAmbient);

    // Act 1 local raking warm museum key light catching thin antique-bronze edges (finite range: zero spill into Act 2)
    const armillaryKey = new THREE.SpotLight(0xf0dec0, 2.35, 34, Math.PI / 3.8, 0.88, 0);
    armillaryKey.position.set(8.5, 9.5, 14.5);
    armillaryKey.target.position.set(0, 0, 0);
    this.act12Group.add(armillaryKey, armillaryKey.target);

    // Barely-there cool-neutral rim light separating back bronze arcs from obsidian void
    const armillaryRim = new THREE.PointLight(0xb2bbc6, 0.85, 28, 0);
    armillaryRim.position.set(-9.5, -5.5, -7.5);
    this.act12Group.add(armillaryRim);

    // 1. Act 1: Ultra-Fine Matte Antique Bronze Geometric Armillary (8 concentric hairlines)
    const bronzePrimaryMat = new THREE.MeshStandardMaterial({
      color: 0xa68d67,
      metalness: 0.72,
      roughness: 0.46,
      envMapIntensity: 0.42,
    });
    const bronzeMutedMat = new THREE.MeshStandardMaterial({
      color: 0x6f5f47,
      metalness: 0.66,
      roughness: 0.56,
      envMapIntensity: 0.34,
    });
    const pivotMat = new THREE.MeshStandardMaterial({
      color: 0x3b342b,
      metalness: 0.52,
      roughness: 0.62,
      envMapIntensity: 0.32,
    });

    // Quiet architectural center gimbal axis (solid matte bronze, zero emissive glow)
    const axisNeedle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 2.1, 8),
      bronzeMutedMat,
    );
    const pivotBead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 16), pivotMat);
    const pivotRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.006, 8, 64), bronzeMutedMat);
    pivotRing.rotation.x = Math.PI / 2.3;
    this.armillaryGroup.add(axisNeedle, pivotBead, pivotRing);

    // Restrained bronze dust shader (normal blending, low opacity)
    this.armillaryParticleMat = createArmillaryParticleMaterial();
    const bronzeDustLight = new THREE.Color('#A68E68');
    const bronzeDustMuted = new THREE.Color('#786953');
    const tickGeo = new THREE.BoxGeometry(0.011, 0.12, 0.011);

    REALMS.forEach((_realm, idx) => {
      const ringGroup = new THREE.Group();
      const radius = 4.2 + idx * 0.82;
      const isPrimary = idx % 2 === 0;

      // Razor-fine machined bronze meridian hoop
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(radius, isPrimary ? 0.0115 : 0.0075, 10, 144),
        isPrimary ? bronzePrimaryMat : bronzeMutedMat,
      );
      ringGroup.add(torus);

      // Architectural cardinal graduation ticks on primary rings (replaces loud seal sprites)
      if (isPrimary) {
        const tickCount = idx === 0 ? 12 : 24;
        for (let tIdx = 0; tIdx < tickCount; tIdx++) {
          const theta = (tIdx / tickCount) * Math.PI * 2;
          const tick = new THREE.Mesh(tickGeo, bronzeMutedMat);
          tick.position.set(Math.cos(theta) * radius, Math.sin(theta) * radius, 0);
          tick.rotation.z = theta + Math.PI / 2;
          ringGroup.add(tick);
        }
      }

      // Sparse, quiet museum dust motes (~55 per ring = ~440 total)
      const count = 55;
      const positions = new Float32Array(count * 3);
      const randoms = new Float32Array(count);
      const sizes = new Float32Array(count);
      const colors = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
        const rJitter = radius + (Math.random() - 0.5) * 0.35;
        positions[i * 3] = Math.cos(angle) * rJitter;
        positions[i * 3 + 1] = Math.sin(angle) * rJitter;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 0.24;

        randoms[i] = Math.random();
        sizes[i] = 1.05 + Math.random() * 0.85;

        const picked = Math.random() < 0.55 ? bronzeDustLight : bronzeDustMuted;
        colors[i * 3] = picked.r;
        colors[i * 3 + 1] = picked.g;
        colors[i * 3 + 2] = picked.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));
      geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

      const pts = new THREE.Points(geo, this.armillaryParticleMat);
      ringGroup.add(pts);

      // Refined astronomical axial tilts
      ringGroup.rotation.x = (isPrimary ? 1 : -1) * (0.3 + idx * 0.1);
      ringGroup.rotation.y = (idx - 3.5) * 0.22;

      this.armillaryGroup.add(ringGroup);
      this.ringObjects.push({
        group: ringGroup,
        sz: (isPrimary ? 1 : -1) * (0.00052 + idx * 0.0001),
        sx: (idx % 3 === 0 ? 1 : -1) * 0.00026,
      });
    });

    this.act12Group.add(this.armillaryGroup);

    // 2. Act 2: Pure Darkroom Gallery Monoliths + Soft Tracking Overhead Spotlights
    this.act2MonolithsGroup.visible = false;
    this.act12Group.add(this.act2MonolithsGroup);

    // Primary gallery track spotlight softly illuminating the currently focused artwork from above
    this.gallerySpotPrimary = new THREE.SpotLight(0xf6ead6, 2.75, 29, Math.PI / 4.7, 0.88, 0);
    this.gallerySpotPrimary.position.set(0, 9.2, -26);
    this.gallerySpotPrimary.target.position.set(0, 0.85, -34);
    this.act2MonolithsGroup.add(this.gallerySpotPrimary, this.gallerySpotPrimary.target);

    // Secondary softer spotlight gently revealing the next exhibition stele ahead in the dark corridor
    this.gallerySpotSecondary = new THREE.SpotLight(0xeee2cf, 1.45, 29, Math.PI / 4.7, 0.92, 0);
    this.gallerySpotSecondary.position.set(5.9, 9.2, -47);
    this.gallerySpotSecondary.target.position.set(5.9, 0.85, -55);
    this.act2MonolithsGroup.add(this.gallerySpotSecondary, this.gallerySpotSecondary.target);

    // Solid matte dark-obsidian museum mount backing (zero holographic glass)
    const backingMat = new THREE.MeshStandardMaterial({
      color: 0x101012,
      roughness: 0.92,
      metalness: 0.06,
      envMapIntensity: 0.12,
    });

    REALMS.forEach((realm, idx) => {
      const z = -34 - idx * 21;
      const x = Math.sin(idx * 1.05) * 6.8;
      const y = 0.85 + Math.cos(idx * 1.45) * 0.85;
      const rotY = -Math.sin(idx * 1.05) * 0.22;

      const artTex = createRealmArtworkTexture(realm, 'monolith', maxAniso);
      const planeGeo = new THREE.PlaneGeometry(7.0, 9.8);
      // Physical matte artwork material: illuminated naturally by overhead gallery spotlights, never glowing like a screen
      const mat = new THREE.MeshStandardMaterial({
        map: artTex,
        roughness: 0.88,
        metalness: 0.02,
        envMapIntensity: 0.14,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotY;
      mesh.userData = { realm };

      // Physical dark-stone exhibition panel backing slightly behind the artwork
      const backSlab = new THREE.Mesh(new THREE.BoxGeometry(7.28, 10.08, 0.16), backingMat);
      backSlab.position.z = -0.09;
      mesh.add(backSlab);

      // Restrained hairline antique-bronze frame
      const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(7.32, 10.12, 0.18));
      const frameMat = new THREE.LineBasicMaterial({
        color: 0x9a8462,
        transparent: true,
        opacity: 0.28,
      });
      const frame = new THREE.LineSegments(edges, frameMat);
      frame.position.z = -0.08;
      mesh.add(frame);

      this.act2MonolithsGroup.add(mesh);
      this.monoliths.push({ mesh, frame, frameMat, baseY: y, z, realm });
    });
  }

  // ===========================================================================
  // Act 3 《咫尺千里》 4-Layer Blue-Green Shanshui Scroll (y = -500)
  // ===========================================================================
  private buildAct3(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Layer 1 (Far, z = -30): Continuous Song Blue-Green Shanshui Panoramic Mural
    const loader = new THREE.TextureLoader();
    const panoTex = loader.load(SHANSHUI_PANORAMA_URL, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(2.4, 1);
      tex.anisotropy = Math.min(8, maxAniso);
      tex.needsUpdate = true;
    });
    panoTex.colorSpace = THREE.SRGBColorSpace;
    panoTex.wrapS = THREE.MirroredRepeatWrapping;
    panoTex.repeat.set(2.4, 1);

    const panoMat = createScrollLayerMaterial(panoTex, 1.0);
    this.scrollShaderMats.push(panoMat);
    const farBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(118, 36), panoMat);
    farBackdrop.position.set(0, 0.4, -30);
    this.act3Group.add(farBackdrop);

    // Layer 2 (Mid, z = -18 -> -12): 4 Curated Vertical Silk Tableaus + Qiyun Nodes
    SCROLL_CHAPTERS.forEach((ch, idx) => {
      const tbTex = createScrollTableauTexture(
        idx,
        ch.shortLabel.split('·')[1]?.trim() || ch.title,
        ch.tag.replace(/ \/ MYTH/i, ''),
        ch.accentColor,
        maxAniso,
      );
      const tbMat = createScrollLayerMaterial(tbTex, 0.94);
      this.scrollShaderMats.push(tbMat);

      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 8.8), tbMat);
      mesh.position.set(ch.worldX, ch.worldY, -12 - (idx % 2) * 1.4);
      this.act3Group.add(mesh);
      this.scrollTableaus.push({ mesh, baseY: ch.worldY });

      // Luminous Qiyun Node (气韵节点) next to each tableau
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.38, 0.48, 32),
        new THREE.MeshBasicMaterial({
          color: 0xb5312a,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        }),
      );
      ring.position.set(ch.worldX + 3.9, ch.worldY - 2.6, -9.8);
      const core = new THREE.Mesh(
        new THREE.CircleGeometry(0.18, 24),
        new THREE.MeshBasicMaterial({ color: 0xb5312a }),
      );
      core.position.set(ch.worldX + 3.9, ch.worldY - 2.6, -9.75);
      this.act3Group.add(ring, core);
      this.qiyunNodes.push({ ring, core, idx });
    });

    // Layer 3 (Near-Mid, z = -16 & z = -8.5): GLSL Flowing Cloud Sea & River Shimmer
    const cloudMatFar = createFlowingMistShaderMaterial(0xf5efe2, 0.022, 0.56);
    const cloudFar = new THREE.Mesh(new THREE.PlaneGeometry(116, 12), cloudMatFar);
    cloudFar.position.set(0, -1.8, -16);
    this.act3Group.add(cloudFar);
    this.scrollMistMats.push(cloudMatFar);

    const riverMat = createFlowingMistShaderMaterial(0x769e98, -0.032, 0.34);
    const riverMesh = new THREE.Mesh(new THREE.PlaneGeometry(118, 7.5), riverMat);
    riverMesh.position.set(0, -8.2, -13);
    this.act3Group.add(riverMesh);
    this.scrollMistMats.push(riverMat);

    const cloudMatNear = createFlowingMistShaderMaterial(0xeee6d5, 0.038, 0.42);
    const cloudNear = new THREE.Mesh(new THREE.PlaneGeometry(112, 7), cloudMatNear);
    cloudNear.position.set(0, 4.8, -8.5);
    this.act3Group.add(cloudNear);
    this.scrollMistMats.push(cloudMatNear);

    // Layer 4 (Foreground, z = -4): Subtle lower-edge scholar rock & pine silhouettes for parallax framing
    const pineTex = createForegroundPineTexture(maxAniso);
    const pineMat = createScrollLayerMaterial(pineTex, 0.72);
    this.scrollShaderMats.push(pineMat);
    [-28, -2, 24].forEach((xPos) => {
      const fg = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.2), pineMat);
      fg.position.set(xPos, -6.2, -4.5);
      this.act3Group.add(fg);
    });
  }

  // ===========================================================================
  // Act 4 《格物·匠心解构》 Museum Darkroom PBR Showcase (y = -1000)
  // ===========================================================================
  private buildAct4(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // 3-Point Museum Darkroom Lighting Rig (calibrated soft warm key + celadon rim + ambient fill)
    const hemi = new THREE.HemisphereLight(0xf6eedf, 0x1e2024, 0.68);
    this.act4Group.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffedd4, 1.85);
    keyLight.position.set(7, 10, 9);
    this.act4Group.add(keyLight);

    const rimLight = new THREE.PointLight(0x88a49a, 2.8, 36);
    rimLight.position.set(-8, 4.5, -7);
    this.act4Group.add(rimLight);

    const warmFill = new THREE.PointLight(0xdcc088, 1.85, 28);
    warmFill.position.set(5, -5.5, 6);
    this.act4Group.add(warmFill);

    // Dual gilded rotating exhibition pedestal rings
    this.pedestalRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.4, 0.015, 8, 128),
      new THREE.MeshBasicMaterial({
        color: 0xd4b278,
        transparent: true,
        opacity: 0.32,
      }),
    );
    this.pedestalRing.rotation.x = Math.PI / 2;
    this.pedestalRing.position.y = -3.35;
    this.act4Group.add(this.pedestalRing);

    this.pedestalRingInner = new THREE.Mesh(
      new THREE.TorusGeometry(2.85, 0.01, 8, 96),
      new THREE.MeshBasicMaterial({
        color: 0x7c948a,
        transparent: true,
        opacity: 0.28,
      }),
    );
    this.pedestalRingInner.rotation.x = Math.PI / 2;
    this.pedestalRingInner.position.y = -3.35;
    this.act4Group.add(this.pedestalRingInner);

    // Subtle dark contact grounding disc under pedestal
    const groundGlow = new THREE.Mesh(
      new THREE.CircleGeometry(4.5, 64),
      new THREE.MeshBasicMaterial({
        color: 0x161412,
        transparent: true,
        opacity: 0.45,
      }),
    );
    groundGlow.rotation.x = -Math.PI / 2;
    groundGlow.position.y = -3.38;
    this.act4Group.add(groundGlow);

    // Build all 3 composite PBR artifacts
    this.artifactModels = buildAllArtifacts(maxAniso);
    this.artifactModels.forEach((m, idx) => {
      m.group.visible = idx === 0;
      this.artifactPivot.add(m.group);
    });
    this.act4Group.add(this.artifactPivot);
  }

  // ===========================================================================
  // Act 5 《穹宇重楼 · 八方藻井》 Octagonal Palace Hall (y = -1500)
  // ===========================================================================
  private buildAct5(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const goldGlowTex = createGlowTexture(230, 199, 139, 0.6);

    // Lighting inside the monumental palace hall (warm skylight + gentle lacquer fill)
    const hemi = new THREE.HemisphereLight(0xffe9c8, 0x1a1512, 0.78);
    this.act5Group.add(hemi);

    const zenithLight = new THREE.PointLight(0xffe5b8, 3.8, 44);
    zenithLight.position.set(0, 9.5, 0);
    this.act5Group.add(zenithLight);

    const centerWarm = new THREE.PointLight(0xdcc08a, 2.4, 30);
    centerWarm.position.set(0, 1.5, 0);
    this.act5Group.add(centerWarm);

    // Polished Dark Blue-Brick Palace Floor (反光青砖地面)
    const floorTex = createBlueBrickFloorTextures(maxAniso);
    const floorMesh = new THREE.Mesh(
      new THREE.CircleGeometry(HALL_R + 3.2, 8),
      new THREE.MeshStandardMaterial({
        map: floorTex.map,
        roughnessMap: floorTex.roughnessMap,
        roughness: 0.34,
        metalness: 0.36,
      }),
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.rotation.z = Math.PI / 8;
    floorMesh.position.y = -3.8;
    this.act5Group.add(floorMesh);

    // Subtle gilded skylight reflection halo on the center floor
    const floorReflect = new THREE.Mesh(
      new THREE.CircleGeometry(6.8, 64),
      new THREE.MeshBasicMaterial({
        map: goldGlowTex,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    floorReflect.rotation.x = -Math.PI / 2;
    floorReflect.position.y = -3.77;
    this.act5Group.add(floorReflect);

    // 4-Tier Counter-Angled Rotating Gilded Caisson Dome (八方藻井)
    this.domeGroup.position.set(0, 8.6, 0);
    const giltMat = new THREE.MeshStandardMaterial({
      color: 0xd8b46d,
      roughness: 0.24,
      metalness: 0.9,
    });
    const darkLacquerTex = createWoodTextures('#2A1811', '#120A07', maxAniso);
    const hallWoodMat = new THREE.MeshStandardMaterial({
      map: darkLacquerTex.map,
      bumpMap: darkLacquerTex.bumpMap,
      bumpScale: 0.03,
      roughness: 0.46,
      metalness: 0.14,
    });

    const tierRadii = [12.4, 9.2, 6.2, 3.6];
    tierRadii.forEach((rad, tIdx) => {
      const tier = new THREE.Group();
      tier.position.y = tIdx * 0.85;
      tier.rotation.y = (tIdx % 2) * (Math.PI / 8);

      const goldRing = new THREE.Mesh(
        new THREE.TorusGeometry(rad, 0.14 - tIdx * 0.015, 8, 8),
        giltMat,
      );
      goldRing.rotation.x = Math.PI / 2;
      tier.add(goldRing);

      const timberFrame = new THREE.Mesh(
        new THREE.TorusGeometry(rad + 0.32, 0.22, 6, 8),
        hallWoodMat,
      );
      timberFrame.rotation.x = Math.PI / 2;
      tier.add(timberFrame);

      // 8 radial ribs & bracket studs per tier
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const rib = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.26, rad * 0.34),
          giltMat,
        );
        rib.position.set(Math.sin(a) * rad, -0.1, Math.cos(a) * rad);
        rib.rotation.y = a;
        tier.add(rib);
      }

      this.domeGroup.add(tier);
    });

    // Luminous Skylight Zenith Core
    const skylight = new THREE.Mesh(
      new THREE.CircleGeometry(3.1, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfff2d6,
        side: THREE.DoubleSide,
      }),
    );
    skylight.rotation.x = Math.PI / 2;
    skylight.position.y = 3.1;
    this.domeGroup.add(skylight);
    this.act5Group.add(this.domeGroup);

    // GLSL Volumetric Tyndall God Rays Shaft (丁达尔体积光柱)
    this.godRayMat = createGodRayMaterial();
    const godRayCone = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 7.6, 15.5, 36, 1, true),
      this.godRayMat,
    );
    godRayCone.position.set(0, 3.8, 0);
    this.act5Group.add(godRayCone);

    // 420 Slowly Rising Golden Dust Motes inside the Light Shaft
    const dustCount = 420;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const rad = Math.random() * 11.5;
      dustPos[i * 3] = Math.cos(a) * rad;
      dustPos[i * 3 + 1] = -3.4 + Math.random() * 14.5;
      dustPos[i * 3 + 2] = Math.sin(a) * rad;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    this.hallDust = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        color: 0xecd096,
        size: 0.16,
        map: goldGlowTex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.act5Group.add(this.hallDust);

    // 8 Octagonal Timber Columns, Lintels, Glowing Portals & Auto-Opening Carved Lattice Doors
    const doorTex = createLatticeDoorTexture(maxAniso);
    const doorMat = new THREE.MeshStandardMaterial({
      map: doorTex,
      roughness: 0.56,
      metalness: 0.18,
    });
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x3b3834,
      roughness: 0.75,
      metalness: 0.1,
    });

    const friezeMat = new THREE.MeshStandardMaterial({
      color: 0x130c09,
      roughness: 0.85,
      metalness: 0.08,
    });

    REALMS.forEach((realm, i) => {
      const wallGroup = new THREE.Group();
      wallGroup.rotation.y = -i * HALL_STEP;

      // Left & right lacquered columns spanning cleanly from stone plinth to lintel
      [-3.85, 3.85].forEach((x) => {
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36, 0.42, 8.2, 16),
          hallWoodMat,
        );
        col.position.set(x, 0.4, -HALL_R);
        wallGroup.add(col);

        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.54, 0.62, 0.65, 12),
          plinthMat,
        );
        base.position.set(x, -3.5, -HALL_R);
        wallGroup.add(base);

        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.56, 0.42, 0.32, 8),
          giltMat,
        );
        cap.position.set(x, 4.35, -HALL_R);
        wallGroup.add(cap);
      });

      // Upper lintel beam with gilt trim
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.92, 0.85), hallWoodMat);
      lintel.position.set(0, 4.75, -HALL_R);
      wallGroup.add(lintel);

      const lintelGilt = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.08, 0.9), giltMat);
      lintelGilt.position.set(0, 4.26, -HALL_R);
      wallGroup.add(lintelGilt);

      // Deep dark timber frieze above lintel connecting seamlessly into the rotating dome
      const upperWall = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 4.6), friezeMat);
      upperWall.position.set(0, 7.2, -HALL_R - 0.12);
      wallGroup.add(upperWall);

      // Glowing inner portal artwork behind the doors
      const portalTex = createRealmArtworkTexture(realm, 'portal', maxAniso);
      const portal = new THREE.Mesh(
        new THREE.PlaneGeometry(6.4, 8.4),
        new THREE.MeshBasicMaterial({ map: portalTex }),
      );
      portal.position.set(0, 0.35, -HALL_R - 0.55);
      wallGroup.add(portal);

      // Double sliding carved lattice wood doors
      const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 8.15, 0.16), doorMat);
      leftDoor.position.set(-1.6, 0.3, -HALL_R + 0.08);
      wallGroup.add(leftDoor);

      const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 8.15, 0.16), doorMat);
      rightDoor.position.set(1.6, 0.3, -HALL_R + 0.08);
      wallGroup.add(rightDoor);

      this.act5Group.add(wallGroup);
      this.hallGates.push({ leftDoor, rightDoor, realm });
    });
  }

  // ===========================================================================
  // Lenis + GSAP ScrollTrigger Master Timeline (0.00 -> 1.00 across 5 Acts)
  // ===========================================================================
  private initLenisAndScrollTrigger(): void {
    this.lenis = new Lenis({
      duration: 1.3,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    this.lenis.on('scroll', () => {
      ScrollTrigger.update();
    });

    this.scrollTrigger = ScrollTrigger.create({
      trigger: this.scrollTrackEl,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        this.applyScrollProgress(self.progress);
      },
    });
  }

  private applyScrollProgress(p: number): void {
    this.masterProgress = THREE.MathUtils.clamp(p, 0, 1);

    // 1. Determine active Act & Scene Visibility
    let nextAct: 1 | 2 | 3 | 4 | 5 = 1;
    if (p < 0.09) {
      nextAct = 1;
    } else if (p < 0.367) {
      nextAct = 2;
    } else if (p < 0.628) {
      nextAct = 3;
    } else if (p < 0.868) {
      nextAct = 4;
    } else {
      nextAct = 5;
    }

    const actChanged = nextAct !== this.currentAct;
    if (actChanged) {
      this.currentAct = nextAct;
      this.callbacks.onActChange(nextAct);
    }

    this.act12Group.visible = nextAct === 1 || nextAct === 2;
    this.act2MonolithsGroup.visible = p >= 0.045 && (nextAct === 1 || nextAct === 2);
    this.act3Group.visible = nextAct === 3;
    this.act4Group.visible = nextAct === 4;
    this.act5Group.visible = nextAct === 5;

    // 2. Act 1 -> Act 2 Z-Axis Dive & FOV Stretch (0.00 - 0.34)
    if (p <= 0.09) {
      const t = p / 0.09;
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      this.camState.z = THREE.MathUtils.lerp(22, -20, eased);
      // FOV stretches 46 -> 68 at mid-dive, settles back to 48
      if (p < 0.06) {
        const ft = THREE.MathUtils.clamp((p - 0.01) / 0.05, 0, 1);
        this.camState.fov = THREE.MathUtils.lerp(46, 68, ft);
      } else {
        const ft = THREE.MathUtils.clamp((p - 0.06) / 0.03, 0, 1);
        this.camState.fov = THREE.MathUtils.lerp(68, 48, ft);
      }
      this._targetBg.copy(this._baseDark);
    } else if (p < 0.367) {
      const t = THREE.MathUtils.clamp((p - 0.09) / 0.25, 0, 1);
      this.camState.z = THREE.MathUtils.lerp(-20, -184, t);
      this.camState.fov = 48;

      // Closest monolith drives overhead museum spotlight focus & bottom caption
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < this.monoliths.length; i++) {
        const d = Math.abs(this.monoliths[i].z - (this.camState.z - 14));
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      this.closestRealmIdx = bestIdx;
      this._targetBg.copy(this._baseDark);
    }

    // 3. Transition 2 -> 3: GLSL fBM Ink-Wash Dawn (0.34 - 0.39)
    if (p >= 0.34 && p <= 0.395) {
      this.inkMaterial.uniforms.uProgress.value = (p - 0.34) / 0.055;
    } else {
      this.inkMaterial.uniforms.uProgress.value = 0;
    }

    // Silk light theme toggles cleanly at ink-cover midpoint
    const silk = p >= 0.367 && p < 0.628;
    if (silk !== this.isSilkTheme) {
      this.isSilkTheme = silk;
      document.body.classList.toggle('theme-silk', silk);
    }

    // 4. Act 3 《咫尺千里》 Horizontal Scroll (0.367 - 0.628)
    if (p >= 0.367 && p < 0.628) {
      this._targetBg.copy(this._silkBg);
      const t = THREE.MathUtils.clamp((p - 0.39) / 0.21, 0, 1);
      this.camState.scrollX = THREE.MathUtils.lerp(-27, 25, t);

      // Update active chapter index
      if (t < 0.28) this.scrollChapterIdx = 0;
      else if (t < 0.56) this.scrollChapterIdx = 1;
      else if (t < 0.82) this.scrollChapterIdx = 2;
      else this.scrollChapterIdx = 3;

      // Transition 3 -> 4 Macro Push-in + Perlin Edge Dissolve (0.60 - 0.628)
      if (p > 0.6) {
        const dt = THREE.MathUtils.clamp((p - 0.6) / 0.035, 0, 1);
        this.camState.scrollZ = THREE.MathUtils.lerp(8.5, -3.5, dt);
        this.camState.fov = THREE.MathUtils.lerp(46, 58, dt);
        this.scrollShaderMats.forEach((m) => (m.uniforms.uDissolve.value = dt));
        this.scrollMistMats.forEach((m) => (m.uniforms.uDissolve.value = dt));
      } else {
        this.camState.scrollZ = 8.5;
        this.camState.fov = 46;
        this.scrollShaderMats.forEach((m) => (m.uniforms.uDissolve.value = 0));
        this.scrollMistMats.forEach((m) => (m.uniforms.uDissolve.value = 0));
      }
    }

    // Dark iris opacity bridges 0.612 -> 0.655
    if (p >= 0.612 && p <= 0.658) {
      const peak = 0.628;
      this.darkIrisOpacity =
        p < peak
          ? THREE.MathUtils.clamp((p - 0.612) / (peak - 0.612), 0, 1)
          : 1 - THREE.MathUtils.clamp((p - peak) / (0.658 - peak), 0, 1);
    } else {
      this.darkIrisOpacity = 0;
    }

    // 5. Act 4 《格物·匠心解构》 (0.628 - 0.868)
    if (p >= 0.628 && p < 0.868) {
      this._targetBg.copy(this._baseDark);
      this.camState.fov = 46;
      this.scrollExplodeFactor = THREE.MathUtils.clamp((p - 0.66) / 0.13, 0, 1);
      this.ascendFactor = THREE.MathUtils.clamp((p - 0.8) / 0.065, 0, 1);
    } else {
      this.ascendFactor = 0;
    }

    // Transition 4 -> 5 Celestial Skylight Overexposure Flash (0.835 - 0.895)
    if (p >= 0.835 && p <= 0.895) {
      const peak = 0.868;
      this.hallFlashOpacity =
        p < peak
          ? THREE.MathUtils.clamp((p - 0.835) / (peak - 0.835), 0, 1)
          : 1 - THREE.MathUtils.clamp((p - peak) / (0.895 - peak), 0, 1);
    } else {
      this.hallFlashOpacity = 0;
    }

    // 6. Act 5 《穹宇重楼 · 八方藻井》 (0.868 - 1.00)
    if (p >= 0.868) {
      this._targetBg.copy(this._hallBg);
      this.camState.fov = 52;
      // Gently lower gaze from Caisson Dome overhead (pitch = 0.58) to eye-level gates (pitch = 0.08)
      if (!this.drag.active && p < 0.94) {
        const pt = THREE.MathUtils.clamp((p - 0.868) / 0.068, 0, 1);
        this.hallState.targetPitch = THREE.MathUtils.lerp(0.58, 0.08, pt);
      }
    }

    // Calibrate fog density and exposure per Act (velvet darkroom in Acts 1-2, crisp archival silk in Act 3)
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density =
        nextAct === 3 ? 0.006 : nextAct === 4 ? 0.012 : nextAct === 5 ? 0.018 : 0.0155;
    }
    this.renderer.toneMappingExposure = nextAct <= 2 ? 0.94 : 1.06;

    // Snap background color immediately across Act transitions so dark/silk themes never muddy
    if (actChanged) {
      this._currentBg.copy(this._targetBg);
      if (this.scene.fog) this.scene.fog.color.copy(this._currentBg);
      this.renderer.setClearColor(this._currentBg, 1);
    }

    // Immediate state sync on scroll updates
    this.emitStateSnapshot(false);
  }

  // ===========================================================================
  // Public Imperative API for React HUD Controls
  // ===========================================================================
  public scrollToProgress(pct: number, duration = 1.65): void {
    this.manualExplodeOverride = null;
    const maxScroll = Math.max(
      1,
      this.scrollTrackEl.offsetHeight - window.innerHeight,
    );
    this.lenis.scrollTo(maxScroll * THREE.MathUtils.clamp(pct, 0, 1), {
      duration,
      easing: (t) => 1 - Math.pow(1 - t, 4),
    });
  }

  public setScrollPaused(paused: boolean): void {
    this.renderPaused = paused;
    if (!this.lenis) return;
    if (paused) {
      this.lenis.stop();
    } else if (!this.hallState.portalLocked) {
      this.lenis.start();
    }
  }

  public selectArtifact(idx: number): void {
    const safeIdx = ((idx % this.artifactModels.length) + this.artifactModels.length) % this.artifactModels.length;
    this.currentModelIdx = safeIdx;
    this.artifactModels.forEach((m, i) => {
      m.group.visible = i === safeIdx;
      if (i === safeIdx) {
        m.group.scale.setScalar(0.84);
        gsap.to(m.group.scale, { x: 1, y: 1, z: 1, duration: 0.55, ease: 'power3.out' });
      }
    });
  }

  public toggleExplode(): void {
    if (this.manualExplodeOverride === null) {
      this.manualExplodeOverride = this.smoothExplode > 0.5 ? 0 : 1;
    } else {
      this.manualExplodeOverride = this.manualExplodeOverride > 0.5 ? 0 : 1;
    }
  }

  public nudgeArtifact(deltaYaw: number): void {
    this.drag.targetRotY += deltaYaw;
  }

  public focusGate(gateIdx: number): void {
    const safeIdx = ((gateIdx % 8) + 8) % 8;
    const desired = safeIdx * HALL_STEP;
    const diff =
      (((desired - this.hallState.targetYaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) %
        (Math.PI * 2) -
      Math.PI;
    this.hallState.targetYaw += diff;
    this.hallState.targetPitch = 0.08;
  }

  public nudgeGate(step: number): void {
    this.focusGate(this.hallState.gateIdx + step);
  }

  public lookAtDome(): void {
    this.hallState.targetPitch = this.hallState.targetPitch > 0.35 ? 0.08 : 0.64;
  }

  /**
   * Dramatic 10.5-unit camera rush through the currently opened gate + URL state memory
   */
  public enterGate(realm: RealmItem, subCategory?: string): void {
    if (this.hallState.portalLocked) return;
    this.hallState.portalLocked = true;
    this.lenis.stop();

    // Persist Act 5 & gate in URL so reload/back returns right to this open gate
    const url = new URL(window.location.href);
    url.searchParams.set('act', '5');
    url.searchParams.set('gate', realm.code);
    if (subCategory) url.searchParams.set('sub', subCategory);
    else url.searchParams.delete('sub');
    window.history.replaceState({}, '', url.toString());

    const dx = Math.sin(this.hallState.yaw) * 10.5;
    const dz = -Math.cos(this.hallState.yaw) * 10.5;

    gsap.to(this.hallState, {
      camOffsetX: dx,
      camOffsetZ: dz,
      duration: 0.78,
      ease: 'power3.in',
      onComplete: () => {
        this.callbacks.onRealmClick(realm, subCategory, 5);
      },
    });
  }

  public returnFromPortal(): void {
    const url = new URL(window.location.href);
    url.searchParams.delete('sub');
    window.history.replaceState({}, '', url.toString());

    gsap.to(this.hallState, {
      camOffsetX: 0,
      camOffsetZ: 0,
      duration: 0.75,
      ease: 'power3.out',
      onComplete: () => {
        this.hallState.portalLocked = false;
        this.lenis.start();
      },
    });
  }

  private checkInitialReturnState(): void {
    const params = new URLSearchParams(window.location.search);
    if (params.get('act') === '5') {
      const gateCode = params.get('gate');
      const foundIdx = REALMS.findIndex((r) => r.code === gateCode);
      const targetIdx = foundIdx >= 0 ? foundIdx : 0;
      this.hallState.yaw = targetIdx * HALL_STEP;
      this.hallState.targetYaw = targetIdx * HALL_STEP;
      this.hallState.pitch = 0.08;
      this.hallState.targetPitch = 0.08;
      this.hallState.gateIdx = targetIdx;

      const maxScroll = Math.max(
        1,
        this.scrollTrackEl.offsetHeight - window.innerHeight,
      );
      window.scrollTo(0, maxScroll * 0.96);
      this.applyScrollProgress(0.96);
    }
  }

  // ===========================================================================
  // Events & Pointer Controls
  // ===========================================================================
  private bindEvents(): void {
    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('click', this.onClickBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w / 2, h / 2);
    }
    this.armillaryParticleMat.uniforms.uPixelRatio.value = Math.min(
      window.devicePixelRatio,
      2,
    );
    ScrollTrigger.refresh();
  }

  private handlePointerDown(e: PointerEvent): void {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, header, aside, [data-ui-interactive="true"]')) return;

    if (this.currentAct !== 4 && this.currentAct !== 5) return;
    if (window.innerWidth < 768) return; // Keep mobile vertical scroll 100% native & smooth

    this.drag.active = true;
    this.drag.moved = false;
    this.drag.lastX = e.clientX;
    this.drag.lastY = e.clientY;
    if (this.hallSnapTimer !== null) {
      window.clearTimeout(this.hallSnapTimer);
      this.hallSnapTimer = null;
    }
    this.emitStateSnapshot(true);
  }

  private handlePointerMove(e: PointerEvent): void {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = -(e.clientY / window.innerHeight) * 2 + 1;
    this.mouse.tx = nx;
    this.mouse.ty = -ny;
    this._mouseNdc.set(nx, ny);

    // Throttled raycast for Act 1 subtle dust deflection & Act 2 monolith hover
    const now = performance.now();
    if (now - this.lastRaycastTs > 28) {
      this.lastRaycastTs = now;
      if (this.currentAct === 1) {
        this._raycaster.setFromCamera(this._mouseNdc, this.camera);
        if (this._raycaster.ray.intersectPlane(this._act1Plane, this._rayHit)) {
          this.armillaryParticleMat.uniforms.uMouse3D.value.copy(this._rayHit);
        }
      } else if (this.currentAct === 2) {
        this._raycaster.setFromCamera(this._mouseNdc, this.camera);
        const hits = this._raycaster.intersectObjects(
          this.monoliths.map((m) => m.mesh),
          false,
        );
        const hovered =
          hits.length > 0 ? ((hits[0].object.userData as { realm?: RealmItem }).realm ?? null) : null;
        if (hovered !== this.hoveredMonolithRealm) {
          this.hoveredMonolithRealm = hovered;
          this.emitStateSnapshot(true);
        }
      } else {
        if (this.hoveredMonolithRealm) this.hoveredMonolithRealm = null;
      }
    }

    if (!this.drag.active) return;
    const dx = e.clientX - this.drag.lastX;
    const dy = e.clientY - this.drag.lastY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this.drag.moved = true;
    this.drag.lastX = e.clientX;
    this.drag.lastY = e.clientY;

    if (this.currentAct === 4) {
      this.drag.targetRotY += dx * 0.0085;
      this.drag.targetRotX = THREE.MathUtils.clamp(
        this.drag.targetRotX + dy * 0.0065,
        -1.05,
        1.05,
      );
    } else if (this.currentAct === 5) {
      this.hallState.targetYaw -= dx * 0.0046;
      this.hallState.targetPitch = THREE.MathUtils.clamp(
        this.hallState.targetPitch + dy * 0.0032,
        -0.12,
        0.72,
      );
    }
  }

  private handlePointerUp(): void {
    if (!this.drag.active) return;
    if (this.currentAct === 5) {
      if (this.hallSnapTimer !== null) window.clearTimeout(this.hallSnapTimer);
      this.hallSnapTimer = window.setTimeout(() => {
        this.hallState.targetYaw =
          Math.round(this.hallState.targetYaw / HALL_STEP) * HALL_STEP;
        this.hallState.targetPitch = 0.08;
      }, 280);
    }
    this.drag.active = false;
    this.emitStateSnapshot(true);
  }

  private handleClick(e: MouseEvent): void {
    if (this.drag.moved) return;
    if (this.currentAct !== 2) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, header, aside, [data-ui-interactive="true"]')) return;

    this._mouseNdc.set(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1,
    );
    this._raycaster.setFromCamera(this._mouseNdc, this.camera);
    const hits = this._raycaster.intersectObjects(
      this.monoliths.map((m) => m.mesh),
      false,
    );
    if (hits.length > 0) {
      const realm = (hits[0].object.userData as { realm?: RealmItem }).realm;
      if (realm) {
        this.callbacks.onRealmClick(realm, undefined, 2);
      }
    }
  }

  // ===========================================================================
  // Render Loop (GPU rAF vs Software WebGL fenceSync afterDraw pacing)
  // ===========================================================================
  private startLoop(): void {
    const tick = (nowMs?: number) => {
      if (this.disposed) return;

      if (this.renderPaused) {
        this.clock.getDelta();
        this.frameId = window.setTimeout(() => tick(), 140);
        return;
      }

      const delta = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.getElapsedTime();
      this.lenis.raf(nowMs ?? performance.now());

      this.updateScene(delta, t);
      this.renderFrame();

      if (this.isSoftwareGl) {
        this.afterDraw(() => tick());
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      tick(performance.now());
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const startTs = performance.now();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        const timedOut = performance.now() - startTs > 180;
        if (state === gl.UNSIGNALED && !timedOut) {
          this.frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 8);
    } else {
      this.frameId = window.setTimeout(cb, 90);
    }
  }

  private updateScene(delta: number, t: number): void {
    const dampFast = 1 - Math.exp(-7.5 * delta);
    const dampMed = 1 - Math.exp(-4.5 * delta);

    this.mouse.x += (this.mouse.tx - this.mouse.x) * dampMed;
    this.mouse.y += (this.mouse.ty - this.mouse.y) * dampMed;

    this.inkMaterial.uniforms.uTime.value = t;

    if (this.currentAct === 1 || this.currentAct === 2) {
      // Act 1: Slow, dignified precession of ultra-fine matte antique bronze armillary rings
      this.armillaryParticleMat.uniforms.uTime.value = t;
      for (let i = 0; i < this.ringObjects.length; i++) {
        const r = this.ringObjects[i];
        r.group.rotation.z += r.sz * (delta * 60);
        r.group.rotation.x += r.sx * (delta * 60);
      }
      this.armillaryGroup.rotation.y = this.mouse.x * 0.16;
      this.armillaryGroup.rotation.x = this.mouse.y * 0.1;

      // Act 2: Subtle museum gallery float + restrained bronze frame highlight on hover
      for (let i = 0; i < this.monoliths.length; i++) {
        const m = this.monoliths[i];
        m.mesh.position.y = m.baseY + Math.sin(t * 0.62 + i * 1.1) * 0.11;
        const isHovered = this.hoveredMonolithRealm?.code === m.realm.code;
        m.frameMat.opacity += ((isHovered ? 0.78 : 0.28) - m.frameMat.opacity) * dampFast;
      }

      // Smoothly glide overhead museum track spotlights onto the current & next exhibition monoliths
      const primaryMono = this.monoliths[this.closestRealmIdx];
      if (primaryMono) {
        const pPos = primaryMono.mesh.position;
        this.gallerySpotPrimary.position.x += (pPos.x - this.gallerySpotPrimary.position.x) * dampMed;
        this.gallerySpotPrimary.position.y += (pPos.y + 8.4 - this.gallerySpotPrimary.position.y) * dampMed;
        this.gallerySpotPrimary.position.z += (pPos.z + 7.8 - this.gallerySpotPrimary.position.z) * dampMed;
        this.gallerySpotPrimary.target.position.lerp(pPos, dampMed);
        this.gallerySpotPrimary.target.updateMatrixWorld();
      }
      const nextIdx = Math.min(this.monoliths.length - 1, this.closestRealmIdx + 1);
      const secondaryMono = this.monoliths[nextIdx];
      if (secondaryMono && nextIdx !== this.closestRealmIdx) {
        const sPos = secondaryMono.mesh.position;
        this.gallerySpotSecondary.position.x += (sPos.x - this.gallerySpotSecondary.position.x) * dampMed;
        this.gallerySpotSecondary.position.y += (sPos.y + 8.4 - this.gallerySpotSecondary.position.y) * dampMed;
        this.gallerySpotSecondary.position.z += (sPos.z + 7.8 - this.gallerySpotSecondary.position.z) * dampMed;
        this.gallerySpotSecondary.target.position.lerp(sPos, dampMed);
        this.gallerySpotSecondary.target.updateMatrixWorld();
        this.gallerySpotSecondary.intensity += (1.45 - this.gallerySpotSecondary.intensity) * dampMed;
      } else {
        this.gallerySpotSecondary.intensity += (0.0 - this.gallerySpotSecondary.intensity) * dampMed;
      }

      const sway =
        this.camState.z < -18 ? Math.sin((this.camState.z + 18) * 0.045) * 1.9 : 0;
      const camX = sway + this.mouse.x * 1.05;
      const camY = 0.25 - this.mouse.y * 0.6;
      this.camera.position.set(camX, camY, this.camState.z);
      this.camera.lookAt(sway * 0.35, 0.2, this.camState.z - 22);
    } else if (this.currentAct === 3) {
      this.camera.position.set(
        this.camState.scrollX + this.mouse.x * 1.35,
        ACT3_Y - this.mouse.y * 0.65,
        this.camState.scrollZ,
      );
      this.camera.lookAt(this.camState.scrollX + this.mouse.x * 0.35, ACT3_Y, -14);

      for (let i = 0; i < this.scrollTableaus.length; i++) {
        const tb = this.scrollTableaus[i];
        tb.mesh.position.y = tb.baseY + Math.sin(t * 0.8 + i * 1.4) * 0.18;
      }
      for (let i = 0; i < this.scrollMistMats.length; i++) {
        this.scrollMistMats[i].uniforms.uTime.value = t;
      }
      for (let i = 0; i < this.scrollShaderMats.length; i++) {
        this.scrollShaderMats[i].uniforms.uTime.value = t;
      }
      for (let i = 0; i < this.qiyunNodes.length; i++) {
        const s = 1 + Math.sin(t * 2.1 + i * 1.2) * 0.14;
        this.qiyunNodes[i].ring.scale.setScalar(s);
      }
    } else if (this.currentAct === 4) {
      this.camera.position.set(
        -0.9 + this.mouse.x * 0.32,
        ACT4_Y + 0.55 - this.mouse.y * 0.28,
        10.4 - this.ascendFactor * 2.6,
      );
      this.camera.lookAt(-0.35, ACT4_Y + this.ascendFactor * 2.6, 0);

      if (!this.drag.active) {
        this.drag.targetRotY += (0.0028 + this.ascendFactor * 0.016) * (delta * 60);
      }
      this.drag.curRotY += (this.drag.targetRotY - this.drag.curRotY) * dampFast;
      this.drag.curRotX += (this.drag.targetRotX - this.drag.curRotX) * dampFast;

      this.artifactPivot.rotation.y = this.drag.curRotY;
      this.artifactPivot.rotation.x = this.drag.curRotX;
      this.artifactPivot.position.y =
        Math.sin(t * 1.05) * 0.12 + this.ascendFactor * 3.6;
      this.artifactPivot.scale.setScalar(1 + this.ascendFactor * 1.3);

      this.pedestalRing.rotation.z = t * 0.12;
      this.pedestalRingInner.rotation.z = -t * 0.18;

      const targetE =
        this.manualExplodeOverride !== null
          ? this.manualExplodeOverride
          : this.scrollExplodeFactor;
      this.smoothExplode += (targetE - this.smoothExplode) * dampFast;

      const totalSpread = this.smoothExplode + this.ascendFactor * 1.75;
      const activeSet = this.artifactModels[this.currentModelIdx];
      const projected: ProjectedAnnotation[] = [];

      for (let i = 0; i < activeSet.pieces.length; i++) {
        const piece = activeSet.pieces[i];
        this._vec3.copy(piece.basePos).addScaledVector(piece.explodeOffset, totalSpread);
        piece.mesh.position.copy(this._vec3);

        if (piece.annotation && this.smoothExplode > 0.22 && this.ascendFactor < 0.15) {
          piece.mesh.getWorldPosition(this._vec3b);
          this._vec3b.project(this.camera);
          const sx = (this._vec3b.x * 0.5 + 0.5) * window.innerWidth;
          const sy = (-this._vec3b.y * 0.5 + 0.5) * window.innerHeight;
          const op = THREE.MathUtils.clamp((this.smoothExplode - 0.22) * 2.4, 0, 1);
          projected.push({
            id: `${this.currentModelIdx}-${piece.annotation.code}`,
            code: piece.annotation.code,
            label: piece.annotation.label,
            detail: piece.annotation.detail,
            x: sx,
            y: sy,
            opacity: op,
          });
        }
      }
      this.callbacks.onAnnotationsUpdate(projected);
    } else if (this.currentAct === 5) {
      this.hallState.yaw += (this.hallState.targetYaw - this.hallState.yaw) * dampFast;
      this.hallState.pitch +=
        (this.hallState.targetPitch - this.hallState.pitch) * dampFast;

      const camX = this.hallState.camOffsetX;
      const camY = ACT5_Y + 0.55;
      const camZ = this.hallState.camOffsetZ;
      this.camera.position.set(camX, camY, camZ);

      const dirX = Math.sin(this.hallState.yaw) * Math.cos(this.hallState.pitch);
      const dirY = Math.sin(this.hallState.pitch);
      const dirZ = -Math.cos(this.hallState.yaw) * Math.cos(this.hallState.pitch);
      this.camera.lookAt(camX + dirX * 12, camY + dirY * 12, camZ + dirZ * 12);

      // Slow sacred rotation of gilded Caisson Dome & rising golden dust
      this.domeGroup.rotation.y = t * 0.085;
      this.godRayMat.uniforms.uTime.value = t;
      this.hallDust.rotation.y = -t * 0.032;

      const idx = ((Math.round(this.hallState.yaw / HALL_STEP) % 8) + 8) % 8;
      if (idx !== this.hallState.gateIdx) {
        this.hallState.gateIdx = idx;
        this.callbacks.onGateChange(idx);
        this.emitStateSnapshot(true);
      }

      // Smoothly slide open the carved lattice doors of the currently centered gate
      for (let i = 0; i < this.hallGates.length; i++) {
        const g = this.hallGates[i];
        const open = i === this.hallState.gateIdx;
        const targetLeft = open ? -3.6 : -1.6;
        const targetRight = open ? 3.6 : 1.6;
        g.leftDoor.position.x += (targetLeft - g.leftDoor.position.x) * dampFast;
        g.rightDoor.position.x += (targetRight - g.rightDoor.position.x) * dampFast;
      }
    }

    if (this.currentAct !== 4) {
      this.callbacks.onAnnotationsUpdate([]);
    }

    if (Math.abs(this.camera.fov - this.camState.fov) > 0.04) {
      this.camera.fov += (this.camState.fov - this.camera.fov) * dampFast;
      this.camera.updateProjectionMatrix();
    }

    this._currentBg.lerp(this._targetBg, dampMed);
    if (this.scene.fog) {
      this.scene.fog.color.copy(this._currentBg);
    }
    this.renderer.setClearColor(this._currentBg, 1);

    // Periodically sync live numeric HUD readouts (explode % etc.)
    const now = performance.now();
    if (now - this.lastUiEmitTs > 50) {
      this.emitStateSnapshot(false);
    }
  }

  private renderFrame(): void {
    this.renderer.clear();
    if (this.composer && !this.isSoftwareGl) {
      // Zero bloom in darkroom Acts 1-2 and silk Act 3 so hairlines & paintings remain razor-crisp without glare
      if (this.bloomPass) {
        this.bloomPass.strength = this.currentAct <= 3 ? 0.0 : 0.28;
      }
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    // Render full-screen GLSL fBM Ink-Wash transition pass cleanly on top when active
    if (this.inkMaterial.uniforms.uProgress.value > 0.002) {
      this.renderer.clearDepth();
      this.renderer.render(this.inkScene, this.inkCamera);
    }
  }

  private emitStateSnapshot(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastUiEmitTs < 36) return;
    this.lastUiEmitTs = now;

    const p = this.masterProgress;
    let hudDepthLabel = `游历进度 ${String(Math.round(p * 100)).padStart(2, '0')}%`;
    if (this.currentAct === 1) {
      hudDepthLabel = `浑天入轨 ${String(Math.round(THREE.MathUtils.clamp(p / 0.09, 0, 1) * 100)).padStart(2, '0')}%`;
    } else if (this.currentAct === 2) {
      hudDepthLabel = `第 ${REALMS[this.closestRealmIdx].id} / 08 境`;
    } else if (this.currentAct === 3) {
      const sp = THREE.MathUtils.clamp((p - 0.39) / 0.21, 0, 1);
      hudDepthLabel = `画卷游历 ${String(Math.round(sp * 100)).padStart(2, '0')}%`;
    } else if (this.currentAct === 4) {
      hudDepthLabel = `解构进度 ${String(Math.round(this.smoothExplode * 100)).padStart(2, '0')}%`;
    } else if (this.currentAct === 5) {
      hudDepthLabel = `第 ${REALMS[this.hallState.gateIdx].id} / 08 门`;
    }

    this.callbacks.onStateChange({
      act: this.currentAct,
      progress: p,
      act1Progress: THREE.MathUtils.clamp(p / 0.09, 0, 1),
      closestRealmIdx: this.closestRealmIdx,
      scrollChapterIdx: this.scrollChapterIdx,
      scrollRulerPct: THREE.MathUtils.clamp((p - 0.39) / 0.21, 0, 1),
      explodePct: this.smoothExplode,
      ascendFactor: this.ascendFactor,
      darkIrisOpacity: this.darkIrisOpacity,
      hallFlashOpacity: this.hallFlashOpacity,
      gateIdx: this.hallState.gateIdx,
      hudDepthLabel,
      isSilkTheme: this.isSilkTheme,
      isDragging: this.drag.active,
      isDragMode: this.currentAct === 4 || this.currentAct === 5,
      hoveredMonolithRealm: this.hoveredMonolithRealm,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    if (this.hallSnapTimer !== null) window.clearTimeout(this.hallSnapTimer);

    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('click', this.onClickBound);

    this.scrollTrigger?.kill();
    this.lenis?.destroy();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.LineSegments) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m?.dispose());
      }
    });
    this.inkMaterial?.dispose();
    this.composer?.dispose();
    this.renderer?.dispose();
    if (this.renderer?.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    document.body.classList.remove('theme-silk');
  }
}
