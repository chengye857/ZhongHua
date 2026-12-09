import * as THREE from 'three';

/**
 * Act 1: Ultra-Restrained Antique Bronze Dust Motes along Armillary Orbits
 * Uses calm normal alpha blending (no blinding additive glare) and gentle pointer deflection.
 */
export function createArmillaryParticleMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMouse3D: { value: new THREE.Vector3(999, 999, 0) },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uMouse3D;
      uniform float uPixelRatio;

      attribute float aRandom;
      attribute float aSize;
      attribute vec3 aColor;

      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vColor = aColor;
        vec3 pos = position;

        // Quiet micro-drift like museum dust suspended in still darkroom air
        float wave = sin(uTime * 0.65 + aRandom * 6.2831);
        pos.z += wave * 0.04;
        pos.y += cos(uTime * 0.45 + aRandom * 12.56) * 0.025;

        // Gentle cursor deflection in world space
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vec3 diff = worldPos.xyz - uMouse3D;
        float dist = length(diff);
        float radius = 2.1;

        if (dist < radius && dist > 0.0001) {
          float strength = smoothstep(radius, 0.0, dist);
          vec3 pushDir = normalize(diff);
          worldPos.xyz += pushDir * strength * 0.72;
          vAlpha = 0.28 + strength * 0.14;
        } else {
          vAlpha = 0.18 + wave * 0.06;
        }

        vec4 mvPosition = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aSize * uPixelRatio * (11.5 / max(2.5, -mvPosition.z));
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.08, d);
        gl_FragColor = vec4(vColor, soft * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
}

/**
 * Act 2 -> Act 3: Full-Screen GLSL fBM Ink-Wash Dawn Transition Shader
 * Mineral celadon (#2E5A58) ink edges blooming into antique Xuan silk (#EAE2D0)
 */
export function createInkTransitionMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uTime;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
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
        if (uProgress <= 0.001 || uProgress >= 0.999) discard;

        // Symmetric bell curve: 0 -> 1 at 0.52 -> 0 at 1.0
        float inPhase = smoothstep(0.0, 0.52, uProgress);
        float outPhase = 1.0 - smoothstep(0.56, 1.0, uProgress);
        float cover = min(inPhase, outPhase);

        float n = fbm(vUv * 4.2 + vec2(uTime * 0.04, -uTime * 0.02));
        float radial = length((vUv - 0.5) * vec2(1.35, 1.0));
        float field = mix(n, radial * 0.85 + n * 0.35, 0.4);

        float threshold = cover * 1.42;
        float alpha = smoothstep(field - 0.14, field + 0.04, threshold);
        if (alpha < 0.01) discard;

        float edgeBand = smoothstep(field - 0.16, field - 0.02, threshold) * (1.0 - smoothstep(field + 0.02, field + 0.18, threshold));
        vec3 celadon = vec3(0.180, 0.353, 0.345); // #2E5A58
        vec3 antiqueGold = vec3(0.784, 0.663, 0.494); // #C8A97E
        vec3 silk = vec3(0.918, 0.886, 0.816); // #EAE2D0

        vec3 col = mix(silk, celadon, edgeBand * 0.88);
        col = mix(col, antiqueGold, smoothstep(0.45, 0.72, n) * edgeBand * 0.45);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
}

/**
 * Act 3: Shanshui Scroll Layer with Edge Perlin-Noise Dissolve (Act 3 -> Act 4)
 */
export function createScrollLayerMaterial(
  map: THREE.Texture,
  opacity = 1.0,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uDissolve: { value: 0.0 },
      uOpacity: { value: opacity },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uDissolve;
      uniform float uOpacity;
      uniform float uTime;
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

      void main() {
        vec4 tex = texture2D(uMap, vUv);
        if (tex.a < 0.01) discard;

        float n = noise(vUv * 12.0 + vec2(uTime * 0.05, 0.0)) * 0.65 + noise(vUv * 26.0) * 0.35;
        float distEdge = 1.0 - min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)) * 2.0;
        float dissolveMask = n * 0.72 + distEdge * 0.28;

        if (uDissolve > 0.001 && dissolveMask < uDissolve * 1.15) {
          discard;
        }

        // Subtle golden dust rim along dissolving edge
        float rim = smoothstep(uDissolve * 1.15, uDissolve * 1.15 + 0.08, dissolveMask);
        vec3 col = mix(vec3(0.83, 0.70, 0.47), tex.rgb, mix(1.0, rim, step(0.01, uDissolve)));
        gl_FragColor = vec4(col, tex.a * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}

/**
 * Act 1/2/3: Flowing Cloud Sea & River Ripple GLSL Shader
 * Keeps clouds and mist subtly alive even when user stops scrolling.
 */
export function createFlowingMistShaderMaterial(
  tintHex: number,
  speed = 0.025,
  opacity = 0.48,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(tintHex) },
      uSpeed: { value: speed },
      uOpacity: { value: opacity },
      uDissolve: { value: 0 },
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
      uniform vec3 uColor;
      uniform float uSpeed;
      uniform float uOpacity;
      uniform float uDissolve;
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

      void main() {
        vec2 uv = vec2(vUv.x * 6.0 + uTime * uSpeed, vUv.y * 2.4 + sin(vUv.x * 12.0 + uTime * 0.4) * 0.08);
        float n = noise(uv) * 0.6 + noise(uv * 2.2 - vec2(uTime * uSpeed * 0.5, 0.0)) * 0.4;
        float vFade = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
        float hFade = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
        float alpha = smoothstep(0.32, 0.82, n) * vFade * hFade * uOpacity * (1.0 - uDissolve);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}

/**
 * Act 2 & Act 5: Volumetric Tyndall God Rays Shader (丁达尔体积光柱)
 * Fresnel edge feathering eliminates hard cylinder boundaries + subtle drifting shimmer.
 */
export function createGodRayMaterial(
  colorHex = '#FFEAC2',
  intensity = 0.34,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;

      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        // Fresnel edge feathering so cone edges dissolve softly
        float fresnel = pow(abs(dot(normalize(vNormalWorld), viewDir)), 2.2);

        // Bright near skylight top (vUv.y = 1), softly attenuating toward floor/lake (vUv.y = 0)
        float verticalFade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.88, vUv.y);

        // Drifting subtle light striations
        float shafts = 0.72 + 0.28 * sin(vUv.x * 25.13 + uTime * 0.25) * cos(vUv.x * 12.56 - uTime * 0.18);
        float alpha = fresnel * verticalFade * shafts * uIntensity;
        if (alpha < 0.002) discard;

        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}
