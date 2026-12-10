import * as THREE from 'three';

const sharedLoader = new THREE.TextureLoader();

export function loadArtTexture(
  url: string,
  maxAniso: number,
  options?: { repeatX?: number; mirror?: boolean },
): THREE.Texture {
  const tex = sharedLoader.load(url, (loaded) => {
    loaded.colorSpace = THREE.SRGBColorSpace;
    loaded.anisotropy = Math.min(8, maxAniso);
    if (options?.mirror) {
      loaded.wrapS = THREE.MirroredRepeatWrapping;
      loaded.wrapT = THREE.ClampToEdgeWrapping;
    }
    if (options?.repeatX) {
      loaded.repeat.set(options.repeatX, 1);
    }
    loaded.needsUpdate = true;
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  if (options?.mirror) {
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if (options?.repeatX) {
    tex.repeat.set(options.repeatX, 1);
  }
  return tex;
}

export function createSoftStarTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(255,250,235,0.88)');
  grad.addColorStop(0.45, 'rgba(180,220,255,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle 4-point diffraction spike for bright star shimmer
  ctx.save();
  ctx.translate(64, 64);
  const spike = ctx.createLinearGradient(-56, 0, 56, 0);
  spike.addColorStop(0, 'rgba(255,255,255,0)');
  spike.addColorStop(0.5, 'rgba(255,248,226,0.55)');
  spike.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = spike;
  ctx.fillRect(-56, -1.5, 112, 3);
  ctx.rotate(Math.PI / 2);
  ctx.fillRect(-56, -1.5, 112, 3);
  ctx.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTextSprite(
  text: string,
  color = '#F2C97D',
  fontSize = 34,
  bgColor?: string,
): THREE.Sprite {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 96;
  const ctx = cv.getContext('2d')!;
  ctx.clearRect(0, 0, cv.width, cv.height);
  if (bgColor) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(24, 18, 208, 60);
    ctx.strokeStyle = 'rgba(242, 201, 125, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(24, 18, 208, 60);
  }
  ctx.font = `500 ${fontSize}px "Noto Serif SC", "Songti SC", serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 10;
  ctx.fillText(text, 128, 48);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.8, 1.05, 1);
  return sprite;
}

export function createFramedArtworkPanel(
  texture: THREE.Texture,
  width: number,
  height: number,
  borderHex = 0xd4b278,
): THREE.Group {
  const g = new THREE.Group();
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.72,
      metalness: 0.08,
      envMapIntensity: 0.35,
      side: THREE.DoubleSide,
    }),
  );
  g.add(plane);

  const back = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.16, height + 0.16, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0x110e0c,
      roughness: 0.85,
      metalness: 0.12,
    }),
  );
  back.position.z = -0.055;
  g.add(back);

  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(width + 0.2, height + 0.2, 0.1)),
    new THREE.LineBasicMaterial({
      color: borderHex,
      transparent: true,
      opacity: 0.55,
    }),
  );
  frame.position.z = -0.05;
  g.add(frame);

  return g;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.bumpMap?.dispose();
        std.roughnessMap?.dispose();
        std.emissiveMap?.dispose();
        m.dispose();
      });
    }
  });
}

export function spreadCalloutsVertically<T extends { y: number }>(
  items: T[],
  minGap = 62,
  minY = 92,
  maxY = window.innerHeight - 130,
): T[] {
  const sorted = [...items].sort((a, b) => a.y - b.y);
  for (let i = 0; i < sorted.length; i++) {
    sorted[i].y = Math.max(minY, Math.min(maxY, sorted[i].y));
    if (i > 0 && sorted[i].y - sorted[i - 1].y < minGap) {
      sorted[i].y = Math.min(maxY, sorted[i - 1].y + minGap);
    }
  }
  return sorted;
}
