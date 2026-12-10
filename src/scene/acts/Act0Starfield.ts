import * as THREE from 'three';
import {
  ActContext,
  ActUpdateParams,
  DemoActModule,
  DemoActStatus,
} from './types';
import { createTextSprite, disposeObject3D } from './actHelpers';

/**
 * Shared Dunhuang Mineral-Pigment Milky Way & Nebula Sky Dome Shader
 */
export function createDunhuangSkyDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec3 vDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = p * 2.04 + vec3(0.12, -0.07, 0.09);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float t = uTime * 0.018;

        // Deep obsidian-to-indigo zenith gradient
        vec3 colObsidian = vec3(0.018, 0.028, 0.068);
        vec3 colIndigo   = vec3(0.045, 0.088, 0.195);
        vec3 colAzurite  = vec3(0.105, 0.365, 0.545); // 石青
        vec3 colMalachite= vec3(0.110, 0.485, 0.455); // 孔雀绿
        vec3 colCinnabar = vec3(0.765, 0.240, 0.165); // 朱砂
        vec3 colGoldLeaf = vec3(0.955, 0.790, 0.485); // 泥金

        float elev = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 sky = mix(colObsidian, colIndigo, smoothstep(0.15, 0.85, elev));

        // Tilted galactic band across the celestial dome
        float bandCoord = dot(d, normalize(vec3(0.42, 0.84, -0.34)));
        float bandMask = exp(-bandCoord * bandCoord * 7.5);

        float n1 = fbm(d * 3.1 + vec3(t, -t * 0.6, t * 0.4));
        float n2 = fbm(d * 6.4 - vec3(t * 0.8, t * 0.5, 0.0) + n1 * 1.4);
        float dustRift = smoothstep(0.46, 0.72, fbm(d * 8.0 + vec3(0.0, t, 0.0)));

        // Azurite & malachite mineral nebula veins
        float azuriteMask = bandMask * smoothstep(0.32, 0.78, n1);
        float malachiteMask = bandMask * smoothstep(0.44, 0.82, n2);
        sky += colAzurite * azuriteMask * 0.68 * uIntensity;
        sky += colMalachite * malachiteMask * 0.48 * uIntensity;

        // Subtle southern vermilion / phoenix nebula accent
        float vermilionZone = smoothstep(0.15, 0.88, dot(d, normalize(vec3(-0.65, 0.25, -0.7)))) * smoothstep(0.48, 0.84, n2);
        sky += colCinnabar * vermilionZone * 0.36 * uIntensity;

        // Gold-leaf cosmic dust filaments along bright nebula ridges
        float goldRidge = bandMask * smoothstep(0.62, 0.86, n2) * (1.0 - dustRift * 0.6);
        sky += colGoldLeaf * goldRidge * 0.42 * uIntensity;

        // Dark cosmic rift carve-out for dramatic contrast
        sky *= mix(1.0, 0.52, bandMask * dustRift * 0.75);

        // Subtle fine background star speckle
        float microStar = pow(hash(floor(d * 290.0)), 22.0);
        sky += vec3(0.95, 0.92, 0.86) * microStar * 1.4;

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
}

/**
 * Shared Spectral Twinkling Starfield Shader (realistic star magnitudes + 4-pt glow)
 */
