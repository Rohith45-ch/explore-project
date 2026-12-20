import * as THREE from 'three';
import {
  engToVec3,
  makeEngBox,
  makeEngCylZ,
  makeEngExtrudeXY,
  makeEngPerimeterRing,
  makeRoundedPlanShape,
  makeSocketBolt,
  makeLabelTexture,
  registerComponent,
} from './helpers.js';

export function buildChassisSubsystems(mats) {
  const groups = {};

  // ---------------------------------------------------------------------------
  // 1. STR-01: Compact Zero-Gap Chassis Frame (600 x 406 mm, Z=80..680 mm)
  // ---------------------------------------------------------------------------
  const str01 = new THREE.Group();
  // Lower belly plates snugly framing circular Ø230 scrubber (X=22..252, Y=-118..118) & front vacuum shoe
  str01.add(makeEngBox({ x: [-270, 22], y: [-166, 166], z: [80, 88] }, mats.chassisAlum));
  str01.add(makeEngBox({ x: [252, 282], y: [110, 166], z: [80, 88] }, mats.chassisAlum));
  str01.add(makeEngBox({ x: [252, 282], y: [-166, -110], z: [80, 88] }, mats.chassisAlum));
  str01.add(makeEngBox({ x: [22, 252], y: [120, 168], z: [80, 134] }, mats.chassisAlum));
  str01.add(makeEngBox({ x: [22, 252], y: [-168, -120], z: [80, 134] }, mats.chassisAlum));

  // Mid structural decks enclosing VAC-BOX (Z=164..172) & Battery bay (Z=228..236) cleanly edge-to-edge
  str01.add(makeEngBox({ x: [-265, 255], y: [-176, 176], z: [164, 172] }, mats.darkSteel));
  str01.add(makeEngBox({ x: [-268, 255], y: [-184, 184], z: [228, 236] }, mats.chassisAlum));

  // Internal tank-bay transverse bulkhead ribs (eliminates empty voids around molded tanks)
  str01.add(makeEngBox({ x: [-30, -24], y: [-182, 182], z: [236, 492] }, mats.darkSteel));
  str01.add(makeEngBox({ x: [-266, 224], y: [-182, 182], z: [494, 502] }, mats.chassisAlum));

  // Four structural corner columns + upper chassis ring below Z=648 top lid
  const cornerCoords = [
    [-246, 156, 648],
    [-246, -156, 648],
    [242, 156, 648],
    [242, -156, 480], // stops cleanly beneath POD-2 rinse tank
  ];
  cornerCoords.forEach(([cx, cy, topZ]) => {
    str01.add(makeEngBox({ x: [cx - 10, cx + 10], y: [cy - 10, cy + 10], z: [172, topZ] }, mats.darkSteel));
    str01.add(makeEngCylZ(cx, cy, 172, 182, 14, 14, mats.stainlessSteel, 14));
    str01.add(makeEngCylZ(cx, cy, topZ - 10, topZ, 14, 14, mats.stainlessSteel, 14));
    str01.add(makeSocketBolt(cx, cy, topZ + 2, 3.0, 3.5, 'Z', mats.fastenerBolt));
  });
  str01.add(makeEngBox({ x: [-252, 248], y: [146, 166], z: [642, 656] }, mats.chassisAlum));
  str01.add(makeEngBox({ x: [-252, 92], y: [-166, -146], z: [642, 656] }, mats.chassisAlum));
  str01.add(makeEngBox({ x: [-252, -236], y: [-146, 146], z: [642, 656] }, mats.chassisAlum));
  str01.add(makeEngBox({ x: [232, 248], y: [-4, 146], z: [642, 656] }, mats.chassisAlum));

  registerComponent(str01, 'STR-01', { explodeVec_mm: [0, 0, -55] });
  groups['STR-01'] = str01;

  // ---------------------------------------------------------------------------
  // 2. STR-02: Central Load-Bearing Bridge & Top Pedestal Support (to Z=736 lid)
  // ---------------------------------------------------------------------------
  const str02 = new THREE.Group();
  [-58, 58].forEach((cy) => {
    str02.add(makeEngBox({ x: [-24, 16], y: [cy - 14, cy + 14], z: [236, 656] }, mats.mastAnodized));
    str02.add(makeEngBox({ x: [-28, 22], y: [cy - 18, cy + 18], z: [236, 248] }, mats.stainlessSteel));
  });
  [370, 515, 625].forEach((cz) => {
    str02.add(makeEngBox({ x: [-20, 14], y: [-72, 72], z: [cz - 8, cz + 8] }, mats.darkSteel));
  });
  // Load-bearing roof deck bridge supporting top arm pedestal at X=62, Z=736 (clear of POD bay X>96, Y<-10)
  str02.add(makeEngBox({ x: [-25, 118], y: [-12, 138], z: [648, 676] }, mats.mastAnodized));
  str02.add(makeEngBox({ x: [-25, 92], y: [-138, -12], z: [648, 676] }, mats.mastAnodized));
  str02.add(makeEngCylZ(62, 0, 676, 736, 48, 52, mats.darkSteel, 28));
  [[15, -36], [15, 36], [75, -36], [75, 36]].forEach(([bx, by]) => {
    str02.add(makeSocketBolt(bx, by, 678, 3.0, 3.5, 'Z', mats.fastenerBolt));
  });
  registerComponent(str02, 'STR-02', { explodeVec_mm: [0, 0, 55] });
  groups['STR-02'] = str02;

  // ---------------------------------------------------------------------------
  // 3. STR-SPINE: 40 mm Central Sealed Spine & Battery Drip Shield
  // ---------------------------------------------------------------------------
  const spine = new THREE.Group();
  spine.add(makeEngBox({ x: [-24, 214], y: [-20, 20], z: [236, 494] }, mats.stainlessSteel));
  spine.add(makeEngBox({ x: [-26, 216], y: [-22, 22], z: [488, 495] }, mats.darkSteel));
  spine.add(makeEngBox({ x: [-24, 214], y: [20, 182], z: [234, 240] }, mats.darkSteel));
  spine.add(makeEngBox({ x: [-24, 214], y: [-182, -20], z: [234, 240] }, mats.darkSteel));
  const shield = makeEngBox({ x: [-255, -75], y: [-160, 160], z: [242, 248] }, mats.stainlessSteel);
  shield.rotation.z = -0.03;
  spine.add(shield);

  const spineTex = makeLabelTexture(
    ['40 mm SEALED SPINE', 'ACID (+Y) != HOCL (-Y)', 'STRICT FLUID BARRIER'],
    '#450a0a',
    '#fecaca',
    '#f97316'
  );
  const spinePlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 0.07),
    new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.4 })
  );
  spinePlate.position.copy(engToVec3(95, 0, 496));
  spinePlate.rotation.x = -Math.PI / 2;
  spine.add(spinePlate);
  registerComponent(spine, 'STR-SPINE', { explodeVec_mm: [0, 0, 25] });
  groups['STR-SPINE'] = spine;

  // ---------------------------------------------------------------------------
  // 4. STR-BASE: Rounded 600 x 406 mm Lower Skirt & Thick Black EPDM Rubber Perimeter Bumper
  // ---------------------------------------------------------------------------
  const strBase = new THREE.Group();
  // Continuous thick molded black EPDM rubber bumper (600 x 406 mm exact outer bounds, r=86 mm, Z=22..68 mm)
  strBase.add(makeEngPerimeterRing(-295, 266, -198, 198, 86, 18, 22, 68, mats.epdmRubber, 5));
  const frontRubL = makeRoundedPlanShape(245, 296, 110, 199, 44);
  strBase.add(makeEngExtrudeXY(frontRubL, 22, 68, mats.epdmRubber, 4, 4));
  const frontRubR = makeRoundedPlanShape(245, 296, -199, -110, 44);
  strBase.add(makeEngExtrudeXY(frontRubR, 22, 68, mats.epdmRubber, 4, 4));
  strBase.add(makeEngBox({ x: [274, 298], y: [-112, 112], z: [60, 70] }, mats.epdmRubber));

  // Smooth rounded pearl-white lower base skirt (Z=66..148 mm)
  const skirtL = makeRoundedPlanShape(-294, 294, 110, 197, 82);
  strBase.add(makeEngExtrudeXY(skirtL, 66, 148, mats.shellPanel, 6, 4));
  const skirtR = makeRoundedPlanShape(-294, 294, -197, -110, 82);
  strBase.add(makeEngExtrudeXY(skirtR, 66, 148, mats.shellPanel, 6, 4));
  const skirtRear = makeRoundedPlanShape(-294, 232, -194, 194, 82);
  strBase.add(makeEngExtrudeXY(skirtRear, 66, 148, mats.shellPanel, 6, 4));
  strBase.add(makeEngBox({ x: [228, 296], y: [-112, 112], z: [72, 148] }, mats.shellPanel));

  // Recessed shadow trough (Z=148..170 mm)
  const troughPlan = makeRoundedPlanShape(-286, 286, -190, 190, 78);
  strBase.add(makeEngExtrudeXY(troughPlan, 148, 170, mats.shellAccent, 3, 3));

  registerComponent(strBase, 'STR-BASE', { isShell: true, explodeVec_mm: [0, 0, -145] });
  groups['STR-BASE'] = strBase;

  // ---------------------------------------------------------------------------
  // 5. STR-03: Seamless Rounded Cleanibot-C5 Upper Shell, Glossy Black Visor, Blue LED,
  //    Beveled Black Rounded Top Lid & Stainless Rear Holding Bar (Compact Z=170..736 mm)
  // ---------------------------------------------------------------------------
  const str03 = new THREE.Group();

  // Seamless full-wrap rounded & subtly tapered shell: base Z=170..276 -> mid Z=274..562 -> upper Z=560..646
  const lowerApron = makeRoundedPlanShape(-290, 290, -193, 193, 82);
  str03.add(makeEngExtrudeXY(lowerApron, 170, 276, mats.shellPanel, 10, 5));

  const rearBody = makeRoundedPlanShape(-288, 102, -191, 191, 80);
  str03.add(makeEngExtrudeXY(rearBody, 274, 562, mats.shellPanel, 10, 5));

  // Smooth rounded left & right front quarters cleanly framing center DSP-TANKS/CAM-V1 bay (Y=-108..+108)
  const frontLeftCol = makeRoundedPlanShape(86, 288, 108, 191, 72);
  str03.add(makeEngExtrudeXY(frontLeftCol, 274, 562, mats.shellPanel, 10, 5));

  const frontRightCol = makeRoundedPlanShape(86, 288, -191, -108, 72);
  str03.add(makeEngExtrudeXY(frontRightCol, 274, 476, mats.shellPanel, 10, 5));
  str03.add(makeEngBox({ x: [86, 268], y: [-196, -184], z: [476, 562] }, mats.shellPanel));
  const frontRightPillar = makeRoundedPlanShape(258, 288, -191, -108, 30);
  str03.add(makeEngExtrudeXY(frontRightPillar, 476, 562, mats.shellPanel, 8, 4));

  // Upper wrap apron above camera pocket (leaving right-front POD bay Z=476..644 recessed open)
  const upperWrapL = makeRoundedPlanShape(-285, 285, -110, 189, 78);
  str03.add(makeEngExtrudeXY(upperWrapL, 560, 646, mats.shellPanel, 10, 5));
  const upperWrapR = makeRoundedPlanShape(-285, 102, -189, -106, 78);
  str03.add(makeEngExtrudeXY(upperWrapR, 560, 646, mats.shellPanel, 10, 5));
  const upperCornerR = makeRoundedPlanShape(262, 285, -189, -106, 24);
  str03.add(makeEngExtrudeXY(upperCornerR, 560, 646, mats.shellPanel, 8, 4));

  // Center recessed fascia plate behind DSP-TANKS & CAM-V1 (Y=-112..112, Z=274..562)
  str03.add(makeEngBox({ x: [250, 276], y: [-112, 112], z: [274, 562] }, mats.shellPanel));

  // Tapered shoulder collar transitioning cleanly to glossy black visor (Z=640..656)
  const shoulderCollar = makeRoundedPlanShape(-284, 284, -187, 187, 76);
  str03.add(makeEngExtrudeXY(shoulderCollar, 640, 656, mats.shellPanel, 6, 4));

  // Glossy black front visor fascia (split L/R around center Y=-32..+32 recessed LiDAR bay) + rear white wrap (Z=652..694)
  const visorL = makeRoundedPlanShape(110, 286, 32, 187, 56);
  str03.add(makeEngExtrudeXY(visorL, 652, 694, mats.glossVisor, 6, 4));
  const visorR = makeRoundedPlanShape(110, 286, -187, -32, 56);
  str03.add(makeEngExtrudeXY(visorR, 652, 694, mats.glossVisor, 6, 4));
  str03.add(makeEngBox({ x: [110, 258], y: [-38, 38], z: [652, 694] }, mats.glossVisor));
  const rearUpper = makeRoundedPlanShape(-284, 122, -187, 187, 76);
  str03.add(makeEngExtrudeXY(rearUpper, 652, 694, mats.shellPanel, 6, 4));

  // Signature Blue LED perimeter strip around upper front visor
  const ledStrip = makeRoundedPlanShape(125, 290, -190, 190, 76);
  const statusBar = makeEngExtrudeXY(ledStrip, 685, 692, mats.visorBlueLed, 2, 2);
  statusBar.name = 'STATUS_LED_BAR';
  str03.add(statusBar);
  str03.userData.statusBarMat = statusBar.material;

  // Domed/beveled black rounded top cover (Z=692..736, tapered slightly + open pocket over POD-1..4)
  const topMain = makeRoundedPlanShape(-281, 281, -12, 184, 74);
  str03.add(makeEngExtrudeXY(topMain, 692, 736, mats.shellAccent, 12, 8));
  const topRearRight = makeRoundedPlanShape(-281, 98, -184, 0, 74);
  str03.add(makeEngExtrudeXY(topRearRight, 692, 736, mats.shellAccent, 12, 8));
  const topFrontRightTrim = makeRoundedPlanShape(260, 283, -182, -8, 24);
  str03.add(makeEngExtrudeXY(topFrontRightTrim, 692, 736, mats.shellAccent, 8, 5));
  // Machined bezel collar around the 4 brush water box bay
  str03.add(makeEngBox({ x: [96, 272], y: [-188, -178], z: [692, 728] }, mats.darkSteel));
  str03.add(makeEngBox({ x: [96, 108], y: [-188, -12], z: [692, 728] }, mats.darkSteel));

  // Brushed stainless rear operator holding / grab bar (rounded cylinders, inside -300 mm envelope)
  const holdBar = makeEngCylZ(0, 0, -125, 125, 8, 8, mats.stainlessSteel, 16);
  holdBar.rotation.x = Math.PI / 2;
  holdBar.position.copy(engToVec3(-290, 0, 666));
  str03.add(holdBar);
  [-118, 118].forEach((hy) => {
    str03.add(makeEngCylZ(-282, hy, 658, 674, 8, 8, mats.darkSteel, 14));
  });

  // Clean recessed side vents & vertical panel seams
  [-1, 1].forEach((sgn) => {
    for (let rz = 205; rz <= 315; rz += 24) {
      str03.add(makeEngBox({ x: [-248, -206], y: [sgn * 197, sgn * 201.5], z: [rz, rz + 10] }, mats.shellAccent));
    }
    str03.add(makeEngBox({ x: [-170, -104], y: [sgn * 194, sgn * 201.8], z: [520, 552] }, mats.shellAccent));
    str03.add(makeEngBox({ x: [98, 102], y: [sgn * 196, sgn * 201.5], z: [180, 638] }, mats.darkSteel));
  });

  registerComponent(str03, 'STR-03', { isShell: true, explodeVec_mm: [0, 260, 210] });
  groups['STR-03'] = str03;

  return groups;
}
