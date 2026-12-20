import * as THREE from 'three';
import { engToVec3, registerComponent } from './helpers.js';

function buildSwervePod(id, cy_mm, explodeVec_mm, mats) {
  const root = new THREE.Group();
  root.position.copy(engToVec3(-35, cy_mm, 0));

  // Upper fixed steering motor housing & mounting flange (Z=108..165 mm)
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.014, 28), mats.stainlessSteel);
  flange.position.y = 0.158;
  const steerMtr = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.044, 28), mats.swerveHousing);
  steerMtr.position.y = 0.130;
  // Flange mounting bolts
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.018, 6), mats.fastenerBolt);
    bolt.position.set(Math.cos(a) * 0.048, 0.158, Math.sin(a) * 0.048);
    root.add(bolt);
  }
  root.add(flange, steerMtr);

  // Rotating steering joint / swivel yoke (rotates about Three.js Y = Eng Z)
  const steerJoint = new THREE.Group();
  steerJoint.position.y = 0.052;
  const yokeTop = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.016, 0.072), mats.darkSteel);
  yokeTop.position.y = 0.052;
  const forkL = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.064, 0.012), mats.darkSteel);
  forkL.position.set(0, 0.020, -0.032);
  const forkR = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.064, 0.012), mats.darkSteel);
  forkR.position.set(0, 0.020, 0.032);
  const axlePin = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.082, 14), mats.stainlessSteel);
  axlePin.rotation.x = Math.PI / 2;

  // Spinning wheel assembly (tire + rim + spokes + hub bolts)
  const wheelSpin = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.038, 32), mats.wheelTire);
  tire.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.042, 22), mats.wheelRim);
  rim.rotation.x = Math.PI / 2;
  const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.008, 0.044), mats.swerveHousing);
  const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.064, 0.044), mats.swerveHousing);
  wheelSpin.add(tire, rim, spoke1, spoke2);

  steerJoint.add(yokeTop, forkL, forkR, axlePin, wheelSpin);
  root.add(steerJoint);

  // Dual Balancing Suspension Springs + Active Wheel-Lock Brake Calipers (keep tyres planted & 0-movement during cleaning)
  [[-0.036, 0.125, -0.024], [0.036, 0.125, -0.024], [-0.036, 0.125, 0.024], [0.036, 0.125, 0.024]].forEach(([sx, sy, sz]) => {
    const springCol = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.044, 12), mats.chassisAlum);
    springCol.position.set(sx, sy, sz);
    root.add(springCol);
  });
  const brakeCaliper = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.026, 0.052), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35, metalness: 0.4 }));
  brakeCaliper.position.set(0, 0.036, 0);
  steerJoint.add(brakeCaliper);

  // Thin Ø120 mm dynamic sweep boundary ring on floor (Z=2 mm)
  const sweepRing = new THREE.Mesh(
    new THREE.RingGeometry(0.058, 0.060, 36),
    new THREE.MeshBasicMaterial({ color: 0x3b82f6, side: THREE.DoubleSide })
  );
  sweepRing.rotation.x = -Math.PI / 2;
  sweepRing.position.y = 0.002;
  root.add(sweepRing);

  registerComponent(root, id, { explodeVec_mm });
  return { group: root, steerJoint, wheelSpin, brakeCaliper };
}

function buildPassiveCastor(id, cx_mm, cy_mm, explodeVec_mm, mats) {
  const root = new THREE.Group();
  root.position.copy(engToVec3(cx_mm, cy_mm, 0));

  // Top mounting plate (Z=66..75 mm)
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.009, 0.054), mats.stainlessSteel);
  plate.position.y = 0.0705;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 18), mats.darkSteel);
  collar.position.y = 0.060;
  root.add(plate, collar);

  // Swivel pivot for realistic trailing castor direction
  const swivelPivot = new THREE.Group();
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.036, 0.030), mats.darkSteel);
  fork.position.set(-0.008, 0.042, 0);

  const wheelSpin = new THREE.Group();
  wheelSpin.position.set(-0.012, 0.026, 0);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.020, 22), mats.wheelTire);
  wheel.rotation.x = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.023, 14), mats.wheelRim);
  hub.rotation.x = Math.PI / 2;
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.004, 0.024), mats.darkSteel);
  wheelSpin.add(wheel, hub, spoke);

  swivelPivot.add(fork, wheelSpin);
  root.add(swivelPivot);

  registerComponent(root, id, { explodeVec_mm });
  return { group: root, swivelPivot, wheelSpin, posMm: [cx_mm, cy_mm] };
}

export function buildMobilitySubsystem(mats) {
  const groups = {};
  const swerveSteerJoints = [];
  const swerveWheelSpins = [];
  const brakeCalipers = [];
  const castors = [];

  const swL = buildSwervePod('MOB-SWL', 126, [0, 115, -85], mats);
  const swR = buildSwervePod('MOB-SWR', -126, [0, -115, -85], mats);
  groups['MOB-SWL'] = swL.group;
  groups['MOB-SWR'] = swR.group;
  swerveSteerJoints.push(swL.steerJoint, swR.steerJoint);
  swerveWheelSpins.push(swL.wheelSpin, swR.wheelSpin);
  brakeCalipers.push(swL.brakeCaliper, swR.brakeCaliper);

  const cSpecs = [
    ['MOB-CST-FL', 246, 142, [75, 75, -105]],
    ['MOB-CST-FR', 246, -142, [75, -75, -105]],
    ['MOB-CST-RL', -246, 142, [-75, 75, -105]],
    ['MOB-CST-RR', -246, -142, [-75, -75, -105]],
  ];
  cSpecs.forEach(([id, cx, cy, exp]) => {
    const c = buildPassiveCastor(id, cx, cy, exp, mats);
    groups[id] = c.group;
    castors.push(c);
  });

  return { groups, swerveSteerJoints, swerveWheelSpins, brakeCalipers, castors };
}
