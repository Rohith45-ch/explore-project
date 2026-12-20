import * as THREE from 'three';
import { createMaterials } from './materials.js';
import { buildChassis } from './chassis.js';
import { buildShell } from './shell.js';
import { buildBackpack } from './backpack.js';
import { buildMobility } from './mobility.js';
import { buildScrubber } from './scrubber.js';
import { buildTanks, CHEMICAL_TANKS } from './tanks.js';
import { buildElectronics } from './electronics.js';
import { buildSensors } from './sensors.js';
import { buildRouting } from './routing.js';
import { buildArm, ARM_JOINTS, ARM_PRESETS } from './arm.js';
import { buildToolDock, REAR_TOOLS } from './tooldock.js';
import { eng } from './coords.js';

export { ARM_JOINTS, ARM_PRESETS, CHEMICAL_TANKS, REAR_TOOLS };

export function buildRobotAssembly(partsData = []) {
  const root = new THREE.Group();
  root.name = 'SANIBOT_X1_ROBOT';

  const mats = createMaterials();
  const partMap = {};
  const subsystemById = Object.fromEntries(partsData.map((p) => [p.id, p.subsystem]));

  function register(groups) {
    for (const g of groups) {
      g.userData.userOffset = new THREE.Vector3(0, 0, 0);
      g.userData.userRot = new THREE.Euler(0, 0, 0);
      g.userData.defaultRot = g.rotation.clone();
      partMap[g.userData.partId] = g;
      if (!g.parent) root.add(g);
    }
  }

  register(buildChassis(mats));
  register(buildShell(mats));
  register(buildBackpack(mats));
  register(buildMobility(mats));
  const scrubParts = buildScrubber(mats);
  register(scrubParts);
  register(buildTanks(mats));
  register(buildElectronics(mats));
  const sensorParts = buildSensors(mats);
  register(sensorParts);
  register(buildRouting(mats));
  register(buildToolDock(mats));

  const arm = buildArm(mats);
  register(arm.staticParts);
  root.add(arm.j1Pivot);
  register(arm.kinematicParts);

  // Center of Gravity (CoG) visual marker
  const cogGroup = new THREE.Group();
  cogGroup.name = 'COG_MARKER';
  const cogSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  cogSphere.userData.noEdge = true;
  cogGroup.add(cogSphere);
  const cogRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.042, 0.003, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  cogRing.rotation.x = Math.PI * 0.5;
  cogRing.userData.noEdge = true;
  cogGroup.add(cogRing);
  cogGroup.position.copy(eng(-18, 0, 385));
  cogGroup.visible = false;
  root.add(cogGroup);

  const tankGaugePart = sensorParts.find((p) => p.userData.partId === 'DSP-TANK-GAUGES');
  const bigRoundBrush = scrubParts.find((p) => p.userData.partId === 'SCR-BIG-ROUND');
  const edgeBrushL = scrubParts.find((p) => p.userData.partId === 'SCR-EDGE-L');
  const edgeBrushR = scrubParts.find((p) => p.userData.partId === 'SCR-EDGE-R');
  const vacNozzlePart = scrubParts.find((p) => p.userData.partId === 'VAC-NOZZLE-ARM');
  const dustBoxPart = scrubParts.find((p) => p.userData.partId === 'VAC-DUST-BOX');

  let explodePct = 0;
  let activeViewStyle = 'shaded';
  let activeToolId = null;
  let floorCleanActive = false;
  let dryVacuumActive = false;
  let vacDeployT = 0;

  const tankLevels = {
    water: 15.0,
    neutral: 7.0,
    hocl: 6.0,
    acid: 2.0,
    fragrance: 1.0,
  };

  function applyPositions() {
    const t = Math.max(0, Math.min(1, explodePct / 100)) * 1.45;
    for (const [id, g] of Object.entries(partMap)) {
      if (id === activeToolId) continue;
      g.position
        .copy(g.userData.basePos)
        .add(g.userData.userOffset)
        .addScaledVector(g.userData.explodeVec, t);
      g.rotation.set(
        g.userData.defaultRot.x + g.userData.userRot.x,
        g.userData.defaultRot.y + g.userData.userRot.y,
        g.userData.defaultRot.z + g.userData.userRot.z
      );
    }
    arm.setPipeSleeveExploreOffset(t);
  }

  function setFinish(finish) {
    if (finish === 'obsidian') {
      mats.silverShell.color.setHex(0x232933);
      mats.silverShell.metalness = 0.36;
      mats.silverShell.roughness = 0.38;
    } else {
      mats.silverShell.color.setHex(0xe8edf3);
      mats.silverShell.metalness = 0.16;
      mats.silverShell.roughness = 0.26;
    }
    mats.silverShell.needsUpdate = true;
  }

  function updateFrontDisplay() {
    if (tankGaugePart?.userData?.updateTankGauges) {
      tankGaugePart.userData.updateTankGauges(tankLevels);
    }
  }

  function setTankValues(levelsObj) {
    for (const t of CHEMICAL_TANKS) {
      if (typeof levelsObj[t.key] === 'number') {
        tankLevels[t.key] = Math.max(0, Math.min(t.capacityL, levelsObj[t.key]));
      }
    }
    root.traverse((obj) => {
      if (obj.isMesh && obj.userData.isLiquid && obj.userData.chemKey) {
        const spec = CHEMICAL_TANKS.find((c) => c.key === obj.userData.chemKey);
        if (spec) {
          const frac = tankLevels[spec.key] / spec.capacityL;
          obj.scale.y = Math.max(0.01, frac);
          obj.visible = frac > 0.005;
        }
      }
    });
    updateFrontDisplay();
  }

  function setTankLevels(percent) {
    const frac = Math.max(0, Math.min(1, percent / 100));
    const next = {};
    for (const t of CHEMICAL_TANKS) next[t.key] = t.capacityL * frac;
    setTankValues(next);
  }

  function setCoverOpacity(percent) {
    const op = Math.max(0.05, Math.min(1.0, percent / 100));
    const transparentMode = op < 0.995;
    for (const mat of [mats.silverShell, mats.matteBlackShell, mats.darkTrim, mats.glossBlackVisor, mats.cyanAccent]) {
      mat.opacity = op;
      mat.transparent = true;
      mat.depthWrite = !transparentMode;
      mat.needsUpdate = true;
    }
  }

  function setViewStyle(mode) {
    activeViewStyle = mode;
    const shellIds = ['SHL-BASE-SKIRT', 'SHL-OUTER', 'SHL-TOP-LID', 'SHL-DOORS', 'LGT-ACCENT'];
    const tankMats = [
      mats.tankWaterShell,
      mats.tankNeutralShell,
      mats.tankHoclShell,
      mats.tankAcidShell,
      mats.tankFragranceShell,
      mats.tankRecoveryShell,
    ];

    for (const id of shellIds) {
      if (partMap[id]) partMap[id].visible = true;
    }
    setCoverOpacity(100);
    mats.pipeSleeve.opacity = 1.0;
    mats.pipeSleeve.depthWrite = true;
    mats.pipeSleeve.needsUpdate = true;
    arm.setPipeSleeveVisible(true);
    for (const tm of tankMats) {
      tm.opacity = 0.44;
      tm.needsUpdate = true;
    }

    const wireframe = mode === 'wire';
    root.traverse((obj) => {
      if (obj.userData?.isCadEdge) {
        obj.visible = mode === 'shaded' || mode === 'peel-tanks';
      } else if (obj.isMesh && obj.material) {
        const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
        ms.forEach((m) => {
          if ('wireframe' in m) {
            m.wireframe = wireframe;
            m.needsUpdate = true;
          }
        });
      }
    });

    if (mode === 'xray') {
      setCoverOpacity(20);
      mats.pipeSleeve.opacity = 0.16;
      mats.pipeSleeve.depthWrite = false;
      mats.pipeSleeve.needsUpdate = true;
    } else if (mode === 'internals') {
      for (const id of shellIds) {
        if (partMap[id]) partMap[id].visible = false;
      }
      arm.setPipeSleeveVisible(false);
    } else if (mode === 'peel-tanks') {
      for (const id of shellIds) {
        if (partMap[id]) partMap[id].visible = false;
      }
      arm.setPipeSleeveVisible(false);
      for (const tm of tankMats) {
        tm.opacity = 0.14;
        tm.needsUpdate = true;
      }
    }
  }

  function setExplode(percent) {
    explodePct = percent;
    applyPositions();
  }

  function mountToolToArm(toolId) {
    if (activeToolId && partMap[activeToolId]) {
      const prev = partMap[activeToolId];
      root.add(prev);
      prev.position.copy(prev.userData.basePos).add(prev.userData.userOffset);
      prev.rotation.copy(prev.userData.defaultRot);
      activeToolId = null;
    }
    if (!toolId || !partMap[toolId]) {
      applyPositions();
      return;
    }
    const tool = partMap[toolId];
    activeToolId = toolId;
    arm.toolSocket.add(tool);
    tool.position.set(0, 0, 0);
    tool.rotation.set(0, 0, 0);
  }

  function setFloorCleaning(active) {
    floorCleanActive = Boolean(active);
  }

  function setDryVacuum(active) {
    dryVacuumActive = Boolean(active);
  }

  function animateSubsystems(dt, timeSec) {
    arm.animateSpray(timeSec);

    if (floorCleanActive) {
      if (bigRoundBrush?.userData?.rotor) bigRoundBrush.userData.rotor.rotation.y += dt * 7.5;
      if (edgeBrushL?.userData?.rotor) edgeBrushL.userData.rotor.rotation.y += dt * 9.0;
      if (edgeBrushR?.userData?.rotor) edgeBrushR.userData.rotor.rotation.y -= dt * 9.0;
    }

    // Smooth slow extension & retraction of the Dry Vacuum nozzle (0 <-> 1)
    const targetVac = dryVacuumActive ? 1 : 0;
    if (Math.abs(targetVac - vacDeployT) > 0.001) {
      const step = dt * 1.1; // ~0.9s smooth glide out/in
      vacDeployT = targetVac > vacDeployT ? Math.min(1, vacDeployT + step) : Math.max(0, vacDeployT - step);
    }
    if (vacNozzlePart?.userData?.setVacuumDeploy) {
      vacNozzlePart.userData.setVacuumDeploy(vacDeployT, timeSec, dryVacuumActive);
    }

    // Subtle swirling of settled dust inside the fixed bottom Dust Collector Box when vacuum is sucking
    if (dustBoxPart?.userData?.boxDustParticles && dryVacuumActive && vacDeployT > 0.5) {
      for (const dp of dustBoxPart.userData.boxDustParticles) {
        const [bx, by, bz] = dp.userData.baseEng;
        const s = dp.userData.seed;
        dp.position.copy(
          eng(
            bx + Math.sin(timeSec * 3.5 + s) * 14,
            by + Math.cos(timeSec * 2.8 + s * 1.3) * 12,
            bz + Math.sin(timeSec * 4.2 + s * 0.7) * 5
          )
        );
      }
    }
  }

  function setCogVisible(visible) {
    cogGroup.visible = Boolean(visible);
  }

  function resetAllUserPositions() {
    for (const g of Object.values(partMap)) {
      g.userData.userOffset.set(0, 0, 0);
      g.userData.userRot.set(0, 0, 0);
    }
    applyPositions();
  }

  function setSubsystemVisible(subsystem, visible) {
    for (const [id, group] of Object.entries(partMap)) {
      if (subsystemById[id] === subsystem) group.visible = Boolean(visible);
    }
    if (subsystem === 'pipes') {
      arm.setPipesVisible(visible);
    }
  }

  function setPartVisible(partId, visible) {
    if (partMap[partId]) partMap[partId].visible = Boolean(visible);
  }

  function isolatePart(partId) {
    for (const [id, group] of Object.entries(partMap)) {
      group.visible = id === partId;
    }
  }

  function showAllParts() {
    for (const group of Object.values(partMap)) group.visible = true;
    setViewStyle(activeViewStyle);
  }

  function setClippingPlanes(planes) {
    root.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
        ms.forEach((m) => {
          m.clippingPlanes = planes;
          m.clipShadows = true;
          m.needsUpdate = true;
        });
      }
    });
  }

  return {
    root,
    mats,
    partMap,
    arm,
    tankLevels,
    applyPositions,
    resetAllUserPositions,
    setFinish,
    setViewStyle,
    setCoverOpacity,
    setExplode,
    setTankValues,
    setTankLevels,
    updateFrontDisplay,
    mountToolToArm,
    setFloorCleaning,
    setDryVacuum,
    animateSubsystems,
    setCogVisible,
    setSubsystemVisible,
    setPartVisible,
    isolatePart,
    showAllParts,
    setClippingPlanes,
    getActiveToolId: () => activeToolId,
  };
}
