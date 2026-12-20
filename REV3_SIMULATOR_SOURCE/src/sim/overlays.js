import * as THREE from 'three';
import { MM, engToVec3 } from '../models/helpers.js';

export function makeSpriteLabel(text, bg = 'rgba(15,23,42,0.92)', border = '#38bdf8', fg = '#f8fafc') {
  const canvas = document.createElement('canvas');
  canvas.width = 420;
  canvas.height = 76;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(4, 4, canvas.width - 8, canvas.height - 8, 12);
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.24, 0.044, 1);
  sprite.renderOrder = 10;
  return sprite;
}

function makeDimLine(p1_mm, p2_mm, color = 0x38bdf8) {
  const pts = [engToVec3(...p1_mm), engToVec3(...p2_mm)];
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  return new THREE.Line(geo, new THREE.LineBasicMaterial({ color }));
}

function buildCameraFrustum(fovH_deg, fovV_deg, nearM, farM, colorHex) {
  const grp = new THREE.Group();
  const halfW = Math.tan(((fovH_deg * Math.PI) / 180) * 0.5);
  const halfH = Math.tan(((fovV_deg * Math.PI) / 180) * 0.5);

  const nY = nearM * halfH;
  const nZ = nearM * halfW;
  const fY = farM * halfH;
  const fZ = farM * halfW;

  // Frustum corners along +X local optical axis
  const nTL = new THREE.Vector3(nearM, nY, -nZ);
  const nTR = new THREE.Vector3(nearM, nY, nZ);
  const nBR = new THREE.Vector3(nearM, -nY, nZ);
  const nBL = new THREE.Vector3(nearM, -nY, -nZ);

  const fTL = new THREE.Vector3(farM, fY, -fZ);
  const fTR = new THREE.Vector3(farM, fY, fZ);
  const fBR = new THREE.Vector3(farM, -fY, fZ);
  const fBL = new THREE.Vector3(farM, -fY, -fZ);

  const wirePts = [
    nTL, nTR, nTR, nBR, nBR, nBL, nBL, nTL,
    fTL, fTR, fTR, fBR, fBR, fBL, fBL, fTL,
    nTL, fTL, nTR, fTR, nBR, fBR, nBL, fBL,
  ];
  const wireGeo = new THREE.BufferGeometry().setFromPoints(wirePts);
  const wire = new THREE.LineSegments(
    wireGeo,
    new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 })
  );
  grp.add(wire);

  // Translucent frustum faces
  const verts = new Float32Array([
    0, 0, 0, fTL.x, fTL.y, fTL.z, fTR.x, fTR.y, fTR.z,
    0, 0, 0, fTR.x, fTR.y, fTR.z, fBR.x, fBR.y, fBR.z,
    0, 0, 0, fBR.x, fBR.y, fBR.z, fBL.x, fBL.y, fBL.z,
    0, 0, 0, fBL.x, fBL.y, fBL.z, fTL.x, fTL.y, fTL.z,
  ]);
  const coneGeo = new THREE.BufferGeometry();
  coneGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  const cone = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  grp.add(cone);

  // Simulated depth grid slice at mid-range
  const midM = farM * 0.62;
  const mY = midM * halfH;
  const mZ = midM * halfW;
  const gridPts = [];
  for (let i = -3; i <= 3; i++) {
    const t = i / 3;
    gridPts.push(new THREE.Vector3(midM, -mY, t * mZ), new THREE.Vector3(midM, mY, t * mZ));
    gridPts.push(new THREE.Vector3(midM, t * mY, -mZ), new THREE.Vector3(midM, t * mY, mZ));
  }
  const depthGrid = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(gridPts),
    new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.45 })
  );
  depthGrid.visible = false;
  grp.add(depthGrid);

  return { group: grp, depthGrid };
}

