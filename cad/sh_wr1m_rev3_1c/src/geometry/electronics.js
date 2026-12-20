import { engBox, engCylX, engCylZ, engBoltRing, createPartGroup, finalizePartGroup } from './coords.js';

export function buildElectronics(mats) {
  const parts = [];

  // PWR-BAT: 48V 30Ah LFP battery pack at X -278..-97, Y +/-155, Z 96..264
  const bat = createPartGroup('PWR-BAT', [-140, 0, -40]);
  bat.add(engBox({ x: [-278, -97], y: [-155, 155], z: [96, 246] }, mats.batteryLfp, 'bat_case'));
  bat.add(engBox({ x: [-278, -97], y: [-155, 155], z: [246, 264] }, mats.aluDark, 'bat_top_lid'));
  bat.add(engBoltRing([-187, 0, 264], 'z', 110, 6, 3, 3, mats.fastener, 'bat_lid_bolts'));
  // Rear handle bar & top HV terminals
  bat.add(engBox({ x: [-278, -270], y: [-60, 60], z: [215, 238] }, mats.steel, 'bat_pull_handle'));
  bat.add(engCylZ(-125, -90, 256, 268, 10, 10, mats.eStopRed, 14, 'bat_pos_post'));
  bat.add(engCylZ(-125, 90, 256, 268, 10, 10, mats.capBlack, 14, 'bat_neg_post'));
  parts.push(finalizePartGroup(bat, mats.cadEdge));

  // PWR-BAT-BRK: slide-out tray Z 85..110
  const brk = createPartGroup('PWR-BAT-BRK', [-150, 0, -70]);
  brk.add(engBox({ x: [-282, -94], y: [-160, 160], z: [85, 96] }, mats.steel, 'bat_tray_base'));
  brk.add(engBox({ x: [-282, -94], y: [155, 160], z: [96, 110] }, mats.aluDark, 'bat_tray_rail_l'));
  brk.add(engBox({ x: [-282, -94], y: [-160, -155], z: [96, 110] }, mats.aluDark, 'bat_tray_rail_r'));
  brk.add(engBox({ x: [-282, -276], y: [-155, 155], z: [96, 118] }, mats.steel, 'bat_tray_rear_stop'));
  parts.push(finalizePartGroup(brk, mats.cadEdge));

  // PWR-BAT-CON: high-current + BMS connector
  const con = createPartGroup('PWR-BAT-CON', [-80, 0, -20]);
  con.add(engBox({ x: [-97, -66], y: [-27, 27], z: [200, 228] }, mats.capBlack, 'bms_con_body'));
  con.add(engBox({ x: [-66, -61], y: [-20, 20], z: [204, 224] }, mats.eStopRed, 'bms_con_plug'));
  con.add(engCylX(-66, -59, -10, 214, 3.5, 3.5, mats.copper, 10, 'bms_pin_pos'));
  con.add(engCylX(-66, -59, 10, 214, 3.5, 3.5, mats.copper, 10, 'bms_pin_neg'));
  parts.push(finalizePartGroup(con, mats.cadEdge));

  // PWR-FUSE: main fuse holder at X -100..-60, Y 36..66, Z 240..271
  const fuse = createPartGroup('PWR-FUSE', [-60, 80, 20]);
  fuse.add(engBox({ x: [-100, -60], y: [36, 66], z: [240, 258] }, mats.capBlack, 'fuse_base'));
  fuse.add(engBox({ x: [-96, -64], y: [40, 62], z: [258, 271] }, mats.hdpeTank, 'fuse_cover'));
  fuse.add(engCylZ(-90, 51, 256, 266, 4.5, 4.5, mats.copper, 6, 'fuse_stud_in'));
  fuse.add(engCylZ(-70, 51, 256, 266, 4.5, 4.5, mats.copper, 6, 'fuse_stud_out'));
  parts.push(finalizePartGroup(fuse, mats.cadEdge));

  // ELC-MDRV: two finned motor driver modules at X -92..-28, Y +/-(4..56), Z 96..132
  const mdrv = createPartGroup('ELC-MDRV', [-40, 0, -80]);
  for (const [y0, y1, side] of [
    [4, 56, 'l'],
    [-56, -4, 'r'],
  ]) {
    mdrv.add(engBox({ x: [-92, -28], y: [y0, y1], z: [96, 122] }, mats.aluDark, `mdrv_body_${side}`));
    for (let fx = -88; fx <= -34; fx += 8) {
      mdrv.add(engBox({ x: [fx, fx + 3.5], y: [y0, y1], z: [122, 132] }, mats.aluFrame, `mdrv_fin_${side}_${fx}`));
    }
    mdrv.add(engBox({ x: [-92, -84], y: [y0 + 6, y1 - 6], z: [100, 114] }, mats.pcbGreen, `mdrv_term_${side}`));
  }
  parts.push(finalizePartGroup(mdrv, mats.cadEdge));

  // ELC-PWR: power distribution + main contactor at X -245..-115, Z 595..658
  const pwr = createPartGroup('ELC-PWR', [-140, 0, 50]);
  pwr.add(engBox({ x: [-245, -115], y: [-105, 105], z: [595, 610] }, mats.aluDark, 'pdu_mounting_plate'));
  pwr.add(engBox({ x: [-240, -120], y: [-98, 98], z: [610, 620] }, mats.pcbGreen, 'pdu_pcb'));
  pwr.add(engBox({ x: [-225, -155], y: [-45, 45], z: [620, 658] }, mats.capBlack, 'main_contactor'));
  pwr.add(engBox({ x: [-148, -122], y: [-85, 85], z: [620, 636] }, mats.copper, 'bus_bar_pos'));
  for (let ty = -75; ty <= 75; ty += 30) {
    pwr.add(engCylZ(-135, ty, 636, 646, 5, 5, mats.fastener, 6, `pdu_lug_${ty}`));
  }
  parts.push(finalizePartGroup(pwr, mats.cadEdge));

  // ELC-DCDC: DC-DC converters (48V to 24/12/5V)
  const dcdc = createPartGroup('ELC-DCDC', [-90, 0, 50]);
  for (const [y0, y1, tag] of [
    [-75, -10, '24v'],
    [10, 75, '12v_5v'],
  ]) {
    dcdc.add(engBox({ x: [-110, -35], y: [y0, y1], z: [595, 626] }, mats.aluDark, `dcdc_${tag}_body`));
    for (let fx = -106; fx <= -40; fx += 9) {
      dcdc.add(engBox({ x: [fx, fx + 4], y: [y0 + 2, y1 - 2], z: [626, 638] }, mats.aluFrame, `dcdc_${tag}_fin_${fx}`));
    }
    dcdc.add(engBox({ x: [-110, -100], y: [y0 + 8, y1 - 8], z: [602, 618] }, mats.pcbGreen, `dcdc_${tag}_term`));
  }
  parts.push(finalizePartGroup(dcdc, mats.cadEdge));

  // ELC-B2-ENC: IP65 electronics enclosure at X -228..-18, Y +/-138, Z 665..836
  const enc = createPartGroup('ELC-B2-ENC', [-140, 0, 120]);
  enc.add(engBox({ x: [-228, -18], y: [-138, 138], z: [665, 675] }, mats.enclosureIp65, 'enc_bot'));
  enc.add(engBox({ x: [-228, -218], y: [-138, 138], z: [675, 826] }, mats.enclosureIp65, 'enc_rear'));
  enc.add(engBox({ x: [-28, -18], y: [-138, 138], z: [675, 826] }, mats.enclosureIp65, 'enc_front'));
  enc.add(engBox({ x: [-218, -28], y: [128, 138], z: [675, 826] }, mats.enclosureIp65, 'enc_left'));
  enc.add(engBox({ x: [-218, -28], y: [-138, -128], z: [675, 826] }, mats.enclosureIp65, 'enc_right'));
  enc.add(engBox({ x: [-228, -18], y: [-138, 138], z: [826, 836] }, mats.hdpeTank, 'enc_top_cover'));
  // Cable glands along rear wall
  for (const gy of [-80, -30, 30, 80]) {
    enc.add(engCylX(-234, -228, gy, 700, 7, 7, mats.capBlack, 12, `enc_gland_${gy}`));
  }
  parts.push(finalizePartGroup(enc, mats.cadEdge));

  // ELC-ORIN: NVIDIA Jetson Orin Nano inside ELC-B2-ENC
  const orin = createPartGroup('ELC-ORIN', [-120, 90, 150]);
  for (const [sx, sy] of [[-165, 30], [-75, 30], [-165, 100], [-75, 100]]) {
    orin.add(engCylZ(sx, sy, 675, 688, 3, 3, mats.brass, 6, `orin_standoff_${sx}_${sy}`));
  }
  orin.add(engBox({ x: [-170, -70], y: [25, 105], z: [688, 696] }, mats.pcbGreen, 'orin_carrier'));
  orin.add(engBox({ x: [-158, -82], y: [36, 94], z: [696, 708] }, mats.pcbBlue, 'orin_som'));
  orin.add(engBox({ x: [-156, -84], y: [38, 92], z: [708, 728] }, mats.aluDark, 'orin_heatsink'));
  orin.add(engCylZ(-120, 65, 728, 735, 22, 22, mats.capBlack, 20, 'orin_fan'));
  orin.add(engBox({ x: [-86, -70], y: [40, 88], z: [696, 712] }, mats.steel, 'orin_io_ports'));
  parts.push(finalizePartGroup(orin, mats.cadEdge));

  // ELC-STM32: STM32 controller inside ELC-B2-ENC
  const stm = createPartGroup('ELC-STM32', [-120, -90, 150]);
  for (const [sx, sy] of [[-160, -95], [-80, -95], [-160, -35], [-80, -35]]) {
    stm.add(engCylZ(sx, sy, 675, 688, 3, 3, mats.brass, 6, `stm_standoff_${sx}_${sy}`));
  }
  stm.add(engBox({ x: [-165, -75], y: [-100, -30], z: [688, 696] }, mats.pcbBlue, 'stm32_pcb'));
  stm.add(engBox({ x: [-132, -108], y: [-77, -53], z: [696, 702] }, mats.capBlack, 'stm32_mcu'));
  stm.add(engBox({ x: [-162, -150], y: [-92, -38], z: [696, 708] }, mats.pcbGreen, 'stm32_can_headers'));
  stm.add(engBox({ x: [-90, -78], y: [-92, -38], z: [696, 708] }, mats.pcbGreen, 'stm32_pwm_headers'));
  parts.push(finalizePartGroup(stm, mats.cadEdge));

  // ELC-4G: 4G modem inside ELC-B2-ENC
  const modem = createPartGroup('ELC-4G', [-170, 0, 170]);
  modem.add(engBox({ x: [-210, -145], y: [-28, 28], z: [765, 787] }, mats.aluDark, 'modem_4g_box'));
  modem.add(engBox({ x: [-202, -155], y: [-20, 20], z: [787, 790] }, mats.steel, 'modem_rf_shield'));
  modem.add(engCylZ(-195, 16, 787, 812, 3.5, 3.5, mats.brass, 12, 'modem_sma_main'));
  modem.add(engCylZ(-195, -16, 787, 808, 3.5, 3.5, mats.brass, 12, 'modem_sma_div'));
  parts.push(finalizePartGroup(modem, mats.cadEdge));

  return parts;
}
