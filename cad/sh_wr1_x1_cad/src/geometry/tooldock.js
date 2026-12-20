import * as THREE from 'three';
import {
  eng,
  engBox,
  engCylX,
  engCylZ,
  engExtrudeXY,
  makeRoundedRectShape,
  createPartGroup,
  finalizePartGroup,
  MM_TO_M,
} from './coords.js';

export const REAR_TOOLS = [
  {
    id: 'TOOL-TOILET-BRUSH',
    key: 'toilet',
    name: 'Toilet Brush',
    slotY: -120,
    recommendedSpray: 'acid',
    frontPose: [0, 38, -68, 0, -28, 0],
    use: 'Domed & under-rim bristle brush for deep toilet bowl scrubbing',
  },
  {
    id: 'TOOL-SPONGE',
    key: 'sponge',
    name: 'Surface Sponge',
    slotY: -40,
    recommendedSpray: 'hocl',
    frontPose: [0, 44, -76, 0, -18, 0],
    use: 'Contoured dual-layer foam pad for sinks, faucets, and counters',
  },
  {
    id: 'TOOL-SQUEEGEE',
    key: 'squeegee',
    name: 'Mirror Squeegee',
    slotY: 40,
    recommendedSpray: 'neutral',
    frontPose: [0, 52, -62, 0, -4, 0],
    use: 'Wide Y-frame rubber wiper for streak-free mirrors and glass',
  },
  {
    id: 'TOOL-FLOOR-MOP',
    key: 'mop',
    name: 'Detail Floor Mop',
    slotY: 120,
    recommendedSpray: 'neutral',
    frontPose: [0, 26, -86, 0, -48, 0],
    use: 'Swivel trapezoidal microfiber mop for corners and wall edges',
  },
];

function buildCouplerHead(mats, prefix, stemLenMm = 210) {
  const g = createPartGroup(prefix, [0, 0, 0]);
  // Quick-lock magnetic ISO collar + ergonomic grip sleeve + tapered shaft
  g.add(engCylZ(0, 0, -26, 0, 15, 15, mats.aluDark, 20, `${prefix}_iso_collar`));
  g.add(engCylZ(0, 0, -31, -25, 17, 17, mats.cyanAccent, 20, `${prefix}_lock_ring`));
  g.add(engCylZ(0, 0, -76, -31, 11, 13, mats.rubber, 18, `${prefix}_grip_sleeve`));
  g.add(engCylZ(0, 0, -stemLenMm, -76, 7.5, 9, mats.steel, 16, `${prefix}_shaft`));
  return g;
}

