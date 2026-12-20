import * as THREE from 'three';
import { eng, engBox, engCylX, engCylY, engCylZ, engBoltRing, createPartGroup, finalizePartGroup, MM_TO_M } from './coords.js';

function buildSideSweeper(id, cxMm, cyMm, mats) {
  const sgn = cyMm > 0 ? 1 : -1;
  const g = createPartGroup(id, [110, sgn * 130, -90]);
  g.add(engCylZ(cxMm, cyMm, 26, 56, 22, 22, mats.aluDark, 20, `${id}_gearhead`));

  const rotor = new THREE.Group();
  rotor.name = `${id}_rotor`;
  rotor.position.copy(eng(cxMm, cyMm, 0));
  rotor.add(engCylZ(0, 0, 12, 26, 28, 24, mats.capBlack, 20, `${id}_brush_hub`));

  const tufts = 8;
  for (let i = 0; i < tufts; i += 1) {
    const a = (i * Math.PI * 2) / tufts;
    const tuft = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4 * MM_TO_M, 3.6 * MM_TO_M, 66 * MM_TO_M, 8),
      mats.bristleDark
    );
    tuft.position.copy(eng(Math.cos(a) * 44, Math.sin(a) * 44, 14));
    const radial = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)).normalize();
    const axis = new THREE.Vector3(0, 1, 0).cross(radial).normalize();
    tuft.quaternion.setFromAxisAngle(axis, THREE.MathUtils.degToRad(68));
    tuft.name = `${id}_tuft_${i}`;
    rotor.add(tuft);
  }
  g.add(rotor);
  g.userData.rotor = rotor;
  return finalizePartGroup(g, mats.cadEdge);
}

