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
 * Convert Three.js coordinates (m) back to Engineering coordinates (mm).
 */
export function vec3ToEng(v) {
  return [v.x * 1000, -v.z * 1000, v.y * 1000];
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
  group.userData.userOffset = new THREE.Vector3();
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
 * Helper to create an Eng X-aligned CylinderGeometry.
 */
export function makeEngCylX(x0_mm, x1_mm, cy_mm, cz_mm, r_mm, material, segs = 20) {
  const h = Math.abs(x1_mm - x0_mm) * MM;
  const geo = new THREE.CylinderGeometry(r_mm * MM, r_mm * MM, h, segs);
  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.z = Math.PI / 2;
  mesh.position.copy(engToVec3((x0_mm + x1_mm) * 0.5, cy_mm, cz_mm));
  return mesh;
}

/**
 * Helper to create an Eng Y-aligned CylinderGeometry.
 */
export function makeEngCylY(cx_mm, y0_mm, y1_mm, cz_mm, r_mm, material, segs = 20) {
  const h = Math.abs(y1_mm - y0_mm) * MM;
  const geo = new THREE.CylinderGeometry(r_mm * MM, r_mm * MM, h, segs);
  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.copy(engToVec3(cx_mm, (y0_mm + y1_mm) * 0.5, cz_mm));
  return mesh;
}

/**
 * Create a small socket-head cap bolt mesh oriented along +Y_three (Eng +Z), +X, or +Z.
 */
export function makeSocketBolt(x_mm, y_mm, z_mm, radius_mm = 3.2, height_mm = 3.5, axis = 'Z', material) {
  const geo = new THREE.CylinderGeometry(radius_mm * MM, radius_mm * MM, height_mm * MM, 6);
  const mesh = new THREE.Mesh(geo, material);
  if (axis === 'X') mesh.rotation.z = Math.PI / 2;
  else if (axis === 'Y') mesh.rotation.x = Math.PI / 2;
  mesh.position.copy(engToVec3(x_mm, y_mm, z_mm));
  return mesh;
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

/**
 * 2D rounded rectangle Shape in Engineering (X, Y) in metres.
 * Note: extrudeXY maps Shape +X -> +X_eng, Shape +Y -> -Z_three (+Y_eng).
 */
export function makeRoundedPlanShape(x0_mm, x1_mm, y0_mm, y1_mm, r_mm = 60) {
  const x0 = x0_mm * MM;
  const x1 = x1_mm * MM;
  const y0 = y0_mm * MM;
  const y1 = y1_mm * MM;
  const r = Math.min(r_mm * MM, (x1 - x0) * 0.48, (y1 - y0) * 0.48);
  const s = new THREE.Shape();
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0);
  s.quadraticCurveTo(x1, y0, x1, y0 + r);
  s.lineTo(x1, y1 - r);
  s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1);
  s.quadraticCurveTo(x0, y1, x0, y1 - r);
  s.lineTo(x0, y0 + r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}

/**
 * Extrude an (X, Y) Engineering Shape vertically from z0_mm to z1_mm with optional bevel.
 */
export function makeEngExtrudeXY(shape, z0_mm, z1_mm, material, bevel_mm = 0, bevelSegs = 4) {
  const depth = Math.max(0.0005, (z1_mm - z0_mm) * MM);
  const bevel = bevel_mm * MM;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.0005, depth - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: bevelSegs,
    curveSegments: 28,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = z0_mm * MM;
  return mesh;
}

/**
 * Hollow rounded-rectangle perimeter ring extruded vertically from z0_mm to z1_mm.
 */
export function makeEngPerimeterRing(x0_mm, x1_mm, y0_mm, y1_mm, r_mm, wall_mm, z0_mm, z1_mm, material, bevel_mm = 3) {
  const outer = makeRoundedPlanShape(x0_mm, x1_mm, y0_mm, y1_mm, r_mm);
  const ix0 = (x0_mm + wall_mm) * MM;
  const ix1 = (x1_mm - wall_mm) * MM;
  const iy0 = (y0_mm + wall_mm) * MM;
  const iy1 = (y1_mm - wall_mm) * MM;
  const ir = Math.max(0.004, (r_mm - wall_mm) * MM);
  const hole = new THREE.Path();
  hole.moveTo(ix0 + ir, iy0);
  hole.lineTo(ix1 - ir, iy0);
  hole.quadraticCurveTo(ix1, iy0, ix1, iy0 + ir);
  hole.lineTo(ix1, iy1 - ir);
  hole.quadraticCurveTo(ix1, iy1, ix1 - ir, iy1);
  hole.lineTo(ix0 + ir, iy1);
  hole.quadraticCurveTo(ix0, iy1, ix0, iy1 - ir);
  hole.lineTo(ix0, iy0 + ir);
  hole.quadraticCurveTo(ix0, iy0, ix0 + ir, iy0);
  outer.holes.push(hole);
  return makeEngExtrudeXY(outer, z0_mm, z1_mm, material, bevel_mm, 3);
}

/**
 * Generate a lightweight procedural roughness/bump DataTexture or CanvasTexture offline.
 */
export function makeProceduralPatternTexture(kind = 'brushed', repeatX = 2, repeatY = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);

    if (kind === 'brushed') {
      for (let y = 0; y < 128; y += 2) {
        const shade = 112 + ((y * 37) % 36);
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fillRect(0, y, 128, 1);
      }
    } else if (kind === 'powder') {
      for (let i = 0; i < 420; i++) {
        const px = (i * 53) % 128;
        const py = (i * 97) % 128;
        const v = 116 + (i % 28);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(px, py, 2, 2);
      }
    } else if (kind === 'tread') {
      ctx.fillStyle = '#555555';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#c8c8c8';
      for (let y = 4; y < 128; y += 16) {
        ctx.fillRect(0, y, 56, 8);
        ctx.fillRect(68, (y + 8) % 128, 56, 8);
      }
    } else if (kind === 'carbon') {
      for (let y = 0; y < 128; y += 8) {
        for (let x = 0; x < 128; x += 8) {
          const alt = ((x + y) / 8) % 2 === 0;
          ctx.fillStyle = alt ? '#686868' : '#9c9c9c';
          ctx.fillRect(x, y, 8, 8);
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * Create a crisp high-DPI CanvasTexture label plate for tanks, boards, and actuators.
 */
export function makeLabelTexture(lines, bgHex = '#0f172a', fgHex = '#f8fafc', accentHex = '#38bdf8') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    ctx.fillStyle = accentHex;
    ctx.fillRect(14, 14, canvas.width - 28, 46);

    ctx.fillStyle = '#090f1d';
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lines[0] || '', canvas.width / 2, 38);

    ctx.fillStyle = fgHex;
    for (let i = 1; i < lines.length; i++) {
      ctx.font = i === 1 ? 'bold 32px system-ui, sans-serif' : '22px monospace';
      ctx.fillText(lines[i], canvas.width / 2, 95 + (i - 1) * 48);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
