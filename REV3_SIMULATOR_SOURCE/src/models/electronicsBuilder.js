import * as THREE from 'three';
import {
  engToVec3,
  makeEngBox,
  makeEngCylZ,
  makeSocketBolt,
  makeLabelTexture,
  registerComponent,
} from './helpers.js';

export function buildElectronicsAndBattery(mats) {
  const groups = {};
  const elecRefs = { orinFan: null, baseCamOptical: null };

  // ---------------------------------------------------------------------------
  // 1. ELC-B2-ENC: Board 2 IP65 Electronics Attic (X=-225..-20, Y=-135..+135, Z=675..830)
  // ---------------------------------------------------------------------------
  const b2Enc = new THREE.Group();
  b2Enc.add(makeEngBox({ x: [-225, -20], y: [-135, 135], z: [675, 685] }, mats.darkSteel));
  b2Enc.add(makeEngBox({ x: [-225, -20], y: [-135, 135], z: [685, 830] }, mats.enclosureIP65));
  b2Enc.add(makeEngBox({ x: [-228, -18], y: [-138, 138], z: [824, 832] }, mats.darkSteel));
  // IP65 corner cable glands & gasket rim bolts
  [-115, 115].forEach((gy) => {
    b2Enc.add(makeEngCylZ(-36, gy, 665, 682, 7, 7, mats.stainlessSteel, 12));
    b2Enc.add(makeSocketBolt(-218, gy, 834, 3, 3.5, 'Z', mats.fastenerBolt));
    b2Enc.add(makeSocketBolt(-28, gy, 834, 3, 3.5, 'Z', mats.fastenerBolt));
  });
  const b2LblTex = makeLabelTexture(
    ['BOARD 2 IP65 ATTIC', 'ORIN NANO + STM32 + 4G', 'ISOLATED ABOVE FLUIDS'],
    '#0f172a',
    '#fde68a',
    '#eab308'
  );
  const b2Lbl = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.08),
    new THREE.MeshStandardMaterial({ map: b2LblTex, roughness: 0.4 })
  );
  b2Lbl.position.copy(engToVec3(-226, 0, 755));
  b2Lbl.rotation.y = -Math.PI / 2;
  b2Enc.add(b2Lbl);
  registerComponent(b2Enc, 'ELC-B2-ENC', { explodeVec_mm: [-120, 0, 80] });
  groups['ELC-B2-ENC'] = b2Enc;

  // ---------------------------------------------------------------------------
  // 2. ELC-ORIN: NVIDIA Jetson Orin Nano (100 x 79 mm inside Board 2)
  // ---------------------------------------------------------------------------
  const orin = new THREE.Group();
  orin.add(makeEngBox({ x: [-175, -75], y: [5, 110], z: [720, 728] }, mats.pcbGreen));
  orin.add(makeEngBox({ x: [-155, -85], y: [22, 92], z: [728, 742] }, mats.pcbBlue));
  orin.add(makeEngBox({ x: [-155, -85], y: [22, 92], z: [742, 766] }, mats.heatsink));
  for (let fx = -148; fx <= -92; fx += 11) {
    orin.add(makeEngBox({ x: [fx - 2, fx + 2], y: [24, 90], z: [766, 776] }, mats.heatsink));
  }
  const fanRotor = new THREE.Group();
  fanRotor.position.copy(engToVec3(-120, 57, 773));
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 16), mats.darkSteel);
  fanRotor.add(fanHub);
  for (let i = 0; i < 5; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.003, 0.008), mats.chassisAlum);
    blade.rotation.y = (i / 5) * Math.PI * 2;
    fanRotor.add(blade);
  }
  orin.add(fanRotor);
  elecRefs.orinFan = fanRotor;
  // Dual Gigabit PoE RJ45 cages
  orin.add(makeEngBox({ x: [-75, -62], y: [25, 45], z: [728, 745] }, mats.stainlessSteel));
  orin.add(makeEngBox({ x: [-75, -62], y: [52, 72], z: [728, 745] }, mats.stainlessSteel));
  const orinLbl = new THREE.Mesh(
    new THREE.PlaneGeometry(0.08, 0.04),
    new THREE.MeshStandardMaterial({
      map: makeLabelTexture(['JETSON ORIN NANO', 'AI + ROS 2 VISION'], '#064e3b', '#ecfdf5', '#10b981'),
      roughness: 0.4,
    })
  );
  orinLbl.position.copy(engToVec3(-120, 57, 781));
  orinLbl.rotation.x = -Math.PI / 2;
  orin.add(orinLbl);
  registerComponent(orin, 'ELC-ORIN', { explodeVec_mm: [-140, 30, 120] });
  groups['ELC-ORIN'] = orin;

  // ---------------------------------------------------------------------------
  // 3. ELC-STM32: STM32 Embedded Real-Time Microcontroller (Board 2)
  // ---------------------------------------------------------------------------
  const stm32 = new THREE.Group();
  stm32.add(makeEngBox({ x: [-165, -75], y: [-110, -15], z: [718, 726] }, mats.pcbBlue));
  stm32.add(makeEngBox({ x: [-132, -108], y: [-75, -51], z: [726, 732] }, mats.cameraBody));
  stm32.add(makeEngBox({ x: [-92, -78], y: [-100, -25], z: [726, 738] }, mats.podGreen));
  // CAN bus termination & status LEDs
  stm32.add(makeEngBox({ x: [-156, -142], y: [-98, -80], z: [726, 734] }, mats.stainlessSteel));
  const stmLbl = new THREE.Mesh(
    new THREE.PlaneGeometry(0.075, 0.038),
    new THREE.MeshStandardMaterial({
      map: makeLabelTexture(['STM32 MCU', 'CAN + SHUTTER GATE'], '#1e3a8a', '#eff6ff', '#38bdf8'),
      roughness: 0.4,
    })
  );
  stmLbl.position.copy(engToVec3(-120, -62, 740));
  stmLbl.rotation.x = -Math.PI / 2;
  stm32.add(stmLbl);
  registerComponent(stm32, 'ELC-STM32', { explodeVec_mm: [-140, -30, 120] });
  groups['ELC-STM32'] = stm32;

  // ---------------------------------------------------------------------------
  // 4. ELC-4G: 4G LTE Modem Module (Board 2)
  // ---------------------------------------------------------------------------
  const modem = new THREE.Group();
  modem.add(makeEngBox({ x: [-215, -172], y: [-45, 45], z: [720, 736] }, mats.darkSteel));
  modem.add(makeEngBox({ x: [-210, -178], y: [-35, 35], z: [736, 744] }, mats.pcbGreen));
  modem.add(makeEngCylZ(-195, 22, 744, 760, 4, 4, mats.copperBus, 12));
  modem.add(makeEngCylZ(-195, -22, 744, 760, 4, 4, mats.copperBus, 12));
  registerComponent(modem, 'ELC-4G', { explodeVec_mm: [-175, 0, 115] });
  groups['ELC-4G'] = modem;

  // ---------------------------------------------------------------------------
  // 5. ELC-PWR: Power Distribution Assembly & Contactor (Z=595..665)
  // ---------------------------------------------------------------------------
  const pdu = new THREE.Group();
  pdu.add(makeEngBox({ x: [-245, -115], y: [-125, 125], z: [595, 610] }, mats.darkSteel));
  pdu.add(makeEngBox({ x: [-230, -135], y: [-95, -65], z: [610, 622] }, mats.copperBus));
  pdu.add(makeEngBox({ x: [-230, -135], y: [-55, -25], z: [610, 622] }, mats.batteryCase));
  pdu.add(makeEngBox({ x: [-215, -165], y: [-110, -50], z: [622, 658] }, mats.estopRed));
  pdu.add(makeEngBox({ x: [-155, -125], y: [-110, -15], z: [622, 648] }, mats.pcbBlue));
  // Busbar lug bolts
  [-215, -150].forEach((lx) => {
    pdu.add(makeSocketBolt(lx, -80, 624, 3.2, 4, 'Z', mats.fastenerBolt));
    pdu.add(makeSocketBolt(lx, -40, 624, 3.2, 4, 'Z', mats.fastenerBolt));
  });
  registerComponent(pdu, 'ELC-PWR', { explodeVec_mm: [-130, 0, 35] });
  groups['ELC-PWR'] = pdu;

  // ---------------------------------------------------------------------------
  // 6. ELC-DCDC: Isolated DC-DC Converters (48V -> 24V / 12V / 5V)
  // ---------------------------------------------------------------------------
  const dcdc = new THREE.Group();
  [25, 85].forEach((cy) => {
    dcdc.add(makeEngBox({ x: [-225, -135], y: [cy - 22, cy + 22], z: [612, 648] }, mats.heatsink));
    for (let fx = -218; fx <= -142; fx += 12) {
      dcdc.add(makeEngBox({ x: [fx - 2, fx + 2], y: [cy - 20, cy + 20], z: [648, 656] }, mats.stainlessSteel));
    }
  });
  registerComponent(dcdc, 'ELC-DCDC', { explodeVec_mm: [-150, 35, 55] });
  groups['ELC-DCDC'] = dcdc;

  // ---------------------------------------------------------------------------
  // 7. CAM-V1: Base Orbbec Gemini 335Le Camera (Upper Brow Z=1035..1095)
  // ---------------------------------------------------------------------------
  const camV1 = new THREE.Group();
  camV1.add(makeEngBox({ x: [215, 255], y: [-68, 68], z: [1038, 1052] }, mats.darkSteel));
  camV1.add(makeEngBox({ x: [235, 285], y: [-62, 62], z: [1052, 1081] }, mats.cameraBody));
  camV1.add(makeEngBox({ x: [283, 286], y: [-58, 58], z: [1055, 1078] }, mats.stainlessSteel));
  [-42, 0, 42].forEach((ly, idx) => {
    const r = idx === 1 ? 0.006 : 0.0085;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.006, 18), mats.cameraLens);
    lens.rotation.z = Math.PI / 2;
    lens.position.copy(engToVec3(286, ly, 1066.5));
    camV1.add(lens);
  });
  const baseCamAnchor = new THREE.Group();
  baseCamAnchor.position.copy(engToVec3(287, 0, 1066.5));
  camV1.add(baseCamAnchor);
  elecRefs.baseCamOptical = baseCamAnchor;
  registerComponent(camV1, 'CAM-V1', { explodeVec_mm: [90, 0, 140] });
  groups['CAM-V1'] = camV1;

  // ---------------------------------------------------------------------------
  // 8. SEN-TOP: Top E-Stop, 4G External Antenna & Occupancy Sensor Pod
  // ---------------------------------------------------------------------------
  const senTop = new THREE.Group();
  senTop.add(makeEngBox({ x: [-210, -150], y: [-35, 35], z: [1095, 1105] }, mats.batteryAccent));
  senTop.add(makeEngCylZ(-180, 0, 1105, 1120, 20, 16, mats.estopRed, 24));
  senTop.add(makeEngCylZ(-180, 75, 1095, 1118, 14, 16, mats.cameraBody, 16));
  senTop.add(makeEngCylZ(-180, -75, 1095, 1118, 14, 16, mats.cameraBody, 16));
  senTop.add(makeEngCylZ(-115, 0, 1095, 1118, 22, 24, mats.darkSteel, 20));
  registerComponent(senTop, 'SEN-TOP', { explodeVec_mm: [-70, 0, 130] });
  groups['SEN-TOP'] = senTop;

  // ---------------------------------------------------------------------------
  // 9. PWR-BAT, PWR-BAT-BRK, PWR-BAT-CON: 48 V, 30 Ah Battery Subsystem
  // ---------------------------------------------------------------------------
  const bat = new THREE.Group();
  bat.add(makeEngBox({ x: [-268, -107], y: [-152, 152], z: [96, 260] }, mats.batteryCase));
  bat.add(makeEngBox({ x: [-270, -105], y: [-155, 155], z: [248, 264] }, mats.batteryAccent));
  bat.add(makeEngBox({ x: [-278, -268], y: [-55, 55], z: [155, 185] }, mats.stainlessSteel));
  // Case stiffening ribs on sides
  [-230, -187, -145].forEach((rx) => {
    bat.add(makeEngBox({ x: [rx - 3, rx + 3], y: [-154, 154], z: [110, 244] }, mats.darkSteel));
  });
  const batLbl = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.085),
    new THREE.MeshStandardMaterial({
      map: makeLabelTexture(['48 V · 30 Ah BATTERY', '~1.44-1.54 kWh · ~12 kg', 'CONFIRMED SPEC'], '#451a03', '#fef3c7', '#f59e0b'),
      roughness: 0.4,
    })
  );
  batLbl.position.copy(engToVec3(-187.5, 153.5, 175));
  batLbl.rotation.y = Math.PI;
  bat.add(batLbl);
  registerComponent(bat, 'PWR-BAT', { explodeVec_mm: [-150, 0, -20] });
  groups['PWR-BAT'] = bat;

  const batBrk = new THREE.Group();
  [-155, 155].forEach((cy) => {
    batBrk.add(makeEngBox({ x: [-272, -102], y: [cy - 6, cy + 6], z: [85, 110] }, mats.stainlessSteel));
  });
  batBrk.add(makeEngBox({ x: [-272, -102], y: [-155, 155], z: [85, 95] }, mats.darkSteel));
  registerComponent(batBrk, 'PWR-BAT-BRK', { explodeVec_mm: [-130, 0, -45] });
  groups['PWR-BAT-BRK'] = batBrk;

  const batCon = new THREE.Group();
  batCon.add(makeEngBox({ x: [-138, -108], y: [-35, 35], z: [245, 268] }, mats.estopRed));
  batCon.add(makeEngCylZ(-123, -18, 264, 278, 7, 7, mats.copperBus, 14));
  batCon.add(makeEngCylZ(-123, 18, 264, 278, 7, 7, mats.batteryCase, 14));
  registerComponent(batCon, 'PWR-BAT-CON', { explodeVec_mm: [-125, 0, 10] });
  groups['PWR-BAT-CON'] = batCon;

  return { groups, elecRefs };
}
