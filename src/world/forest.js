import * as THREE from 'three';
import {
  WORLD_RADIUS,
  WATER_LEVEL,
  BRIDGES,
  getRiverCenterX,
  getRiverHalfWidth,
  getDistanceToTrail,
  getGroundHeightWithoutBridge,
  getWalkableHeight,
  getBridgeInfo
} from './terrain.js';
import { SIGNS_DATA, TRACKS_DATA, CHALLENGES_DATA } from '../data/content.js';

// Gerador pseudo-aleatório determinístico para cenário consistente
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Cria textura nítida em Canvas para placas educativas, banners e etiquetas 3D.
 */
function createBoardTexture(title, subtitle, bgColor = '#fef3c7', accentColor = '#0f766e', textColor = '#1e293b') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Fundo madeira clara / pergaminho
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 256);

  // Moldura
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 236);

  // Faixa superior
  ctx.fillStyle = accentColor;
  ctx.fillRect(10, 10, 492, 66);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(subtitle, 256, 44);

  // Texto principal
  ctx.fillStyle = textColor;
  ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(title, 256, 152);

  // Detalhe decorativo
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(64, 206, 384, 8);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFloatingBadgeSprite(text, bgColor = '#10b981') {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 384, 112);

  // Pill shape
  const r = 34;
  ctx.beginPath();
  ctx.moveTo(20 + r, 18);
  ctx.lineTo(364 - r, 18);
  ctx.quadraticCurveTo(364, 18, 364, 18 + r);
  ctx.lineTo(364, 94 - r);
  ctx.quadraticCurveTo(364, 94, 364 - r, 94);
  ctx.lineTo(20 + r, 94);
  ctx.quadraticCurveTo(20, 94, 20, 94 - r);
  ctx.lineTo(20, 18 + r);
  ctx.quadraticCurveTo(20, 18, 20 + r, 18);
  ctx.closePath();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = bgColor;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 192, 57);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.9, 0.85, 1);
  sprite.renderOrder = 5;
  return sprite;
}

/**
 * Cria um anel luminoso no chão que indica zona de interação automática.
 */
function createGroundTriggerRing(radius, colorHex) {
  const group = new THREE.Group();

  const outerGeo = new THREE.RingGeometry(radius - 0.16, radius, 40);
  const outerMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85
  });
  const outerRing = new THREE.Mesh(outerGeo, outerMat);
  outerRing.rotation.x = -Math.PI / 2;
  group.add(outerRing);

  const fillGeo = new THREE.CircleGeometry(radius - 0.16, 36);
  const fillMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.18
  });
  const fill = new THREE.Mesh(fillGeo, fillMat);
  fill.rotation.x = -Math.PI / 2;
  group.add(fill);

  const pulseGeo = new THREE.RingGeometry(radius * 0.55, radius * 0.65, 32);
  const pulseMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55
  });
  const pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.02;
  group.add(pulseRing);

  group.userData = { outerMat, fillMat, pulseRing };
  return group;
}

/**
 * Constrói um cronômetro 3D estilizado (usado nos desafios e marcos de chegada).
 */
function createStopwatch3D(accentColor = '#fbbf24') {
  const g = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    metalness: 0.45,
    roughness: 0.25,
    emissive: accentColor,
    emissiveIntensity: 0.2
  });
  const faceMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 });

  // Corpo circular
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 24), bodyMat);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  g.add(body);

  // Mostradores frente e verso
  for (const dir of [1, -1]) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), faceMat);
    face.position.z = dir * 0.085;
    if (dir === -1) face.rotation.y = Math.PI;
    g.add(face);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.02), darkMat);
    hand.position.set(0.05, 0.07, dir * 0.095);
    hand.rotation.z = -0.45 * dir;
    g.add(hand);
  }

  // Botão superior do cronômetro
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 12), bodyMat);
  crown.position.y = 0.48;
  g.add(crown);

  const sideBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 10), bodyMat);
  sideBtn.position.set(0.3, 0.34, 0);
  sideBtn.rotation.z = -0.7;
  g.add(sideBtn);

  return g;
}

/**
 * Constrói o Coelho NPC próximo à Colina do Vento (Nível 3).
 */
function createRabbitNPC() {
  const rabbit = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: '#fbcfe8', roughness: 0.6 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: '#a855f7', roughness: 0.5 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), furMat);
  body.scale.set(0.95, 1.05, 1.2);
  body.position.y = 0.42;
  body.castShadow = true;
  rabbit.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), furMat);
  head.position.set(0, 0.85, 0.2);
  head.castShadow = true;
  rabbit.add(head);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 0.68, 0.12);
  rabbit.add(scarf);

  const ears = [];
  for (const side of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.11, 1.08, 0.14);
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.34, 6, 8), furMat);
    ear.position.y = 0.18;
    ear.rotation.z = -side * 0.14;
    ear.castShadow = true;
    earGroup.add(ear);
    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.25, 4, 6), innerEarMat);
    inner.position.set(0, 0.17, 0.04);
    inner.rotation.z = -side * 0.14;
    earGroup.add(inner);
    rabbit.add(earGroup);
    ears.push(earGroup);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), eyeMat);
    eye.position.set(side * 0.12, 0.88, 0.43);
    rabbit.add(eye);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), innerEarMat);
  nose.position.set(0, 0.8, 0.48);
  rabbit.add(nose);

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), furMat);
  tail.position.set(0, 0.38, -0.42);
  rabbit.add(tail);

  const label = createFloatingBadgeSprite('🐇 Coelho (5 m/s)', '#a855f7');
  label.position.y = 1.95;
  label.scale.set(2.3, 0.65, 1);
  rabbit.add(label);

  rabbit.userData = { ears };
  return rabbit;
}

