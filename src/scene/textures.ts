import * as THREE from 'three';
import { RealmItem } from '../data/realms';

function configureColorTex(tex: THREE.Texture, maxAnisotropy: number): THREE.Texture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createGlowTexture(
  r: number,
  g: number,
  b: number,
  midAlpha = 0.45,
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 1)`);
  grad.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, ${midAlpha})`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Act 1: Circular Seal-Script / Archival Emblem anchored on each of the 8 armillary rings
 */
export function createSealRingTexture(
  realm: RealmItem,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Subtle radial halo
  const halo = ctx.createRadialGradient(128, 128, 12, 128, 128, 118);
  halo.addColorStop(0, 'rgba(212, 178, 120, 0.22)');
  halo.addColorStop(0.65, 'rgba(212, 178, 120, 0.05)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 256, 256);

  // Outer antique gold double ring
  ctx.strokeStyle = 'rgba(212, 178, 120, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(212, 178, 120, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(128, 128, 82, 0, Math.PI * 2);
  ctx.stroke();

  // Vermilion corner tick marks
  ctx.strokeStyle = 'rgba(181, 49, 42, 0.85)';
  ctx.lineWidth = 2.5;
  for (let a = 0; a < 4; a++) {
    const rad = (a * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(rad) * 84, 128 + Math.sin(rad) * 84);
    ctx.lineTo(128 + Math.cos(rad) * 98, 128 + Math.sin(rad) * 98);
    ctx.stroke();
  }

  // Realm character in refined serif
  ctx.fillStyle = '#F4EFE6';
  ctx.font = '500 84px "Noto Serif SC", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(realm.sealChar, 128, 122);

  // Subtle code below
  ctx.fillStyle = 'rgba(212, 178, 120, 0.85)';
  ctx.font = '400 16px "JetBrains Mono", monospace';
  ctx.fillText(realm.id, 128, 186);

  return configureColorTex(new THREE.CanvasTexture(cv), maxAnisotropy) as THREE.CanvasTexture;
}

/**
 * Draw bespoke museum dark-gallery artwork for the 3 realms without photographic assets
 * (神话 Myth, 岁时 Suishi, 珍馐 Zhenxiu) so all 8 monoliths & portals share unified luxury aesthetics.
 */
function paintProceduralRealmArt(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  realm: RealmItem,
) {
  // Deep obsidian-to-realm chiaroscuro backdrop
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.5, h * 0.72);
  bg.addColorStop(0, realm.color);
  bg.addColorStop(0.55, '#131015');
  bg.addColorStop(1, '#060608');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (realm.code === 'myth') {
    // Celestial Kunlun mountain silhouettes + golden star chart & lunar halo
    const moon = ctx.createRadialGradient(w * 0.5, h * 0.34, 8, w * 0.5, h * 0.34, 210);
    moon.addColorStop(0, 'rgba(244, 234, 206, 0.92)');
    moon.addColorStop(0.26, 'rgba(212, 178, 120, 0.42)');
    moon.addColorStop(1, 'rgba(75, 56, 92, 0)');
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.34, 210, 0, Math.PI * 2);
    ctx.fill();

    // Concentric zodiac orbital arcs
    ctx.strokeStyle = 'rgba(212, 178, 120, 0.32)';
    ctx.lineWidth = 1.5;
    [130, 195, 270].forEach((rad) => {
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.34, rad, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Star constellation lines (Big Dipper / 28 mansions inspired)
    const pts = [
      [w * 0.22, h * 0.24],
      [w * 0.34, h * 0.2],
      [w * 0.47, h * 0.25],
      [w * 0.58, h * 0.3],
      [w * 0.72, h * 0.27],
      [w * 0.78, h * 0.39],
      [w * 0.63, h * 0.43],
    ];
    ctx.strokeStyle = 'rgba(244, 239, 230, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    pts.forEach(([x, y]) => {
      ctx.fillStyle = '#F4EFE6';
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Layered Kunlun mountain ridges in deep indigo & gilded rims
    const drawPeak = (baseY: number, amp: number, fill: string, rim: string) => {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 12) {
        const t = x / w;
        const y =
          baseY -
          Math.sin(t * Math.PI) * amp -
          Math.sin(t * Math.PI * 3.2 + baseY) * (amp * 0.32) -
          Math.cos(t * Math.PI * 7.0) * (amp * 0.1);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };
    drawPeak(h * 0.74, 150, 'rgba(31, 22, 44, 0.88)', 'rgba(212, 178, 120, 0.45)');
    drawPeak(h * 0.84, 110, 'rgba(14, 11, 20, 0.96)', 'rgba(212, 178, 120, 0.25)');
  } else if (realm.code === 'suishi') {
    // Festive warm palace lantern suspended over tranquil night water with reflections
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.36, 10, w * 0.5, h * 0.36, 260);
    glow.addColorStop(0, 'rgba(255, 228, 165, 0.92)');
    glow.addColorStop(0.35, 'rgba(201, 158, 78, 0.42)');
    glow.addColorStop(0.75, 'rgba(181, 49, 42, 0.14)');
    glow.addColorStop(1, 'rgba(8, 7, 6, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Lantern silk body (hexagonal palace lantern)
    ctx.strokeStyle = '#D4B278';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w * 0.5, h * 0.22);
    ctx.stroke();

    // Top & bottom lantern finials
    ctx.fillStyle = '#2B1B12';
    ctx.fillRect(w * 0.38, h * 0.21, w * 0.24, 18);
    ctx.fillRect(w * 0.39, h * 0.49, w * 0.22, 18);

    // Translucent warm lantern ribs
    const lanternGrad = ctx.createLinearGradient(w * 0.32, h * 0.23, w * 0.68, h * 0.49);
    lanternGrad.addColorStop(0, 'rgba(184, 62, 42, 0.85)');
    lanternGrad.addColorStop(0.5, 'rgba(244, 198, 116, 0.95)');
    lanternGrad.addColorStop(1, 'rgba(150, 44, 34, 0.85)');
    ctx.fillStyle = lanternGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.38, h * 0.23);
    ctx.quadraticCurveTo(w * 0.25, h * 0.36, w * 0.39, h * 0.49);
    ctx.lineTo(w * 0.61, h * 0.49);
    ctx.quadraticCurveTo(w * 0.75, h * 0.36, w * 0.62, h * 0.23);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 178, 120, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner bamboo ribs
    ctx.beginPath();
    ctx.moveTo(w * 0.45, h * 0.23);
    ctx.quadraticCurveTo(w * 0.4, h * 0.36, w * 0.45, h * 0.49);
    ctx.moveTo(w * 0.55, h * 0.23);
    ctx.quadraticCurveTo(w * 0.6, h * 0.36, w * 0.55, h * 0.49);
    ctx.stroke();

    // Silk tassel
    ctx.strokeStyle = '#B5312A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.51);
    ctx.lineTo(w * 0.5, h * 0.63);
    ctx.stroke();

    // Shimmering lantern reflection ripples on dark lake
    for (let i = 0; i < 24; i++) {
      const ry = h * 0.68 + i * 11;
      const rw = (190 - i * 5) * (0.7 + Math.sin(i * 1.4) * 0.3);
      ctx.fillStyle = `rgba(212, 178, 120, ${0.34 - i * 0.012})`;
      ctx.fillRect(w * 0.5 - rw / 2, ry, rw, 2.2);
    }
  } else {
    // 珍馐 Zhenxiu: Song tea-bowl (Jian-ware) + rising aromatic steam wisps & warm bronze rim light
    const rim = ctx.createRadialGradient(w * 0.5, h * 0.46, 20, w * 0.5, h * 0.46, 290);
    rim.addColorStop(0, 'rgba(212, 162, 102, 0.45)');
    rim.addColorStop(0.55, 'rgba(110, 62, 30, 0.16)');
    rim.addColorStop(1, 'rgba(8, 7, 6, 0)');
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, w, h);

    // Rising poetic tea steam ribbons
    for (let s = 0; s < 5; s++) {
      ctx.strokeStyle = `rgba(244, 235, 218, ${0.14 + s * 0.03})`;
      ctx.lineWidth = 10 - s * 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const baseX = w * 0.42 + s * 28;
      ctx.moveTo(baseX, h * 0.52);
      ctx.bezierCurveTo(
        baseX - 45,
        h * 0.4,
        baseX + 55,
        h * 0.28,
        baseX - 18,
        h * 0.14 + s * 14,
      );
      ctx.stroke();
    }

    // Dark stone tray
    ctx.fillStyle = '#181412';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.67, 230, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 178, 120, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Song Jian-ware tea cup (天目茶盏)
    const cupGrad = ctx.createLinearGradient(w * 0.3, h * 0.48, w * 0.7, h * 0.64);
    cupGrad.addColorStop(0, '#3C281E');
    cupGrad.addColorStop(0.5, '#1D1411');
    cupGrad.addColorStop(1, '#4C3322');
    ctx.fillStyle = cupGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.5);
    ctx.quadraticCurveTo(w * 0.33, h * 0.65, w * 0.43, h * 0.65);
    ctx.lineTo(w * 0.57, h * 0.65);
    ctx.quadraticCurveTo(w * 0.67, h * 0.65, w * 0.7, h * 0.5);
    ctx.closePath();
    ctx.fill();

    // Creamy Song whipped tea foam surface inside cup
    ctx.fillStyle = '#EAE0CC';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.5, w * 0.2, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D4B278';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

