import { engBox, engChamferPlateZ, createPartGroup, finalizePartGroup } from './coords.js';

export function buildShell(mats) {
  const str03 = createPartGroup('STR-03', [0, 0, 180]);

  // Side panels Y +/-206..214 (X -312..312, Z 95..1100) with recessed service hatch trim
  str03.add(engBox({ x: [-312, 312], y: [206, 214], z: [95, 1100] }, mats.shellBody, 'shell_side_l'));
  str03.add(engBox({ x: [-312, 312], y: [-214, -206], z: [95, 1100] }, mats.shellBody, 'shell_side_r'));

  // Recessed side access panel frames & ventilation louvers (kept strictly within Y +/-214.5)
  for (const [y0, y1, side] of [
    [214, 214.6, 'l'],
    [-214.6, -214, 'r'],
  ]) {
    str03.add(engBox({ x: [-280, -40], y: [y0, y1], z: [120, 460] }, mats.shellTrim, `service_door_frame_${side}`));
    str03.add(engBox({ x: [-265, -245], y: [y0, y1], z: [280, 320] }, mats.shellDark, `service_latch_${side}`));
    for (let lz = 680; lz <= 780; lz += 22) {
      str03.add(engBox({ x: [-240, -140], y: [y0, y1], z: [lz, lz + 8] }, mats.shellDark, `louver_${side}_${lz}`));
    }
  }

  // Rear panel X -318..-310 with rear battery service seam
  str03.add(engBox({ x: [-318, -310], y: [-214, 214], z: [95, 1100] }, mats.shellBody, 'shell_rear'));
  str03.add(engBox({ x: [-318.6, -318], y: [-175, 175], z: [105, 290] }, mats.shellTrim, 'rear_bat_hatch_trim'));

  // Top panel X -320..320, Z 1100..1118 (split cleanly around SEN-TOP recess X -210..-91, Y -75..75)
  str03.add(engChamferPlateZ(-320, -210, -215, 215, 1100, 1118, 12, mats.shellBody, 'shell_top_rear'));
  str03.add(engChamferPlateZ(-91, 320, -215, 215, 1100, 1118, 12, mats.shellBody, 'shell_top_front'));
  str03.add(engBox({ x: [-210, -91], y: [75, 215], z: [1100, 1118] }, mats.shellBody, 'shell_top_mid_l'));
  str03.add(engBox({ x: [-210, -91], y: [-215, -75], z: [1100, 1118] }, mats.shellBody, 'shell_top_mid_r'));

  // Front lower panel X 310..318, Z 95..612
  str03.add(engBox({ x: [310, 318], y: [-214, 214], z: [95, 612] }, mats.shellBody, 'shell_front_lower'));

  // Front frame pillars beside open arm bay (open niche Y +/-165, Z 612..1030, NO door/shutter)
  str03.add(engBox({ x: [310, 318], y: [165, 214], z: [612, 1030] }, mats.shellDark, 'bay_pillar_l'));
  str03.add(engBox({ x: [310, 318], y: [-214, -165], z: [612, 1030] }, mats.shellDark, 'bay_pillar_r'));
  // Bay sill trim at Z 610..618
  str03.add(engBox({ x: [306, 318], y: [-165, 165], z: [608, 616] }, mats.shellTrim, 'bay_sill_trim'));

  // Camera band X 310..318, Z 1030..1100 with dark CAM-01 window at Y +/-80, Z 1040..1088
  str03.add(engBox({ x: [310, 318], y: [80, 214], z: [1030, 1100] }, mats.shellDark, 'cam_band_l'));
  str03.add(engBox({ x: [310, 318], y: [-214, -80], z: [1030, 1100] }, mats.shellDark, 'cam_band_r'));
  str03.add(engBox({ x: [310, 318], y: [-80, 80], z: [1030, 1040] }, mats.shellDark, 'cam_band_bot'));
  str03.add(engBox({ x: [310, 318], y: [-80, 80], z: [1088, 1100] }, mats.shellDark, 'cam_band_top'));
  str03.add(engBox({ x: [312, 317], y: [-80, 80], z: [1040, 1088] }, mats.camWindow, 'cam_window'));

  // Chamfered all-round rubber bumper at Z 52..95 (defines exact 640 x 430 mm footprint X -320..320, Y -215..215)
  str03.add(engChamferPlateZ(-320, 320, -215, 215, 52, 95, 14, mats.rubberBumper, 'bumper_ring_outer'));
  // Carve center by replacing outer ring with 4 segments + corner gussets if needed — wait:
  // Using 4 perimeter segments keeps underside visible when cover is translucent!
  str03.remove(str03.getObjectByName('bumper_ring_outer'));
  str03.add(engBox({ x: [312, 320], y: [-215, 215], z: [52, 95] }, mats.rubberBumper, 'bumper_front'));
  str03.add(engBox({ x: [-320, -312], y: [-215, 215], z: [52, 95] }, mats.rubberBumper, 'bumper_rear'));
  str03.add(engBox({ x: [-312, 312], y: [208, 215], z: [52, 95] }, mats.rubberBumper, 'bumper_left'));
  str03.add(engBox({ x: [-312, 312], y: [-215, -208], z: [52, 95] }, mats.rubberBumper, 'bumper_right'));
  // Bumper rub-strip rib at Z 70..76
  str03.add(engBox({ x: [319, 320], y: [-210, 210], z: [70, 76] }, mats.shellTrim, 'bumper_rib_front'));
  str03.add(engBox({ x: [-320, -319], y: [-210, 210], z: [70, 76] }, mats.shellTrim, 'bumper_rib_rear'));

  // Brand stripes: green #2e8b3a and blue #1c5fae
  for (const [y0, y1, side] of [
    [214, 215, 'l'],
    [-215, -214, 'r'],
  ]) {
    str03.add(engBox({ x: [-302, 302], y: [y0, y1], z: [540, 575] }, mats.brandGreen, `stripe_green_${side}`));
    str03.add(engBox({ x: [-302, 302], y: [y0, y1], z: [500, 534] }, mats.brandBlue, `stripe_blue_${side}`));
  }
  str03.add(engBox({ x: [318, 319], y: [-202, 202], z: [540, 575] }, mats.brandGreen, 'stripe_green_front'));
  str03.add(engBox({ x: [318, 319], y: [-202, 202], z: [500, 534] }, mats.brandBlue, 'stripe_blue_front'));

  return [finalizePartGroup(str03, mats.cadEdge)];
}
