import * as THREE from 'three';
import { MM, engToVec3, makeEngBox, makeEngCylZ, registerComponent } from './helpers.js';

function buildSwervePod(id, cy_mm, explodeVec_mm, mats) {
  const root = new THREE.Group();
  root.position.copy(engToVec3(-35, cy_mm, 0));

  // Upper fixed steering motor housing & mounting flange (Z=108..165 mm)
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.014, 24), mats.stainlessSteel);
  flange.position.y = 0.158;
  const steerMtr = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.044, 24), mats.swerveHousing);
  steerMtr.position.y = 0.130;
  root.add(flange, steerMtr);

  // Rotating steering joint / swivel yoke (rotates about Three.js Y = Eng Z)
  const steerJoint = new THREE.Group();
  steerJoint.position.y = 0.052; // wheel axle height (Ø104 mm tire -> radius 52 mm sits at Z=0!)
  const yokeTop = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.016, 0.072), mats.darkSteel);
  yokeTop.position.y = 0.052;
  const forkL = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.064, 0.012), mats.darkSteel);
  forkL.position.set(0, 0.020, -0.032);
  const forkR = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.064, 0.012), mats.darkSteel);
  forkR.position.set(0, 0.020, 0.032);

  // Drive wheel (Ø104 mm tire, width 38 mm, rolling around Z_three axle)
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.038, 28), mats.wheelTire);
  tire.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.042, 20), mats.wheelRim);
  rim.rotation.x = Math.PI / 2;
  // Spokes / tread markers to make wheel rolling/steering angle clear
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.008, 0.044), mats.swerveHousing);
  steerJoint.add(yokeTop, forkL, forkR, tire, rim, spoke);
  root.add(steerJoint);

  // Thin Ø120 mm dynamic sweep boundary ring on floor (Z=2 mm)
  const sweepRing = new THREE.Mesh(
    new THREE.RingGeometry(0.058, 0.060, 36),
    new THREE.MeshBasicMaterial({ color: 0x3b82f6, side: THREE.DoubleSide })
  );
  sweepRing.rotation.x = -Math.PI / 2;
  sweepRing.position.y = 0.002;
  root.add(sweepRing);

  registerComponent(root, id, { explodeVec_mm });
  return { group: root, steerJoint, tireGroup: tire };
}

function buildPassiveCastor(id, cx_mm, cy_mm, explodeVec_mm, mats) {
  const root = new THREE.Group();
  root.position.copy(engToVec3(cx_mm, cy_mm, 0));

  // Top mounting plate (Z=66..75 mm)
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.009, 0.054), mats.stainlessSteel);
  plate.position.y = 0.0705;
  // Swivel bearing collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 16), mats.darkSteel);
  collar.position.y = 0.060;
  // Offset castor fork
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.036, 0.030), mats.darkSteel);
  fork.position.set(-0.008, 0.042, 0);
  // Castor wheel (Ø52 mm -> radius 26 mm at center y=26 mm, touches Z=0)
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.020, 20), mats.wheelTire);
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(-0.012, 0.026, 0);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.023, 14), mats.wheelRim);
  hub.rotation.x = Math.PI / 2;
  hub.position.set(-0.012, 0.026, 0);

  root.add(plate, collar, fork, wheel, hub);
  registerComponent(root, id, { explodeVec_mm });
  return root;
}

export function buildMobilitySubsystem(mats) {
  const groups = {};
  const swerveSteerJoints = [];

  const swL = buildSwervePod('MOB-SWL', 135, [0, 110, -80], mats);
  const swR = buildSwervePod('MOB-SWR', -135, [0, -110, -80], mats);
  groups['MOB-SWL'] = swL.group;
  groups['MOB-SWR'] = swR.group;
  swerveSteerJoints.push(swL.steerJoint, swR.steerJoint);

  groups['MOB-CST-FL'] = buildPassiveCastor('MOB-CST-FL', 275, 155, [70, 70, -100], mats);
  groups['MOB-CST-FR'] = buildPassiveCastor('MOB-CST-FR', 275, -155, [70, -70, -100], mats);
  groups['MOB-CST-RL'] = buildPassiveCastor('MOB-CST-RL', -275, 155, [-70, 70, -100], mats);
  groups['MOB-CST-RR'] = buildPassiveCastor('MOB-CST-RR', -275, -155, [-70, -70, -100], mats);

  return { groups, swerveSteerJoints };
}