/**
 * Draw unified museum-grade typography + hairline gilded framing onto a monolith or portal canvas
 */
function paintMonolithOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  realm: RealmItem,
  variant: 'monolith' | 'portal',
) {
  // Bottom vignette gradient so typography is crisp
  const grad = ctx.createLinearGradient(0, h * 0.48, 0, h);
  grad.addColorStop(0, 'rgba(6, 6, 8, 0)');
  grad.addColorStop(0.55, 'rgba(6, 6, 8, 0.55)');
  grad.addColorStop(1, 'rgba(6, 6, 8, 0.94)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle top vignette
  const topGrad = ctx.createLinearGradient(0, 0, 0, h * 0.22);
  topGrad.addColorStop(0, 'rgba(6, 6, 8, 0.75)');
  topGrad.addColorStop(1, 'rgba(6, 6, 8, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, w, h * 0.22);

  // Subtle double hairline scroll mounting border
  ctx.strokeStyle = 'rgba(212, 178, 120, 0.36)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.strokeStyle = 'rgba(244, 239, 230, 0.12)';
  ctx.lineWidth = 1;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  if (variant === 'monolith') {
    // Top-left realm index
    ctx.fillStyle = 'rgba(212, 178, 120, 0.88)';
    ctx.font = '400 20px "Noto Serif SC", serif';
    ctx.textAlign = 'left';
    ctx.fillText(`第 ${realm.id} 境 · ${realm.dynastySpan}`, 46, 68);

    // Top-right vermilion seal square
    ctx.strokeStyle = 'rgba(181, 49, 42, 0.88)';
    ctx.lineWidth = 2;
    ctx.strokeRect(w - 86, 42, 42, 42);
    ctx.fillStyle = '#D44840';
    ctx.font = '600 22px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(realm.sealChar, w - 65, 71);

    // Bottom title & subcategories
    ctx.fillStyle = '#F4EFE6';
    ctx.font = '400 72px "Noto Serif SC", serif';
    ctx.textAlign = 'left';
    ctx.fillText(realm.name, 46, h - 110);

    ctx.fillStyle = 'rgba(244, 239, 230, 0.72)';
    ctx.font = '300 21px "Noto Serif SC", serif';
    ctx.fillText(realm.subs.join(' · '), 46, h - 58);
  } else {
    // Act 5 Portal: centered vertical calligraphy glowing inside the opened lattice gate
    ctx.fillStyle = 'rgba(244, 239, 230, 0.96)';
    ctx.font = '400 104px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
    ctx.shadowBlur = 18;
    ctx.fillText(realm.name[0], w * 0.5, h * 0.42);
    ctx.fillText(realm.name[1], w * 0.5, h * 0.58);
    ctx.shadowBlur = 0;

    ctx.fillStyle = 'rgba(212, 178, 120, 0.9)';
    ctx.font = '400 22px "Noto Serif SC", serif';
    ctx.fillText(`第 ${realm.id} 门 · ${realm.motto}`, w * 0.5, h - 68);
  }
}

/**
 * Create a live CanvasTexture for a Realm Monolith (Act 2) or Portal (Act 5).
 * Immediately renders rich fallback art, then seamlessly composites the generated
 * museum photograph once loaded — guaranteeing zero broken frames.
 */
export function createRealmArtworkTexture(
  realm: RealmItem,
  variant: 'monolith' | 'portal',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = variant === 'monolith' ? 768 : 640;
  cv.height = variant === 'monolith' ? 1080 : 860;
  const ctx = cv.getContext('2d')!;

  paintProceduralRealmArt(ctx, cv.width, cv.height, realm);
  paintMonolithOverlay(ctx, cv.width, cv.height, realm, variant);

  const tex = configureColorTex(new THREE.CanvasTexture(cv), maxAnisotropy) as THREE.CanvasTexture;

  if (realm.imageUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Cover-fit image onto canvas
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const cvAspect = cv.width / cv.height;
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      if (imgAspect > cvAspect) {
        sw = img.naturalHeight * cvAspect;
        sx = (img.naturalWidth - sw) * 0.5;
      } else {
        sh = img.naturalWidth / cvAspect;
        sy = (img.naturalHeight - sh) * 0.5;
      }
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
      // Subtle realm color glaze for atmosphere harmony
      ctx.fillStyle = `${realm.color}22`;
      ctx.fillRect(0, 0, cv.width, cv.height);
      paintMonolithOverlay(ctx, cv.width, cv.height, realm, variant);
      tex.needsUpdate = true;
    };
    img.src = realm.imageUrl;
  }

  return tex;
}

/**
 * Act 3: Silk Scroll vertical chapter tableau card (浮于长卷之间的竖幅题跋画屏)
 */
export function createScrollTableauTexture(
  index: number,
  title: string,
  subtitle: string,
  accentColor: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 680;
  const ctx = cv.getContext('2d')!;

  // Antique Xuan silk paper
  const grad = ctx.createLinearGradient(0, 0, 0, 680);
  grad.addColorStop(0, '#F0E8D8');
  grad.addColorStop(1, '#E2D6BE');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 680);

  // Subtle ink wash horizon mountain inside tableau
  const wash = ctx.createRadialGradient(256, 440, 20, 256, 440, 280);
  wash.addColorStop(0, `${accentColor}44`);
  wash.addColorStop(0.6, 'rgba(46, 90, 88, 0.14)');
  wash.addColorStop(1, 'rgba(234, 226, 208, 0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 512, 680);

  // Double hairline scroll mounting border
  ctx.strokeStyle = 'rgba(26, 25, 22, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 640);
  ctx.strokeStyle = 'rgba(46, 90, 88, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(32, 32, 448, 616);

  // Stylized shanshui motif specific to chapter index
  ctx.fillStyle = `${accentColor}38`;
  ctx.beginPath();
  ctx.moveTo(40, 620);
  for (let x = 40; x <= 472; x += 12) {
    const t = (x - 40) / 432;
    const peak =
      Math.sin(t * Math.PI + index * 0.8) * 115 +
      Math.cos(t * Math.PI * 2.5 + index) * 45;
    ctx.lineTo(x, 510 - Math.abs(peak));
  }
  ctx.lineTo(472, 620);
  ctx.closePath();
  ctx.fill();

  // Vertical title calligraphy
  ctx.fillStyle = '#1A1916';
  ctx.font = '500 52px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < title.length; i++) {
    ctx.fillText(title[i], 280, 140 + i * 74);
  }

  // Vertical subtitle
  ctx.fillStyle = 'rgba(26, 25, 22, 0.65)';
  ctx.font = '400 20px "Noto Serif SC", serif';
  ctx.fillText(subtitle, 256, 560);

  // Vermilion seal stamp
  ctx.strokeStyle = '#B5312A';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(128, 108, 42, 42);
  ctx.fillStyle = '#B5312A';
  ctx.font = '600 22px "Noto Serif SC", serif';
  ctx.fillText(['一', '二', '三', '四'][index] || '卷', 149, 137);

  return configureColorTex(new THREE.CanvasTexture(cv), maxAnisotropy) as THREE.CanvasTexture;
}