/**
 * Constrói toda a floresta mágica, iluminações, elementos interativos e vida ambiente.
 */
export function buildMagicalForest(scene) {
  const rand = mulberry32(202607);
  const animatedObjects = {
    swayingTrees: [],
    butterflies: [],
    clouds: [],
    waterMesh: null,
    pollenPoints: null,
    leafPoints: null,
    rabbit: null,
    signEntries: new Map(),
    challengeEntries: new Map(),
    trackEntries: new Map(),
    colliders: [] // troncos grandes e rochas para colisão suave
  };

  // ==================== 1. CÉU ENSOLARADO & NEBLINA MÁGICA ====================
  scene.fog = new THREE.FogExp2('#d8f3eb', 0.0082);

  const skyGeo = new THREE.SphereGeometry(180, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#38bdf8') },
      midColor: { value: new THREE.Color('#bae6fd') },
      bottomColor: { value: new THREE.Color('#fef3c7') }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(bottomColor, midColor, smoothstep(-0.05, 0.25, h));
        col = mix(col, topColor, smoothstep(0.22, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Sol brilhante
  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(8.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  sunMesh.position.set(62, 58, -72);
  scene.add(sunMesh);

  // Nuvens fofas flutuando
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.9,
    emissive: '#fffbeb',
    emissiveIntensity: 0.15
  });
  for (let i = 0; i < 14; i++) {
    const cloud = new THREE.Group();
    const puffs = 3 + Math.floor(rand() * 3);
    for (let p = 0; p < puffs; p++) {
      const r = 2.0 + rand() * 2.4;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
      puff.position.set((p - puffs / 2) * 2.5, (rand() - 0.5) * 0.9, (rand() - 0.5) * 1.4);
      puff.scale.y = 0.62;
      cloud.add(puff);
    }
    cloud.position.set((rand() - 0.5) * 140, 26 + rand() * 14, (rand() - 0.5) * 140);
    cloud.userData.speed = 0.4 + rand() * 0.6;
    scene.add(cloud);
    animatedObjects.clouds.push(cloud);
  }

  // ==================== 2. ILUMINAÇÃO SUAVE COM SOMBRAS ====================
  const hemiLight = new THREE.HemisphereLight('#e0f2fe', '#4d7c0f', 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff7ed', 1.85);
  sunLight.position.set(42, 48, -36);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 140;
  const d = 52;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight('#bbf7d0', 0.45);
  fillLight.position.set(-30, 18, 28);
  scene.add(fillLight);

  // ==================== 3. TERRENO COM TRILHAS E RELEVO ====================
  const terrainSize = 114;
  const segs = 128;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = [];
  const cGrassA = new THREE.Color('#57b847');
  const cGrassB = new THREE.Color('#86d957');
  const cHill = new THREE.Color('#a3e635');
  const cTrail = new THREE.Color('#e2b878');
  const cTrailEdge = new THREE.Color('#c8a85e');
  const cSand = new THREE.Color('#d6b984');
  const cRiverBed = new THREE.Color('#4a7c7e');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getGroundHeightWithoutBridge(x, z);
    posAttr.setY(i, y);

    const n = 0.5 + 0.5 * Math.sin(x * 0.18 + z * 0.14);
    tmpColor.copy(cGrassA).lerp(cGrassB, n);

    if (y > 1.8) {
      tmpColor.lerp(cHill, Math.min(1, (y - 1.8) / 3.0) * 0.45);
    }

    // Colorir trilhas de terra mágica
    const trailD = getDistanceToTrail(x, z);
    if (trailD < 2.25 && y > WATER_LEVEL + 0.1) {
      const t = Math.max(0, Math.min(1, (trailD - 1.35) / 0.9));
      const smooth = t * t * (3 - 2 * t);
      const pathCol = tmpColor.clone().copy(cTrail).lerp(cTrailEdge, smooth * 0.5);
      tmpColor.lerp(pathCol, 1 - smooth);
    }

    // Margem e leito do rio/lago
    if (y < WATER_LEVEL + 0.38) {
      const bankT = Math.max(0, Math.min(1, (WATER_LEVEL + 0.38 - y) / 0.55));
      tmpColor.lerp(cSand, bankT * 0.85);
    }
    if (y < WATER_LEVEL - 0.15) {
      const bedT = Math.max(0, Math.min(1, (WATER_LEVEL - 0.15 - y) / 0.9));
      tmpColor.lerp(cRiverBed, bedT * 0.9);
    }

    colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
  }
  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02
    })
  );
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // ==================== 4. RIO & LAGO CRISTALINO ====================
  const waterGeo = new THREE.PlaneGeometry(112, 112, 64, 64);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#0284c7',
    emissiveIntensity: 0.18,
    roughness: 0.15,
    metalness: 0.25,
    transparent: true,
    opacity: 0.82
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = WATER_LEVEL;
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);
  animatedObjects.waterMesh = waterMesh;

  // Vitórias-régias no lago encantado
  const padMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.7 });
  const lotusMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.5, emissive: '#ec4899', emissiveIntensity: 0.18 });
  for (let i = 0; i < 12; i++) {
    const lz = 20 + rand() * 12;
    const lx = getRiverCenterX(lz) + (rand() - 0.5) * (getRiverHalfWidth(lz) * 1.25);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.45 + rand() * 0.25, 0.45, 0.05, 14, 1, false, 0, Math.PI * 1.85), padMat);
    pad.position.set(lx, WATER_LEVEL + 0.04, lz);
    pad.rotation.y = rand() * Math.PI * 2;
    scene.add(pad);
    if (i % 3 === 0) {
      const lotus = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), lotusMat);
      lotus.position.set(lx, WATER_LEVEL + 0.14, lz);
      scene.add(lotus);
    }
  }

  // ==================== 5. PONTES DE MADEIRA ====================
  const woodDeckMat = new THREE.MeshStandardMaterial({ color: '#b47b47', roughness: 0.82 });
  const woodPostMat = new THREE.MeshStandardMaterial({ color: '#784c27', roughness: 0.88 });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#facc15',
    emissiveIntensity: 0.9
  });

  for (const b of BRIDGES) {
    const cx = getRiverCenterX(b.z);
    const plankCount = 17;
    const widthZ = b.halfWidthZ * 2;
    for (let i = 0; i < plankCount; i++) {
      const t = (i / (plankCount - 1)) * 2 - 1;
      const px = cx + t * b.halfLengthX;
      const info = getBridgeInfo(px, b.z);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, widthZ), woodDeckMat);
      plank.position.set(px, info.deckY - 0.07, b.z);
      plank.castShadow = true;
      plank.receiveShadow = true;
      scene.add(plank);
    }

    // Corrimãos e postes com lanternas mágicas
    for (const side of [-1, 1]) {
      const zPost = b.z + side * (b.halfWidthZ - 0.12);
      const railPoints = [];
      for (let i = 0; i <= 4; i++) {
        const t = (i / 4) * 2 - 1;
        const px = cx + t * (b.halfLengthX - 0.35);
        const info = getBridgeInfo(px, b.z);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.05, 8), woodPostMat);
        post.position.set(px, info.deckY + 0.42, zPost);
        post.castShadow = true;
        scene.add(post);
        railPoints.push(new THREE.Vector3(px, info.deckY + 0.82, zPost));

        if (i === 0 || i === 4) {
          const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), lanternGlowMat);
          lantern.position.set(px, info.deckY + 1.05, zPost);
          scene.add(lantern);
        }
      }
      const curve = new THREE.CatmullRomCurve3(railPoints);
      const railGeo = new THREE.TubeGeometry(curve, 16, 0.06, 6, false);
      const rail = new THREE.Mesh(railGeo, woodPostMat);
      rail.castShadow = true;
      scene.add(rail);
    }
  }

  // ==================== 6. FLORA, ÁRVORES, FLORES, COGUMELOS E PEDRAS ====================
  // Lista de zonas protegidas (spawn, placas, desafios, partidas/chegadas)
  const keepClear = [
    { x: -6, z: 0, r: 4.5 },
    { x: 30, z: -20, r: 4.5 } // Coelho NPC
  ];
  SIGNS_DATA.forEach((s) => keepClear.push({ x: s.position.x, z: s.position.z, r: 3.6 }));
  CHALLENGES_DATA.forEach((c) => keepClear.push({ x: c.position.x, z: c.position.z, r: 4.0 }));
  TRACKS_DATA.forEach((tr) => {
    keepClear.push({ x: tr.start.x, z: tr.start.z, r: 4.2 });
    keepClear.push({ x: tr.end.x, z: tr.end.z, r: 4.2 });
  });

  function isClearForProp(x, z, extraMargin = 0) {
    if (getGroundHeightWithoutBridge(x, z) < WATER_LEVEL + 0.42) return false;
    if (getDistanceToTrail(x, z) < 2.6 + extraMargin) return false;
    for (const zone of keepClear) {
      if (Math.hypot(x - zone.x, z - zone.z) < zone.r + extraMargin) return false;
    }
    return true;
  }

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#7c4a26', roughness: 0.9 });
  const pineLeafMats = [
    new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.8 })
  ];
  const oakLeafMats = [
    new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ color: '#84cc16', roughness: 0.78 })
  ];
  const blossomMat = new THREE.MeshStandardMaterial({
    color: '#f472b6',
    emissive: '#db2777',
    emissiveIntensity: 0.12,
    roughness: 0.7
  });
  const goldenTreeMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#ca8a04',
    emissiveIntensity: 0.14,
    roughness: 0.72
  });

  function spawnTree(x, z, scale, type) {
    const y = getGroundHeightWithoutBridge(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y - 0.12, z);

    const trunkH = (type === 'pine' ? 2.2 : 2.5) * scale;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.36 * scale, trunkH, 7), trunkMat);
    trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const canopy = new THREE.Group();
    canopy.position.y = trunkH;

    if (type === 'pine') {
      const mat = pineLeafMats[Math.floor(rand() * pineLeafMats.length)];
      for (let tier = 0; tier < 3; tier++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry((1.85 - tier * 0.42) * scale, (2.2 - tier * 0.25) * scale, 8),
          mat
        );
        cone.position.y = tier * 1.15 * scale + 0.65 * scale;
        cone.castShadow = true;
        cone.receiveShadow = true;
        canopy.add(cone);
      }
    } else {
      const mat =
        type === 'blossom'
          ? blossomMat
          : type === 'golden'
            ? goldenTreeMat
            : oakLeafMats[Math.floor(rand() * oakLeafMats.length)];
      const mainBall = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75 * scale, 1), mat);
      mainBall.position.y = 0.9 * scale;
      mainBall.castShadow = true;
      mainBall.receiveShadow = true;
      canopy.add(mainBall);

      for (let b = 0; b < 3; b++) {
        const ang = (b / 3) * Math.PI * 2 + rand();
        const sub = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05 * scale, 1), mat);
        sub.position.set(Math.cos(ang) * 0.95 * scale, (0.5 + rand() * 0.6) * scale, Math.sin(ang) * 0.95 * scale);
        sub.castShadow = true;
        canopy.add(sub);
      }
    }

    tree.add(canopy);
    tree.rotation.y = rand() * Math.PI * 2;
    scene.add(tree);

    animatedObjects.swayingTrees.push({
      canopy,
      phase: rand() * Math.PI * 2,
      amp: 0.025 + rand() * 0.02
    });
    if (Math.hypot(x, z) < WORLD_RADIUS) {
      animatedObjects.colliders.push({ x, z, r: 0.55 * scale });
    }
  }

  // Árvores no interior da floresta (110 tentativas bem distribuídas)
  let treeCount = 0;
  for (let attempt = 0; attempt < 420 && treeCount < 105; attempt++) {
    const angle = rand() * Math.PI * 2;
    const radius = 5 + Math.sqrt(rand()) * (WORLD_RADIUS - 6);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (!isClearForProp(x, z, 0.7)) continue;
    // Evita sobrepor outra árvore
    if (animatedObjects.colliders.some((c) => Math.hypot(c.x - x, c.z - z) < 3.4)) continue;

    const rType = rand();
    const type = rType < 0.44 ? 'pine' : rType < 0.82 ? 'oak' : rType < 0.91 ? 'blossom' : 'golden';
    spawnTree(x, z, 0.78 + rand() * 0.65, type);
    treeCount++;
  }

  // Moldura natural de árvores densas na borda do mundo
  for (let i = 0; i < 64; i++) {
    const ang = (i / 64) * Math.PI * 2 + (rand() - 0.5) * 0.06;
    const rad = WORLD_RADIUS + 2.2 + rand() * 4.5;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (getGroundHeightWithoutBridge(x, z) < WATER_LEVEL) continue;
    spawnTree(x, z, 1.05 + rand() * 0.6, i % 3 === 0 ? 'oak' : 'pine');
  }

  // Arbustos, flores coloridas, cogumelos mágicos e pedras
  const bushMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.85 });
  const rockMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.9 });
  const flowerColors = ['#fb7185', '#facc15', '#c084fc', '#38bdf8', '#fb923c', '#ffffff'];
  const flowerMats = flowerColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.16, roughness: 0.6 })
  );
  const stemMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.8 });
  const mushCapRed = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 });
  const mushCapGlow = new THREE.MeshStandardMaterial({
    color: '#2dd4bf',
    emissive: '#14b8a6',
    emissiveIntensity: 0.55,
    roughness: 0.4
  });
  const mushStem = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.7 });

  // Arbustos
  for (let i = 0; i < 75; i++) {
    const a = rand() * Math.PI * 2;
    const r = 4 + Math.sqrt(rand()) * (WORLD_RADIUS - 5);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (!isClearForProp(x, z, -0.3)) continue;
    const y = getGroundHeightWithoutBridge(x, z);
    const bush = new THREE.Group();
    const s = 0.55 + rand() * 0.55;
    for (let k = 0; k < 3; k++) {
      const bMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 * s, 1), bushMat);
      bMesh.position.set((rand() - 0.5) * 0.6 * s, 0.32 * s, (rand() - 0.5) * 0.6 * s);
      bMesh.castShadow = true;
      bush.add(bMesh);
    }
    bush.position.set(x, y, z);
    scene.add(bush);
  }

  // Flores vibrantes
  for (let i = 0; i < 150; i++) {
    const a = rand() * Math.PI * 2;
    const r = 2 + Math.sqrt(rand()) * (WORLD_RADIUS - 4);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (getGroundHeightWithoutBridge(x, z) < WATER_LEVEL + 0.35) continue;
    if (getDistanceToTrail(x, z) < 1.55) continue;
    const y = getGroundHeightWithoutBridge(x, z);
    const flower = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.32, 5), stemMat);
    stem.position.y = 0.16;
    flower.add(stem);
    const mat = flowerMats[Math.floor(rand() * flowerMats.length)];
    const blossom = new THREE.Mesh(new THREE.OctahedronGeometry(0.13 + rand() * 0.06, 0), mat);
    blossom.position.y = 0.34;
    flower.add(blossom);
    flower.position.set(x, y, z);
    scene.add(flower);
  }

  // Cogumelos (vermelhos clássicos e mágicos luminosos)
  for (let i = 0; i < 48; i++) {
    const a = rand() * Math.PI * 2;
    const r = 4 + Math.sqrt(rand()) * (WORLD_RADIUS - 5);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (getGroundHeightWithoutBridge(x, z) < WATER_LEVEL + 0.35) continue;
    if (getDistanceToTrail(x, z) < 1.6) continue;
    const y = getGroundHeightWithoutBridge(x, z);
    const scale = 0.6 + rand() * 0.7;
    const mGroup = new THREE.Group();
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.11 * scale, 0.32 * scale, 7), mushStem);
    stalk.position.y = 0.16 * scale;
    mGroup.add(stalk);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.24 * scale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      i % 3 === 0 ? mushCapGlow : mushCapRed
    );
    cap.position.y = 0.28 * scale;
    cap.castShadow = true;
    mGroup.add(cap);
    mGroup.position.set(x, y, z);
    scene.add(mGroup);
  }

  // Pedras e rochas decorativas
  for (let i = 0; i < 42; i++) {
    const a = rand() * Math.PI * 2;
    const r = 5 + Math.sqrt(rand()) * (WORLD_RADIUS - 5);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (!isClearForProp(x, z, 0.2)) continue;
    const y = getGroundHeightWithoutBridge(x, z);
    const s = 0.45 + rand() * 0.85;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
    rock.scale.set(1.2, 0.72, 1.0);
    rock.position.set(x, y + s * 0.22, z);
    rock.rotation.set(rand(), rand(), rand());
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
    if (s > 0.85) {
      animatedObjects.colliders.push({ x, z, r: s * 0.85 });
    }
  }

  // ==================== 7. PLACAS EDUCATIVAS ====================
  for (const sign of SIGNS_DATA) {
    const y = getWalkableHeight(sign.position.x, sign.position.z);
    const group = new THREE.Group();
    group.position.set(sign.position.x, y, sign.position.z);

    const postGroup = new THREE.Group();
    postGroup.rotation.y = sign.rotationY || 0;

    // Postes de madeira
    for (const sx of [-0.72, 0.72]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.9, 8), woodPostMat);
      post.position.set(sx, 0.95, 0);
      post.castShadow = true;
      postGroup.add(post);
    }

    // Painel informativo com textura nítida
    const boardTex = createBoardTexture(sign.shortLabel, 'PLACA EDUCATIVA', '#fffbeb', '#0284c7', '#0f172a');
    const boardMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.45 });
    const frameMat = new THREE.MeshStandardMaterial({ color: '#784c27', roughness: 0.85 });

    const board = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.15, 0.14), [
      frameMat,
      frameMat,
      frameMat,
      frameMat,
      boardMat,
      boardMat
    ]);
    board.position.y = 1.65;
    board.castShadow = true;
    postGroup.add(board);

    // Pequeno telhado encantado na placa
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.42, 4), new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.7 }));
    roof.position.y = 2.48;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.15, 1, 0.45);
    roof.castShadow = true;
    postGroup.add(roof);

    group.add(postGroup);

    // Anel luminoso de interação automática no chão
    const ring = createGroundTriggerRing(2.35, '#0ea5e9');
    ring.position.y = 0.06;
    group.add(ring);

    const badge = createFloatingBadgeSprite('📘 ' + sign.shortLabel, '#0ea5e9');
    badge.position.y = 3.25;
    group.add(badge);

    scene.add(group);
    animatedObjects.signEntries.set(sign.id, { group, ring, badge, data: sign });
  }

  // ==================== 8. PERCURSOS CRONOMETRADOS (MARCOS & ARCOS) ====================
  function createArchGate(x, z, lookAtX, lookAtZ, labelTop, labelMain, colorHex, withStopwatch = false) {
    const y = getWalkableHeight(x, z);
    const gate = new THREE.Group();
    gate.position.set(x, y, z);

    const archBody = new THREE.Group();
    const angle = Math.atan2(lookAtX - x, lookAtZ - z);
    archBody.rotation.y = angle;

    const pillarMat = new THREE.MeshStandardMaterial({ color: '#854d0e', roughness: 0.8 });
    const flagMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.22,
      roughness: 0.5
    });

    for (const side of [-1.85, 1.85]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.1, 10), pillarMat);
      pillar.position.set(side, 1.55, 0);
      pillar.castShadow = true;
      archBody.add(pillar);

      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), flagMat);
      orb.position.set(side, 3.2, 0);
      archBody.add(orb);
    }

    const bannerTex = createBoardTexture(labelMain, labelTop, '#ffffff', colorHex, '#0f172a');
    const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.35 });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.92, 0.16), [
      pillarMat,
      pillarMat,
      pillarMat,
      pillarMat,
      bannerMat,
      bannerMat
    ]);
    banner.position.y = 2.85;
    banner.castShadow = true;
    archBody.add(banner);

    gate.add(archBody);

    const ring = createGroundTriggerRing(2.3, colorHex);
    ring.position.y = 0.07;
    gate.add(ring);

    let stopwatch = null;
    if (withStopwatch) {
      stopwatch = createStopwatch3D(colorHex);
      stopwatch.position.y = 4.05;
      stopwatch.scale.setScalar(1.15);
      gate.add(stopwatch);
    }

    scene.add(gate);
    return { gate, ring, stopwatch };
  }

  for (const track of TRACKS_DATA) {
    const p1 = track.waypoints[1] || track.end;
    const pPrev = track.waypoints[track.waypoints.length - 2] || track.start;

    const startGate = createArchGate(
      track.start.x,
      track.start.z,
      p1.x,
      p1.z,
      `PARTIDA • ${track.distanceMeters} m em ${track.targetTimeSeconds} s`,
      'ESCOLHER VELOCIDADE',
      '#22c55e',
      true
    );

    const startBadge = createFloatingBadgeSprite(`🏁 ${track.distanceMeters} m • ${track.targetTimeSeconds} s`, '#22c55e');
    startBadge.position.y = 4.9;
    startGate.gate.add(startBadge);

    const endGate = createArchGate(
      track.end.x,
      track.end.z,
      pPrev.x,
      pPrev.z,
      'CHEGADA • ' + track.distanceMeters + ' m',
      'META: ' + track.targetTimeSeconds + ' s',
      '#f59e0b',
      true
    );

    // Marcos de referência intermediários ao longo da trilha (ex: 10 m, 20 m, 30 m...)
    const totalPts = track.waypoints.length;
    const markerCount = track.distanceMeters <= 20 ? 1 : track.distanceMeters <= 60 ? 2 : 3;
    for (let m = 1; m <= markerCount; m++) {
      const frac = m / (markerCount + 1);
      const segIdx = Math.min(totalPts - 2, Math.floor(frac * (totalPts - 1)));
      const localT = frac * (totalPts - 1) - segIdx;
      const a = track.waypoints[segIdx];
      const b = track.waypoints[segIdx + 1];
      const mx = a.x + (b.x - a.x) * localT;
      const mz = a.z + (b.z - a.z) * localT;

      // Posiciona ligeiramente ao lado da trilha (e nunca na água)
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz) || 1;
      const ox = mx + (-dz / len) * 2.15;
      const oz = mz + (dx / len) * 2.15;
      if (getGroundHeightWithoutBridge(ox, oz) > WATER_LEVEL + 0.35) {
        const oy = getWalkableHeight(ox, oz);
        const metersLabel = Math.round(track.distanceMeters * frac) + ' m';
        const post = new THREE.Group();
        post.position.set(ox, oy, oz);
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.2, 6), woodPostMat);
        stick.position.y = 0.6;
        post.add(stick);
        const plaqueTex = createBoardTexture(metersLabel, 'MARCO', '#fef9c3', track.color, '#0f172a');
        const plaque = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.5, 0.08),
          new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.4 })
        );
        plaque.position.y = 1.15;
        plaque.rotation.y = Math.atan2(dx, dz);
        post.add(plaque);
        scene.add(post);
      }
    }

    animatedObjects.trackEntries.set(track.id, { startGate, startBadge, endGate, data: track, completed: false });
  }

  // ==================== 9. DESAFIOS EDUCATIVOS (NÍVEIS 1, 2 E 3) ====================
  for (const ch of CHALLENGES_DATA) {
    const y = getWalkableHeight(ch.position.x, ch.position.z);
    const group = new THREE.Group();
    group.position.set(ch.position.x, y, ch.position.z);

    // Pedestal de pedra mágica
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.95, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.7 })
    );
    base.position.y = 0.32;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Cronômetro / Cristal flutuante giratório
    const totem = createStopwatch3D(ch.color);
    totem.position.y = 1.65;
    totem.scale.setScalar(1.25);
    group.add(totem);

    // Halo mágico girando ao redor do totem
    const haloMat = new THREE.MeshBasicMaterial({
      color: ch.color,
      transparent: true,
      opacity: 0.75
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.045, 8, 28), haloMat);
    halo.position.y = 1.65;
    group.add(halo);

    // Anel luminoso de ativação automática
    const ring = createGroundTriggerRing(2.55, ch.color);
    ring.position.y = 0.07;
    group.add(ring);

    const badge = createFloatingBadgeSprite('⭐ Desafio', ch.color);
    badge.position.y = 3.0;
    group.add(badge);

    scene.add(group);
    animatedObjects.challengeEntries.set(ch.id, {
      group,
      totem,
      halo,
      haloMat,
      ring,
      badge,
      data: ch,
      completed: false
    });
  }

  // ==================== 10. COELHO NPC NO TOPO DA COLINA ====================
  const rabbit = createRabbitNPC();
  const rx = 29.8;
  const rz = -20.5;
  const ry = getWalkableHeight(rx, rz);
  rabbit.position.set(rx, ry, rz);
  rabbit.rotation.y = -0.7;
  rabbit.userData.baseY = ry;
  scene.add(rabbit);
  animatedObjects.rabbit = rabbit;

  // ==================== 11. BORBOLETAS VOANDO ====================
  const bfPalette = ['#38bdf8', '#facc15', '#f472b6', '#c084fc', '#fb923c'];
  for (let i = 0; i < 16; i++) {
    const bf = new THREE.Group();
    const wMat = new THREE.MeshStandardMaterial({
      color: bfPalette[i % bfPalette.length],
      emissive: bfPalette[i % bfPalette.length],
      emissiveIntensity: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.4
    });
    const wingGeo = new THREE.CircleGeometry(0.18, 6);
    const leftWing = new THREE.Mesh(wingGeo, wMat);
    leftWing.position.x = -0.14;
    const rightWing = new THREE.Mesh(wingGeo, wMat);
    rightWing.position.x = 0.14;
    bf.add(leftWing, rightWing);

    const cx = (rand() - 0.5) * 62;
    const cz = (rand() - 0.5) * 62;
    const baseY = Math.max(WATER_LEVEL + 1.2, getGroundHeightWithoutBridge(cx, cz) + 1.3 + rand() * 1.4);
    bf.position.set(cx, baseY, cz);
    scene.add(bf);

    animatedObjects.butterflies.push({
      mesh: bf,
      leftWing,
      rightWing,
      cx,
      cz,
      baseY,
      radius: 2.0 + rand() * 3.5,
      speed: 0.65 + rand() * 0.7,
      phase: rand() * Math.PI * 2
    });
  }

  // ==================== 12. PARTÍCULAS DE PÓLEN E FOLHAS FLUTUANDO ====================
  function createSoftDotTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.75)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  const softDotTex = createSoftDotTexture();

  function createFloatingParticles(count, colorHex, size) {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 86;
      positions[i * 3 + 1] = 0.8 + rand() * 11;
      positions[i * 3 + 2] = (rand() - 0.5) * 86;
      speeds[i] = 0.3 + rand() * 0.8;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: colorHex,
      size,
      map: softDotTex,
      transparent: true,
      opacity: 0.85,
      alphaTest: 0.04,
      depthWrite: false
    });
    const pts = new THREE.Points(geo, mat);
    pts.userData.speeds = speeds;
    scene.add(pts);
    return pts;
  }

  animatedObjects.pollenPoints = createFloatingParticles(220, '#fef08a', 0.24);
  animatedObjects.leafPoints = createFloatingParticles(95, '#86efac', 0.28);

  // ==================== FUNÇÕES AUXILIARES DE ESTADO VISUAL ====================
  function markSignRead(signId) {
    const entry = animatedObjects.signEntries.get(signId);
    if (!entry) return;
    entry.ring.userData.outerMat.color.set('#10b981');
    entry.ring.userData.fillMat.color.set('#10b981');
    entry.group.remove(entry.badge);
    entry.badge = createFloatingBadgeSprite('✓ ' + entry.data.shortLabel, '#10b981');
    entry.badge.position.y = 3.25;
    entry.group.add(entry.badge);
  }

  function markChallengeCompleted(challengeId) {
    const entry = animatedObjects.challengeEntries.get(challengeId);
    if (!entry || entry.completed) return;
    entry.completed = true;
    entry.ring.userData.outerMat.color.set('#fbbf24');
    entry.ring.userData.outerMat.opacity = 0.3;
    entry.ring.userData.fillMat.color.set('#fbbf24');
    entry.ring.userData.fillMat.opacity = 0.08;
    entry.ring.userData.pulseRing.visible = false;
    entry.haloMat.color.set('#fbbf24');
    entry.group.remove(entry.badge);
    entry.badge = createFloatingBadgeSprite('✓ Concluído', '#fbbf24');
    entry.badge.position.y = 3.0;
    entry.group.add(entry.badge);
  }

  function markTrackCompleted(trackId) {
    const entry = animatedObjects.trackEntries.get(trackId);
    if (!entry || entry.completed) return;
    entry.completed = true;
    entry.startGate.ring.userData.outerMat.color.set('#fbbf24');
    entry.startGate.ring.userData.outerMat.opacity = 0.3;
    entry.startGate.ring.userData.fillMat.color.set('#fbbf24');
    entry.startGate.ring.userData.fillMat.opacity = 0.08;
    entry.startGate.ring.userData.pulseRing.visible = false;
    entry.endGate.ring.userData.outerMat.color.set('#fbbf24');
    entry.endGate.ring.userData.outerMat.opacity = 0.3;
    entry.endGate.ring.userData.pulseRing.visible = false;
    if (entry.startBadge) {
      entry.startGate.gate.remove(entry.startBadge);
      entry.startBadge = createFloatingBadgeSprite('✓ Percurso Concluído', '#fbbf24');
      entry.startBadge.position.y = 4.9;
      entry.startGate.gate.add(entry.startBadge);
    }
  }

  // ==================== ANIMAÇÃO DO CENÁRIO POR FRAME ====================
  function update(elapsed, dt) {
    // Vento suave nas copas das árvores
    for (const t of animatedObjects.swayingTrees) {
      t.canopy.rotation.z = Math.sin(elapsed * 1.15 + t.phase) * t.amp;
      t.canopy.rotation.x = Math.cos(elapsed * 0.9 + t.phase) * (t.amp * 0.65);
    }

    // Nuvens deslizando lentamente
    for (const c of animatedObjects.clouds) {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 85) c.position.x = -85;
    }

    // Brilho/ondulação leve da água
    if (animatedObjects.waterMesh) {
      animatedObjects.waterMesh.position.y = WATER_LEVEL + Math.sin(elapsed * 1.8) * 0.035;
    }

    // Borboletas
    for (const bf of animatedObjects.butterflies) {
      const a = elapsed * bf.speed + bf.phase;
      const nx = bf.cx + Math.cos(a) * bf.radius;
      const nz = bf.cz + Math.sin(a * 1.3) * (bf.radius * 0.75);
      const ny = bf.baseY + Math.sin(elapsed * 2.5 + bf.phase) * 0.45;
      bf.mesh.rotation.y = Math.atan2(nx - bf.mesh.position.x, nz - bf.mesh.position.z);
      bf.mesh.position.set(nx, ny, nz);
      const flap = Math.sin(elapsed * 18 + bf.phase) * 0.85;
      bf.leftWing.rotation.y = flap;
      bf.rightWing.rotation.y = -flap;
    }

    // Pólen subindo suavemente
    if (animatedObjects.pollenPoints) {
      const pos = animatedObjects.pollenPoints.geometry.attributes.position;
      const sp = animatedObjects.pollenPoints.userData.speeds;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) + sp[i] * 0.25 * dt;
        const x = pos.getX(i) + Math.sin(elapsed * 0.7 + i) * 0.12 * dt;
        if (y > 12) y = 0.6;
        pos.setXY(i, x, y);
      }
      pos.needsUpdate = true;
    }

    // Folhas caindo e rodopiando suavemente
    if (animatedObjects.leafPoints) {
      const pos = animatedObjects.leafPoints.geometry.attributes.position;
      const sp = animatedObjects.leafPoints.userData.speeds;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - sp[i] * 0.42 * dt;
        const x = pos.getX(i) + Math.cos(elapsed * 0.9 + i * 0.5) * 0.35 * dt;
        const z = pos.getZ(i) + Math.sin(elapsed * 0.8 + i) * 0.25 * dt;
        if (y < 0.3) y = 11.5;
        pos.setXYZ(i, x, y, z);
      }
      pos.needsUpdate = true;
    }

    // Pulso nos anéis e giro nos totens/cronômetros
    const pulseScale = 0.82 + 0.35 * ((elapsed * 0.9) % 1);
    const pulseOpacity = Math.max(0, 0.75 - ((elapsed * 0.9) % 1) * 0.75);

    animatedObjects.signEntries.forEach((e) => {
      e.ring.userData.pulseRing.scale.setScalar(pulseScale);
      e.ring.userData.pulseRing.material.opacity = pulseOpacity;
    });

    animatedObjects.challengeEntries.forEach((e, idx) => {
      e.totem.rotation.y = elapsed * 1.4;
      e.totem.position.y = 1.65 + Math.sin(elapsed * 2.4 + e.group.position.x) * 0.14;
      e.halo.rotation.x = elapsed * 1.1;
      e.halo.rotation.y = elapsed * 0.85;
      e.ring.userData.pulseRing.scale.setScalar(pulseScale);
      e.ring.userData.pulseRing.material.opacity = pulseOpacity;
    });

    animatedObjects.trackEntries.forEach((t) => {
      if (t.startGate.stopwatch) t.startGate.stopwatch.rotation.y = elapsed * 1.3;
      if (t.endGate.stopwatch) t.endGate.stopwatch.rotation.y = -elapsed * 1.5;
      t.startGate.ring.userData.pulseRing.scale.setScalar(pulseScale);
      t.startGate.ring.userData.pulseRing.material.opacity = pulseOpacity;
      t.endGate.ring.userData.pulseRing.scale.setScalar(pulseScale);
      t.endGate.ring.userData.pulseRing.material.opacity = pulseOpacity;
    });

    // Coelho dando pulinhos alegres na colina
    if (animatedObjects.rabbit) {
      const hopPhase = (elapsed * 1.6) % 2.4;
      const hop = hopPhase < 0.55 ? Math.sin((hopPhase / 0.55) * Math.PI) * 0.42 : 0;
      animatedObjects.rabbit.position.y = animatedObjects.rabbit.userData.baseY + hop;
      animatedObjects.rabbit.userData.ears.forEach((ear, idx) => {
        ear.rotation.x = Math.sin(elapsed * 3.2 + idx) * 0.12 - hop * 0.35;
      });
    }
  }

  return {
    animatedObjects,
    markSignRead,
    markChallengeCompleted,
    markTrackCompleted,
    update
  };
}