export function createSpectralStarPoints(count: number, minR: number, maxR: number): {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
} {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const palette = [
    new THREE.Color('#FFF8E7'), // Ivory
    new THREE.Color('#CBE4FF'), // Blue-white
    new THREE.Color('#FFE0A3'), // Gold
    new THREE.Color('#9FE2E0'), // Jade-cyan
    new THREE.Color('#FFB88A'), // Amber
  ];

  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = minR + Math.random() * (maxR - minR);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const isBright = Math.random() < 0.085;
    sizes[i] = isBright ? 4.5 + Math.random() * 5.2 : 1.2 + Math.random() * 2.4;
    phases[i] = Math.random() * Math.PI * 2;

    const c = palette[Math.floor(Math.random() * palette.length)];
    const boost = isBright ? 1.35 : 0.85;
    colors[i * 3] = Math.min(1.5, c.r * boost);
    colors[i * 3 + 1] = Math.min(1.5, c.g * boost);
    colors[i * 3 + 2] = Math.min(1.5, c.b * boost);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPixelRatio;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vIsBright;

      void main() {
        vColor = aColor;
        vTwinkle = 0.65 + 0.35 * sin(uTime * (1.2 + fract(aPhase) * 2.4) + aPhase);
        vIsBright = step(4.2, aSize);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (52.0 / max(18.0, -mv.z));
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vIsBright;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        float core = exp(-d * d * 26.0);
        float halo = smoothstep(0.5, 0.0, d) * 0.42;

        // Crisp 4-point diffraction star-spike for hero stars
        float spikeX = exp(-abs(uv.y) * 28.0) * smoothstep(0.5, 0.0, abs(uv.x));
        float spikeY = exp(-abs(uv.x) * 28.0) * smoothstep(0.5, 0.0, abs(uv.y));
        float spikes = (spikeX + spikeY) * 0.62 * vIsBright;

        float lum = (core + halo + spikes) * vTwinkle;
        gl_FragColor = vec4(vColor * (1.0 + vIsBright * 0.55), clamp(lum, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  return { points: new THREE.Points(geo, material), material };
}

interface ShootingStar {
  line: THREE.Line;
  mat: THREE.LineBasicMaterial;
  start: THREE.Vector3;
  dir: THREE.Vector3;
  age: number;
  duration: number;
  cooldown: number;
  length: number;
}

export class Act0Starfield implements DemoActModule {
  public id = 'starfield' as const;
  public backgroundHex = '#050814';
  public fogDensity = 0.0;
  public bloomStrength = 0.52;
  public bloomThreshold = 0.62;
  public exposure = 1.08;
  public isLightTheme = false;
  public supportsDrag = false;
  public group = new THREE.Group();

  private skyMat!: THREE.ShaderMaterial;
  private starMat!: THREE.ShaderMaterial;
  private foregroundDust!: THREE.Points;
  private constellationGroup = new THREE.Group();
  private meteors: ShootingStar[] = [];
  private initialized = false;

  public onEnter(ctx: ActContext): void {
    if (!this.initialized) {
      this.build();
      this.initialized = true;
    }
    ctx.camera.fov = 52;
    ctx.camera.updateProjectionMatrix();
  }

  public onExit(): void {}

  private build(): void {
    // 1. Dunhuang Mineral-Pigment Sky Dome
    this.skyMat = createDunhuangSkyDomeMaterial();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 32), this.skyMat);
    this.group.add(dome);

    // 2. 4,000 Spectral Twinkling Stars
    const stars = createSpectralStarPoints(4000, 52, 108);
    this.starMat = stars.material;
    this.group.add(stars.points);

    // 3. 28 Lunar Mansions Celestial Star Chart Overlay (delicate golden meridian arcs & asterisms)
    const chartRadius = 62;
    const radialVerts: number[] = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      for (let seg = 0; seg < 14; seg++) {
        const lat0 = (seg / 14) * 1.18 + 0.12;
        const lat1 = ((seg + 0.55) / 14) * 1.18 + 0.12;
        const r0 = Math.sin(lat0) * chartRadius;
        const y0 = Math.cos(lat0) * chartRadius;
        const r1 = Math.sin(lat1) * chartRadius;
        const y1 = Math.cos(lat1) * chartRadius;
        radialVerts.push(
          Math.cos(a) * r0, y0, Math.sin(a) * r0,
          Math.cos(a) * r1, y1, Math.sin(a) * r1,
        );
      }
    }
    const radialGeo = new THREE.BufferGeometry();
    radialGeo.setAttribute('position', new THREE.Float32BufferAttribute(radialVerts, 3));
    const radialLines = new THREE.LineSegments(
      radialGeo,
      new THREE.LineBasicMaterial({
        color: 0xd4b278,
        transparent: true,
        opacity: 0.11,
      }),
    );
    this.constellationGroup.add(radialLines);

    // Concentric celestial rings (Ziwei Enclosure / 28 Mansions Equator)
    [0.34, 0.72, 1.1].forEach((lat, idx) => {
      const ringR = Math.sin(lat) * chartRadius;
      const ringY = Math.cos(lat) * chartRadius;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 96; s++) {
        const a = (s / 96) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * ringR, ringY, Math.sin(a) * ringR));
      }
      const ringLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({
          color: idx === 1 ? 0x5cc4c0 : 0xd4b278,
          transparent: true,
          opacity: idx === 1 ? 0.2 : 0.14,
        }),
      );
      this.constellationGroup.add(ringLine);
    });

    // Stylized Asterism constellation segments across the front sky
    const asterismVerts: number[] = [];
    const starNodes: THREE.Vector3[] = [];
    for (let q = 0; q < 7; q++) {
      const baseAngle = -Math.PI * 0.92 + q * 0.34;
      const baseElev = 0.42 + Math.sin(q * 1.7) * 0.24;
      let prev: THREE.Vector3 | null = null;
      for (let k = 0; k < 5; k++) {
        const a = baseAngle + k * 0.062 + Math.sin(k * 2.3 + q) * 0.025;
        const elev = baseElev + Math.cos(k * 1.9 + q) * 0.09;
        const r = Math.sin(elev) * (chartRadius - 2);
        const p = new THREE.Vector3(
          Math.cos(a) * r,
          Math.cos(elev) * (chartRadius - 2) * 0.72 - 12,
          Math.sin(a) * r,
        );
        starNodes.push(p);
        if (prev) {
          asterismVerts.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
        }
        prev = p;
      }
    }
    const astGeo = new THREE.BufferGeometry();
    astGeo.setAttribute('position', new THREE.Float32BufferAttribute(asterismVerts, 3));
    const astLines = new THREE.LineSegments(
      astGeo,
      new THREE.LineBasicMaterial({
        color: 0xf4d48c,
        transparent: true,
        opacity: 0.38,
      }),
    );
    this.constellationGroup.add(astLines);

    // Bright constellation jewels
    const jewelGeo = new THREE.SphereGeometry(0.28, 12, 10);
    const jewelMat = new THREE.MeshBasicMaterial({ color: 0xfff2cc });
    starNodes.forEach((p, idx) => {
      if (idx % 2 === 0) {
        const m = new THREE.Mesh(jewelGeo, jewelMat);
        m.position.copy(p);
        this.constellationGroup.add(m);
      }
    });

    // Subtle directional Four-Symbols Labels in upper sky
    const quadLabels = [
      { text: '东方苍龙 · 角亢氐房心尾箕', pos: [-28, 13, -44], color: '#78D6CE' },
      { text: '南方朱雀 · 井鬼柳星张翼轸', pos: [26, 15, -42], color: '#F0917A' },
      { text: '紫微垣 · 北极帝星', pos: [0, 26, -46], color: '#F5D692' },
    ];
    quadLabels.forEach((q) => {
      const sp = createTextSprite(q.text, q.color, 22);
      sp.position.set(q.pos[0], q.pos[1], q.pos[2]);
      sp.scale.set(11.5, 4.2, 1);
      (sp.material as THREE.SpriteMaterial).opacity = 0.62;
      this.constellationGroup.add(sp);
    });

    // Tilt celestial pole cleanly so Polaris & rings frame the view heroically
    this.constellationGroup.rotation.x = 0.62;
    this.group.add(this.constellationGroup);

    // 4. Foreground Drifting Gold-Leaf Bokeh Stardust (85 particles for depth)
    const dustCount = 85;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 44;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 26;
      dustPos[i * 3 + 2] = -6 - Math.random() * 28;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    this.foregroundDust = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        color: 0xf4cf84,
        size: 0.24,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.group.add(this.foregroundDust);

    // 5. Dynamic Shooting Stars (5 periodic meteors)
    for (let i = 0; i < 5; i++) {
      const g = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(0, 0, -1),
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: i % 2 === 0 ? 0xffe8b0 : 0x9cf0ee,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(g, mat);
      this.group.add(line);
      this.meteors.push({
        line,
        mat,
        start: new THREE.Vector3(),
        dir: new THREE.Vector3(),
        age: 0,
        duration: 1.1 + Math.random() * 0.7,
        cooldown: 0.8 + i * 1.4,
        length: 6 + Math.random() * 5,
      });
    }
  }

  private resetMeteor(m: ShootingStar): void {
    m.start.set(
      (Math.random() - 0.5) * 65,
      10 + Math.random() * 22,
      -42 - Math.random() * 18,
    );
    m.dir
      .set(
        (Math.random() < 0.5 ? -1 : 1) * (0.75 + Math.random() * 0.45),
        -0.38 - Math.random() * 0.3,
        (Math.random() - 0.5) * 0.2,
      )
      .normalize();
    m.age = 0;
    m.duration = 0.85 + Math.random() * 0.65;
    m.cooldown = 2.2 + Math.random() * 4.5;
  }

  public update(p: ActUpdateParams): DemoActStatus {
    this.skyMat.uniforms.uTime.value = p.elapsed;
    this.starMat.uniforms.uTime.value = p.elapsed;

    // Gentle celestial dome rotation
    this.constellationGroup.rotation.y = p.elapsed * 0.014 + p.progress * 0.45;
    this.foregroundDust.rotation.y = -p.elapsed * 0.012;
    this.foregroundDust.position.x = -p.mouseX * 1.6;
    this.foregroundDust.position.y = p.mouseY * 0.9;

    // Update shooting stars
    for (const m of this.meteors) {
      if (m.cooldown > 0) {
        m.cooldown -= p.delta;
        m.mat.opacity = 0;
        if (m.cooldown <= 0) this.resetMeteor(m);
      } else {
        m.age += p.delta;
        const u = m.age / m.duration;
        if (u >= 1) {
          m.mat.opacity = 0;
          m.cooldown = 2.5 + Math.random() * 4.5;
        } else {
          const dist = u * 36;
          const head = m.start.clone().addScaledVector(m.dir, dist);
          const tail = head.clone().addScaledVector(m.dir, -m.length * Math.sin(u * Math.PI));
          const attr = m.line.geometry.getAttribute('position') as THREE.BufferAttribute;
          attr.setXYZ(0, tail.x, tail.y, tail.z);
          attr.setXYZ(1, head.x, head.y, head.z);
          attr.needsUpdate = true;
          m.mat.opacity = Math.sin(u * Math.PI) * 0.92;
        }
      }
    }

    // Camera glides smoothly into the galaxy river as scroll progress advances
    const camZ = THREE.MathUtils.lerp(18, -8, p.progress);
    const camY = THREE.MathUtils.lerp(0.6, 3.8, p.progress) - p.mouseY * 1.1;
    const camX = p.mouseX * 1.8;
    p.camera.position.set(camX, camY, camZ);
    p.camera.lookAt(p.mouseX * 0.5, 2.2 + p.progress * 2.4, camZ - 35);

    const targetFov = THREE.MathUtils.lerp(52, 62, p.progress);
    if (Math.abs(p.camera.fov - targetFov) > 0.05) {
      p.camera.fov += (targetFov - p.camera.fov) * 0.08;
      p.camera.updateProjectionMatrix();
    }

    return {
      eyebrow: '序幕 · 穹宇星河',
      title: '华夏八境',
      subtitle: '仰观星汉垂象 · 俯察八境山河',
      progressLabel: `星河漫游 ${String(Math.round(p.progress * 100)).padStart(2, '0')}%`,
      hint: '滑动滚轮潜入星河 · 点击右下角微型浑天仪进入专属观象台',
      isLightTheme: false,
      supportsDrag: false,
      extraBadge: '二十八宿 · 敦煌岩彩星穹',
    };
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