/**
 * Act 3: Procedural Foreground Pine & Scholar Rock Ink Silhouette (closest parallax layer z = -4)
 */
export function createForegroundPineTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 512);

  // Dark ink Taihu rocks at lower corners
  const drawRock = (cx: number, r: number) => {
    ctx.fillStyle = 'rgba(22, 34, 32, 0.85)';
    ctx.beginPath();
    ctx.moveTo(cx - r * 1.4, 512);
    ctx.quadraticCurveTo(cx - r * 0.9, 512 - r * 1.1, cx - r * 0.1, 512 - r * 1.35);
    ctx.quadraticCurveTo(cx + r * 0.65, 512 - r * 1.0, cx + r * 1.3, 512);
    ctx.closePath();
    ctx.fill();
  };
  drawRock(180, 150);
  drawRock(860, 130);

  // Twisting ink pine branch overhanging top-left
  ctx.strokeStyle = 'rgba(26, 28, 25, 0.9)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 40);
  ctx.bezierCurveTo(110, 70, 180, 150, 290, 130);
  ctx.stroke();

  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(140, 95);
  ctx.bezierCurveTo(185, 60, 235, 65, 310, 50);
  ctx.stroke();

  // Stylized Song ink pine needle clusters
  const drawCluster = (cx: number, cy: number, rx: number, ry: number) => {
    ctx.fillStyle = 'rgba(30, 56, 48, 0.84)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(46, 90, 80, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 4, rx * 0.72, ry * 0.7, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  };
  drawCluster(135, 80, 52, 24);
  drawCluster(225, 118, 62, 26);
  drawCluster(300, 128, 56, 22);
  drawCluster(310, 48, 48, 20);
  drawCluster(890, 110, 58, 24);

  return configureColorTex(new THREE.CanvasTexture(cv), maxAnisotropy) as THREE.CanvasTexture;
}

