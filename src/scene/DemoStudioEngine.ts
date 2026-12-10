import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Act0Starfield } from './acts/Act0Starfield';
import { ObservatoryScene } from './acts/ObservatoryScene';
import { Act1Myth } from './acts/Act1Myth';
import { Act2Suishi } from './acts/Act2Suishi';
import { Act3Yingzao } from './acts/Act3Yingzao';
import { Act4Danqing } from './acts/Act4Danqing';
import { Act5Huafu } from './acts/Act5Huafu';
import { Act6Liyuan } from './acts/Act6Liyuan';
import { Act7Zhenxiu } from './acts/Act7Zhenxiu';
import { Act8Baigong } from './acts/Act8Baigong';
import { DemoActId, DemoActModule, DemoActStatus } from './acts/types';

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

function createActModule(id: DemoActId): DemoActModule {
  switch (id) {
    case 'starfield':
      return new Act0Starfield();
    case 'observatory':
      return new ObservatoryScene();
    case 'myth':
      return new Act1Myth();
    case 'suishi':
      return new Act2Suishi();
    case 'yingzao':
      return new Act3Yingzao();
    case 'danqing':
      return new Act4Danqing();
    case 'huafu':
      return new Act5Huafu();
    case 'liyuan':
      return new Act6Liyuan();
    case 'zhenxiu':
      return new Act7Zhenxiu();
    case 'baigong':
      return new Act8Baigong();
  }
}

export interface DemoEngineCallbacks {
  onStatus: (status: DemoActStatus, progress: number) => void;
}

export class DemoStudioEngine {
  private container: HTMLElement;
  private callbacks: DemoEngineCallbacks;
  private isSoftwareGl: boolean;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private modules = new Map<DemoActId, DemoActModule>();
  private activeModule: DemoActModule | null = null;
  private activeId: DemoActId = 'starfield';

  // Smooth interactive state
  private targetProgress = 0;
  private smoothProgress = 0;
  private autoPlay = false;
  private autoPlayDir = 1;

  private mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  private drag = {
    active: false,
    lastX: 0,
    lastY: 0,
    targetYaw: 0,
    targetPitch: 0,
    yaw: 0,
    pitch: 0,
  };

  private lastEmitTs = 0;
  private bgColor = new THREE.Color('#050814');

  // Bound listeners
  private onResizeBound: () => void;
  private onWheelBound: (e: WheelEvent) => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: () => void;

  constructor(
    container: HTMLElement,
    initialAct: DemoActId,
    callbacks: DemoEngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.onResizeBound = this.handleResize.bind(this);
    this.onWheelBound = this.handleWheel.bind(this);
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);

