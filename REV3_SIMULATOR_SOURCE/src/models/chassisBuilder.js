import * as THREE from 'three';
import {
  MM,
  engToVec3,
  makeEngBox,
  makeEngCylY,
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
  // Load-bearing roof deck bridge supporting top arm pedestal moved slightly back to X=18, Z=736 (clear deck ahead of POD bay!)
  str02.add(makeEngBox({ x: [-34, 88], y: [-12, 138], z: [648, 676] }, mats.mastAnodized));
  str02.add(makeEngBox({ x: [-34, 88], y: [-138, -12], z: [648, 676] }, mats.mastAnodized));
  str02.add(makeEngCylZ(18, 0, 676, 736, 48, 52, mats.darkSteel, 28));
  [[-12, -36], [-12, 36], [48, -36], [48, 36]].forEach(([bx, by]) => {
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
  // 5. STR-03: Clean Seamless Rounded Outer Shell (Identical Plain Left & Right Sides
  //    with Simple Recessed Carry Handles, Glossy Front Visor, Blue LED, Full Rounded Top
  //    Cover with Rounded Arm-Pocket Opening & Sloped Recessed Chest Camera Alcove)
  // ---------------------------------------------------------------------------
  const str03 = new THREE.Group();

  // Continuous seamless rounded lower apron below display (Z=170..286)
  const lowerApron = makeRoundedPlanShape(-290, 290, -193, 193, 56);
  str03.add(makeEngExtrudeXY(lowerApron, 170, 286, mats.shellPanel, 10, 5));

  // ONE continuous seamless U-shaped rounded mid-body (Z=284..560) — completely plain & identical on Left & Right!
  const midBodyShape = new THREE.Shape();
  const mx0 = -288 * MM;
  const mx1 = 288 * MM;
  const my0 = -191 * MM;
  const my1 = 191 * MM;
  const mr = 54 * MM;
  const notchX = 258 * MM;
  const notchY = 96 * MM;
  midBodyShape.moveTo(mx0 + mr, my0);
  midBodyShape.lineTo(mx1 - mr, my0);
  midBodyShape.quadraticCurveTo(mx1, my0, mx1, my0 + mr);
  midBodyShape.lineTo(mx1, -notchY);
  midBodyShape.lineTo(notchX, -notchY);
  midBodyShape.lineTo(notchX, notchY);
  midBodyShape.lineTo(mx1, notchY);
  midBodyShape.lineTo(mx1, my1 - mr);
  midBodyShape.quadraticCurveTo(mx1, my1, mx1 - mr, my1);
  midBodyShape.lineTo(mx0 + mr, my1);
  midBodyShape.quadraticCurveTo(mx0, my1, mx0, my1 - mr);
  midBodyShape.lineTo(mx0, my0 + mr);
  midBodyShape.quadraticCurveTo(mx0, my0, mx0 + mr, my0);
  str03.add(makeEngExtrudeXY(midBodyShape, 284, 560, mats.shellPanel, 10, 5));

  // Continuous upper shell crown (Z=556..646) wrapping cleanly around the internal top POD bay opening
  const upperBandShape = new THREE.Shape();
  // Indent L/R mid-pocket recess around X=-72..+72 (Y=±180) so 120kg stainless steel carry handles sit flush inside ±203 mm!
  const umx0 = -285 * MM;
  const umx1 = 285 * MM;
  const umy0 = -189 * MM;
  const umy1 = 189 * MM;
  const umr = 54 * MM;
  const gX0 = -72 * MM;
  const gX1 = 72 * MM;
  const gInY = 176 * MM;
  upperBandShape.moveTo(umx0 + umr, umy0);
  upperBandShape.lineTo(gX0, umy0);
  upperBandShape.lineTo(gX0, -gInY);
  upperBandShape.lineTo(gX1, -gInY);
  upperBandShape.lineTo(gX1, umy0);
  upperBandShape.lineTo(umx1 - umr, umy0);
  upperBandShape.quadraticCurveTo(umx1, umy0, umx1, umy0 + umr);
  upperBandShape.lineTo(umx1, umy1 - umr);
  upperBandShape.quadraticCurveTo(umx1, umy1, umx1 - umr, umy1);
  upperBandShape.lineTo(gX1, umy1);
  upperBandShape.lineTo(gX1, gInY);
  upperBandShape.lineTo(gX0, gInY);
  upperBandShape.lineTo(gX0, umy1);
  upperBandShape.lineTo(umx0 + umr, umy1);
  upperBandShape.quadraticCurveTo(umx0, umy1, umx0, umy1 - umr);
  upperBandShape.lineTo(umx0, umy0 + umr);
  upperBandShape.quadraticCurveTo(umx0, umy0, umx0 + umr, umy0);

  const hxInner = new THREE.Path();
  const ux0 = 96 * MM;
  const ux1 = 266 * MM;
  const uy0 = -172 * MM;
  const uy1 = -14 * MM;
  const ur = 28 * MM;
  hxInner.moveTo(ux0 + ur, uy0);
  hxInner.quadraticCurveTo(ux0, uy0, ux0, uy0 + ur);
  hxInner.lineTo(ux0, uy1 - ur);
  hxInner.quadraticCurveTo(ux0, uy1, ux0 + ur, uy1);
  hxInner.lineTo(ux1 - ur, uy1);
  hxInner.quadraticCurveTo(ux1, uy1, ux1, uy1 - ur);
  hxInner.lineTo(ux1, uy0 + ur);
  hxInner.quadraticCurveTo(ux1, uy0, ux1 - ur, uy0);
  hxInner.lineTo(ux0 + ur, uy0);
  upperBandShape.holes.push(hxInner);
  str03.add(makeEngExtrudeXY(upperBandShape, 556, 600, mats.shellPanel, 10, 5));

  const upperCrownShape = makeRoundedPlanShape(-285, 285, -189, 189, 54);
  upperCrownShape.holes.push(hxInner);
  str03.add(makeEngExtrudeXY(upperCrownShape, 598, 646, mats.shellPanel, 10, 5));

  // Smooth flush front recessed pocket backplate behind DSP-TANKS & 35-deg sloped CAM-V1 (Y=-98..98, Z=284..560)
  str03.add(makeEngBox({ x: [232, 272], y: [-98, 98], z: [284, 560] }, mats.shellPanel));

  // Identical heavy-duty Brushed Stainless Steel 120 kg Carry Handles flush inside ±203 mm on BOTH Left & Right!
  [-1, 1].forEach((sgn) => {
    str03.add(makeEngBox({ x: [-72, 72], y: [sgn * 176, sgn * 188], z: [558, 598] }, mats.shellAccent));
    [-54, 54].forEach((hx) => {
      str03.add(makeEngCylY(hx, sgn * 178, sgn * 198, 578, 9.5, mats.darkSteel, 16));
      str03.add(makeSocketBolt(hx, sgn * 199, 578, 3.0, 2.8, 'Y', mats.fastenerBolt));
    });
    const steelGrip = makeEngCylZ(0, 0, -54, 54, 6.5, 6.5, mats.stainlessSteel, 18);
    steelGrip.rotation.z = Math.PI / 2;
    steelGrip.position.copy(engToVec3(0, sgn * 195.5, 578));
    str03.add(steelGrip);
  });

  // Tapered upper collar transitioning cleanly into glossy black front visor (Z=640..656)
  const shoulderCollar = makeRoundedPlanShape(-284, 284, -187, 187, 52);
  str03.add(makeEngExtrudeXY(shoulderCollar, 640, 656, mats.shellPanel, 6, 4));

  // Glossy black front visor fascia (split L/R around center recessed LiDAR pocket) + rear white wrap (Z=652..694)
  const visorL = makeRoundedPlanShape(110, 286, 32, 187, 50);
  str03.add(makeEngExtrudeXY(visorL, 652, 694, mats.glossVisor, 6, 4));
  const visorR = makeRoundedPlanShape(110, 286, -187, -32, 50);
  str03.add(makeEngExtrudeXY(visorR, 652, 694, mats.glossVisor, 6, 4));
  str03.add(makeEngBox({ x: [110, 258], y: [-38, 38], z: [652, 694] }, mats.glossVisor));
  const rearUpper = makeRoundedPlanShape(-284, 122, -187, 187, 52);
  str03.add(makeEngExtrudeXY(rearUpper, 652, 694, mats.shellPanel, 6, 4));

  // Signature Blue LED perimeter strip around upper front visor
  const ledStrip = makeRoundedPlanShape(125, 290, -190, 190, 52);
  const statusBar = makeEngExtrudeXY(ledStrip, 685, 692, mats.visorBlueLed, 2, 2);
  statusBar.name = 'STATUS_LED_BAR';
  str03.add(statusBar);
  str03.userData.statusBarMat = statusBar.material;

  // FULL Rounded Black Top Plate with cleanly Rounded Inner Box Cutout where arm dips inside (Z=692..736)
  const topFullShape = makeRoundedPlanShape(-282, 282, -185, 185, 50);
  const holePath = new THREE.Path();
  const hx0 = 98 * MM;
  const hx1 = 266 * MM;
  const hy0 = -172 * MM;
  const hy1 = -14 * MM;
  const hr = 28 * MM;
  // Clockwise winding for clean inner hole cutout
  holePath.moveTo(hx0 + hr, hy0);
  holePath.quadraticCurveTo(hx0, hy0, hx0, hy0 + hr);
  holePath.lineTo(hx0, hy1 - hr);
  holePath.quadraticCurveTo(hx0, hy1, hx0 + hr, hy1);
  holePath.lineTo(hx1 - hr, hy1);
  holePath.quadraticCurveTo(hx1, hy1, hx1, hy1 - hr);
  holePath.lineTo(hx1, hy0 + hr);
  holePath.quadraticCurveTo(hx1, hy0, hx1 - hr, hy0);
  holePath.lineTo(hx0 + hr, hy0);
  topFullShape.holes.push(holePath);
  str03.add(makeEngExtrudeXY(topFullShape, 692, 736, mats.shellAccent, 10, 6));

  // Smooth rounded collar rim lining inside the arm brush-bay well (Z=644..728)
  const wellWallShape = makeRoundedPlanShape(90, 272, -178, -6, 32);
  wellWallShape.holes.push(holePath);
  str03.add(makeEngExtrudeXY(wellWallShape, 644, 728, mats.darkSteel, 2, 2));

  registerComponent(str03, 'STR-03', { isShell: true, explodeVec_mm: [0, 260, 210] });
  groups['STR-03'] = str03;

  return groups;
}
