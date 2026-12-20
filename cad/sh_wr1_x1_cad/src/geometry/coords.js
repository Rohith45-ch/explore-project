import * as THREE from 'three';

export const MM_TO_M = 0.001;

/**
 * Engineering coordinates (mm):
 * +X = forward, +Y = left, +Z = up (floor Z = 0).
 * Three.js mapping: three.x = X, three.y = Z, three.z = -Y.
 */
export function eng(xMm, yMm, zMm) {
  return new THREE.Vector3(xMm * MM_TO_M, zMm * MM_TO_M, -yMm * MM_TO_M);
}

export function toEng(vec3) {
  return [vec3.x / MM_TO_M, -vec3.z / MM_TO_M, vec3.y / MM_TO_M];
}

export function attachEdgeLine(mesh, edgeMat, thresholdDeg = 28) {
  if (!edgeMat || !mesh.geometry) return mesh;
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdDeg);
  const line = new THREE.LineSegments(edges, edgeMat);
  line.userData.isCadEdge = true;
  line.raycast = () => {};
  mesh.add(line);
  return mesh;
}

export function engBox(bounds, material, name = '') {
  const [x0, x1] = bounds.x;
  const [y0, y1] = bounds.y;
  const [z0, z1] = bounds.z;
  const geom = new THREE.BoxGeometry(
    Math.max(0.0005, (x1 - x0) * MM_TO_M),
    Math.max(0.0005, (z1 - z0) * MM_TO_M),
    Math.max(0.0005, (y1 - y0) * MM_TO_M)
  );
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(eng((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5));
  if (name) mesh.name = name;
  return mesh;
}

/**
 * Rounded rectangle Shape in 2D (X, Z) in metres.
 */
export function makeRoundedRectShape(x0Mm, x1Mm, z0Mm, z1Mm, rMm = 20) {
  const x0 = x0Mm * MM_TO_M;
  const x1 = x1Mm * MM_TO_M;
  const z0 = z0Mm * MM_TO_M;
  const z1 = z1Mm * MM_TO_M;
  const r = Math.min(rMm * MM_TO_M, (x1 - x0) * 0.45, (z1 - z0) * 0.45);
  const s = new THREE.Shape();
  s.moveTo(x0 + r, z0);
  s.lineTo(x1 - r, z0);
  s.quadraticCurveTo(x1, z0, x1, z0 + r);
  s.lineTo(x1, z1 - r);
  s.quadraticCurveTo(x1, z1, x1 - r, z1);
  s.lineTo(x0 + r, z1);
  s.quadraticCurveTo(x0, z1, x0, z1 - r);
  s.lineTo(x0, z0 + r);
  s.quadraticCurveTo(x0, z0, x0 + r, z0);
  return s;
}

/**
 * Extrude a 2D (X, Z) THREE.Shape along Engineering Y (y0Mm..y1Mm) with optional bevel.
 * Note: Three.js ExtrudeGeometry extrudes along +Z, which corresponds to -Y in engineering coords!
 */
export function engExtrudeXZ(shape, y0Mm, y1Mm, material, name = '', bevelMm = 0, bevelSegments = 4) {
  const depth = Math.max(0.0005, (y1Mm - y0Mm) * MM_TO_M);
  const bevel = bevelMm * MM_TO_M;
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.0005, depth - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments,
    curveSegments: 24,
  });
  // Extrude spans z in [-bevel, depth - bevel] => shift so span is [-depth, 0] in Three.js Z (i.e. Y in [0, depth])
  geom.translate(0, 0, -(depth - bevel));
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.set(0, 0, -y0Mm * MM_TO_M);
  if (name) mesh.name = name;
  return mesh;
}

/**
 * Extrude a 2D (X, Y) THREE.Shape along Engineering Z (z0Mm..z1Mm).
 */
