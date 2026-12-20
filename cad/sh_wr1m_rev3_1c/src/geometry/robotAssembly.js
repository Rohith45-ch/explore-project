import * as THREE from 'three';
import { createMaterials } from './materials.js';
import { buildChassis } from './chassis.js';
import { buildShell } from './shell.js';
import { buildMobility } from './mobility.js';
import { buildScrubber } from './scrubber.js';
import { buildTanks } from './tanks.js';
import { buildElectronics } from './electronics.js';
import { buildPods } from './pods.js';
import { buildSensors } from './sensors.js';
import { buildRouting } from './routing.js';
import { buildArm, ARM_JOINTS, ARM_PRESETS } from './arm.js';

export { ARM_JOINTS, ARM_PRESETS };

export function buildRobotAssembly(partsData = []) {
  const root = new THREE.Group();
  root.name = 'SH-WR1M_REV3_1C';

  const mats = createMaterials();
  const partMap = {};
  const subsystemById = Object.fromEntries(partsData.map((p) => [p.id, p.subsystem]));

  function register(groups) {
    for (const g of groups) {
      partMap[g.userData.partId] = g;
      if (!g.parent) root.add(g);
    }
  }

  register(buildChassis(mats));
  register(buildShell(mats));
  register(buildMobility(mats));
  register(buildScrubber(mats));
  register(buildTanks(mats));
  register(buildElectronics(mats));
  register(buildPods(mats));
  register(buildSensors(mats));
  register(buildRouting(mats));

  const arm = buildArm(mats);
  register(arm.staticParts);
  root.add(arm.j1Pivot);
  register(arm.kinematicParts);

  function setCoverOpacity(percent) {
    const op = Math.max(0.05, Math.min(1.0, percent / 100));
    const transparentMode = op < 0.995;
    for (const mat of [mats.shellBody, mats.shellDark, mats.shellTrim, mats.brandGreen, mats.brandBlue]) {
      mat.opacity = op;
      mat.transparent = true;
      mat.depthWrite = !transparentMode;
      mat.needsUpdate = true;
    }
    mats.camWindow.opacity = Math.min(0.78, op);
  }

  function setExplode(percent) {
    const t = Math.max(0, Math.min(1, percent / 100));
    for (const g of Object.values(partMap)) {
      g.position.copy(g.userData.basePos).addScaledVector(g.userData.explodeVec, t);
    }
  }

  function setTankLevels(percent) {
    const scaleY = Math.max(0.01, Math.min(1.0, percent / 100));
    root.traverse((obj) => {
      if (obj.isMesh && obj.userData.isLiquid) {
        obj.scale.y = scaleY;
        obj.visible = percent > 0;
      }
    });
  }

  function setPodToolVisible(podId, visible) {
    const pod = partMap[podId];
    if (!pod) return;
    pod.traverse((obj) => {
      if (obj.isMesh && obj.userData.isPodTool) {
        obj.visible = Boolean(visible);
      }
    });
  }

  function setRenderMode(mode) {
    const showEdges = mode === 'shaded-edges';
    const wireframe = mode === 'wireframe';
    root.traverse((obj) => {
      if (obj.userData?.isCadEdge) {
        obj.visible = showEdges;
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
  }

  function setSubsystemVisible(subsystem, visible) {
    for (const [id, group] of Object.entries(partMap)) {
      if (subsystemById[id] === subsystem) {
        group.visible = Boolean(visible);
      }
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
    for (const group of Object.values(partMap)) {
      group.visible = true;
    }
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
    setCoverOpacity,
    setExplode,
    setTankLevels,
    setPodToolVisible,
    setRenderMode,
    setSubsystemVisible,
    setPartVisible,
    isolatePart,
    showAllParts,
    setClippingPlanes,
  };
}
