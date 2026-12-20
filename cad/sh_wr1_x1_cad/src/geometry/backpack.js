import { engBox, engCylZ, engBoltRing, createPartGroup, finalizePartGroup } from './coords.js';

export function buildBackpack(mats) {
  const parts = [];

  // BKP-REC-TANK: Lower rear dirty-water recovery tank right above rear wiper (X -350..-256, Y -160..160, Z 74..216)
  const recTank = createPartGroup('BKP-REC-TANK', [-210, 0, -40]);
  recTank.add(engBox({ x: [-350, -256], y: [-160, 160], z: [74, 216] }, mats.tankRecoveryShell, 'rec_tank_shell'));
  recTank.add(engBox({ x: [-344, -262], y: [-154, 154], z: [80, 168] }, mats.liqDirty, 'rec_tank_liquid'));
  recTank.add(engBox({ x: [-354, -254], y: [-164, 164], z: [64, 74] }, mats.aluDark, 'rec_tank_tray'));
  recTank.add(engCylZ(-305, -120, 216, 228, 16, 16, mats.capBlack, 18, 'rec_drain_cap'));
  recTank.add(engCylZ(-305, 110, 216, 232, 14, 14, mats.aluDark, 18, 'rec_vac_port'));
  recTank.add(engBoltRing([-305, 110, 216], 'z', 22, 4, 2, 3, mats.fastener, 'rec_bolts'));
  parts.push(finalizePartGroup(recTank, mats.cadEdge));

  // TOOL-REAR-BAY: Rear Sanitized 4-Brush Storage & Auto-Pick Rack (X -354..-254, Y -172..172, Z 222..675)
  const bay = createPartGroup('TOOL-REAR-BAY', [-230, 0, 80]);
  bay.add(engBox({ x: [-354, -254], y: [-172, 172], z: [222, 236] }, mats.aluDark, 'bay_drip_floor'));
  bay.add(engBox({ x: [-266, -254], y: [-172, 172], z: [236, 675] }, mats.matteBlackShell, 'bay_front_wall'));
  bay.add(engBox({ x: [-354, -254], y: [160, 172], z: [236, 665] }, mats.matteBlackShell, 'bay_side_l'));
  bay.add(engBox({ x: [-354, -254], y: [-172, -160], z: [236, 665] }, mats.matteBlackShell, 'bay_side_r'));
  // Half-height protective back guard leaving top open for arm pickup
  bay.add(engBox({ x: [-354, -342], y: [-172, 172], z: [236, 515] }, mats.darkTrim, 'bay_rear_guard'));
  // Top tool divider comb at Z 615..635 for the 4 vertical tool slots
  bay.add(engBox({ x: [-344, -266], y: [-160, 160], z: [615, 632] }, mats.aluDark, 'bay_dock_rail'));
  for (const dy of [-120, -40, 40, 120]) {
    bay.add(engBox({ x: [-332, -280], y: [dy - 24, dy + 24], z: [632, 646] }, mats.cyanAccent, `bay_slot_ring_${dy}`));
  }
  // UV-C sanitization LED bar inside rear bay
  bay.add(engBox({ x: [-274, -266], y: [-135, 135], z: [555, 575] }, mats.uvGlow, 'bay_uvc_bar'));
  parts.push(finalizePartGroup(bay, mats.cadEdge));

  return parts;
}