export function createEngineeringOverlays(scene, robot) {
  // ---------------------------------------------------------------------------
  // 1. Robot-Local Dimensions & Clearances Overlay
  // ---------------------------------------------------------------------------
  const dimGroup = new THREE.Group();
  dimGroup.name = 'ANNOTATIONS_DIMENSIONS';

  const envGeo = new THREE.BoxGeometry(600 * MM, 976 * MM, 406 * MM);
  const envLine = new THREE.LineSegments(
    new THREE.EdgesGeometry(envGeo),
    new THREE.LineDashedMaterial({ color: 0x64748b, dashSize: 0.025, gapSize: 0.015 })
  );
  envLine.computeLineDistances();
  envLine.position.copy(engToVec3(0, 0, 488));
  dimGroup.add(envLine);

  dimGroup.add(makeDimLine([-300, -240, 5], [300, -240, 5], 0x38bdf8));
  const lblL = makeSpriteLabel('Length: 600 mm', undefined, '#38bdf8');
  lblL.position.copy(engToVec3(0, -275, 25));
  dimGroup.add(lblL);

  dimGroup.add(makeDimLine([335, -203, 5], [335, 203, 5], 0x38bdf8));
  const lblW = makeSpriteLabel('Width: 406 mm (Compact)', undefined, '#38bdf8');
  lblW.position.copy(engToVec3(375, 0, 25));
  dimGroup.add(lblW);

  dimGroup.add(makeDimLine([-330, -225, 0], [-330, -225, 976], 0x38bdf8));
  const lblH = makeSpriteLabel('Height: 976 mm', undefined, '#38bdf8');
  lblH.position.copy(engToVec3(-345, -250, 488));
  dimGroup.add(lblH);

  dimGroup.add(makeDimLine([18, 225, 0], [18, 225, 790], 0x14b8a6));
  dimGroup.add(makeDimLine([18, 75, 790], [18, 225, 790], 0x14b8a6));
  const lblSh = makeSpriteLabel('Top Shoulder J2: 790 mm', undefined, '#14b8a6');
  lblSh.position.copy(engToVec3(18, 270, 790));
  dimGroup.add(lblSh);

  dimGroup.add(makeDimLine([25, 126, 18], [40, 126, 18], 0xf59e0b));
  const lblGapSw = makeSpriteLabel('Swerve Gap: +15 mm', undefined, '#f59e0b');
  lblGapSw.position.copy(engToVec3(32, 260, 45));
  lblGapSw.scale.set(0.18, 0.036, 1);
  dimGroup.add(lblGapSw);

  dimGroup.add(makeDimLine([206, 142, 18], [220, 142, 18], 0xf59e0b));
  const lblGapCst = makeSpriteLabel('Castor Gap: +14 mm', undefined, '#f59e0b');
  lblGapCst.position.copy(engToVec3(213, 260, 45));
  lblGapCst.scale.set(0.18, 0.036, 1);
  dimGroup.add(lblGapCst);

  robot.root.add(dimGroup);

  // ---------------------------------------------------------------------------
  // 2. CG, ZMP & 492 x 284 mm Support Polygon Overlay (Robot-Local)
  // ---------------------------------------------------------------------------
  const cgGroup = new THREE.Group();
  cgGroup.name = 'ANNOTATIONS_CG';

  const polyPts = [
    engToVec3(246, 142, 2),
    engToVec3(246, -142, 2),
    engToVec3(-246, -142, 2),
    engToVec3(-246, 142, 2),
    engToVec3(246, 142, 2),
  ];
  const polyLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(polyPts),
    new THREE.LineBasicMaterial({ color: 0x10b981 })
  );
  const polyFill = new THREE.Mesh(
    new THREE.PlaneGeometry(492 * MM, 284 * MM),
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

  const contactGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.006, 16);
  const castorMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  [
    [246, 142],
    [246, -142],
    [-246, 142],
    [-246, -142],
  ].forEach(([x, y]) => {
    const m = new THREE.Mesh(contactGeo, castorMat);
    m.position.copy(engToVec3(x, y, 3));
    cgGroup.add(m);
  });

  const swerveMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
  [
    [-35, 126],
    [-35, -126],
  ].forEach(([x, y]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.036), swerveMat);
    m.position.copy(engToVec3(x, y, 4));
    cgGroup.add(m);
  });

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

  const cgPlumb = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0.37, 0)]),
    new THREE.LineBasicMaterial({ color: 0xfbbf24, depthTest: false })
  );
  cgPlumb.renderOrder = 11;

  const cgLabel = makeSpriteLabel('CG', 'rgba(69,26,3,0.92)', '#f59e0b', '#fef3c7');
  cgLabel.scale.set(0.14, 0.032, 1);

  cgGroup.add(cgSphere, cgFloorDot, zmpDot, cgPlumb, cgLabel);
  robot.root.add(cgGroup);

  function updateCGOverlay(cg_mm, zmp_mm) {
    const cgPos = engToVec3(cg_mm[0], cg_mm[1], cg_mm[2]);
    const floorPos = engToVec3(cg_mm[0], cg_mm[1], 4);
    const zmpPos = engToVec3(zmp_mm[0], zmp_mm[1], 6);

    cgSphere.position.copy(cgPos);
    cgFloorDot.position.copy(floorPos);
    zmpDot.position.copy(zmpPos);
    cgPlumb.geometry.setFromPoints([floorPos, cgPos]);
    cgLabel.position.copy(cgPos).add(new THREE.Vector3(0, 0.045, 0));
  }

  // ---------------------------------------------------------------------------
  // 3. Exploded View Leader Lines
  // ---------------------------------------------------------------------------
  const leaderLines = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.012, gapSize: 0.008 })
  );
  leaderLines.name = 'ANNOTATIONS_EXPLODE_LEADERS';
  leaderLines.visible = false;
  robot.root.add(leaderLines);

  // ---------------------------------------------------------------------------
  // 4. Dual Orbbec Gemini 335Le Camera Frustums & Depth Visualization
  // ---------------------------------------------------------------------------
  const baseFrustum = buildCameraFrustum(90, 65, 0.25, 2.2, 0x38bdf8);
  baseFrustum.group.visible = false;
  robot.elecRefs.baseCamOptical.add(baseFrustum.group);

  const armFrustum = buildCameraFrustum(90, 65, 0.14, 1.1, 0x14b8a6);
  armFrustum.group.visible = false;
  robot.armPivots.armCamOptical.add(armFrustum.group);

  // ---------------------------------------------------------------------------
  // 5. Simulated Washroom Environment & Obstacle Detection Indicators
  // ---------------------------------------------------------------------------
  const simEnvGroup = new THREE.Group();
  simEnvGroup.visible = false;

  // Simulated ceramic fixture pedestal / toilet target at X=+1.25 m, Z=0..0.42 m
  const fixtureMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.1,
    transparent: true,
    opacity: 0.45,
  });
  const fixtureBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.40, 24), fixtureMat);
  fixtureBody.position.set(1.25, 0.20, 0);
  const fixtureTank = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.40, 0.36), fixtureMat);
  fixtureTank.position.set(1.42, 0.56, 0);
  const fixtureBBox = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.52, 0.80, 0.44)),
    new THREE.LineBasicMaterial({ color: 0x10b981 })
  );
  fixtureBBox.position.set(1.30, 0.40, 0);
  const fixtureTag = makeSpriteLabel('SIM FIXTURE TARGET (DEPTH LOCK)', 'rgba(6,78,59,0.9)', '#10b981', '#d1fae5');
  fixtureTag.position.set(1.30, 0.92, 0);
  fixtureTag.scale.set(0.32, 0.048, 1);
  simEnvGroup.add(fixtureBody, fixtureTank, fixtureBBox, fixtureTag);

  // Simulated Obstacle / Stall Occupancy Box (visible when occupancy is OCCUPIED or UNCERTAIN)
  const obstacleGroup = new THREE.Group();
  const obsMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.45, 0.45),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.18, depthWrite: false })
  );
  obsMesh.position.set(1.10, 0.725, -0.35);
  const obsWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.45, 1.45, 0.45)),
    new THREE.LineBasicMaterial({ color: 0xef4444 })
  );
  obsWire.position.copy(obsMesh.position);
  const obsLabel = makeSpriteLabel('SIM OCCUPANCY / OBSTACLE DETECTED', 'rgba(127,29,29,0.94)', '#ef4444', '#fecaca');
  obsLabel.position.set(1.10, 1.56, -0.35);
  obsLabel.scale.set(0.35, 0.048, 1);
  obstacleGroup.add(obsMesh, obsWire, obsLabel);
  obstacleGroup.visible = false;
  simEnvGroup.add(obstacleGroup);

  scene.add(simEnvGroup);

  // ---------------------------------------------------------------------------
  // 6. Collision & Clearance Envelope Visualization
  // ---------------------------------------------------------------------------
  const collisionGroup = new THREE.Group();
  collisionGroup.visible = false;

  // Swerve Ø120 mm sweep cylinders
  [-126, 126].forEach((cy) => {
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.060, 0.060, 0.165, 28, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x3b82f6, wireframe: true, transparent: true, opacity: 0.45 })
    );
    cyl.position.copy(engToVec3(-35, cy, 82.5));
    collisionGroup.add(cyl);
  });

  // 4 Castor Ø72 mm sweep cylinders
  [
    [246, 142],
    [246, -142],
    [-246, 142],
    [-246, -142],
  ].forEach(([cx, cy]) => {
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.075, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x10b981, wireframe: true, transparent: true, opacity: 0.45 })
    );
    cyl.position.copy(engToVec3(cx, cy, 37.5));
    collisionGroup.add(cyl);
  });

  // Arm conceptual max reach sphere (R = 820 mm centered at top shoulder (18, 75, 790))
  const reachSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.820, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x0ea5e9, wireframe: true, transparent: true, opacity: 0.14 })
  );
  reachSphere.position.copy(engToVec3(18, 75, 790));
  collisionGroup.add(reachSphere);
  robot.root.add(collisionGroup);

  // ---------------------------------------------------------------------------
  // 7. Scrubber Contact Zone Indicator & Drive Velocity Arrows
  // ---------------------------------------------------------------------------
  const scrubContactZone = new THREE.Mesh(
    new THREE.CircleGeometry(115 * MM, 32),
    new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  scrubContactZone.rotation.x = -Math.PI / 2;
  scrubContactZone.position.copy(engToVec3(138, 0, 2));
  scrubContactZone.visible = false;
  robot.root.add(scrubContactZone);

  // Swerve steering vector arrows
  const velArrowL = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), engToVec3(-35, 126, 18), 0.18, 0x38bdf8, 0.04, 0.025);
  const velArrowR = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), engToVec3(-35, -126, 18), 0.18, 0x38bdf8, 0.04, 0.025);
  velArrowL.visible = false;
  velArrowR.visible = false;
  robot.root.add(velArrowL, velArrowR);

  // ---------------------------------------------------------------------------
  // 8. Selected Component Bounding Box Helper
  // ---------------------------------------------------------------------------
  const bboxHelper = new THREE.Box3Helper(new THREE.Box3(), 0x38bdf8);
  bboxHelper.visible = false;
  scene.add(bboxHelper);

  function updateSelectedBBox(enabled, selectedId) {
    if (!enabled || !selectedId || !robot.componentMap[selectedId]) {
      bboxHelper.visible = false;
      return null;
    }
    const box = new THREE.Box3().setFromObject(robot.componentMap[selectedId]);
    if (box.isEmpty()) {
      bboxHelper.visible = false;
      return null;
    }
    bboxHelper.box.copy(box);
    bboxHelper.visible = true;
    return box;
  }

  // ---------------------------------------------------------------------------
  // 9. Arm Forward Kinematics (FK) Triad & Trajectory Trail
  // ---------------------------------------------------------------------------
  const fkTriad = new THREE.AxesHelper(0.11);
  fkTriad.visible = false;
  scene.add(fkTriad);

  const trailPoints = [];
  const trailGeo = new THREE.BufferGeometry();
  const trailLine = new THREE.Line(
    trailGeo,
    new THREE.LineBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.85 })
  );
  trailLine.visible = false;
  scene.add(trailLine);

  function updateFKVisuals(enabled, fkData) {
    fkTriad.visible = enabled;
    trailLine.visible = enabled;
    if (!enabled || !fkData) return;
    fkTriad.position.copy(fkData.tipWorld);
    fkTriad.quaternion.copy(fkData.tipQuat);

    const last = trailPoints[trailPoints.length - 1];
    if (!last || last.distanceToSquared(fkData.tipWorld) > 0.00008) {
      trailPoints.push(fkData.tipWorld.clone());
      if (trailPoints.length > 180) trailPoints.shift();
      trailGeo.setFromPoints(trailPoints);
    }
  }

  function clearFKTrail() {
    trailPoints.length = 0;
    trailGeo.setFromPoints([]);
  }

  // ---------------------------------------------------------------------------
  // 10. Fluid Flow Pulse Particles (Strictly Segregated per Tank Curve)
  // ---------------------------------------------------------------------------
  const fluidColors = {
    'TNK-T1': 0x3b82f6,
    'TNK-T2': 0x10b981,
    'TNK-T3': 0xf97316,
    'TNK-T4': 0xa855f7,
    'TNK-CW': 0x7dd3fc,
  };
  const fluidPulseSpeeds = {
    'TNK-CW': 0.72,
    'TNK-T1': 0.55,
    'TNK-T2': 0.60,
    'TNK-T3': 0.36,
    'TNK-T4': 0.45,
  };
  const fluidPulses = {};
  Object.entries(robot.fluidCurves).forEach(([tid, curve]) => {
    const spheres = [];
    const mat = new THREE.MeshBasicMaterial({ color: fluidColors[tid] || 0x38bdf8 });
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 10), mat);
      m.visible = false;
      robot.root.add(m);
      spheres.push({ mesh: m, phase: i / 6, curve });
    }
    fluidPulses[tid] = spheres;
  });

  function updateFluidPulses(pumpsActiveMap, elapsedSec) {
    Object.entries(fluidPulses).forEach(([tid, spheres]) => {
      const active = Boolean(pumpsActiveMap[tid]);
      const spd = fluidPulseSpeeds[tid] || 0.55;
      spheres.forEach((s) => {
        s.mesh.visible = active;
        if (active) {
          const u = (elapsedSec * spd + s.phase) % 1;
          s.curve.getPointAt(u, s.mesh.position);
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 11. Floor Cleaning Coverage Swath & Movement Path Trail (World Space)
  // ---------------------------------------------------------------------------
  const coverageGroup = new THREE.Group();
  scene.add(coverageGroup);
  const pathPoints = [];
  const pathLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
  );
  scene.add(pathLine);

  const patchGeo = new THREE.PlaneGeometry(0.09, 0.33);
  const patchMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  let lastPathSamplePos = new THREE.Vector3(999, 0, 999);
  let lastCleanSamplePos = new THREE.Vector3(999, 0, 999);

  function recordRobotMotion(worldPos, yawRad, isCleaningFloor) {
    if (worldPos.distanceToSquared(lastPathSamplePos) > 0.0025) {
      lastPathSamplePos.copy(worldPos);
      pathPoints.push(new THREE.Vector3(worldPos.x, 0.005, worldPos.z));
      if (pathPoints.length > 600) pathPoints.shift();
      pathLine.geometry.setFromPoints(pathPoints);
    }
    if (isCleaningFloor) {
      // Round scrubber center is +140 mm along robot +X
      const scPos = new THREE.Vector3(
        worldPos.x + Math.cos(yawRad) * 0.14,
        0.0025,
        worldPos.z - Math.sin(yawRad) * 0.14
      );
      if (scPos.distanceToSquared(lastCleanSamplePos) > 0.0016) {
        lastCleanSamplePos.copy(scPos);
        const patch = new THREE.Mesh(patchGeo, patchMat);
        patch.rotation.order = 'YXZ';
        patch.rotation.y = yawRad;
        patch.rotation.x = -Math.PI / 2;
        patch.position.copy(scPos);
        coverageGroup.add(patch);
        if (coverageGroup.children.length > 420) {
          const old = coverageGroup.children[0];
          coverageGroup.remove(old);
        }
      }
    }
  }

  function clearFloorPaths() {
    pathPoints.length = 0;
    pathLine.geometry.setFromPoints([]);
    lastPathSamplePos.set(999, 0, 999);
    lastCleanSamplePos.set(999, 0, 999);
    while (coverageGroup.children.length > 0) {
      coverageGroup.remove(coverageGroup.children[0]);
    }
  }

  // ---------------------------------------------------------------------------
  // 12. Interactive Point-to-Point 3D Dimension Measurement Tool
  // ---------------------------------------------------------------------------
  const measureGroup = new THREE.Group();
  const pinMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, depthTest: false });
  const pinA = new THREE.Mesh(new THREE.SphereGeometry(0.012, 14, 14), pinMat);
  const pinB = new THREE.Mesh(new THREE.SphereGeometry(0.012, 14, 14), pinMat);
  pinA.renderOrder = 15;
  pinB.renderOrder = 15;
  pinA.visible = false;
  pinB.visible = false;
  const measureLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineDashedMaterial({ color: 0xfacc15, dashSize: 0.02, gapSize: 0.01, depthTest: false })
  );
  measureLine.renderOrder = 15;
  measureLine.visible = false;
  let measureLabel = null;
  measureGroup.add(pinA, pinB, measureLine);
  scene.add(measureGroup);

  function setMeasurePoints(ptA, ptB) {
    pinA.visible = Boolean(ptA);
    if (ptA) pinA.position.copy(ptA);
    pinB.visible = Boolean(ptB);
    if (ptB) pinB.position.copy(ptB);

    if (measureLabel) {
      measureGroup.remove(measureLabel);
      measureLabel = null;
    }

    if (ptA && ptB) {
      measureLine.geometry.setFromPoints([ptA, ptB]);
      measureLine.computeLineDistances();
      measureLine.visible = true;
      const distMm = ptA.distanceTo(ptB) * 1000;
      const mid = ptA.clone().add(ptB).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.04, 0));
      measureLabel = makeSpriteLabel(`d = ${distMm.toFixed(1)} mm`, 'rgba(66,32,6,0.94)', '#facc15', '#fef08a');
      measureLabel.position.copy(mid);
      measureLabel.scale.set(0.22, 0.04, 1);
      measureGroup.add(measureLabel);
      return {
        distMm,
        dxMm: (ptB.x - ptA.x) * 1000,
        dyMm: -(ptB.z - ptA.z) * 1000,
        dzMm: (ptB.y - ptA.y) * 1000,
      };
    }
    measureLine.visible = false;
    return null;
  }

  function updateVelocityArrows(show, swerveAngleDeg, speedMps) {
    const active = show && Math.abs(speedMps) > 0.005;
    velArrowL.visible = active;
    velArrowR.visible = active;
    if (active) {
      const rad = (swerveAngleDeg * Math.PI) / 180;
      const dir = new THREE.Vector3(Math.cos(rad) * Math.sign(speedMps), 0, -Math.sin(rad) * Math.sign(speedMps));
      const len = Math.min(0.32, Math.max(0.12, Math.abs(speedMps) * 0.45));
      velArrowL.setDirection(dir);
      velArrowR.setDirection(dir);
      velArrowL.setLength(len, 0.045, 0.024);
      velArrowR.setLength(len, 0.045, 0.024);
    }
  }

  return {
    dimGroup,
    cgGroup,
    leaderLines,
    baseFrustum,
    armFrustum,
    simEnvGroup,
    obstacleGroup,
    collisionGroup,
    scrubContactZone,
    updateCGOverlay,
    updateSelectedBBox,
    updateFKVisuals,
    clearFKTrail,
    updateFluidPulses,
    recordRobotMotion,
    clearFloorPaths,
    setMeasurePoints,
    updateVelocityArrows,
  };
}
