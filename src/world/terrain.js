/**
 * Funções determinísticas do relevo, rio, lago, pontes e trilhas da floresta mágica.
 * Todas as posições (raposa, árvores, placas, câmera) consultam este módulo para altura exata.
 */

export const WORLD_RADIUS = 46;
export const WATER_LEVEL = -0.58;

// Definição do rio sinuoso que corta a floresta de norte (z = -46) a sul (z = +46)
export function getRiverCenterX(z) {
  return Math.sin(z * 0.07) * 4.5 + 4.0;
}

export function getRiverHalfWidth(z) {
  // Alarga formando um pequeno lago encantado no quadrante sul (z entre 18 e 34)
  const lakeFactor = Math.exp(-Math.pow((z - 26) / 7.0, 2));
  return 2.4 + lakeFactor * 4.5;
}

// Duas pontes de madeira atravessando o rio
export const BRIDGES = [
  {
    id: 'bridge-north',
    z: -14,
    halfLengthX: 5.2,
    halfWidthZ: 2.35,
    archHeight: 0.72
  },
  {
    id: 'bridge-south',
    z: 6,
    halfLengthX: 5.6,
    halfWidthZ: 2.5,
    archHeight: 0.85
  }
];

/**
 * Retorna informações se o ponto (x, z) está sobre alguma ponte.
 */
export function getBridgeInfo(x, z) {
  for (const b of BRIDGES) {
    const cx = getRiverCenterX(b.z);
    const dx = x - cx;
    const dz = z - b.z;
    if (Math.abs(dx) <= b.halfLengthX && Math.abs(dz) <= b.halfWidthZ) {
      const t = dx / b.halfLengthX; // -1 a 1
      const arch = Math.cos(t * Math.PI * 0.5) * b.archHeight;
      const baseBank = Math.max(getGroundHeightWithoutBridge(cx - b.halfLengthX, b.z), getGroundHeightWithoutBridge(cx + b.halfLengthX, b.z));
      return {
        onBridge: true,
        bridge: b,
        deckY: baseBank + 0.14 + arch
      };
    }
  }
  return { onBridge: false, bridge: null, deckY: -999 };
}

/**
 * Segmentos de trilha para colorir o terreno e evitar árvores no meio do caminho.
 */
export const TRAIL_SEGMENTS = [
  // Praça central até a placa principal
  [{ x: -6, z: 3 }, { x: -6, z: -14 }],
  // Trilha Reta do Riacho (20 m) + acesso
  [{ x: -6, z: -14 }, { x: -10, z: -20 }, { x: -30, z: -20 }],
  [{ x: -10, z: -20 }, { x: -10, z: -26 }],
  // Acesso oeste para desafios Nível 1 e Lago
  [{ x: -30, z: -20 }, { x: -24, z: -6 }, { x: -18, z: 18 }, { x: -6, z: 26 }],
  [{ x: -6, z: 3 }, { x: -4, z: 15 }, { x: -6, z: 26 }],
  // Ponte norte e lado leste
  [{ x: -6, z: -14 }, { x: 14, z: -14 }, { x: 16, z: -8 }],
  [{ x: 14, z: -14 }, { x: 10, z: -26 }],
  // Trilha Curva da Ponte Encantada (60 m)
  [{ x: -14, z: 6 }, { x: 0, z: 6 }, { x: 12, z: 6 }, { x: 18, z: -2 }],
  [{ x: -14, z: 6 }, { x: -18, z: 18 }],
  [{ x: -6, z: 3 }, { x: -14, z: 6 }],
  // Subida da Colina do Vento (100 m)
  [{ x: 18, z: -2 }, { x: 19, z: 16 }, { x: 28, z: 14 }, { x: 28, z: 7 }, { x: 33, z: -5 }, { x: 34, z: -18 }, { x: 32, z: -23 }]
];

function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  let t = lenSq > 0 ? (wx * vx + wz * vz) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  const projX = ax + t * vx;
  const projZ = az + t * vz;
  return Math.hypot(px - projX, pz - projZ);
}

export function getDistanceToTrail(x, z) {
  let minDist = 999;
  for (const poly of TRAIL_SEGMENTS) {
    for (let i = 0; i < poly.length - 1; i++) {
      const d = distToSegment(x, z, poly[i].x, poly[i].z, poly[i + 1].x, poly[i + 1].z);
      if (d < minDist) minDist = d;
    }
  }
  return minDist;
}

/**
 * Altura pura do terreno (sem pontes), incluindo colina leste, ondulações suaves e leito do rio.
 */
export function getGroundHeightWithoutBridge(x, z) {
  // Ondulação suave da floresta
  let h =
    Math.sin(x * 0.065) * Math.cos(z * 0.065) * 0.55 +
    Math.sin(x * 0.14 + z * 0.11) * 0.22;

  // Planície suave na praça central e na Trilha Reta do Riacho
  const centerFlat = Math.exp(-((x + 6) * (x + 6) + (z + 4) * (z + 4)) / 130);
  h *= 1 - centerFlat * 0.78;

  // Colina do Vento (pequena subida no setor nordeste/leste para a pista de 100 m!)
  const dxHill = x - 33;
  const dzHill = z + 15;
  const hillDistSq = dxHill * dxHill + dzHill * dzHill;
  const hill = 4.3 * Math.exp(-hillDistSq / 260);
  h += hill;

  // Pequeno morro decorativo a oeste
  const dxWest = x + 32;
  const dzWest = z - 24;
  h += 2.2 * Math.exp(-(dxWest * dxWest + dzWest * dzWest) / 180);

  // Escavação suave do rio e lago
  const rx = getRiverCenterX(z);
  const rw = getRiverHalfWidth(z);
  const distRiver = Math.abs(x - rx);
  if (distRiver < rw + 3.2) {
    const t = Math.max(0, Math.min(1, (distRiver - rw * 0.65) / (rw * 0.35 + 3.2)));
    const smooth = t * t * (3 - 2 * t);
    const bedDepth = -1.65;
    h = bedDepth * (1 - smooth) + h * smooth;
  }

  return h;
}

/**
 * Altura final caminhável (considera pontes acima do rio).
 */
export function getWalkableHeight(x, z) {
  const b = getBridgeInfo(x, z);
  if (b.onBridge) {
    return b.deckY;
  }
  return getGroundHeightWithoutBridge(x, z);
}

/**
 * Retorna true se o ponto (x, z) estiver na água funda (fora de pontes).
 */
export function isDeepWater(x, z) {
  const b = getBridgeInfo(x, z);
  if (b.onBridge) return false;
  return getGroundHeightWithoutBridge(x, z) < WATER_LEVEL - 0.18;
}