/**
 * Act 4 & 5: Rich Procedural Aged Timber / Dark Lacquer Wood Grain Texture
 */
export function createWoodTextures(
  baseColor: string,
  grainColor: string,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 3) {
    const alpha = 0.08 + Math.sin(y * 0.06) * 0.05 + Math.random() * 0.05;
    ctx.fillStyle = grainColor;
    ctx.globalAlpha = alpha;
    ctx.fillRect(0, y, 512, 1.5 + Math.random() * 2);
  }
  ctx.globalAlpha = 1;

  // Fine horizontal grain streaks
  ctx.strokeStyle = grainColor;
  ctx.lineWidth = 1;
  for (let i = 0; i < 42; i++) {
    const sy = Math.random() * 512;
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.bezierCurveTo(170, sy + (Math.random() - 0.5) * 18, 340, sy + (Math.random() - 0.5) * 18, 512, sy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const map = configureColorTex(new THREE.CanvasTexture(cv), maxAnisotropy) as THREE.CanvasTexture;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bump = new THREE.CanvasTexture(cv);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = Math.min(8, maxAnisotropy);
  return { map, bumpMap: bump };
}

/**
 * Act 4: Song Ru-ware Sky-Blue Celadon Ice-Crackle Glaze Texture (开片冰裂纹)
 */
export function createCeladonCrackleTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#9EB8B4');
  grad.addColorStop(0.5, '#86A4A0');
  grad.addColorStop(1, '#75938E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Organic Voronoi-like crackle lines
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 46; i++) {
    pts.push([Math.random() * 512, Math.random() * 512]);
  }
  ctx.strokeStyle = 'rgba(182, 152, 108, 0.42)';
  ctx.lineWidth = 1.1;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const dx = pts[i][0] - pts[j][0];
      const dy = pts[i][1] - pts[j][1];
      const d = Math.hypot(dx, dy);
      if (d < 105) {
        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1]);
        ctx.lineTo(pts[j][0], pts[j][1]);
        ctx.stroke();
      }
    }
  }

  const map = configureColorTex(new THREE.CanvasTexture(cv), maxAnisotropy) as THREE.CanvasTexture;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bump = new THREE.CanvasTexture(cv);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap: bump };
}

