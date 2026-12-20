import { engBox, engCylZ, engBoltRing, createPartGroup, finalizePartGroup } from './coords.js';

export function buildElectronics(mats) {
  const parts = [];

  // ELC-BATTERY: Low-mounted 48V LFP Battery Pack sitting directly above the fixed dust box deck (Z 174..220)
  const bat = createPartGroup('ELC-BATTERY', [0, 0, -100]);
  bat.add(engBox({ x: [-215, 175], y: [-132, 132], z: [174, 210] }, mats.batteryLfp, 'bat_lfp_case'));
  bat.add(engBox({ x: [-215, 175], y: [-132, 132], z: [210, 220] }, mats.aluDark, 'bat_top_lid'));
  bat.add(engBoltRing([-20, 0, 220], 'z', 110, 8, 3, 3, mats.fastener, 'bat_bolts'));
  bat.add(engBox({ x: [145, 172], y: [-50, 50], z: [180, 206] }, mats.capBlack, 'bat_hv_plug'));
  parts.push(finalizePartGroup(bat, mats.cadEdge));

  // ELC-PDU: Power distribution & main contactor (Z 530..606)
  const pdu = createPartGroup('ELC-PDU', [0, 190, 110]);
  pdu.add(engBox({ x: [-85, 30], y: [28, 168], z: [530, 542] }, mats.aluDark, 'pdu_plate'));
  pdu.add(engBox({ x: [-80, 24], y: [34, 162], z: [542, 550] }, mats.pcbGreen, 'pdu_pcb'));
  pdu.add(engBox({ x: [-65, -15], y: [60, 130], z: [550, 598] }, mats.capBlack, 'pdu_contactor'));
  pdu.add(engBox({ x: [-8, 18], y: [46, 148], z: [550, 568] }, mats.copper, 'pdu_busbar'));
  parts.push(finalizePartGroup(pdu, mats.cadEdge));

  // ELC-MDRV: Dual Finned Motor Driver Pack (Z 530..595)
  const mdrv = createPartGroup('ELC-MDRV', [120, 190, 110]);
  mdrv.add(engBox({ x: [45, 165], y: [28, 168], z: [530, 570] }, mats.aluDark, 'mdrv_housing'));
  for (let fx = 52; fx <= 158; fx += 10) {
    mdrv.add(engBox({ x: [fx, fx + 4], y: [32, 164], z: [570, 590] }, mats.aluFrame, `mdrv_fin_${fx}`));
  }
  parts.push(finalizePartGroup(mdrv, mats.cadEdge));

  // ELC-COMPUTE: Main AI Compute & Vision Unit (X -150..70, Y -20..160, Z 620..730)
  const comp = createPartGroup('ELC-COMPUTE', [80, 160, 180]);
  comp.add(engBox({ x: [-150, 70], y: [-20, 160], z: [620, 636] }, mats.aluDark, 'comp_tray'));
  for (const [sx, sy] of [[-140, -10], [60, -10], [-140, 150], [60, 150]]) {
    comp.add(engCylZ(sx, sy, 636, 648, 4, 4, mats.brass, 6, `comp_standoff_${sx}_${sy}`));
  }
  comp.add(engBox({ x: [-144, 64], y: [-14, 154], z: [648, 658] }, mats.pcbGreen, 'comp_carrier_pcb'));
  comp.add(engBox({ x: [-110, 30], y: [10, 130], z: [658, 676] }, mats.pcbBlue, 'comp_orin_module'));
  comp.add(engBox({ x: [-110, 30], y: [10, 130], z: [676, 712] }, mats.aluDark, 'comp_heatsink'));
  comp.add(engCylZ(-40, 70, 712, 728, 36, 36, mats.capBlack, 24, 'comp_fan'));
  parts.push(finalizePartGroup(comp, mats.cadEdge));

  // ELC-CTRL: Real-Time Safety & Motion Controller (X 45..170, Y -165..-30, Z 520..590)
  const ctrl = createPartGroup('ELC-CTRL', [140, -160, 110]);
  ctrl.add(engBox({ x: [45, 170], y: [-165, -30], z: [520, 532] }, mats.aluDark, 'ctrl_tray'));
  ctrl.add(engBox({ x: [50, 164], y: [-158, -36], z: [532, 542] }, mats.pcbBlue, 'ctrl_mcu_pcb'));
  ctrl.add(engBox({ x: [90, 125], y: [-112, -78], z: [542, 550] }, mats.capBlack, 'ctrl_stm32_ic'));
  ctrl.add(engBox({ x: [56, 78], y: [-148, -46], z: [542, 562] }, mats.pcbGreen, 'ctrl_can_headers'));
  ctrl.add(engBox({ x: [132, 160], y: [-148, -106], z: [542, 570] }, mats.steel, 'ctrl_5g_shield'));
  parts.push(finalizePartGroup(ctrl, mats.cadEdge));

  return parts;
}
