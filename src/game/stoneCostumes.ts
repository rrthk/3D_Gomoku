/**
 * Procedural 3D Stone Costume Geometries & Metadata.
 * Preserves unmistakable Black/White team colors while allowing fun 3D shapes:
 * Classic Sphere, 3D Crystal Star, Beveled Cube, and Upright Tetrahedron.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { StoneCostume } from '../types/game';

export interface StoneCostumeOption {
  id: StoneCostume;
  label: string;
  shortLabel: string;
  description: string;
}

export const STONE_COSTUME_OPTIONS: StoneCostumeOption[] = [
  {
    id: 'sphere',
    label: '클래식 구형',
    shortLabel: '구형',
    description: '전통 바둑돌 감성의 매끄러운 3D 구체',
  },
  {
    id: 'star',
    label: '크리스탈 별',
    shortLabel: '별 모양',
    description: '각진 입체 광택이 살아있는 5각 별',
  },
  {
    id: 'cube',
    label: '모서리 큐브',
    shortLabel: '정육면체',
    description: '깎인 모서리가 빛나는 입체 정육면체',
  },
  {
    id: 'tetrahedron',
    label: '피라미드',
    shortLabel: '정사면체',
    description: '선명한 삼각 면의 4면체 크리스탈',
  },
  {
    id: 'hamburger',
    label: '햄버거',
    shortLabel: '햄버거',
    description: '번과 패티, 치즈 레이어가 돋보이는 3D 버거',
  },
  {
    id: 'sushi',
    label: '초밥 (스시)',
    shortLabel: '스시',
    description: '김 띠와 네타가 어우러진 니기리 초밥 모양',
  },
  {
    id: 'dumpling',
    label: '만두',
    shortLabel: '만두',
    description: '주름진 윗선과 볼록한 반달형 3D 만두',
  },
  {
    id: 'heart',
    label: '하트',
    shortLabel: '하트',
    description: '부드럽게 모따기된 입체 하트 모양',
  },
  {
    id: 'flower',
    label: '꽃',
    shortLabel: '꽃',
    description: '다섯 꽃잎과 중앙 꽃술이 살아있는 3D 꽃',
  },
];

function normalizeAndMerge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized: THREE.BufferGeometry[] = [];
  for (const part of parts) {
    const geom = part.index ? part.toNonIndexed() : part.clone();
    if (geom.getAttribute('uv')) {
      geom.deleteAttribute('uv');
    }
    if (!geom.getAttribute('normal')) {
      geom.computeVertexNormals();
    }
    normalized.push(geom);
    part.dispose();
  }

  const merged = mergeGeometries(normalized, false);
  for (const geom of normalized) {
    geom.dispose();
  }

  if (!merged) {
    return new THREE.SphereGeometry(0.44, 24, 24);
  }
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

function pushOutwardTriangle(
  arr: number[],
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3
) {
  const ab = new THREE.Vector3().subVectors(b, a);
  const ac = new THREE.Vector3().subVectors(c, a);
  const normal = new THREE.Vector3().crossVectors(ab, ac);
  const center = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);

  if (normal.dot(center) >= 0) {
    arr.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  } else {
    arr.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z);
  }
}

function createStarGeometry(): THREE.BufferGeometry {
  const outerR = 0.52;
  const innerR = 0.22;
  const depthZ = 0.24;

  const frontApex = new THREE.Vector3(0, 0, depthZ);
  const backApex = new THREE.Vector3(0, 0, -depthZ);

  const ring: THREE.Vector3[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? outerR : innerR;
    ring.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0));
  }

  const positions: number[] = [];
  for (let i = 0; i < 10; i++) {
    const next = (i + 1) % 10;
    pushOutwardTriangle(positions, frontApex, ring[i], ring[next]);
    pushOutwardTriangle(positions, backApex, ring[next], ring[i]);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function createBeveledCubeGeometry(): THREE.BufferGeometry {
  const s = 0.27;
  const r = 0.05;
  const shape = new THREE.Shape();

  shape.moveTo(-s + r, -s);
  shape.lineTo(s - r, -s);
  shape.quadraticCurveTo(s, -s, s, -s + r);
  shape.lineTo(s, s - r);
  shape.quadraticCurveTo(s, s, s - r, s);
  shape.lineTo(-s + r, s);
  shape.quadraticCurveTo(-s, s, -s, s - r);
  shape.lineTo(-s, -s + r);
  shape.quadraticCurveTo(-s, -s, -s + r, -s);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.54,
    bevelEnabled: true,
    bevelThickness: 0.085,
    bevelSize: 0.085,
    bevelSegments: 2,
  });
  geometry.center();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function createTetrahedronGeometry(): THREE.BufferGeometry {
  const R = 0.56;
  const baseY = -R / 3;
  const baseR = (R * Math.SQRT2 * 2) / 3;

  const apex = new THREE.Vector3(0, R, 0);
  const base: THREE.Vector3[] = [];
  for (let k = 0; k < 3; k++) {
    const theta = (k * 2 * Math.PI) / 3 + Math.PI / 6;
    base.push(new THREE.Vector3(Math.cos(theta) * baseR, baseY, Math.sin(theta) * baseR));
  }

  const positions: number[] = [];
  pushOutwardTriangle(positions, apex, base[0], base[1]);
  pushOutwardTriangle(positions, apex, base[1], base[2]);
  pushOutwardTriangle(positions, apex, base[2], base[0]);
  pushOutwardTriangle(positions, base[0], base[2], base[1]);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function createHamburgerGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Bottom bun with smooth rounded bottom profile
  const bottomBun = new THREE.CylinderGeometry(0.36, 0.31, 0.11, 28);
  bottomBun.translate(0, -0.22, 0);
  parts.push(bottomBun);

  const bottomRim = new THREE.TorusGeometry(0.315, 0.045, 10, 28);
  bottomRim.rotateX(Math.PI / 2);
  bottomRim.translate(0, -0.23, 0);
  parts.push(bottomRim);

  // Thick protruding patty
  const patty = new THREE.CylinderGeometry(0.41, 0.41, 0.12, 28);
  patty.translate(0, -0.06, 0);
  parts.push(patty);

  const pattyRim = new THREE.TorusGeometry(0.395, 0.045, 10, 28);
  pattyRim.rotateX(Math.PI / 2);
  pattyRim.translate(0, -0.06, 0);
  parts.push(pattyRim);

  // Cheese square rotated 45 deg so pointed corners poke past bun & patty
  const cheese = new THREE.BoxGeometry(0.66, 0.045, 0.66);
  cheese.rotateY(Math.PI / 4);
  cheese.translate(0, 0.04, 0);
  parts.push(cheese);

  // Ruffled lettuce ring (overlapping scalloped bumps)
  const lettuceCount = 8;
  for (let i = 0; i < lettuceCount; i++) {
    const angle = (i / lettuceCount) * Math.PI * 2;
    const leaf = new THREE.SphereGeometry(0.09, 10, 8);
    leaf.scale(1.15, 0.45, 1.15);
    leaf.translate(Math.cos(angle) * 0.32, 0.09, Math.sin(angle) * 0.32);
    parts.push(leaf);
  }

  // Top bun dome + closed flat cap
  const topBun = new THREE.SphereGeometry(0.375, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  topBun.scale(1, 0.78, 1);
  topBun.translate(0, 0.12, 0);
  parts.push(topBun);

  const topBunBase = new THREE.CylinderGeometry(0.37, 0.37, 0.03, 28);
  topBunBase.translate(0, 0.12, 0);
  parts.push(topBunBase);

  // Sesame seeds on top bun for silhouette detail
  const seedCoords: [number, number, number][] = [
    [0, 0.41, 0],
    [0.14, 0.38, 0.09],
    [-0.14, 0.38, 0.08],
    [0.08, 0.37, -0.15],
    [-0.11, 0.37, -0.13],
    [0.19, 0.33, -0.04],
  ];
  for (const [sx, sy, sz] of seedCoords) {
    const seed = new THREE.SphereGeometry(0.03, 8, 6);
    seed.scale(1.45, 0.6, 0.9);
    seed.rotateY(sx * 4 + sz * 3);
    seed.translate(sx, sy, sz);
    parts.push(seed);
  }

  const merged = normalizeAndMerge(parts);
  merged.center();
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

function createSushiGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Rice cushion (shari) - rounded rectangle extruded and centered
  const riceShape = new THREE.Shape();
  const rw = 0.25;
  const rh = 0.11;
  const rr = 0.05;
  riceShape.moveTo(-rw + rr, -rh);
  riceShape.lineTo(rw - rr, -rh);
  riceShape.quadraticCurveTo(rw, -rh, rw, -rh + rr);
  riceShape.lineTo(rw, rh - rr);
  riceShape.quadraticCurveTo(rw, rh, rw - rr, rh);
  riceShape.lineTo(-rw + rr, rh);
  riceShape.quadraticCurveTo(-rw, rh, -rw, rh - rr);
  riceShape.lineTo(-rw, -rh + rr);
  riceShape.quadraticCurveTo(-rw, -rh, -rw + rr, -rh);

  const rice = new THREE.ExtrudeGeometry(riceShape, {
    steps: 1,
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.055,
    bevelSegments: 3,
  });
  rice.center();
  rice.translate(0, -0.07, 0);
  parts.push(rice);

  // Draped fish topping (neta) profile extruded along Z
  const netaShape = new THREE.Shape();
  netaShape.moveTo(-0.37, 0.0);
  netaShape.quadraticCurveTo(-0.39, 0.14, -0.18, 0.18);
  netaShape.quadraticCurveTo(0, 0.22, 0.18, 0.18);
  netaShape.quadraticCurveTo(0.39, 0.14, 0.37, 0.0);
  netaShape.quadraticCurveTo(0.34, -0.06, 0.27, -0.02);
  netaShape.quadraticCurveTo(0, 0.05, -0.27, -0.02);
  netaShape.quadraticCurveTo(-0.34, -0.06, -0.37, 0.0);

  const neta = new THREE.ExtrudeGeometry(netaShape, {
    steps: 1,
    depth: 0.31,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.045,
    bevelSegments: 3,
    curveSegments: 16,
  });
  neta.center();
  neta.translate(0, 0.08, 0);
  parts.push(neta);

  // Subtle score grooves/ridges on fish top for monochrome catchlight
  for (const rx of [-0.17, 0.17]) {
    const ridge = new THREE.CylinderGeometry(0.022, 0.022, 0.37, 10);
    ridge.rotateX(Math.PI / 2);
    ridge.translate(rx, 0.185, 0);
    parts.push(ridge);
  }

  // Nori seaweed wrap band around the center of the nigiri
  const bandShape = new THREE.Shape();
  const bw = 0.065;
  const bh = 0.21;
  const br = 0.03;
  bandShape.moveTo(-bw + br, -bh);
  bandShape.lineTo(bw - br, -bh);
  bandShape.quadraticCurveTo(bw, -bh, bw, -bh + br);
  bandShape.lineTo(bw, bh - br);
  bandShape.quadraticCurveTo(bw, bh, bw - br, bh);
  bandShape.lineTo(-bw + br, bh);
  bandShape.quadraticCurveTo(-bw, bh, -bw, bh - br);
  bandShape.lineTo(-bw, -bh + br);
  bandShape.quadraticCurveTo(-bw, -bh, -bw + br, -bh);

  const noriBand = new THREE.ExtrudeGeometry(bandShape, {
    steps: 1,
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 2,
  });
  noriBand.center();
  noriBand.translate(0, 0.015, 0);
  parts.push(noriBand);

  const merged = normalizeAndMerge(parts);
  merged.center();
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

function createDumplingGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Plump crescent mandu body sculpted from a subdivided sphere
  const body = new THREE.SphereGeometry(0.38, 32, 22);
  const pos = body.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Stretch wide along X, slightly compressed front-back
    x *= 1.24;
    y *= 0.8;
    z *= 0.68;

    // Flatten bottom like a pan-seated mandu
    if (y < -0.14) {
      y = -0.14 - (-0.14 - y) * 0.25;
    }

    // Pinch upper rim thinner into a crescent crest
    const topFactor = Math.max(0, (y + 0.05) / 0.38);
    z *= 1 - topFactor * 0.55;

    // Curve into a gentle crescent arc along Z
    const nx = x / 0.46;
    z -= nx * nx * 0.14;
    // Slight upward horn sweep on top rim corners
    y -= nx * nx * 0.06;

    pos.setXYZ(i, x, y, z);
  }
  body.computeVertexNormals();
  parts.push(body);

  // Raised crimped pleats along the crescent top spine
  const pleatCount = 9;
  for (let i = 0; i < pleatCount; i++) {
    const t = (i / (pleatCount - 1)) * 2 - 1; // -1 .. 1
    const px = t * 0.37;
    const py = 0.24 - t * t * 0.14;
    const pz = -t * t * 0.14;

    const pleat = new THREE.SphereGeometry(0.068, 12, 10);
    pleat.scale(0.65, 1.15, 0.95);
    pleat.rotateZ(-t * 0.55);
    pleat.rotateY(t * 0.28);
    pleat.translate(px, py, pz);
    parts.push(pleat);
  }

  const merged = normalizeAndMerge(parts);
  merged.center();
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

function createHeartGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.14);
  shape.bezierCurveTo(0.06, 0.35, 0.38, 0.36, 0.40, 0.08);
  shape.bezierCurveTo(0.42, -0.14, 0.18, -0.27, 0, -0.41);
  shape.bezierCurveTo(-0.18, -0.27, -0.42, -0.14, -0.40, 0.08);
  shape.bezierCurveTo(-0.38, 0.36, -0.06, 0.35, 0, 0.14);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.075,
    bevelSegments: 4,
    curveSegments: 24,
  });
  geometry.center();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function createFlowerGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Single plump beveled petal shape pointing upward (+Y)
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0.05);
  petalShape.bezierCurveTo(0.15, 0.10, 0.18, 0.30, 0.09, 0.41);
  petalShape.bezierCurveTo(0.03, 0.45, -0.03, 0.45, -0.09, 0.41);
  petalShape.bezierCurveTo(-0.18, 0.30, -0.15, 0.10, 0, 0.05);

  const basePetal = new THREE.ExtrudeGeometry(petalShape, {
    steps: 1,
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.038,
    bevelSegments: 3,
    curveSegments: 16,
  });
  basePetal.translate(0, 0, -0.03);

  // 5 radial petals gently cupped forward
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;
    const petal = basePetal.clone();
    petal.rotateX(-0.16);
    petal.rotateZ(angle);
    parts.push(petal);
  }
  basePetal.dispose();

  // Prominent domed blossom core (visible from front and back)
  const centerDome = new THREE.SphereGeometry(0.16, 22, 16);
  centerDome.scale(1, 1, 0.72);
  centerDome.translate(0, 0, 0.03);
  parts.push(centerDome);

  // Subtle stamen collar ring so monochrome light catches the core boundary
  const stamenRing = new THREE.TorusGeometry(0.15, 0.026, 8, 24);
  stamenRing.translate(0, 0, 0.045);
  parts.push(stamenRing);

  const merged = normalizeAndMerge(parts);
  merged.center();
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

export function createStoneGeometry(costume: StoneCostume): THREE.BufferGeometry {
  switch (costume) {
    case 'star':
      return createStarGeometry();
    case 'cube':
      return createBeveledCubeGeometry();
    case 'tetrahedron':
      return createTetrahedronGeometry();
    case 'hamburger':
      return createHamburgerGeometry();
    case 'sushi':
      return createSushiGeometry();
    case 'dumpling':
      return createDumplingGeometry();
    case 'heart':
      return createHeartGeometry();
    case 'flower':
      return createFlowerGeometry();
    case 'sphere':
    default:
      return new THREE.SphereGeometry(0.44, 32, 32);
  }
}