    this.initRenderer();
    this.bindEvents();
    this.selectAct(initialAct);
    this.startLoop();
  }

  private initRenderer(): void {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x050814, 0.0);

    this.camera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / window.innerHeight,
      0.1,
      320,
    );
    this.camera.position.set(0, 0, 14);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(this.bgColor, 1);

    const canvas = this.renderer.domElement;
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.display = 'block';
    canvas.style.zIndex = '1';
    this.container.appendChild(canvas);

    // Studio PMREM for rich PBR gold/enamel/celadon reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2),
        0.45,
        0.55,
        0.68,
      );
      this.composer.addPass(this.bloomPass);
    }
  }

  public selectAct(id: DemoActId): void {
    if (this.activeModule) {
      this.activeModule.onExit();
      this.activeModule.group.visible = false;
    }

    let mod = this.modules.get(id);
    if (!mod) {
      mod = createActModule(id);
      this.modules.set(id, mod);
      this.scene.add(mod.group);
    }

    this.activeId = id;
    this.activeModule = mod;
    mod.group.visible = true;

    // Reset smooth progress & drag cleanly per act
    this.targetProgress = 0;
    this.smoothProgress = 0;
    this.autoPlayDir = 1;
    this.drag.targetYaw = 0;
    this.drag.targetPitch = 0;
    this.drag.yaw = 0;
    this.drag.pitch = 0;

    // Apply act atmosphere
    this.bgColor.set(mod.backgroundHex);
    this.renderer.setClearColor(this.bgColor, 1);
    this.renderer.toneMappingExposure = mod.exposure;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(this.bgColor);
      this.scene.fog.density = mod.fogDensity;
    }
    if (this.bloomPass) {
      this.bloomPass.strength = mod.bloomStrength;
      this.bloomPass.threshold = mod.bloomThreshold;
    }
    document.body.classList.toggle('theme-silk', mod.isLightTheme);

    mod.onEnter({
      scene: this.scene,
      camera: this.camera,
      renderer: this.renderer,
      maxAniso: this.renderer.capabilities.getMaxAnisotropy(),
    });
    this.lastEmitTs = 0;
  }

  public setProgress(p: number): void {
    this.targetProgress = THREE.MathUtils.clamp(p, 0, 1);
  }

  public setAutoPlay(enabled: boolean): void {
    this.autoPlay = enabled;
  }

  public triggerActAction(action: string, payload?: unknown): void {
    this.activeModule?.triggerAction?.(action, payload);
  }

  public getActiveId(): DemoActId {
    return this.activeId;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('wheel', this.onWheelBound, { passive: false });
    window.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
    this.bloomPass?.resolution.set(w / 2, h / 2);
  }

  private handleWheel(e: WheelEvent): void {
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-allow-scroll="true"]')) return;
    e.preventDefault();
    this.autoPlay = false;
    this.targetProgress = THREE.MathUtils.clamp(
      this.targetProgress + e.deltaY * 0.00055,
      0,
      1,
    );
  }

  private handlePointerDown(e: PointerEvent): void {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, [data-ui-interactive="true"]')) return;
    if (!this.activeModule?.supportsDrag) return;
    this.drag.active = true;
    this.drag.lastX = e.clientX;
    this.drag.lastY = e.clientY;
  }

  private handlePointerMove(e: PointerEvent): void {
    this.mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    this.mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;

    if (!this.drag.active) return;
    const dx = e.clientX - this.drag.lastX;
    const dy = e.clientY - this.drag.lastY;
    this.drag.lastX = e.clientX;
    this.drag.lastY = e.clientY;
    this.drag.targetYaw += dx * 0.008;
    this.drag.targetPitch = THREE.MathUtils.clamp(
      this.drag.targetPitch + dy * 0.006,
      -0.95,
      0.95,
    );
  }

  private handlePointerUp(): void {
    this.drag.active = false;
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      const delta = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();
      const damp = 1 - Math.exp(-7.5 * delta);

      if (this.autoPlay) {
        this.targetProgress += delta * 0.085 * this.autoPlayDir;
        if (this.targetProgress >= 1) {
          this.targetProgress = 1;
          this.autoPlayDir = -1;
        } else if (this.targetProgress <= 0) {
          this.targetProgress = 0;
          this.autoPlayDir = 1;
        }
      }

      this.smoothProgress += (this.targetProgress - this.smoothProgress) * damp;
      this.mouse.x += (this.mouse.tx - this.mouse.x) * (1 - Math.exp(-5 * delta));
      this.mouse.y += (this.mouse.ty - this.mouse.y) * (1 - Math.exp(-5 * delta));
      this.drag.yaw += (this.drag.targetYaw - this.drag.yaw) * damp;
      this.drag.pitch += (this.drag.targetPitch - this.drag.pitch) * damp;

      if (this.activeModule) {
        const status = this.activeModule.update({
          delta,
          elapsed,
          progress: this.smoothProgress,
          mouseX: this.mouse.x,
          mouseY: this.mouse.y,
          dragYaw: this.drag.yaw,
          dragPitch: this.drag.pitch,
          isDragging: this.drag.active,
          camera: this.camera,
          viewportW: window.innerWidth,
          viewportH: window.innerHeight,
        });

        const now = performance.now();
        if (now - this.lastEmitTs > 42) {
          this.lastEmitTs = now;
          this.callbacks.onStatus(status, this.smoothProgress);
        }
      }

      if (this.composer && !this.isSoftwareGl && this.activeModule && this.activeModule.bloomStrength > 0.01) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      this.frameId = requestAnimationFrame(tick);
    };

    this.frameId = requestAnimationFrame(tick);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('wheel', this.onWheelBound);
    window.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);

    this.modules.forEach((m) => m.dispose());
    this.modules.clear();
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    document.body.classList.remove('theme-silk');
  }
}
