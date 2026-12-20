import * as THREE from 'three';

export const MM_TO_M = 0.001;

/**
 * Convert Engineering coordinates (mm: +X forward, +Y left, +Z up)
 * to Three.js world coordinates (m: three.x = X, three.y = Z, three.z = -Y).
 */
export function eng(xMm, yMm, zMm) {
  return new THREE.Vector3(xMm * MM_TO_M, zMm * MM_TO_M, -yMm * MM_TO_M);
}

/**
 * Convert Three.js position (m) back to Engineering coordinates (mm).
 */
export function toEng(vec3) {
  return [vec3.x / MM_TO_M, -vec3.z / MM_TO_M, vec3.y / MM_TO_M];
}

function attachEdgeLine(mesh, edgeMat, thresholdDeg = 28) {
  if (!edgeMat || !mesh.geometry) return mesh;
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdDeg);
  const line = new THREE.LineSegments(edges, edgeMat);
  line.userData.isCadEdge = true;
  line.raycast = () => {};
  mesh.add(line);
  return mesh;
}

/**
 * Create a BoxGeometry mesh from engineering bounding ranges { x:[x0,x1], y:[y0,y1], z:[z0,z1] } in mm.
 */
export function engBox(bounds, material, name = '', edgeMat = null) {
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
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (edgeMat) attachEdgeLine(mesh, edgeMat);
  return mesh;
}

/**
 * Create a chamfered extruded panel in XY plane (extruded along Z from z0..z1) in mm.
 */
export function engChamferPlateZ(x0Mm, x1Mm, y0Mm, y1Mm, z0Mm, z1Mm, chamferMm, material, name = '', edgeMat = null) {
  const w = (x1Mm - x0Mm) * MM_TO_M;
  const d = (y1Mm - y0Mm) * MM_TO_M;
  const h = (z1Mm - z0Mm) * MM_TO_M;
  const c = Math.min(chamferMm * MM_TO_M, w * 0.25, d * 0.25);

  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.5 + c, -d * 0.5);
  shape.lineTo(w * 0.5 - c, -d * 0.5);
  shape.lineTo(w * 0.5, -d * 0.5 + c);
  shape.lineTo(w * 0.5, d * 0.5 - c);
  shape.lineTo(w * 0.5 - c, d * 0.5);
  shape.lineTo(-w * 0.5 + c, d * 0.5);
  shape.lineTo(-w * 0.5, d * 0.5 - c);
  shape.lineTo(-w * 0.5, -d * 0.5 + c);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  geom.rotateX(-Math.PI * 0.5);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(eng((x0Mm + x1Mm) * 0.5, (y0Mm + y1Mm) * 0.5, z0Mm));
  if (name) mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (edgeMat) attachEdgeLine(mesh, edgeMat);
  return mesh;
}

/**
 * Create a CylinderGeometry mesh aligned along Engineering Z (Three.js Y) in mm.
 */
export function engCylZ(cxMm, cyMm, z0Mm, z1Mm, rTopMm, rBotMm = rTopMm, material, radialSegments = 28, name = '', edgeMat = null) {
  const h = Math.max(0.0005, (z1Mm - z0Mm) * MM_TO_M);
  const geom = new THREE.CylinderGeometry(rTopMm * MM_TO_M, rBotMm * MM_TO_M, h, radialSegments);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(eng(cxMm, cyMm, (z0Mm + z1Mm) * 0.5));
  if (name) mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (edgeMat) attachEdgeLine(mesh, edgeMat);
  return mesh;
}

/**
 * Create a CylinderGeometry mesh aligned along Engineering Y (Three.js Z) in mm.
 */
export function engCylY(cxMm, y0Mm, y1Mm, czMm, rTopMm, rBotMm = rTopMm, material, radialSegments = 28, name = '', edgeMat = null) {
  const h = Math.max(0.0005, (y1Mm - y0Mm) * MM_TO_M);
  const geom = new THREE.CylinderGeometry(rTopMm * MM_TO_M, rBotMm * MM_TO_M, h, radialSegments);
  geom.rotateX(Math.PI * 0.5);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(eng(cxMm, (y0Mm + y1Mm) * 0.5, czMm));
  if (name) mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (edgeMat) attachEdgeLine(mesh, edgeMat);
  return mesh;
}

/**
 * Create a CylinderGeometry mesh aligned along Engineering X (Three.js X) in mm.
 */
export function engCylX(x0Mm, x1Mm, cyMm, czMm, rTopMm, rBotMm = rTopMm, material, radialSegments = 28, name = '', edgeMat = null) {
  const h = Math.max(0.0005, (x1Mm - x0Mm) * MM_TO_M);
  const geom = new THREE.CylinderGeometry(rTopMm * MM_TO_M, rBotMm * MM_TO_M, h, radialSegments);
  geom.rotateZ(-Math.PI * 0.5);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(eng((x0Mm + x1Mm) * 0.5, cyMm, czMm));
  if (name) mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (edgeMat) attachEdgeLine(mesh, edgeMat);
  return mesh;
}

/**
 * Create a circular bolt pattern (hex socket cap heads) around axis ('x' | 'y' | 'z').
 */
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

/**
 * Tag all meshes in a group with part metadata and explode vector.
 */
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
