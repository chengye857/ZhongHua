import * as THREE from 'three';
import { createCeladonCrackleTextures, createWoodTextures } from './textures';

export interface ArtifactAnnotation {
  code: string;
  label: string;
  detail: string;
}

export interface ArtifactPiece {
  mesh: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
  annotation?: ArtifactAnnotation;
}

export interface ArtifactModelSet {
  group: THREE.Group;
  pieces: ArtifactPiece[];
}

function addPiece(
  parent: THREE.Group,
  pieces: ArtifactPiece[],
  mesh: THREE.Object3D,
  basePos: [number, number, number],
  explodeOffset: [number, number, number],
  annotation?: ArtifactAnnotation,
) {
  mesh.position.set(basePos[0], basePos[1], basePos[2]);
  parent.add(mesh);
  pieces.push({
    mesh,
    basePos: new THREE.Vector3(basePos[0], basePos[1], basePos[2]),
    explodeOffset: new THREE.Vector3(explodeOffset[0], explodeOffset[1], explodeOffset[2]),
    annotation,
  });
}

function createExtrudedBracketArm(
  width: number,
  height: number,
  depth: number,
  material: THREE.Material,
): THREE.Mesh {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  shape.moveTo(-hw + 0.18, -hh);
  shape.lineTo(hw - 0.18, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + 0.22);
  shape.lineTo(hw, hh);
  shape.lineTo(hw * 0.28, hh);
  shape.lineTo(hw * 0.22, hh * 0.42);
  shape.lineTo(-hw * 0.22, hh * 0.42);
  shape.lineTo(-hw * 0.28, hh);
  shape.lineTo(-hw, hh);
  shape.lineTo(-hw, -hh + 0.22);
  shape.quadraticCurveTo(-hw, -hh, -hw + 0.18, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

/**
 * Build all 3 museum-grade composite PBR artifacts for Act 4 《格物·匠心解构》
 */
export function buildAllArtifacts(maxAnisotropy: number): ArtifactModelSet[] {
  const nanmuTex = createWoodTextures('#6E492D', '#3D2414', maxAnisotropy);
  const darkTimberTex = createWoodTextures('#462B1A', '#22130B', maxAnisotropy);
  const celadonTex = createCeladonCrackleTextures(maxAnisotropy);

  const woodPrimary = new THREE.MeshStandardMaterial({
    map: nanmuTex.map,
    bumpMap: nanmuTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.52,
    metalness: 0.06,
  });
  const woodAccent = new THREE.MeshStandardMaterial({
    map: darkTimberTex.map,
    bumpMap: darkTimberTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.62,
    metalness: 0.04,
  });
  const giltTrim = new THREE.MeshStandardMaterial({
    color: 0xd8b46d,
    roughness: 0.22,
    metalness: 0.92,
  });
  const cinnabarLacquer = new THREE.MeshStandardMaterial({
    color: 0x761f19,
    roughness: 0.46,
    metalness: 0.06,
  });

  // =========================================================================
  // Artifact 0: 宋式木构斗拱 (Song Dynasty Timber Dougong — 10 interlocking parts)
  // =========================================================================
  const dougongGroup = new THREE.Group();
  const dougongPieces: ArtifactPiece[] = [];

  // 1. 柱头基座 (Column Capital)
  const colCap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 0.72, 24), cinnabarLacquer);
  addPiece(dougongGroup, dougongPieces, colCap, [0, -1.75, 0], [0, -1.65, 0], {
    code: '01',
    label: '柱头阑额',
    detail: '承托全朵铺作之柱顶核心',
  });

  // 2. 坐斗 / 栌斗 (Main Base Dou Block with beveled trapezoidal silhouette)
  const ludouGeo = new THREE.CylinderGeometry(1.08, 0.78, 0.68, 4);
  ludouGeo.rotateY(Math.PI / 4);
  const ludou = new THREE.Mesh(ludouGeo, woodPrimary);
  addPiece(dougongGroup, dougongPieces, ludou, [0, -1.05, 0], [0, -0.95, 0], {
    code: '02',
    label: '栌斗 · 坐斗',
    detail: '十字开口咬合华拱与泥道拱',
  });

  // 3. 泥道拱 (Lateral Wall Bracket Arm)
  const nidao = createExtrudedBracketArm(3.5, 0.56, 0.44, woodPrimary);
  addPiece(dougongGroup, dougongPieces, nidao, [0, -0.42, 0], [0, -0.2, -1.45], {
    code: '03',
    label: '泥道拱',
    detail: '横向承接墙面荷载之第一层拱',
  });

  // 4. 第一跳华拱 (Transverse Cantilevered Hua-Gong Arm)
  const huagong1 = createExtrudedBracketArm(3.8, 0.58, 0.46, woodAccent);
  huagong1.rotation.y = Math.PI / 2;
  addPiece(dougongGroup, dougongPieces, huagong1, [0, -0.34, 0], [0, 0.05, 1.55], {
    code: '04',
    label: '华拱 · 出跳',
    detail: '垂直于立面向外出挑之主悬臂',
  });

  // 5. 交互斗群 (Left & Right Corner Dou Blocks)
  [-1.42, 1.42].forEach((x, idx) => {
    const dou = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.36, 4), woodAccent);
    dou.rotation.y = Math.PI / 4;
    addPiece(
      dougongGroup,
      dougongPieces,
      dou,
      [x, 0.05, 0],
      [x * 0.95, 0.45, -0.5],
      idx === 0
        ? { code: '05', label: '散斗 · 交互斗', detail: '拱端承托上层横拱之榫槽斗' }
        : undefined,
    );
  });

  // 6. 瓜子拱与慢拱 (Upper Transverse Bracket Arms)
  const mangong = createExtrudedBracketArm(4.4, 0.54, 0.42, woodPrimary);
  addPiece(dougongGroup, dougongPieces, mangong, [0, 0.48, 0], [0, 0.95, -0.85]);

  // 7. 昂嘴 (Slanted Lever Ang Beam with gilded beak accent)
  const angGroup = new THREE.Group();
  const angBeam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 4.6), woodAccent);
  angBeam.rotation.x = 0.22;
  const angTip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 4), giltTrim);
  angTip.rotation.x = Math.PI / 2 + 0.22;
  angTip.rotation.z = Math.PI / 4;
  angTip.position.set(0, -0.52, 2.52);
  angGroup.add(angBeam, angTip);
  addPiece(dougongGroup, dougongPieces, angGroup, [0, 0.65, 0.2], [0, 1.35, 2.1], {
    code: '06',
    label: '下昂 · 杠杆斜梁',
    detail: '以杠杆力学平衡深远挑檐重荷',
  });

  // 8. 耍头 (Sculpted Finial Beam)
  const shuatou = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 3.8), woodPrimary);
  addPiece(dougongGroup, dougongPieces, shuatou, [0, 1.15, 0.15], [0, 2.05, 0.85]);

  // 9. 撩檐枋 (Upper Eave Purlin Beam with gilt hairline)
  const fangGroup = new THREE.Group();
  const fangBeam = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.46, 0.54), woodAccent);
  const fangTrim = new THREE.Mesh(new THREE.BoxGeometry(4.94, 0.07, 0.58), giltTrim);
  fangTrim.position.y = -0.22;
  fangGroup.add(fangBeam, fangTrim);
  addPiece(dougongGroup, dougongPieces, fangGroup, [0, 1.56, 1.25], [0, 2.65, 1.75], {
    code: '07',
    label: '撩檐枋 · 承椽',
    detail: '贯通铺作顶端直承飞檐椽木',
  });

  // 10. 飞椽列 (Eave Rafter Ribs)
  const rafterGroup = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 2.5), woodPrimary);
    r.position.set(i * 0.68, 0, 0);
    r.rotation.x = 0.26;
    rafterGroup.add(r);
  }
  addPiece(dougongGroup, dougongPieces, rafterGroup, [0, 2.05, 1.0], [0, 3.35, 0.4]);

  // =========================================================================
  // Artifact 1: 汝窑天青长颈瓶 (Song Ru-Ware Sky-Blue Celadon Vase — 7 layered parts)
  // =========================================================================
  const vaseGroup = new THREE.Group();
  const vasePieces: ArtifactPiece[] = [];

  const vaseProfile = [
    new THREE.Vector2(0.01, -2.1),
    new THREE.Vector2(0.76, -2.08),
    new THREE.Vector2(0.84, -1.85),
    new THREE.Vector2(1.42, -1.05),
    new THREE.Vector2(1.52, -0.35),
    new THREE.Vector2(1.16, 0.35),
    new THREE.Vector2(0.56, 0.85),
    new THREE.Vector2(0.46, 1.85),
    new THREE.Vector2(0.68, 2.38),
    new THREE.Vector2(0.76, 2.46),
  ];

  // 1. 香灰胎骨 (Ash-Gray Clay Inner Core)
  const innerProfile = vaseProfile.map((p) => new THREE.Vector2(p.x * 0.86, p.y * 0.96));
  const clayMat = new THREE.MeshStandardMaterial({
    color: 0x67625c,
    roughness: 0.88,
    metalness: 0.04,
  });
  const clayCore = new THREE.Mesh(new THREE.LatheGeometry(innerProfile, 48), clayMat);
  addPiece(vaseGroup, vasePieces, clayCore, [0, 0, 0], [-1.75, -0.15, 0], {
    code: '01',
    label: '香灰胎骨',
    detail: '胎质细润如燃尽沉香灰',
  });

  // 2. 天青玛瑙外釉层 — 左半壳 / 右半壳 (Separating Celadon Clearcoat Glaze Shells)
  const celadonMat = new THREE.MeshPhysicalMaterial({
    map: celadonTex.map,
    bumpMap: celadonTex.bumpMap,
    bumpScale: 0.014,
    color: 0x99b8b4,
    roughness: 0.15,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
  });

  const leftGlaze = new THREE.Mesh(
    new THREE.LatheGeometry(vaseProfile, 36, 0, Math.PI),
    celadonMat,
  );
  addPiece(vaseGroup, vasePieces, leftGlaze, [0, 0, 0], [0.25, 0.35, 1.45], {
    code: '02',
    label: '玛瑙天青釉',
    detail: '雨过天青云破处，温润如凝脂',
  });

  const rightGlaze = new THREE.Mesh(
    new THREE.LatheGeometry(vaseProfile, 36, Math.PI, Math.PI),
    celadonMat,
  );
  addPiece(vaseGroup, vasePieces, rightGlaze, [0, 0, 0], [1.45, 0.2, -1.25]);

  // 3. 冰裂纹金丝气韵线网 (Subtle Crackle Wireframe Layer)
  const crackleNet = new THREE.Mesh(
    new THREE.LatheGeometry(
      vaseProfile.map((p) => new THREE.Vector2(p.x * 1.025, p.y)),
      18,
    ),
    new THREE.MeshBasicMaterial({
      color: 0xd4b278,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    }),
  );
  addPiece(vaseGroup, vasePieces, crackleNet, [0, 0, 0], [1.95, 0.85, 0.65], {
    code: '03',
    label: '冰裂开片网',
    detail: '胎釉膨胀差异自然生发蝉翼纹',
  });

  // 4. 鎏金扣口 (Gilded Rim Collar)
  const rimCollar = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.055, 16, 48), giltTrim);
  rimCollar.rotation.x = Math.PI / 2;
  addPiece(vaseGroup, vasePieces, rimCollar, [0, 2.45, 0], [0, 1.85, 0], {
    code: '04',
    label: '鎏金扣口',
    detail: '宫廷旧藏以细金包镶口沿',
  });

  // 5. 支钉圈足 (Spur-Marked Foot Ring)
  const footGroup = new THREE.Group();
  const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.08, 12, 36), clayMat);
  footRing.rotation.x = Math.PI / 2;
  footGroup.add(footRing);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spur = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), giltTrim);
    spur.position.set(Math.cos(a) * 0.56, -0.06, Math.sin(a) * 0.56);
    footGroup.add(spur);
  }
  addPiece(vaseGroup, vasePieces, footGroup, [0, -2.08, 0], [0, -1.25, 0], {
    code: '05',
    label: '芝麻支钉足',
    detail: '满釉裹足支烧留五枚细小钉痕',
  });

  // 6. 紫檀须弥座 (Dark Rosewood Stand)
  const rosewoodStand = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.32, 0.34, 8),
    woodAccent,
  );
  addPiece(vaseGroup, vasePieces, rosewoodStand, [0, -2.42, 0], [0, -2.25, 0]);

  // =========================================================================
  // Artifact 2: 鎏金点翠凤冠 (Imperial Gilded Kingfisher-Feather Phoenix Crown — 8 parts)
  // =========================================================================
  const crownGroup = new THREE.Group();
  const crownPieces: ArtifactPiece[] = [];

  const kingfisherMat = new THREE.MeshPhysicalMaterial({
    color: 0x165e70,
    roughness: 0.24,
    metalness: 0.38,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
  });
  const jadeMat = new THREE.MeshPhysicalMaterial({
    color: 0x2f7d57,
    roughness: 0.14,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7f1e3,
    roughness: 0.16,
    metalness: 0.12,
    clearcoat: 1.0,
  });

  // 1. 祥云金冠座 (Base Cloud Rim Band)
  const baseBand = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.12, 16, 48), giltTrim);
  baseBand.rotation.x = Math.PI / 2;
  addPiece(crownGroup, crownPieces, baseBand, [0, -1.15, 0], [0, -1.5, 0], {
    code: '01',
    label: '祥云金冠座',
    detail: '錾刻缠枝宝相花纹底圈',
  });

  // 2. 金丝累丝冠架 (Filigree Lattice Dome)
  const filigreeDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.4, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    new THREE.MeshStandardMaterial({
      color: 0xdab670,
      roughness: 0.26,
      metalness: 0.88,
      wireframe: true,
    }),
  );
  addPiece(crownGroup, crownPieces, filigreeDome, [0, -1.05, 0], [0, -0.15, 0], {
    code: '02',
    label: '花丝累丝冠架',
    detail: '细如发丝之金线编织透空冠体',
  });

  // 3. 翠羽凤首 (Kingfisher-Blue Phoenix Crest)
  const crestGroup = new THREE.Group();
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.65, 0.35),
    new THREE.Vector3(0, 1.15, 0.72),
    new THREE.Vector3(0, 0.92, 1.05),
  ]);
  const neckMesh = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 24, 0.13, 12, false), giltTrim);
  const crestPlume = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 6), kingfisherMat);
  crestPlume.position.set(0, 1.45, 0.42);
  crestPlume.rotation.x = -0.45;
  crestGroup.add(neckMesh, crestPlume);
  addPiece(crownGroup, crownPieces, crestGroup, [0, 0.35, 0.4], [0, 1.95, 1.15], {
    code: '03',
    label: '点翠金凤首',
    detail: '翠羽贴嵌与金凤昂首衔珠',
  });

  // 4 & 5. 左右展翅点翠金翼 (Left & Right Spread Wings)
  [-1, 1].forEach((dir) => {
    const wing = new THREE.Group();
    for (let f = 0; f < 5; f++) {
      const feather = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 1.15 - f * 0.14, 0.06),
        f % 2 === 0 ? kingfisherMat : giltTrim,
      );
      feather.position.set(dir * (0.28 + f * 0.22), 0.18 - f * 0.08, -f * 0.08);
      feather.rotation.z = -dir * (0.35 + f * 0.16);
      wing.add(feather);
    }
    addPiece(
      crownGroup,
      crownPieces,
      wing,
      [dir * 0.95, 0.25, 0.05],
      [dir * 2.15, 0.85, 0.35],
      dir === 1
        ? { code: '04', label: '点翠展翼', detail: '翠羽金箔叠拼流光羽翼' }
        : undefined,
    );
  });

  // 6. 翡翠主珠与红宝额饰 (Imperial Jade Cabochon Centerpiece)
  const gemGroup = new THREE.Group();
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 12, 32), giltTrim);
  const jadeCab = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 18), jadeMat);
  jadeCab.scale.z = 0.55;
  gemGroup.add(bezel, jadeCab);
  addPiece(crownGroup, crownPieces, gemGroup, [0, -0.35, 1.46], [0, 0.15, 2.2], {
    code: '05',
    label: '翡翠主珠',
    detail: '正中镶嵌帝王绿蛋面翡翠',
  });

  // 7. 珍珠步摇流苏 (Hanging Pearl Tassels)
  [-1, 1].forEach((dir) => {
    const tassel = new THREE.Group();
    for (let p = 0; p < 6; p++) {
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), pearlMat);
      pearl.position.set(0, -p * 0.22, 0);
      tassel.add(pearl);
    }
    const drop = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 8), cinnabarLacquer);
    drop.position.set(0, -1.42, 0);
    tassel.add(drop);
    addPiece(
      crownGroup,
      crownPieces,
      tassel,
      [dir * 1.48, -0.95, 0.45],
      [dir * 2.1, -1.35, 0.95],
      dir === -1
        ? { code: '06', label: '东珠步摇', detail: '随步微颤生韵之珍珠流苏' }
        : undefined,
    );
  });

  // 8. 祥云点翠凤尾背饰 (Rear Phoenix Tail Plume)
  const tailGroup = new THREE.Group();
  for (let i = -2; i <= 2; i++) {
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.45, 5), kingfisherMat);
    plume.position.set(i * 0.34, 0.45, 0);
    plume.rotation.z = -i * 0.22;
    plume.rotation.x = -0.35;
    tailGroup.add(plume);
  }
  addPiece(crownGroup, crownPieces, tailGroup, [0, 0.45, -1.05], [0, 1.4, -2.05]);

  return [
    { group: dougongGroup, pieces: dougongPieces },
    { group: vaseGroup, pieces: vasePieces },
    { group: crownGroup, pieces: crownPieces },
  ];
}
