import * as THREE from 'three';
import { MM, engToVec3 } from './helpers.js';

function makeSpriteLabel(text, bg = 'rgba(15,23,42,0.92)', border = '#38bdf8', fg = '#f8fafc') {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 76;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(4, 4, canvas.width - 8, canvas.height - 8, 12);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.22, 0.044, 1);
  sprite.renderOrder = 10;
  return sprite;
}

function makeDimLine(p1_mm, p2_mm, color = 0x38bdf8) {
  const pts = [engToVec3(...p1_mm), engToVec3(...p2_mm)];
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  return new THREE.Line(geo, new THREE.LineBasicMaterial({ color }));
}

export function buildAnnotationsAndCG() {
  // ---------------------------------------------------------------------------
  // 1. Dimensions & Clearances Overlay Group
  // ---------------------------------------------------------------------------
  const dimGroup = new THREE.Group();
  dimGroup.name = 'ANNOTATIONS_DIMENSIONS';

  // Overall 640 x 430 x 1120 mm bounding box wireframe
  const envGeo = new THREE.BoxGeometry(640 * MM, 1120 * MM, 430 * MM);
  const envEdges = new THREE.EdgesGeometry(envGeo);
  const envLine = new THREE.LineSegments(
    envEdges,
    new THREE.LineDashedMaterial({ color: 0x64748b, dashSize: 0.025, gapSize: 0.015 })
  );
  envLine.computeLineDistances();
  envLine.position.copy(engToVec3(0, 0, 560));
  dimGroup.add(envLine);

  // Length (640 mm) along front-side floor
  dimGroup.add(makeDimLine([-320, -255, 5], [320, -255, 5], 0x38bdf8));
  const lblL = makeSpriteLabel('Length: 640 mm', undefined, '#38bdf8');
  lblL.position.copy(engToVec3(0, -285, 25));
  dimGroup.add(lblL);

  // Width (430 mm) along front floor
  dimGroup.add(makeDimLine([355, -215, 5], [355, 215, 5], 0x38bdf8));
  const lblW = makeSpriteLabel('Width: 430 mm (600 Door OK)', undefined, '#38bdf8');
  lblW.position.copy(engToVec3(395, 0, 25));
  dimGroup.add(lblW);

  // Height (1120 mm) at rear-right corner
  dimGroup.add(makeDimLine([-350, -240, 0], [-350, -240, 1120], 0x38bdf8));
  const lblH = makeSpriteLabel('Height: 1120 mm', undefined, '#38bdf8');
  lblH.position.copy(engToVec3(-365, -265, 560));
  dimGroup.add(lblH);

  // Shoulder Mount (960 mm)
  dimGroup.add(makeDimLine([135, 240, 0], [135, 240, 960], 0x14b8a6));
  dimGroup.add(makeDimLine([135, 0, 960], [135, 240, 960], 0x14b8a6));
  const lblSh = makeSpriteLabel('Shoulder Mount: 960 mm', undefined, '#14b8a6');
  lblSh.position.copy(engToVec3(135, 285, 960));
  dimGroup.add(lblSh);

  // Clearances: +15 mm Swerve-Scrubber gap & +14 mm Castor-Scrubber gap
  dimGroup.add(makeDimLine([25, 135, 18], [40, 135, 18], 0xf59e0b));
  const lblGapSw = makeSpriteLabel('Swerve Gap: +15 mm', undefined, '#f59e0b');
  lblGapSw.position.copy(engToVec3(32, 275, 45));
  lblGapSw.scale.set(0.18, 0.036, 1);
  dimGroup.add(lblGapSw);

  dimGroup.add(makeDimLine([225, 155, 18], [239, 155, 18], 0xf59e0b));
  const lblGapCst = makeSpriteLabel('Castor Gap: +14 mm', undefined, '#f59e0b');
  lblGapCst.position.copy(engToVec3(232, 275, 45));
  lblGapCst.scale.set(0.18, 0.036, 1);
  dimGroup.add(lblGapCst);

  // 44 mm Spine & 330 mm Swath
  const lblSpine = makeSpriteLabel('44 mm Spine (Acid != HOCl)', undefined, '#f97316');
  lblSpine.position.copy(engToVec3(0, 0, 515));
  lblSpine.scale.set(0.20, 0.038, 1);
  dimGroup.add(lblSpine);

  // ---------------------------------------------------------------------------
  // 2. Centre of Gravity (CG) & Support Polygon Group
  // ---------------------------------------------------------------------------
  const cgGroup = new THREE.Group();
  cgGroup.name = 'ANNOTATIONS_CG';

  // 550 x 310 mm Support Polygon rectangle on floor (Z = 2 mm)
  const polyPts = [
    engToVec3(275, 155, 2),
    engToVec3(275, -155, 2),
    engToVec3(-275, -155, 2),
    engToVec3(-275, 155, 2),
    engToVec3(275, 155, 2),
  ];
  const polyLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(polyPts),
    new THREE.LineBasicMaterial({ color: 0x10b981 })
  );
  const polyFill = new THREE.Mesh(
    new THREE.PlaneGeometry(550 * MM, 310 * MM),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  polyFill.rotation.x = -Math.PI / 2;
  polyFill.position.copy(engToVec3(0, 0, 1.5));
  cgGroup.add(polyLine, polyFill);

  // 4 Castor contact markers + 2 Swerve wheel contact markers
  const contactGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.006, 16);
  const castorMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  [
    [275, 155],
    [275, -155],
    [-275, 155],
    [-275, -155],
  ].forEach(([x, y]) => {
    const m = new THREE.Mesh(contactGeo, castorMat);
    m.position.copy(engToVec3(x, y, 3));
    cgGroup.add(m);
  });

  const swerveMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
  [
    [-35, 135],
    [-35, -135],
  ].forEach(([x, y]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.036), swerveMat);
    m.position.copy(engToVec3(x, y, 4));
    cgGroup.add(m);
  });

  // 3D CG Sphere + Plumb Line + Floor Projection + ZMP Marker
  const cgSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.024, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, depthTest: false })
  );
  cgSphere.renderOrder = 12;

  const cgFloorDot = new THREE.Mesh(
    new THREE.RingGeometry(0.012, 0.022, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, depthTest: false })
  );
  cgFloorDot.rotation.x = -Math.PI / 2;
  cgFloorDot.renderOrder = 12;

  const zmpDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.015, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xef4444, depthTest: false })
  );
  zmpDot.renderOrder = 13;

  const plumbGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0.37, 0)]);
  const cgPlumb = new THREE.Line(plumbGeo, new THREE.LineBasicMaterial({ color: 0xfbbf24, depthTest: false }));
  cgPlumb.renderOrder = 11;

  const cgLabel = makeSpriteLabel('CG', 'rgba(69,26,3,0.92)', '#f59e0b', '#fef3c7');
  cgLabel.scale.set(0.14, 0.032, 1);

  cgGroup.add(cgSphere, cgFloorDot, zmpDot, cgPlumb, cgLabel);

  const polyLbl = makeSpriteLabel('Support Polygon: 550 x 310 mm', 'rgba(6,78,59,0.9)', '#10b981', '#d1fae5');
  polyLbl.position.copy(engToVec3(-165, 265, 18));
  polyLbl.scale.set(0.22, 0.038, 1);
  cgGroup.add(polyLbl);

  function updateCGOverlay(cg_mm, zmp_mm, labelText = null) {
    const cgPos = engToVec3(cg_mm[0], cg_mm[1], cg_mm[2]);
    const floorPos = engToVec3(cg_mm[0], cg_mm[1], 4);
    const zmpPos = engToVec3(zmp_mm[0], zmp_mm[1], 6);

    cgSphere.position.copy(cgPos);
    cgFloorDot.position.copy(floorPos);
    zmpDot.position.copy(zmpPos);
    cgPlumb.geometry.setFromPoints([floorPos, cgPos]);
    cgLabel.position.copy(cgPos).add(new THREE.Vector3(0, 0.045, 0));
    if (labelText) {
      // keep existing sprite clean or update via scale
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Exploded View Leader Lines Group
  // ---------------------------------------------------------------------------
  const leaderGeo = new THREE.BufferGeometry();
  const leaderLines = new THREE.LineSegments(
    leaderGeo,
    new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.012, gapSize: 0.008 })
  );
  leaderLines.name = 'ANNOTATIONS_EXPLODE_LEADERS';
  leaderLines.visible = false;

  return {
    dimGroup,
    cgGroup,
    leaderLines,
    updateCGOverlay,
  };
}
