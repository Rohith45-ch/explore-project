import * as THREE from 'three';
import { buildChassisSubsystems } from './chassisBuilder.js';
import { buildArmSubsystem } from './armBuilder.js';
import { buildElectronicsAndBattery } from './electronicsBuilder.js';
import { buildChemicalAndRouting } from './chemicalBuilder.js';
import { buildScrubberAndSqueegee } from './scrubberBuilder.js';
import { buildMobilitySubsystem } from './mobilityBuilder.js';
import { createMaterials } from './materials.js';
import { MM, vec3ToEng } from './helpers.js';

export function buildCompleteRobot() {
  const mats = createMaterials();
  const root = new THREE.Group();
  root.name = 'HYBRID_ROBOT_REV3';

  const chassisGroups = buildChassisSubsystems(mats);
  const { groups: armGroups, pivots: armPivots } = buildArmSubsystem(mats);
  const { groups: elecGroups, elecRefs } = buildElectronicsAndBattery(mats);
  const { groups: chemGroups, fluidCurves, podWaterRefs } = buildChemicalAndRouting(mats);
  const { groups: scrubGroups, animRefs: scrubAnim } = buildScrubberAndSqueegee(mats);
  const { groups: mobGroups, swerveSteerJoints, swerveWheelSpins, brakeCalipers, castors } = buildMobilitySubsystem(mats);

  const componentMap = {};
  const addTop = (map) => {
    Object.entries(map).forEach(([id, grp]) => {
      componentMap[id] = grp;
      root.add(grp);
    });
  };

  addTop(chassisGroups);
  Object.entries(armGroups).forEach(([id, grp]) => {
    componentMap[id] = grp;
    if (['ARM-MNT', 'ARM-REST', 'ARM-HOSE-6', 'ARM-SLEEVE'].includes(id)) root.add(grp);
  });
  addTop(elecGroups);
  addTop(chemGroups);
  addTop(scrubGroups);
  addTop(mobGroups);

  const allMeshes = [];
  root.traverse((obj) => {
    if (obj.isMesh) {
      allMeshes.push(obj);
      const matsArr = Array.isArray(obj.material) ? obj.material : [obj.material];
      obj.userData.origMaterials = matsArr.map((m) => ({
        opacity: m.opacity,
        transparent: m.transparent,
        depthWrite: m.depthWrite,
        emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
        emissiveIntensity: m.emissiveIntensity ?? 1,
      }));
    }
  });

  function setArmJoints(jointsDeg, shutterOpen = false) {
    const D2R = Math.PI / 180;
    const [j1, j2, j3, j4, j5, j6] = jointsDeg;
    armPivots.J1.rotation.y = j1 * D2R;
    armPivots.J2.rotation.z = j2 * D2R;
    armPivots.J3.rotation.z = j3 * D2R;
    armPivots.J4.rotation.x = j4 * D2R;
    armPivots.J5.rotation.z = j5 * D2R;
    armPivots.J6.rotation.x = j6 * D2R;
    armPivots.shutter.rotation.z = shutterOpen ? 95 * D2R : 0;
  }

  function setSwerveAngle(angleDeg) {
    const rad = (angleDeg * Math.PI) / 180;
    swerveSteerJoints.forEach((j) => {
      j.rotation.y = rad;
    });
  }

  function spinDriveWheels(deltaAngleRad) {
    swerveWheelSpins.forEach((w) => {
      w.rotation.z -= deltaAngleRad;
    });
  }

  function updatePassiveCastors(swerveAngleDeg, linearSpeedMps, yawRateRadps, dt) {
    const steerRad = (swerveAngleDeg * Math.PI) / 180;
    const vxBase = linearSpeedMps * Math.cos(steerRad);
    const vyBase = linearSpeedMps * Math.sin(steerRad);

    castors.forEach((c) => {
      const rx = c.posMm[0] * MM;
      const ry = c.posMm[1] * MM;
      const vx = vxBase - yawRateRadps * ry;
      const vy = vyBase + yawRateRadps * rx;
      const speed = Math.hypot(vx, vy);
      if (speed > 0.002) {
        const targetYaw = Math.atan2(vy, vx);
        let diff = targetYaw - c.swivelPivot.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        c.swivelPivot.rotation.y += diff * Math.min(1, dt * 10);
        c.wheelSpin.rotation.z -= (speed * dt) / 0.026;
      }
    });
  }

  function setScrubberLift(lifted) {
    const offset = lifted ? 22 * MM : 0;
    ['SCR-FRAME', 'SCR-SPRAY', 'SCR-BRUSH-1', 'SCR-MTR-1', 'SCR-PLT-1'].forEach((id) => {
      const grp = componentMap[id];
      if (grp) grp.userData.liftOffsetY = offset;
    });
  }

  function setSprayActive(active) {
    scrubAnim.sprayCones.forEach((c) => {
      c.visible = active;
    });
  }

  function setTankFillLevels(levelsMap, activeChemKey = null) {
    ['TNK-T1', 'TNK-T2', 'TNK-T3', 'TNK-T4', 'TNK-CW'].forEach((id) => {
      const grp = componentMap[id];
      const fill = Math.max(0, Math.min(1, levelsMap[id] ?? 1));
      [grp?.userData?.liquidMesh, grp?.userData?.extraLiquid].forEach((liq) => {
        if (!liq) return;
        if (fill <= 0.005) {
          liq.visible = false;
        } else {
          liq.visible = true;
          liq.scale.y = fill;
          liq.position.y = liq.userData.liqBaseY + (liq.userData.liqFullH * fill) * 0.5;
        }
      });
    });
    if (elecRefs.updateTankDisplay) {
      elecRefs.updateTankDisplay(levelsMap, activeChemKey);
    }
  }

  /** Toggle unique tool head on the wrist: 'red' (WC), 'urinal', 'blue' (sink/general), 'squeegee', or null */
  function setTool(kind) {
    const kinds = armPivots.toolKinds;
    if (!kinds) return;
    Object.entries(kinds).forEach(([k, grp]) => {
      const on = k === kind;
      grp.visible = on;
      grp.traverse((o) => {
        if (o.isMesh) o.userData.forceHidden = !on;
      });
    });
  }

  function setArmLatchEngaged(engaged) {
    if (armPivots.latchRing) {
      armPivots.latchRing.material.color.setHex(engaged ? 0x10b981 : 0x3b82f6);
    }
    if (armPivots.jawL && armPivots.jawR) {
      armPivots.jawL.position.z = engaged ? 0.0085 : 0.0175;
      armPivots.jawR.position.z = engaged ? -0.0085 : -0.0175;
    }
  }

  function setBaseShutterOpen(open) {
    elecRefs.setBaseShutterOpen?.(open);
  }

  function setPodTools(map) {
    Object.entries(map).forEach(([id, on]) => {
      const t = componentMap[id]?.userData?.parkedTool;
      if (t) {
        t.visible = Boolean(on);
        t.traverse((o) => {
          if (o.isMesh) o.userData.forceHidden = !on;
        });
      }
    });
  }

  function setSqueegeeDown(down) {
    const g = componentMap['FLD-SQG'];
    if (g) g.userData.liftOffsetY = down ? 0 : 22 * MM;
  }

  function setDoorOpen() {
    // Top-mounted arm; no front roller door
  }

  function setStatusLedColor(hex) {
    const mat = componentMap['STR-03']?.userData?.statusBarMat;
    if (mat) {
      mat.color.setHex(hex);
      mat.emissive.setHex(hex);
    }
  }

  function setPodWaterLevels(levelsMap) {
    Object.entries(podWaterRefs || {}).forEach(([id, mesh]) => {
      const f = Math.max(0.05, Math.min(1, levelsMap?.[id] ?? 1));
      mesh.scale.y = f;
    });
  }

  function applyExplodeAndLift(explodeFactor, leaderLinesMesh) {
    const linePoints = [];
    const EXPLODE_MULT = 2.4;
    root.updateMatrixWorld(true);

    Object.entries(componentMap).forEach(([, grp]) => {
      const base = grp.userData.baseLocalPos;
      const userOff = grp.userData.userOffset || new THREE.Vector3();
      const exp = grp.userData.explodeVec;
      const liftY = grp.userData.liftOffsetY || 0;
      const s = explodeFactor * EXPLODE_MULT;
      grp.position.set(
        base.x + userOff.x + exp.x * s,
        base.y + userOff.y + exp.y * s + liftY,
        base.z + userOff.z + exp.z * s
      );
      if (grp.userData.hasUserRot && grp.userData.userRot) {
        grp.rotation.copy(grp.userData.userRot);
      }
    });

    if (explodeFactor > 0.02 && leaderLinesMesh) {
      const s = explodeFactor * EXPLODE_MULT;
      root.updateMatrixWorld(true);
      Object.entries(componentMap).forEach(([, grp]) => {
        const exp = grp.userData.explodeVec;
        if (exp.lengthSq() < 1e-6) return;
        const box = new THREE.Box3().setFromObject(grp);
        if (box.isEmpty()) return;
        const cNow = new THREE.Vector3();
        box.getCenter(cNow);
        const cOrigin = cNow.clone().sub(exp.clone().multiplyScalar(s));
        linePoints.push(cOrigin, cNow);
      });
      leaderLinesMesh.geometry.setFromPoints(linePoints);
      leaderLinesMesh.computeLineDistances();
      leaderLinesMesh.visible = linePoints.length > 0;
    } else if (leaderLinesMesh) {
      leaderLinesMesh.visible = false;
    }
  }

  function getArmForwardKinematics() {
    root.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const toRobotEngMm = (obj) => {
      const p = new THREE.Vector3();
      obj.getWorldPosition(p);
      p.applyMatrix4(invRoot);
      return vec3ToEng(p);
    };
    const tipWorld = new THREE.Vector3();
    armPivots.toolTip.getWorldPosition(tipWorld);
    const tipQuat = new THREE.Quaternion();
    armPivots.toolTip.getWorldQuaternion(tipQuat);
    return {
      tip_mm: toRobotEngMm(armPivots.toolTip),
      tipWorld,
      tipQuat,
      joints_mm: {
        J1: toRobotEngMm(armPivots.J1),
        J2: toRobotEngMm(armPivots.J2),
        J3: toRobotEngMm(armPivots.J3),
        J4: toRobotEngMm(armPivots.J4),
        J5: toRobotEngMm(armPivots.J5),
        J6: toRobotEngMm(armPivots.J6),
      },
    };
  }

  function computeEstimatedDynamicCG(db, tankLevels) {
    root.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const liquidMap = {
      'TNK-T1': (tankLevels['TNK-T1'] ?? 1) * 7.0,
      'TNK-T2': (tankLevels['TNK-T2'] ?? 1) * 6.0,
      'TNK-T3': (tankLevels['TNK-T3'] ?? 1) * 2.0,
      'TNK-T4': (tankLevels['TNK-T4'] ?? 1) * 1.0,
      'TNK-CW': (tankLevels['TNK-CW'] ?? 1) * 15.0,
    };

    let sumM = 0;
    let sumX = 0;
    let sumY = 0;
    let sumZ = 0;
    const tmpBox = new THREE.Box3();
    const tmpCenter = new THREE.Vector3();

    db.components.forEach((c) => {
      let mass = c.mass_kg || 0;
      if (liquidMap[c.id] !== undefined) mass += liquidMap[c.id];
      if (mass <= 0) return;

      const grp = componentMap[c.id];
      let engCenter = c.center_mm;
      if (grp) {
        tmpBox.setFromObject(grp);
        if (!tmpBox.isEmpty()) {
          tmpBox.getCenter(tmpCenter);
          tmpCenter.applyMatrix4(invRoot);
          engCenter = vec3ToEng(tmpCenter);
        }
      }
      if (!engCenter) return;
      sumM += mass;
      sumX += mass * engCenter[0];
      sumY += mass * engCenter[1];
      sumZ += mass * engCenter[2];
    });

    const cgX = sumM > 0 ? sumX / sumM : 0;
    const cgY = sumM > 0 ? sumY / sumM : 0;
    const cgZ = sumM > 0 ? sumZ / sumM : 340;

    // Compact 492 x 284 mm castor support polygon ([±246, ±142])
    const marginF = 246 - cgX;
    const marginR = cgX - -246;
    const marginL = 142 - cgY;
    const marginRt = cgY - -142;
    const minMargin = Math.min(marginF, marginR, marginL, marginRt);
    const staticTilt_deg = (Math.atan2(Math.max(0, minMargin), Math.max(1, cgZ)) * 180) / Math.PI;
    const lrPct = [((142 + cgY) / 284) * 100, ((142 - cgY) / 284) * 100];
    const frPct = [((246 + cgX) / 492) * 100, ((246 - cgX) / 492) * 100];

    return {
      totalMass_kg: sumM,
      cg_mm: [cgX, cgY, cgZ],
      minMargin_mm: minMargin,
      staticTilt_deg,
      lrPct,
      frPct,
    };
  }

  // Keep all 6 tyres & castors locked firmly on floor (0.00° base rock) while cleaning & swapping!
  function applyActiveBalanceTrim(cg_mm, enabled = true, stationaryLocked = true) {
    // Ground-locked wheel stance: tyres NEVER lift off y=0 or wobble during arm cleaning!
    root.rotation.z = 0;
    root.rotation.x = 0;
    brakeCalipers?.forEach((cal) => {
      cal.material.color.setHex(stationaryLocked ? 0x10b981 : 0x3b82f6);
    });
    return { pitchDeg: 0, rollDeg: 0, tyresLocked: stationaryLocked || enabled };
  }

  // Default: arm wrist starts empty and all 4 brushes start parked inside their sized water rinse boxes
  setTool(null);
  setPodTools({ 'POD-1': true, 'POD-2': true, 'POD-3': true, 'POD-4': true });
  setPodWaterLevels({ 'POD-1': 1, 'POD-2': 1, 'POD-3': 1, 'POD-4': 1 });
  setArmJoints([0, 148, -152, 0, -86, 0], false);

  return {
    root,
    mats,
    componentMap,
    allMeshes,
    armPivots,
    elecRefs,
    fluidCurves,
    scrubAnim,
    setArmJoints,
    setArmLatchEngaged,
    setBaseShutterOpen,
    setSwerveAngle,
    spinDriveWheels,
    updatePassiveCastors,
    setScrubberLift,
    setSprayActive,
    setTankFillLevels,
    setTool,
    setPodTools,
    setPodWaterLevels,
    setSqueegeeDown,
    setDoorOpen,
    setStatusLedColor,
    applyExplodeAndLift,
    getArmForwardKinematics,
    computeEstimatedDynamicCG,
    applyActiveBalanceTrim,
  };
}