/**
 * Act 5: Carved Traditional Lattice Wood Door Texture (传统木格花窗 + 鎏金窗棂)
 */
export function createLatticeDoorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 384;
  cv.height = 768;
  const ctx = cv.getContext('2d')!;

  // Deep vermilion-lacquered rosewood base
  const grad = ctx.createLinearGradient(0, 0, 384, 768);
  grad.addColorStop(0, '#2B1912');
  grad.addColorStop(0.5, '#1D110C');
  grad.addColorStop(1, '#26160F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 384, 768);

  // Outer carved frame
  ctx.strokeStyle = 'rgba(212, 178, 120, 0.72)';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, 356, 740);

  // Upper filigree lattice window zone (translucent amber rice-paper glow behind lattice)
  const winGrad = ctx.createLinearGradient(34, 36, 350, 520);
  winGrad.addColorStop(0, 'rgba(212, 178, 120, 0.16)');
  winGrad.addColorStop(1, 'rgba(130, 88, 42, 0.08)');
  ctx.fillStyle = winGrad;
  ctx.fillRect(34, 36, 316, 484);

  // Traditional geometric Huiwen / octagonal lattice grid
  ctx.strokeStyle = 'rgba(212, 178, 120, 0.52)';
  ctx.lineWidth = 3;
  for (let y = 36; y <= 520; y += 60.5) {
    ctx.beginPath();
    ctx.moveTo(34, y);
    ctx.lineTo(350, y);
    ctx.stroke();
  }
  for (let x = 34; x <= 350; x += 79) {
    ctx.beginPath();
    ctx.moveTo(x, 36);
    ctx.lineTo(x, 520);
    ctx.stroke();
  }
  // Diagonal ice-crack lattice accents
  ctx.strokeStyle = 'rgba(212, 178, 120, 0.3)';
  ctx.lineWidth = 2;
  for (let y = 36; y < 500; y += 121) {
    for (let x = 34; x < 340; x += 158) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 158, y + 121);
      ctx.moveTo(x + 158, y);
      ctx.lineTo(x, y + 121);
      ctx.stroke();
    }
  }

  // Lower solid carved apron panel (裙板) with gilded cloud medallion
  ctx.strokeStyle = 'rgba(212, 178, 120, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 548, 312, 184);
  ctx.strokeRect(52, 564, 280, 152);

  // Brass door ring pull
  ctx.strokeStyle = '#D4B278';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(308, 495, 16, 0, Math.PI * 2);
  ctx.stroke();

  return configureColorTex(new THREE.CanvasTexture(cv), maxAnisotropy) as THREE.CanvasTexture;
}

/**
 * Act 5: Polished Dark Blue-Brick Palace Floor Tile Textures (反光青砖地面)
 */
export function createBlueBrickFloorTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#141619';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tile variation (Jinzhuan 金砖 palace floor)
  const step = 128;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const shade = 19 + ((row * 7 + col * 11) % 8);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 5})`;
      ctx.fillRect(col * step + 2, row * step + 2, step - 4, step - 4);
    }
  }

  // Mortar lines
  ctx.strokeStyle = '#0A0B0D';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const map = configureColorTex(new THREE.CanvasTexture(cv), maxAnisotropy) as THREE.CanvasTexture;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);

  const rough = new THREE.CanvasTexture(cv);
  rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(8, 8);
  return { map, roughnessMap: rough };
}