export function engExtrudeXY(shape, z0Mm, z1Mm, material, name = '', bevelMm = 0) {
  const depth = Math.max(0.0005, (z1Mm - z0Mm) * MM_TO_M);
  const bevel = bevelMm * MM_TO_M;
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.0005, depth - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 24,
  });
  geom.rotateX(-Math.PI * 0.5);
  geom.translate(0, bevel, 0);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.set(0, z0Mm * MM_TO_M, 0);
  if (name) mesh.name = name;
  return mesh;
}

export function engCylZ(cxMm, cyMm, z0Mm, z1Mm, rTopMm, rBotMm = rTopMm, material, radialSegments = 28, name = '') {
  const h = Math.max(0.0005, (z1Mm - z0Mm) * MM_TO_M);
  const geom = new THREE.CylinderGeometry(rTopMm * MM_TO_M, rBotMm * MM_TO_M, h, radialSegments);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(eng(cxMm, cyMm, (z0Mm + z1Mm) * 0.5));
  if (name) mesh.name = name;
  return mesh;
}

export function engCylY(cxMm, y0Mm, y1Mm, czMm, rTopMm, rBotMm = rTopMm, material, radialSegments = 28, name = '') {
  const h = Math.max(0.0005, (y1Mm - y0Mm) * MM_TO_M);
  const geom = new THREE.CylinderGeometry(rTopMm * MM_TO_M, rBotMm * MM_TO_M, h, radialSegments);
  geom.rotateX(Math.PI * 0.5);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(eng(cxMm, (y0Mm + y1Mm) * 0.5, czMm));
  if (name) mesh.name = name;
  return mesh;
}

export function engCylX(x0Mm, x1Mm, cyMm, czMm, rTopMm, rBotMm = rTopMm, material, radialSegments = 28, name = '') {
  const h = Math.max(0.0005, (x1Mm - x0Mm) * MM_TO_M);
  const geom = new THREE.CylinderGeometry(rTopMm * MM_TO_M, rBotMm * MM_TO_M, h, radialSegments);
  geom.rotateZ(-Math.PI * 0.5);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(eng((x0Mm + x1Mm) * 0.5, cyMm, czMm));
  if (name) mesh.name = name;
  return mesh;
}

export function engBoltRing(centerMm, axis, pcdRadiusMm, count, boltRMm, boltLenMm, material, prefix = 'bolt') {
  const g = new THREE.Group();
  const [cx, cy, cz] = centerMm;
  for (let i = 0; i < count; i += 1) {
    const a = (i * Math.PI * 2) / count;
    const da = Math.cos(a) * pcdRadiusMm;
    const db = Math.sin(a) * pcdRadiusMm;
    let m;
    if (axis === 'z') m = engCylZ(cx + da, cy + db, cz, cz + boltLenMm, boltRMm, boltRMm, material, 6, `${prefix}_${i}`);
    else if (axis === 'y') m = engCylY(cx + da, cy, cy + boltLenMm, cz + db, boltRMm, boltRMm, material, 6, `${prefix}_${i}`);
    else m = engCylX(cx, cx + boltLenMm, cy + da, cz + db, boltRMm, boltRMm, material, 6, `${prefix}_${i}`);
    g.add(m);
  }
  return g;
}

export function createPartGroup(id, explodeMm = [0, 0, 0]) {
  const group = new THREE.Group();
  group.name = id;
  group.userData.partId = id;
  group.userData.explodeVec = eng(explodeMm[0], explodeMm[1], explodeMm[2]);
  group.userData.basePos = new THREE.Vector3(0, 0, 0);
  return group;
}

export function finalizePartGroup(group, edgeMat = null) {
  const id = group.userData.partId;
  group.traverse((child) => {
    if (child.isMesh) {
      child.userData.partId = id;
      child.castShadow = true;
      child.receiveShadow = true;
      if (edgeMat && !child.userData.noEdge && !child.children.some((c) => c.userData.isCadEdge)) {
        attachEdgeLine(child, edgeMat, 28);
      }
    }
  });
  return group;
}