export function buildScrubber(mats) {
  const parts = [];

  parts.push(buildSideSweeper('SCR-EDGE-L', 238, 192, mats));
  parts.push(buildSideSweeper('SCR-EDGE-R', 238, -192, mats));

  // VAC-DUST-BOX: Fixed bottom Dry Vacuum Dust Collector Box (UNCHANGED position: X -110..145, Y -135..135, Z 88..160)
  // Positioned directly ABOVE the big round scrub brush, with smoked window showing sucked dust inside!
  const dustBox = createPartGroup('VAC-DUST-BOX', [0, -180, -70]);
  dustBox.add(engBox({ x: [-110, 145], y: [-135, 135], z: [88, 96] }, mats.aluDark, 'dustbox_bottom'));
  dustBox.add(engBox({ x: [-110, 145], y: [-135, 135], z: [152, 160] }, mats.aluDark, 'dustbox_top'));
  dustBox.add(engBox({ x: [-110, -98], y: [-135, 135], z: [96, 152] }, mats.matteBlackShell, 'dustbox_rear_wall'));
  dustBox.add(engBox({ x: [134, 145], y: [-135, 135], z: [96, 152] }, mats.matteBlackShell, 'dustbox_front_frame'));
  // Translucent smoked viewing windows on left & right sides so collected dust is visible
  dustBox.add(engBox({ x: [-98, 134], y: [128, 135], z: [98, 150] }, mats.smokedGlass, 'dustbox_win_l'));
  dustBox.add(engBox({ x: [-98, 134], y: [-135, -128], z: [98, 150] }, mats.smokedGlass, 'dustbox_win_r'));
  // HEPA cartridge inside rear half of dust box
  dustBox.add(engBox({ x: [-90, -35], y: [-110, 110], z: [102, 146] }, mats.aluFrame, 'dustbox_hepa_core'));
  // Front suction intake port into the fixed dust box
  dustBox.add(engCylX(138, 158, 0, 122, 18, 18, mats.aluFrame, 18, 'dustbox_intake_collar'));

  // Collected dust specks swirling/resting inside the fixed dust box
  const boxDustParticles = [];
  const dustMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.78 });
  for (let i = 0; i < 24; i += 1) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 6), dustMat);
    p.userData.noEdge = true;
    p.userData.seed = i;
    const rx = -20 + ((i * 37) % 140);
    const ry = -105 + ((i * 53) % 210);
    const rz = 102 + ((i * 19) % 40);
    p.position.copy(eng(rx, ry, rz));
    p.userData.baseEng = [rx, ry, rz];
    dustBox.add(p);
    boxDustParticles.push(p);
  }
  dustBox.userData.boxDustParticles = boxDustParticles;
  parts.push(finalizePartGroup(dustBox, mats.cadEdge));

  // SCR-BIG-ROUND: Big round rotary scrub brush directly BELOW the fixed Dust Collector Box (Z 0..84)
  const bigBrush = createPartGroup('SCR-BIG-ROUND', [0, 0, -170]);
  bigBrush.add(engCylZ(15, 0, 56, 84, 52, 52, mats.aluDark, 28, 'round_brush_motor'));
  bigBrush.add(engCylZ(15, 0, 44, 60, 138, 142, mats.darkTrim, 36, 'round_brush_shroud'));
  bigBrush.add(engBoltRing([15, 0, 84], 'z', 40, 6, 2.5, 4, mats.fastener, 'round_brush_bolts'));

  const brushRotor = new THREE.Group();
  brushRotor.name = 'round_brush_rotor';
  brushRotor.position.copy(eng(15, 0, 0));
  brushRotor.add(engCylZ(0, 0, 32, 46, 132, 132, mats.aluFrame, 36, 'round_brush_disc'));
  brushRotor.add(engCylZ(0, 0, 0, 32, 135, 136, mats.bristle, 40, 'round_brush_outer_ring'));
  brushRotor.add(engCylZ(0, 0, 0, 32, 88, 90, mats.bristleDark, 32, 'round_brush_mid_ring'));
  brushRotor.add(engCylZ(0, 0, 0, 32, 44, 46, mats.bristle, 24, 'round_brush_inner_ring'));

  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI * 2) / 8;
    const rib = engBox({ x: [-5, 5], y: [30, 133], z: [2, 33] }, mats.cyanAccent, `round_brush_vane_${i}`);
    rib.position.copy(eng(Math.cos(a) * 80, Math.sin(a) * 80, 17));
    rib.rotation.y = a;
    brushRotor.add(rib);
  }
  bigBrush.add(brushRotor);
  bigBrush.userData.rotor = brushRotor;
  parts.push(finalizePartGroup(bigBrush, mats.cadEdge));

  // VAC-NOZZLE-ARM: Smoothly retractable Dry Vacuum shoe + suction duct feeding the fixed Dust Box
  // Stows neatly INSIDE front base slot (X 175..245, Z 42..74), glides OUT smoothly (X +125, Z -32) when vacuum needed!
  const vacNozzle = createPartGroup('VAC-NOZZLE-ARM', [210, 0, -90]);

  // Moving telescopic carriage (slides smoothly forward & down)
  const vacCarriage = new THREE.Group();
  vacCarriage.name = 'vac_sliding_carriage';
  vacCarriage.add(engBox({ x: [160, 215], y: [-48, -40], z: [56, 68] }, mats.steel, 'vac_rail_r'));
  vacCarriage.add(engBox({ x: [160, 215], y: [40, 48], z: [56, 68] }, mats.steel, 'vac_rail_l'));
  // Vacuum floor suction shoe head
  vacCarriage.add(engBox({ x: [208, 250], y: [-84, 84], z: [36, 56] }, mats.matteBlackShell, 'vac_shoe_hood'));
  vacCarriage.add(engBox({ x: [244, 254], y: [-80, 80], z: [30, 42] }, mats.rubber, 'vac_shoe_lip'));
  vacCarriage.add(engBox({ x: [218, 246], y: [-72, 72], z: [32, 36] }, mats.cyanAccent, 'vac_suction_glow'));
  // Translucent accordion suction hose elbow on shoe
  vacCarriage.add(engCylX(170, 212, 0, 56, 15, 15, mats.smokedGlass, 18, 'vac_neck_tube'));
  vacNozzle.add(vacCarriage);

  // Translucent stretchable suction duct bridge from carriage back into fixed VAC-DUST-BOX collar
  const vacDuctMesh = engCylX(148, 200, 0, 90, 14, 14, mats.smokedGlass, 18, 'vac_flex_duct');
  vacNozzle.add(vacDuctMesh);

  // Animated 3D dust particles sucked from floor -> shoe -> translucent duct -> fixed Dust Collector Box
  const suctionParticles = [];
  const floorDustMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.9 });
  for (let i = 0; i < 30; i += 1) {
    const dp = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), floorDustMat);
    dp.userData.noEdge = true;
    dp.userData.phase = i / 30;
    dp.userData.laneY = ((i % 7) - 3) * 20;
    dp.visible = false;
    vacNozzle.add(dp);
    suctionParticles.push(dp);
  }

  vacNozzle.userData.setVacuumDeploy = (deployT, timeSec, isActive) => {
    // Smooth eased motion: 0 = tucked inside base bay, 1 = extended forward & down to floor
    const s = deployT * deployT * (3 - 2 * deployT);
    const dxMm = s * 115;
    const dzMm = -s * 26;
    vacCarriage.position.copy(eng(dxMm, 0, dzMm));

    // Stretch/angle flexible duct between fixed dustbox port (X 148, Z 122) and moving nozzle (X 185+dxMm, Z 56+dzMm)
    const p0 = eng(148, 0, 122);
    const p1 = eng(195 + dxMm, 0, 56 + dzMm);
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const len = p0.distanceTo(p1);
    vacDuctMesh.position.copy(mid);
    vacDuctMesh.scale.set(len / 0.052, 1, 1);
    const dir = p1.clone().sub(p0).normalize();
    vacDuctMesh.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);

    // Animate dust particles flowing from floor -> shoe -> duct -> fixed dust box
    const showParticles = isActive && s > 0.45;
    for (const dp of suctionParticles) {
      dp.visible = showParticles;
      if (!showParticles) continue;
      const t = (dp.userData.phase + timeSec * 1.15) % 1;
      let px;
      let py;
      let pz;
      if (t < 0.35) {
        // Pulled across floor into extended vacuum shoe mouth
        const u = t / 0.35;
        px = (430 - u * 80);
        py = dp.userData.laneY * (1 - u * 0.75);
        pz = 8 + Math.sin(u * Math.PI) * 14;
      } else if (t < 0.72) {
        // Traveling inside shoe & translucent suction duct
        const u = (t - 0.35) / 0.37;
        px = (350 - u * 202);
        py = dp.userData.laneY * 0.25 * (1 - u);
        pz = 24 + u * 98;
      } else {
        // Entering fixed bottom Dust Collector Box
        const u = (t - 0.72) / 0.28;
        px = (148 - u * 165);
        py = dp.userData.laneY * (0.2 + u * 1.1);
        pz = 122 + Math.sin(u * Math.PI * 2) * 18;
      }
      dp.position.copy(eng(px, py, pz));
      dp.scale.setScalar(1.1 - t * 0.35);
    }
  };
  vacNozzle.userData.setVacuumDeploy(0, 0, false);
  parts.push(finalizePartGroup(vacNozzle, mats.cadEdge));

  // FLD-REAR-WIPER: Cleanibot C5 rear squeegee wiper with signature red end-guides at the back
  const wiper = createPartGroup('FLD-REAR-WIPER', [-180, 0, -110]);
  wiper.add(engBox({ x: [-332, -320], y: [-194, 194], z: [0, 34] }, mats.rubber, 'wiper_blade_rear'));
  wiper.add(engBox({ x: [-314, -304], y: [-194, 194], z: [0, 34] }, mats.rubber, 'wiper_blade_front'));
  wiper.add(engBox({ x: [-336, -300], y: [-196, 196], z: [34, 44] }, mats.aluFrame, 'wiper_carrier_bar'));
  // Signature red corner wiper guides (matching rife_cleanibot_c5_01.avif!)
  wiper.add(engBox({ x: [-342, -300], y: [188, 206], z: [8, 48] }, mats.redStop, 'wiper_red_guide_l'));
  wiper.add(engBox({ x: [-342, -300], y: [-206, -188], z: [8, 48] }, mats.redStop, 'wiper_red_guide_r'));
  wiper.add(engBox({ x: [-300, -264], y: [-80, -68], z: [40, 52] }, mats.steel, 'wiper_arm_r'));
  wiper.add(engBox({ x: [-300, -264], y: [68, 80], z: [40, 52] }, mats.steel, 'wiper_arm_l'));
  wiper.add(engCylZ(-318, 0, 44, 72, 14, 14, mats.aluDark, 20, 'wiper_vac_elbow'));
  parts.push(finalizePartGroup(wiper, mats.cadEdge));

  return parts;
}
