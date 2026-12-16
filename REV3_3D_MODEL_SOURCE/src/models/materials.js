import * as THREE from 'three';

export function createMaterials() {
  return {
    // Structural Metals
    chassisAlum: new THREE.MeshStandardMaterial({
      color: 0x8b99ab,
      metalness: 0.72,
      roughness: 0.34,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.65,
      roughness: 0.42,
    }),
    mastAnodized: new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.68,
      roughness: 0.3,
    }),
    stainlessSteel: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.85,
      roughness: 0.22,
    }),
    // Outer Industrial Shell & Windows
    shellPanel: new THREE.MeshStandardMaterial({
      color: 0xdce4ee,
      metalness: 0.28,
      roughness: 0.45,
      transparent: true,
      opacity: 0.92,
    }),
    shellAccent: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.35,
      roughness: 0.55,
    }),
    polycarbWindow: new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      metalness: 0.05,
      roughness: 0.12,
      transmission: 0.55,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
    epdmRubber: new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.05,
      roughness: 0.88,
    }),
    // Robotic Arm (Actuators & Links)
    actuatorRS04: new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      metalness: 0.62,
      roughness: 0.28,
    }),
    actuatorRS03: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.62,
      roughness: 0.28,
    }),
    actuatorRS02: new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      metalness: 0.58,
      roughness: 0.3,
    }),
    armLink: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.45,
      roughness: 0.32,
    }),
    armHousing: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.52,
      roughness: 0.38,
    }),
    cameraBody: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.45,
      roughness: 0.35,
    }),
    cameraLens: new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      metalness: 0.85,
      roughness: 0.1,
      emissive: 0x083344,
      emissiveIntensity: 0.5,
    }),
    shutterOrange: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.35,
      roughness: 0.4,
    }),
    // Electronics
    enclosureIP65: new THREE.MeshPhysicalMaterial({
      color: 0x64748b,
      metalness: 0.4,
      roughness: 0.35,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
    pcbGreen: new THREE.MeshStandardMaterial({
      color: 0x065f46,
      metalness: 0.2,
      roughness: 0.5,
    }),
    pcbBlue: new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      metalness: 0.2,
      roughness: 0.5,
    }),
    heatsink: new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      metalness: 0.78,
      roughness: 0.28,
    }),
    copperBus: new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.85,
      roughness: 0.25,
    }),
    batteryCase: new THREE.MeshStandardMaterial({
      color: 0x3f3f46,
      metalness: 0.42,
      roughness: 0.48,
    }),
    batteryAccent: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.3,
      roughness: 0.4,
    }),
    // Chemical Tanks (Translucent HDPE Shell + Distinct Colour-Coded Liquids)
    hdpeShell: new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      metalness: 0.05,
      roughness: 0.32,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
    tankBlueDet: new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.08,
      roughness: 0.22,
      transparent: true,
      opacity: 0.85,
    }),
    tankGreenHocl: new THREE.MeshStandardMaterial({
      color: 0x10b981,
      metalness: 0.08,
      roughness: 0.22,
      transparent: true,
      opacity: 0.85,
    }),
    tankOrangeAcid: new THREE.MeshStandardMaterial({
      color: 0xf97316,
      metalness: 0.08,
      roughness: 0.22,
      transparent: true,
      opacity: 0.88,
    }),
    tankPurpleGlass: new THREE.MeshStandardMaterial({
      color: 0x9333ea,
      metalness: 0.08,
      roughness: 0.22,
      transparent: true,
      opacity: 0.85,
    }),
    // Pods
    podTray: new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.5,
      roughness: 0.4,
    }),
    podBlue: new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      metalness: 0.25,
      roughness: 0.38,
    }),
    podGreen: new THREE.MeshStandardMaterial({
      color: 0x10b981,
      metalness: 0.25,
      roughness: 0.38,
    }),
    podOrange: new THREE.MeshStandardMaterial({
      color: 0xf97316,
      metalness: 0.25,
      roughness: 0.38,
    }),
    // Floor Scrubber & Wastewater
    scrubberDeck: new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.55,
      roughness: 0.4,
    }),
    brushHub: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.4,
      roughness: 0.5,
    }),
    bristleBlue: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.05,
      roughness: 0.82,
    }),
    bristleTeal: new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      metalness: 0.05,
      roughness: 0.82,
    }),
    pvaRoller: new THREE.MeshStandardMaterial({
      color: 0x84cc16,
      metalness: 0.05,
      roughness: 0.78,
    }),
    wasteDrawer: new THREE.MeshStandardMaterial({
      color: 0x4d7c0f,
      metalness: 0.25,
      roughness: 0.45,
      transparent: true,
      opacity: 0.85,
    }),
    // Mobility
    swerveHousing: new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      metalness: 0.55,
      roughness: 0.35,
    }),
    wheelTire: new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.08,
      roughness: 0.85,
    }),
    wheelRim: new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.75,
      roughness: 0.28,
    }),
    estopRed: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.2,
      roughness: 0.35,
    }),
    // Harnesses
    cablePower: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      metalness: 0.15,
      roughness: 0.55,
    }),
    cableData: new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.15,
      roughness: 0.55,
    }),
  };
}