export function buildToolDock(mats) {
  const parts = [];

  // 1. TOOL-TOILET-BRUSH: Realistic curved toilet brush with domed radial bristles + under-rim side brush
  const toilet = buildCouplerHead(mats, 'TOOL-TOILET-BRUSH', 215);
  toilet.userData.explodeVec = eng(-270, -140, 150);
  // Splash shield bell + central bristle core
  toilet.add(engCylZ(0, 0, -210, -196, 20, 9, mats.aluDark, 20, 'toilet_splash_bell'));
  toilet.add(engCylZ(0, 0, -312, -215, 11, 13, mats.capBlack, 18, 'toilet_core'));
  // 24 splayed radial bristle clusters forming a rounded toilet brush bulb
  for (let row = 0; row < 4; row += 1) {
    const rz = -230 - row * 24;
    const ringCount = 8;
    for (let i = 0; i < ringCount; i += 1) {
      const a = (i * Math.PI * 2) / ringCount + row * 0.35;
      const tuft = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2 * MM_TO_M, 4.4 * MM_TO_M, 30 * MM_TO_M, 7),
        row === 3 ? mats.bristleDark : mats.bristle
      );
      tuft.position.copy(eng(Math.cos(a) * 18, Math.sin(a) * 18, rz));
      const radial = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)).normalize();
      const axis = new THREE.Vector3(0, 1, 0).cross(radial).normalize();
      tuft.quaternion.setFromAxisAngle(axis, THREE.MathUtils.degToRad(row === 3 ? 115 : 85));
      toilet.add(tuft);
    }
  }
  // Curved side under-rim scrub tuft (characteristic real toilet brush detail!)
  toilet.add(engBox({ x: [8, 34], y: [-6, 6], z: [-238, -228] }, mats.aluDark, 'rim_arm'));
  toilet.add(engCylZ(32, 0, -254, -222, 12, 8, mats.bristle, 14, 'rim_brush_tuft'));

  toilet.userData.slotPosEng = [-306, -120, 646];
  toilet.position.copy(eng(...toilet.userData.slotPosEng));
  toilet.userData.basePos.copy(toilet.position);
  parts.push(finalizePartGroup(toilet, mats.cadEdge));

  // 2. TOOL-SPONGE: Ergonomic contoured dual-layer sponge scrubber (oval rounded pad + wavy scouring layer)
  const sponge = buildCouplerHead(mats, 'TOOL-SPONGE', 205);
  sponge.userData.explodeVec = eng(-290, -50, 200);
  // Swivel knuckle neck
  sponge.add(engCylX(-14, 14, 0, -214, 10, 10, mats.aluDark, 16, 'sponge_knuckle'));
  // Contoured capsule/oval backing plate + thick aqua foam + yellow scouring face
  const padShape = makeRoundedRectShape(-24, 24, -42, 42, 18);
  const padPlate = engExtrudeXY(padShape, -242, -230, mats.aluFrame, 'sponge_holder_plate', 2);
  sponge.add(padPlate);
  const foamBody = engExtrudeXY(padShape, -278, -242, mats.spongeFoam, 'sponge_soft_foam', 4);
  sponge.add(foamBody);
  const scourLayer = engExtrudeXY(padShape, -292, -278, mats.spongeScour, 'sponge_scour_face', 2);
  sponge.add(scourLayer);

  sponge.userData.slotPosEng = [-306, -40, 646];
  sponge.position.copy(eng(...sponge.userData.slotPosEng));
  sponge.userData.basePos.copy(sponge.position);
  parts.push(finalizePartGroup(sponge, mats.cadEdge));

  // 3. TOOL-SQUEEGEE: Realistic Y-frame professional window/mirror squeegee with wide tapered rubber blade
  const squeegee = buildCouplerHead(mats, 'TOOL-SQUEEGEE', 195);
  squeegee.userData.explodeVec = eng(-290, 50, 200);
  // Y-forked cast-aluminum support arms
  squeegee.add(engBox({ x: [-8, 8], y: [-14, 14], z: [-210, -192] }, mats.aluDark, 'sqg_y_hub'));
  const strutL = engBox({ x: [-5, 5], y: [-4, 4], z: [0, 52] }, mats.aluFrame, 'sqg_strut_l');
  strutL.position.copy(eng(0, 22, -225));
  strutL.rotation.x = THREE.MathUtils.degToRad(-42);
  squeegee.add(strutL);
  const strutR = engBox({ x: [-5, 5], y: [-4, 4], z: [0, 52] }, mats.aluFrame, 'sqg_strut_r');
  strutR.position.copy(eng(0, -22, -225));
  strutR.rotation.x = THREE.MathUtils.degToRad(42);
  squeegee.add(strutR);
  // Wide stainless channel + tapered dual rubber blade + steel end clips
  squeegee.add(engBox({ x: [-6, 6], y: [-72, 72], z: [-254, -242] }, mats.steel, 'sqg_channel'));
  squeegee.add(engBox({ x: [-3, 3], y: [-76, 76], z: [-284, -254] }, mats.rubber, 'sqg_silicone_blade'));
  squeegee.add(engBox({ x: [-7, 7], y: [68, 76], z: [-258, -240] }, mats.cyanAccent, 'sqg_clip_l'));
  squeegee.add(engBox({ x: [-7, 7], y: [-76, -68], z: [-258, -240] }, mats.cyanAccent, 'sqg_clip_r'));

  squeegee.userData.slotPosEng = [-306, 40, 646];
  squeegee.position.copy(eng(...squeegee.userData.slotPosEng));
  squeegee.userData.basePos.copy(squeegee.position);
  parts.push(finalizePartGroup(squeegee, mats.cadEdge));

  // 4. TOOL-FLOOR-MOP: Universal ball-joint swivel mop with trapezoidal plate & plush microfiber fringe loops
  const mop = buildCouplerHead(mats, 'TOOL-FLOOR-MOP', 200);
  mop.userData.explodeVec = eng(-270, 140, 150);
  // Universal ball-swivel joint
  const ball = new THREE.Mesh(new THREE.SphereGeometry(12 * MM_TO_M, 16, 16), mats.steel);
  ball.position.copy(eng(0, 0, -210));
  mop.add(ball);
  mop.add(engBox({ x: [-16, 16], y: [-24, 24], z: [-232, -218] }, mats.aluDark, 'mop_swivel_yoke'));
  // Trapezoidal rounded mop frame plate
  const trap = new THREE.Shape();
  trap.moveTo(-26 * MM_TO_M, -64 * MM_TO_M);
  trap.lineTo(20 * MM_TO_M, -50 * MM_TO_M);
  trap.lineTo(20 * MM_TO_M, 50 * MM_TO_M);
  trap.lineTo(-26 * MM_TO_M, 64 * MM_TO_M);
  trap.closePath();
  mop.add(engExtrudeXY(trap, -244, -232, mats.aluFrame, 'mop_trap_plate', 3));
  // Plush microfiber mop pad + central blue scrub rib + outer fringe loops
  mop.add(engExtrudeXY(trap, -264, -244, mats.mopCloth, 'mop_microfiber_pad', 4));
  mop.add(engBox({ x: [-10, 10], y: [-48, 48], z: [-267, -261] }, mats.mopStrip, 'mop_scrub_strip'));
  for (let fy = -54; fy <= 54; fy += 18) {
    mop.add(engCylX(-32, -24, fy, -256, 4.5, 4.5, mats.mopCloth, 10, `mop_fringe_b_${fy}`));
    mop.add(engCylX(18, 26, fy, -256, 4.5, 4.5, mats.mopCloth, 10, `mop_fringe_f_${fy}`));
  }

  mop.userData.slotPosEng = [-306, 120, 646];
  mop.position.copy(eng(...mop.userData.slotPosEng));
  mop.userData.basePos.copy(mop.position);
  parts.push(finalizePartGroup(mop, mats.cadEdge));

  return parts;
}
