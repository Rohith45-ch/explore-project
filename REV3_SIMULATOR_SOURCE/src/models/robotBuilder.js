import * as THREE from 'three';
import { createMaterials } from './materials.js';
import { buildChassisSubsystems } from './chassisBuilder.js';
import { buildArmSubsystem } from './armBuilder.js';
import { buildElectronicsAndBattery } from './electronicsBuilder.js';
import { buildChemicalAndRouting } from './chemicalBuilder.js';
import { buildScrubberAndWastewater } from './scrubberBuilder.js';
import { buildMobilitySubsystem } from './mobilityBuilder.js';
import { MM, vec3ToEng } from './helpers.js';

export function buildCompleteRobot() {
  const mats = createMaterials();
  const root = new THREE.Group();
  root.name = 'HYBRID_ROBOT_REV3';

  const chassisGroups = buildChassisSubsystems(mats);
  const { groups: armGroups, pivots: armPivots } = buildArmSubsystem(mats);
  const { groups: elecGroups, elecRefs } = buildElectronicsAndBattery(mats);
  const { groups: chemGroups, fluidCurves } = buildChemicalAndRouting(mats);
  const { groups: scrubGroups, animRefs: scrubAnim } = buildScrubberAndWastewater(mats);
  const { groups: mobGroups, swerveSteerJoints, swerveWheelSpins, castors } = buildMobilitySubsystem(mats);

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
    if (id === 'ARM-MNT') root.add(grp);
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
        // Smoothly trail castor swivel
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
    [
      'SCR-FRAME', 'SCR-SPRAY',
      'SCR-BRUSH-1', 'SCR-BRUSH-2', 'SCR-BRUSH-3', 'SCR-BRUSH-4',
      'SCR-MTR-1', 'SCR-MTR-2', 'SCR-MTR-3', 'SCR-MTR-4',
      'SCR-PLT-1', 'SCR-PLT-2', 'SCR-PLT-3', 'SCR-PLT-4',
    ].forEach((id) => {
      const grp = componentMap[id];
      if (grp) grp.userData.liftOffsetY = offset;
    });
  }

  function setSprayActive(active) {
    scrubAnim.sprayCones.forEach((c) => {
      c.visible = active;
    });
  }

  function setTankFillLevels(levelsMap) {
    ['TNK-T1', 'TNK-T2', 'TNK-T3', 'TNK-T4'].forEach((id) => {
      const grp = componentMap[id];
      const liq = grp?.userData?.liquidMesh;
      if (!liq) return;
      const fill = Math.max(0, Math.min(1, levelsMap[id] ?? 1));
      if (fill <= 0.005) {
        liq.visible = false;
      } else {
        liq.visible = true;
        liq.scale.y = fill;
        const fullH = liq.userData.liqFullH;
        const baseY = liq.userData.liqBaseY;
        liq.position.y = baseY + (fullH * fill) * 0.5;
      }
    });
  }

  function setStatusLedColor(hex) {
    const mat = componentMap['STR-03']?.userData?.statusBarMat;
    if (mat) {
      mat.color.setHex(hex);
      mat.emissive.setHex(hex);
    }
  }

  function applyExplodeAndLift(explodeFactor, leaderLinesMesh) {
    const linePoints = [];
    root.updateMatrixWorld(true);

    Object.entries(componentMap).forEach(([, grp]) => {
      const base = grp.userData.baseLocalPos;
      const exp = grp.userData.explodeVec;
      const liftY = grp.userData.liftOffsetY || 0;
      grp.position.set(
        base.x + exp.x * explodeFactor,
        base.y + exp.y * explodeFactor + liftY,
        base.z + exp.z * explodeFactor
      );
    });

    if (explodeFactor > 0.02 && leaderLinesMesh) {
      root.updateMatrixWorld(true);
      Object.entries(componentMap).forEach(([, grp]) => {
        const exp = grp.userData.explodeVec;
        if (exp.lengthSq() < 1e-6) return;
        const box = new THREE.Box3().setFromObject(grp);
        if (box.isEmpty()) return;
        const cNow = new THREE.Vector3();
        box.getCenter(cNow);
        const cOrigin = cNow.clone().sub(exp.clone().multiplyScalar(explodeFactor));
        linePoints.push(cOrigin, cNow);
      });
      leaderLinesMesh.geometry.setFromPoints(linePoints);
      leaderLinesMesh.computeLineDistances();
      leaderLinesMesh.visible = linePoints.length > 0;
    } else if (leaderLinesMesh) {
      leaderLinesMesh.visible = false;
    }
  }

  /**
   * Compute live robot-local engineering coordinates (mm) of the arm tool tip and all 6 joints.
   */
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
    let totalMass = 0;
    let sumX = 0;
    let sumY = 0;
    let sumZ = 0;

    const addMass = (m, worldVec) => {
      const localV = worldVec.clone().applyMatrix4(invRoot);
      totalMass += m;
      sumX += m * (localV.x * 1000);
      sumY += m * (-localV.z * 1000);
      sumZ += m * (localV.y * 1000);
    };

    const baseItems = [
      [9.50, -15.0, 0.0, 140.0],
      [6.00, 45.0, 0.0, 620.0],
      [6.80, -5.0, 0.0, 520.0],
      [12.00, -187.5, 0.0, 175.0],
      [3.20, -35.0, 135.0, 82.5],
      [3.20, -35.0, -135.0, 82.5],
      [1.60, 0.0, 0.0, 37.5],
      [5.20, 132.5, 0.0, 67.5],
      [2.20, 132.5, 0.0, 185.0],
      [0.65, -122.5, 0.0, 752.5],
      [2.40, -180.0, 0.0, 630.0],
      [1.80, -35.0, 0.0, 355.0],
      [1.50, -70.0, 0.0, 540.0],
      [1.40, 232.5, 0.0, 555.0],
      [0.26, 255.0, 0.0, 1065.0],
      [0.45, -180.0, 0.0, 1080.0],
    ];
    baseItems.forEach(([m, x, y, z]) => {
      totalMass += m;
      sumX += m * x;
      sumY += m * y;
      sumZ += m * z;
    });

    const tankMasses = [
      ['TNK-T1', 6.00, -82.5, 104.5, 377.5],
      ['TNK-T3', 2.00, 92.5, 97.0, 312.5],
      ['TNK-T2', 7.00, -90.0, -104.5, 380.0],
      ['TNK-T4', 1.00, 90.0, -92.0, 295.0],
    ];
    tankMasses.forEach(([id, mFull, x, y, z]) => {
      const m = mFull * (tankLevels[id] ?? 1);
      totalMass += m;
      sumX += m * x;
      sumY += m * y;
      sumZ += m * z;
    });

    const wp = (id, localOffset) => {
      const grp = componentMap[id];
      const v = localOffset.clone();
      grp.localToWorld(v);
      return v;
    };
    addMass(1.87, wp('ARM-J1', new THREE.Vector3(0, 0, 0)));
    addMass(1.72, wp('ARM-J2', new THREE.Vector3(0, 0, 0)));
    addMass(1.10, wp('ARM-L1', new THREE.Vector3(0.175, 0, 0)));
    addMass(1.14, wp('ARM-J3', new THREE.Vector3(0, 0, 0)));
    addMass(1.09, wp('ARM-J4', new THREE.Vector3(0, 0, 0)));
    addMass(0.85, wp('ARM-L2B', new THREE.Vector3(0.104, 0, 0)));
    addMass(1.33, wp('ARM-J5', new THREE.Vector3(0.016, 0, 0)));
    addMass(0.92, wp('ARM-CPL', new THREE.Vector3(0.032, 0, 0)));

    const cgX = sumX / totalMass;
    const cgY = sumY / totalMass;
    const cgZ = sumZ / totalMass;
    const margin = Math.min(275 - cgX, cgX + 275, 155 - cgY, cgY + 155);
    const tilt = (Math.atan2(Math.max(0, margin), cgZ) * 180) / Math.PI;
    return {
      totalMass_kg: totalMass,
      cg_mm: [cgX, cgY, cgZ],
      minMargin_mm: margin,
      staticTilt_deg: tilt,
    };
  }

  setArmJoints([0, -98, 162, 0, -154, 0], false);

  return {
    root,
    componentMap,
    allMeshes,
    armPivots,
    elecRefs,
    fluidCurves,
    scrubAnim,
    setArmJoints,
    setSwerveAngle,
    spinDriveWheels,
    updatePassiveCastors,
    setScrubberLift,
    setSprayActive,
    setTankFillLevels,
    setStatusLedColor,
    applyExplodeAndLift,
    getArmForwardKinematics,
    computeEstimatedDynamicCG,
  };
}
