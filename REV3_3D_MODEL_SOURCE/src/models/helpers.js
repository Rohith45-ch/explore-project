import * as THREE from 'three';

export const MM = 0.001;

/**
 * Convert Engineering coordinates (mm: +X Forward, +Y Left, +Z Up)
 * to right-handed glTF/Three.js coordinates (m: +X Forward, +Y Up, +Z Right).
 */
export function engToVec3(x_mm, y_mm, z_mm) {
  return new THREE.Vector3(x_mm * MM, z_mm * MM, -y_mm * MM);
}

/**
 * Convert Engineering bounds {x:[x0,x1], y:[y0,y1], z:[z0,z1]} (mm)
 * into Three.js box dimensions [dx, dy_up, dz_right] (m) and center Vector3 (m).
 */
export function engBoundsToThree(b) {
  const sx = (b.x[1] - b.x[0]) * MM;
  const sy = (b.z[1] - b.z[0]) * MM;
  const sz = (b.y[1] - b.y[0]) * MM;
  const center = engToVec3(
    (b.x[0] + b.x[1]) * 0.5,
    (b.y[0] + b.y[1]) * 0.5,
    (b.z[0] + b.z[1]) * 0.5
  );
  return { size: [sx, sy, sz], center };
}

/**
 * Register a component Group so every descendant Mesh without an existing
 * componentId inherits this ID for raycasting, isolation, and highlighting.
 */
export function registerComponent(group, id, options = {}) {
  group.name = id;
  group.userData.componentId = id;
  group.userData.isShell = Boolean(options.isShell);
  group.userData.isLiquid = Boolean(options.isLiquid);
  group.userData.baseLocalPos = group.position.clone();
  if (options.explodeVec_mm) {
    group.userData.explodeVec = engToVec3(
      options.explodeVec_mm[0],
      options.explodeVec_mm[1],
      options.explodeVec_mm[2]
    );
  } else {
    group.userData.explodeVec = new THREE.Vector3(0, 0, 0);
  }

  group.traverse((obj) => {
    if (obj.isMesh) {
      if (!obj.userData.componentId) {
        obj.userData.componentId = id;
      }
      if (options.isShell && obj.userData.isShell === undefined) {
        obj.userData.isShell = true;
      }
      obj.castShadow = !options.noShadow;
      obj.receiveShadow = true;
      // Clone material per component so hover/select/isolate never mutates sibling components
      if (obj.material && !obj.userData.materialCloned) {
        obj.material = Array.isArray(obj.material)
          ? obj.material.map((m) => m.clone())
          : obj.material.clone();
        obj.userData.materialCloned = true;
      }
    }
  });
  return group;
}

/**
 * Helper to create a BoxGeometry mesh positioned in Engineering coordinates (mm).
 */
export function makeEngBox(bounds, material, name = '') {
  const { size, center } = engBoundsToThree(bounds);
  const geo = new THREE.BoxGeometry(size[0], size[1], size[2]);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(center);
  if (name) mesh.name = name;
  return mesh;
}

/**
 * Helper to create a vertical (Eng Z-aligned) CylinderGeometry in Engineering coordinates (mm).
 */
export function makeEngCylZ(cx_mm, cy_mm, z0_mm, z1_mm, rTop_mm, rBot_mm, material, segs = 24) {
  const h = Math.abs(z1_mm - z0_mm) * MM;
  const geo = new THREE.CylinderGeometry(rTop_mm * MM, rBot_mm * MM, h, segs);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(engToVec3(cx_mm, cy_mm, (z0_mm + z1_mm) * 0.5));
  return mesh;
}

/**
 * Create a crisp high-DPI CanvasTexture label plate for tanks, boards, and actuators.
 */
export function makeLabelTexture(lines, bgHex = '#0f172a', fgHex = '#f8fafc', accentHex = '#38bdf8') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.fillStyle = accentHex;
  ctx.fillRect(14, 14, canvas.width - 28, 46);

  ctx.fillStyle = '#090f1d';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lines[0] || '', canvas.width / 2, 38);

  ctx.fillStyle = fgHex;
  for (let i = 1; i < lines.length; i++) {
    ctx.font = i === 1 ? 'bold 34px system-ui, sans-serif' : '24px monospace';
    ctx.fillText(lines[i], canvas.width / 2, 95 + (i - 1) * 48);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Create a curved TubeGeometry connecting a list of Engineering [x,y,z] mm points.
 */
export function makeEngTube(points_mm, radius_mm, material, tubularSegments = 28) {
  const pts = points_mm.map(([x, y, z]) => engToVec3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius_mm * MM, 10, false);
  return new THREE.Mesh(geo, material);
}
