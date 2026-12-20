import { engBox, engCylZ, engBoltRing, createPartGroup, finalizePartGroup } from './coords.js';

export function buildChassis(mats) {
  const parts = [];

  // STR-01: Main chassis + belly plate (X -315..315, Y -210..210, Z 75..499)
  const str01 = createPartGroup('STR-01', [0, 0, -140]);
  str01.add(engBox({ x: [-315, 95], y: [-210, 210], z: [75, 85] }, mats.aluFrame, 'belly_rear'));
  str01.add(engBox({ x: [215, 315], y: [-210, 210], z: [75, 85] }, mats.aluFrame, 'belly_front'));
  str01.add(engBox({ x: [95, 215], y: [58, 210], z: [75, 85] }, mats.aluFrame, 'belly_mid_left'));
  str01.add(engBox({ x: [95, 215], y: [-210, -58], z: [75, 85] }, mats.aluFrame, 'belly_mid_right'));

  // Perimeter base extrusions + mid-height stiffener rails + top deck frame
  for (const [z0, z1, tag] of [
    [85, 112, 'bot'],
    [484, 499, 'top'],
  ]) {
    str01.add(engBox({ x: [-315, 315], y: [196, 210], z: [z0, z1] }, mats.aluDark, `rail_${tag}_l`));
    str01.add(engBox({ x: [-315, 315], y: [-210, -196], z: [z0, z1] }, mats.aluDark, `rail_${tag}_r`));
    str01.add(engBox({ x: [-315, -298], y: [-196, 196], z: [z0, z1] }, mats.aluDark, `rail_${tag}_rear`));
    str01.add(engBox({ x: [298, 315], y: [-196, 196], z: [z0, z1] }, mats.aluDark, `rail_${tag}_front`));
  }

  // Corner & intermediate vertical structural posts with corner gusset brackets
  for (const [sx, sy, tag] of [
    [-312, -206, 'rr'],
    [-312, 190, 'rl'],
    [296, -206, 'fr'],
    [296, 190, 'fl'],
    [-60, -206, 'mr'],
    [-60, 190, 'ml'],
  ]) {
    str01.add(engBox({ x: [sx, sx + 16], y: [sy, sy + 16], z: [112, 484] }, mats.aluFrame, `post_${tag}`));
    // Top & bottom L-gusset flanges
    str01.add(engBox({ x: [sx - 4, sx + 20], y: [sy - 2, sy + 18], z: [112, 126] }, mats.steel, `gusset_bot_${tag}`));
    str01.add(engBox({ x: [sx - 4, sx + 20], y: [sy - 2, sy + 18], z: [470, 484] }, mats.steel, `gusset_top_${tag}`));
  }

  // Rear shelf plate behind spine + crossmembers
  str01.add(engBox({ x: [-298, -180], y: [-196, 196], z: [488, 499] }, mats.aluFrame, 'mid_deck_rear'));
  str01.add(engBox({ x: [-180, 40], y: [-24, 24], z: [488, 499] }, mats.aluDark, 'mid_spine_cap'));
  parts.push(finalizePartGroup(str01, mats.cadEdge));

  // STR-SPINE: 44 mm sealed wall at Y -22..22, X -215..155, Z 234..495 + raised-lip drip pans
  const strSpine = createPartGroup('STR-SPINE', [0, 0, 90]);
  strSpine.add(engBox({ x: [-215, 155], y: [-22, 22], z: [234, 495] }, mats.spineWall, 'spine_wall'));
  strSpine.add(engBox({ x: [-215, 155], y: [-24, 24], z: [487, 495] }, mats.aluDark, 'spine_top_flange'));
  // Vertical bulkhead stiffener ribs
  for (const rx of [-180, -90, 0, 90]) {
    strSpine.add(engBox({ x: [rx - 4, rx + 4], y: [-24, 24], z: [236, 487] }, mats.aluFrame, `spine_rib_${rx}`));
  }
  // Drip pans on left (+Y) and right (-Y) with outer containment lip & drain plug
  strSpine.add(engBox({ x: [-215, 155], y: [22, 195], z: [228, 234] }, mats.aluDark, 'drip_pan_acid_left'));
  strSpine.add(engBox({ x: [-215, 155], y: [191, 195], z: [234, 242] }, mats.steel, 'drip_lip_left'));
  strSpine.add(engCylZ(-195, 175, 224, 234, 6, 6, mats.brass, 12, 'drip_drain_left'));
  strSpine.add(engBox({ x: [-215, 155], y: [-195, -22], z: [228, 234] }, mats.aluDark, 'drip_pan_hocl_right'));
  strSpine.add(engBox({ x: [-215, 155], y: [-195, -191], z: [234, 242] }, mats.steel, 'drip_lip_right'));
  strSpine.add(engCylZ(-195, -175, 224, 234, 6, 6, mats.brass, 12, 'drip_drain_right'));
  parts.push(finalizePartGroup(strSpine, mats.cadEdge));

  // STR-02: Arm mast, cross braces, crown deck with central slot, brow arches, camera crossbar
  const str02 = createPartGroup('STR-02', [-140, 0, 120]);
  str02.add(engBox({ x: [-15, 30], y: [46, 78], z: [234, 920] }, mats.steel, 'mast_col_l'));
  str02.add(engBox({ x: [-15, 30], y: [-78, -46], z: [234, 920] }, mats.steel, 'mast_col_r'));
  // Mast base mounting foot flanges with fasteners
  str02.add(engBox({ x: [-24, 38], y: [-92, 92], z: [234, 244] }, mats.aluDark, 'mast_base_foot'));
  str02.add(engBoltRing([8, 62, 244], 'z', 14, 4, 3, 5, mats.fastener, 'mast_bolt_l'));
  str02.add(engBoltRing([8, -62, 244], 'z', 14, 4, 3, 5, mats.fastener, 'mast_bolt_r'));

  for (const cz of [380, 560, 740, 890]) {
    str02.add(engBox({ x: [-15, 30], y: [-46, 46], z: [cz - 10, cz + 10] }, mats.aluDark, `mast_brace_${cz}`));
    str02.add(engBox({ x: [-12, 27], y: [-46, 46], z: [cz - 18, cz - 10] }, mats.aluFrame, `mast_gusset_${cz}`));
  }

  // Crown deck at Z 905..932 with central slot
  str02.add(engBox({ x: [-20, 15], y: [-190, 190], z: [905, 932] }, mats.aluFrame, 'crown_rear'));
  str02.add(engBox({ x: [15, 205], y: [160, 190], z: [905, 932] }, mats.aluFrame, 'crown_rail_l'));
  str02.add(engBox({ x: [15, 205], y: [-190, -160], z: [905, 932] }, mats.aluFrame, 'crown_rail_r'));

  // Brow arches at Y +/-168 (16 mm thick, X -18..225, Z 932..1098)
  for (const [y0, y1, side] of [
    [160, 176, 'l'],
    [-176, -160, 'r'],
  ]) {
    str02.add(engBox({ x: [-18, 6], y: [y0, y1], z: [932, 1098] }, mats.aluFrame, `brow_rear_${side}`));
    str02.add(engBox({ x: [6, 225], y: [y0, y1], z: [1074, 1098] }, mats.aluFrame, `brow_top_${side}`));
    str02.add(engBox({ x: [201, 225], y: [y0, y1], z: [932, 1074] }, mats.aluFrame, `brow_front_${side}`));
    str02.add(engBox({ x: [6, 28], y: [y0, y1], z: [1052, 1074] }, mats.steel, `brow_gusset_r_${side}`));
    str02.add(engBox({ x: [182, 201], y: [y0, y1], z: [1052, 1074] }, mats.steel, `brow_gusset_f_${side}`));
  }

  // Camera crossbar at X 195..295, Z 1084..1098
  str02.add(engBox({ x: [195, 295], y: [-160, 160], z: [1084, 1098] }, mats.aluDark, 'cam_crossbar'));
  parts.push(finalizePartGroup(str02, mats.cadEdge));

  return parts;
}
