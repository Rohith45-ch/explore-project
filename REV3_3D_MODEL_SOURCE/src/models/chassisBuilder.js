import * as THREE from 'three';
import { MM, engToVec3, makeEngBox, makeEngCylZ, makeLabelTexture, registerComponent } from './helpers.js';

export function buildChassisSubsystems(mats) {
  const groups = {};

  // ---------------------------------------------------------------------------
  // 1. STR-01: Main Structural Chassis & Belly Plate
  // ---------------------------------------------------------------------------
  const str01 = new THREE.Group();
  // Belly skid plate (avoiding scrubber cutout at X=35..230, Y=-170..+170)
  str01.add(makeEngBox({ x: [-310, 35], y: [-195, 195], z: [75, 86] }, mats.chassisAlum));
  str01.add(makeEngBox({ x: [228, 310], y: [-195, 195], z: [75, 86] }, mats.chassisAlum));
  // Left & Right side frame rails bridging past scrubber
  str01.add(makeEngBox({ x: [35, 228], y: [170, 205], z: [75, 138] }, mats.chassisAlum));
  str01.add(makeEngBox({ x: [35, 228], y: [-205, -170], z: [75, 138] }, mats.chassisAlum));
  // Perimeter bumper subframe rails
  str01.add(makeEngBox({ x: [295, 315], y: [-205, 205], z: [75, 125] }, mats.darkSteel));
  str01.add(makeEngBox({ x: [-315, -295], y: [-205, 205], z: [75, 125] }, mats.darkSteel));
  // Mid-deck tray floor at Z=228..236 (above wastewater drawer & battery)
  str01.add(makeEngBox({ x: [-265, 165], y: [-200, 200], z: [226, 234] }, mats.chassisAlum));
  // Corner structural uprights (4 corners rising to middle deck Z=495)
  const cornerCoords = [
    [-290, 195],
    [-290, -195],
    [290, 195],
    [290, -195],
  ];
  cornerCoords.forEach(([cx, cy]) => {
    str01.add(
      makeEngBox(
        { x: [cx - 12, cx + 12], y: [cy - 12, cy + 12], z: [86, 495] },
        mats.darkSteel
      )
    );
  });
  registerComponent(str01, 'STR-01', { explodeVec_mm: [0, 0, -40] });
  groups['STR-01'] = str01;

  // ---------------------------------------------------------------------------
  // 2. STR-02: Arm Support Frame & Structural Mast (to Z=960 mm shoulder)
  // ---------------------------------------------------------------------------
  const str02 = new THREE.Group();
  // Twin vertical aluminum box columns behind stowed arm & clear of Board 2 attic
  [-62, 62].forEach((cy) => {
    str02.add(
      makeEngBox(
        { x: [-15, 30], y: [cy - 16, cy + 16], z: [234, 920] },
        mats.mastAnodized
      )
    );
  });
  // Cross braces along mast
  [380, 560, 740, 890].forEach((cz) => {
    str02.add(
      makeEngBox({ x: [-12, 28], y: [-78, 78], z: [cz - 10, cz + 10] }, mats.darkSteel)
    );
  });
  // Cantilevered upper structural crown deck supporting 960 mm shoulder mount (X=85..200) & brow (X=215..295)
  str02.add(makeEngBox({ x: [-20, 205], y: [-85, 85], z: [905, 932] }, mats.mastAnodized));
  // Gusset plates under shoulder cantilever
  [-60, 60].forEach((cy) => {
    str02.add(makeEngBox({ x: [28, 135], y: [cy - 6, cy + 6], z: [855, 905] }, mats.darkSteel));
  });
  // Upper perception brow arch supporting Base Orbbec 335Le at Z=1035..1095
  [-74, 74].forEach((cy) => {
    str02.add(makeEngBox({ x: [-18, 225], y: [cy - 8, cy + 8], z: [932, 1050] }, mats.mastAnodized));
  });
  str02.add(makeEngBox({ x: [195, 295], y: [-82, 82], z: [1028, 1042] }, mats.darkSteel));
  registerComponent(str02, 'STR-02', { explodeVec_mm: [0, 0, 40] });
  groups['STR-02'] = str02;

  // ---------------------------------------------------------------------------
  // 3. STR-SPINE: 44 mm Central Sealed Spine & Sloped Battery Drip Shield
  // ---------------------------------------------------------------------------
  const spine = new THREE.Group();
  // 44 mm sealed vertical wall (Y=-22..+22) separating Left (T1/T3) & Right (T2/T4)
  spine.add(makeEngBox({ x: [-215, 155], y: [-22, 22], z: [234, 495] }, mats.stainlessSteel));
  // Left & Right tank bay drip containment pans (kept separate by spine!)
  spine.add(makeEngBox({ x: [-215, 155], y: [22, 195], z: [232, 238] }, mats.darkSteel));
  spine.add(makeEngBox({ x: [-215, 155], y: [-195, -22], z: [232, 238] }, mats.darkSteel));
  // Sloped/overhanging battery drip shield at Z=270 mm over rear battery bay
  const shield = makeEngBox({ x: [-280, -98], y: [-175, 175], z: [267, 273] }, mats.stainlessSteel);
  shield.rotation.z = -0.04; // slight rearward slope shedding spills away from terminals
  spine.add(shield);
  // Safety warning stencil on spine
  const spineTex = makeLabelTexture(
    ['44 mm SEALED SPINE', 'ACID (L) != HOCL (R)', 'STRICT FLUID BARRIER'],
    '#450a0a',
    '#fecaca',
    '#f97316'
  );
  const spineLabelMat = new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.4 });
  const spinePlate = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.09), spineLabelMat);
  spinePlate.position.copy(engToVec3(-30, 0, 497));
  spinePlate.rotation.x = -Math.PI / 2;
  spine.add(spinePlate);

  registerComponent(spine, 'STR-SPINE', { explodeVec_mm: [0, 0, 20] });
  groups['STR-SPINE'] = spine;

  // ---------------------------------------------------------------------------
  // 4. STR-03: Outer Industrial Chassis Shell, Gull-Wing Windows & Bumper
  // ---------------------------------------------------------------------------
  const str03 = new THREE.Group();
  // Perimeter industrial rubber bumper around base (Z=52..95, clearing front scrubber access)
  str03.add(makeEngBox({ x: [-320, -304], y: [-215, 215], z: [52, 95] }, mats.epdmRubber));
  str03.add(makeEngBox({ x: [304, 320], y: [-215, 215], z: [55, 95] }, mats.epdmRubber));
  str03.add(makeEngBox({ x: [-310, 310], y: [204, 215], z: [55, 95] }, mats.epdmRubber));
  str03.add(makeEngBox({ x: [-310, 310], y: [-215, -204], z: [55, 95] }, mats.epdmRubber));

  // Left (+Y) & Right (-Y) outer side panels with clear polycarbonate inspection windows
  [210, -210].forEach((cy) => {
    // Lower sill & upper rail
    str03.add(makeEngBox({ x: [-310, 310], y: [cy - 4, cy + 4], z: [95, 225] }, mats.shellPanel));
    str03.add(makeEngBox({ x: [-310, 310], y: [cy - 4, cy + 4], z: [490, 560] }, mats.shellPanel));
    // Rear & front vertical cheek pillars
    str03.add(makeEngBox({ x: [-312, -230], y: [cy - 4, cy + 4], z: [225, 860] }, mats.shellPanel));
    str03.add(makeEngBox({ x: [185, 312], y: [cy - 4, cy + 4], z: [225, 635] }, mats.shellPanel));
    // Clear polycarbonate gull-wing tank inspection window (Z=225..490, X=-230..+185)
    str03.add(makeEngBox({ x: [-228, 183], y: [cy - 2, cy + 2], z: [227, 488] }, mats.polycarbWindow));
    // Upper-middle polycarbonate electronics inspection window (Z=560..860)
    str03.add(makeEngBox({ x: [-228, 40], y: [cy - 2, cy + 2], z: [562, 858] }, mats.polycarbWindow));
  });

  // Rear battery hatch & upper Board 2 service hatch (X=-315..-306)
  str03.add(makeEngBox({ x: [-316, -308], y: [-195, 195], z: [95, 275] }, mats.shellPanel));
  str03.add(makeEngBox({ x: [-316, -308], y: [-195, 195], z: [275, 660] }, mats.shellAccent));
  str03.add(makeEngBox({ x: [-316, -308], y: [-175, 175], z: [660, 865] }, mats.polycarbWindow));

  // Front lower panel & wastewater drawer bezel (X=306..316, Z=95..488)
  str03.add(makeEngBox({ x: [306, 314], y: [-195, 195], z: [235, 485] }, mats.shellPanel));
  // Front upper crown shroud around head camera (Z=1025..1120)
  str03.add(makeEngBox({ x: [-240, 220], y: [-145, 145], z: [1098, 1118] }, mats.shellPanel));
  str03.add(makeEngBox({ x: [-240, -120], y: [-145, 145], z: [865, 1100] }, mats.shellAccent));

  // Industrial branding / Rev 3.0 nameplate on side
  const brandTex = makeLabelTexture(
    ['HYBRID ROBOT REV 3.0', '640 x 430 x 1120 mm', 'INTEGRATED V1+V2'],
    '#0f172a',
    '#f8fafc',
    '#14b8a6'
  );
  const brandMat = new THREE.MeshStandardMaterial({ map: brandTex, roughness: 0.35 });
  const plateL = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.11), brandMat);
  plateL.position.copy(engToVec3(-60, 214.8, 525));
  plateL.rotation.y = Math.PI;
  str03.add(plateL);
  const plateR = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.11), brandMat);
  plateR.position.copy(engToVec3(-60, -214.8, 525));
  str03.add(plateR);

  registerComponent(str03, 'STR-03', { isShell: true, explodeVec_mm: [0, 0, 80] });
  groups['STR-03'] = str03;

  return groups;
}
