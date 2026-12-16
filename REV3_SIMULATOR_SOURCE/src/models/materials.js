import * as THREE from 'three';
import { makeProceduralPatternTexture } from './helpers.js';

export function createMaterials() {
  const brushedBump = makeProceduralPatternTexture('brushed', 3, 3);
  const powderBump = makeProceduralPatternTexture('powder', 4, 4);
  const treadBump = makeProceduralPatternTexture('tread', 4, 2);
  const carbonBump = makeProceduralPatternTexture('carbon', 4, 4);

  return {
    // Structural Metals (PBR brushed aluminum, anodized titanium, stainless fasteners)
    chassisAlum: new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.78,
      roughness: 0.30,
      bumpMap: brushedBump,
      bumpScale: 0.0012,
      envMapIntensity: 1.15,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x2a3444,
      metalness: 0.72,
      roughness: 0.38,
      bumpMap: powderBump,
      bumpScale: 0.001,
      envMapIntensity: 1.0,
    }),
    mastAnodized: new THREE.MeshStandardMaterial({
      color: 0x3b4758,
      metalness: 0.74,
      roughness: 0.28,
      bumpMap: brushedBump,
      bumpScale: 0.001,
      envMapIntensity: 1.15,
    }),
    stainlessSteel: new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      metalness: 0.90,
      roughness: 0.19,
      bumpMap: brushedBump,
      bumpScale: 0.0008,
      envMapIntensity: 1.35,
    }),
    fastenerBolt: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.92,
      roughness: 0.22,
      envMapIntensity: 1.3,
    }),

    // Outer Industrial Shell & Windows (Powder-coated housing + Clearcoated Polycarbonate)
    shellPanel: new THREE.MeshPhysicalMaterial({
      color: 0xd8e1ec,
      metalness: 0.20,
      roughness: 0.36,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
      bumpMap: powderBump,
      bumpScale: 0.0008,
      transparent: true,
      opacity: 0.94,
      envMapIntensity: 1.1,
    }),
    shellAccent: new THREE.MeshPhysicalMaterial({
      color: 0x1a2436,
      metalness: 0.32,
      roughness: 0.44,
      clearcoat: 0.2,
      clearcoatRoughness: 0.35,
      bumpMap: powderBump,
      bumpScale: 0.001,
      envMapIntensity: 1.05,
    }),
    polycarbWindow: new THREE.MeshPhysicalMaterial({
      color: 0xa5d8ff,
      metalness: 0.04,
      roughness: 0.08,
      transmission: 0.62,
      ior: 1.58,
      clearcoat: 0.8,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      envMapIntensity: 1.4,
    }),
    epdmRubber: new THREE.MeshStandardMaterial({
      color: 0x16181d,
      metalness: 0.04,
      roughness: 0.88,
      bumpMap: powderBump,
      bumpScale: 0.0018,
    }),

    // Robotic Arm (Anodized RobStride Actuators & Machined/Carbon Links)
    actuatorRS04: new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8,
      metalness: 0.68,
      roughness: 0.25,
      clearcoat: 0.4,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.25,
    }),
    actuatorRS03: new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      metalness: 0.68,
      roughness: 0.25,
      clearcoat: 0.4,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.25,
    }),
    actuatorRS02: new THREE.MeshPhysicalMaterial({
      color: 0x0d9488,
      metalness: 0.64,
      roughness: 0.26,
      clearcoat: 0.4,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.25,
    }),
    armLink: new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.50,
      roughness: 0.28,
      clearcoat: 0.25,
      bumpMap: brushedBump,
      bumpScale: 0.0008,
      envMapIntensity: 1.2,
    }),
    armCarbon: new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      metalness: 0.35,
      roughness: 0.34,
      bumpMap: carbonBump,
      bumpScale: 0.0016,
      envMapIntensity: 1.15,
    }),
    armHousing: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.58,
      roughness: 0.34,
      envMapIntensity: 1.1,
    }),
    cameraBody: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.52,
      roughness: 0.32,
      envMapIntensity: 1.15,
    }),
    cameraLens: new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      metalness: 0.85,
      roughness: 0.06,
      clearcoat: 1.0,
      emissive: 0x083344,
      emissiveIntensity: 0.55,
      envMapIntensity: 1.5,
    }),
    shutterOrange: new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.38,
      roughness: 0.36,
      envMapIntensity: 1.1,
    }),

    // Electronics
    enclosureIP65: new THREE.MeshPhysicalMaterial({
      color: 0x64748b,
      metalness: 0.35,
      roughness: 0.22,
      clearcoat: 0.5,
      transparent: true,
      opacity: 0.40,
      depthWrite: false,
      envMapIntensity: 1.2,
    }),
    pcbGreen: new THREE.MeshStandardMaterial({
      color: 0x065f46,
      metalness: 0.22,
      roughness: 0.45,
    }),
    pcbBlue: new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      metalness: 0.22,
      roughness: 0.45,
    }),
    heatsink: new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      metalness: 0.82,
      roughness: 0.26,
      envMapIntensity: 1.2,
    }),
    copperBus: new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.90,
      roughness: 0.20,
      envMapIntensity: 1.35,
    }),
    batteryCase: new THREE.MeshStandardMaterial({
      color: 0x33363f,
      metalness: 0.48,
      roughness: 0.44,
      bumpMap: powderBump,
      bumpScale: 0.001,
    }),
    batteryAccent: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.30,
      roughness: 0.38,
    }),

    // Chemical Tanks (Translucent HDPE Shell + Colour-Coded Liquids)
    hdpeShell: new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      metalness: 0.04,
      roughness: 0.28,
      clearcoat: 0.3,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      envMapIntensity: 1.2,
    }),
    tankBlueDet: new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      metalness: 0.05,
      roughness: 0.16,
      clearcoat: 0.4,
      transparent: true,
      opacity: 0.84,
    }),
    tankGreenHocl: new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      metalness: 0.05,
      roughness: 0.16,
      clearcoat: 0.4,
      transparent: true,
      opacity: 0.84,
    }),
    tankOrangeAcid: new THREE.MeshPhysicalMaterial({
      color: 0xf97316,
      metalness: 0.05,
      roughness: 0.16,
      clearcoat: 0.4,
      transparent: true,
      opacity: 0.88,
    }),
    tankPurpleGlass: new THREE.MeshPhysicalMaterial({
      color: 0x9333ea,
      metalness: 0.05,
      roughness: 0.16,
      clearcoat: 0.4,
      transparent: true,
      opacity: 0.84,
    }),

    // Pods
    podTray: new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.55,
      roughness: 0.38,
    }),
    podBlue: new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      metalness: 0.28,
      roughness: 0.34,
    }),
    podGreen: new THREE.MeshStandardMaterial({
      color: 0x10b981,
      metalness: 0.28,
      roughness: 0.34,
    }),
    podOrange: new THREE.MeshStandardMaterial({
      color: 0xf97316,
      metalness: 0.28,
      roughness: 0.34,
    }),

    // Floor Scrubber & Wastewater
    scrubberDeck: new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.62,
      roughness: 0.36,
      bumpMap: brushedBump,
      bumpScale: 0.001,
    }),
    brushHub: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.45,
      roughness: 0.45,
    }),
    bristleBlue: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.05,
      roughness: 0.84,
    }),
    bristleTeal: new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      metalness: 0.05,
      roughness: 0.84,
    }),
    pvaRoller: new THREE.MeshStandardMaterial({
      color: 0x65a30d,
      metalness: 0.04,
      roughness: 0.82,
      bumpMap: powderBump,
      bumpScale: 0.002,
    }),
    wasteDrawer: new THREE.MeshPhysicalMaterial({
      color: 0x4d7c0f,
      metalness: 0.18,
      roughness: 0.34,
      transparent: true,
      opacity: 0.78,
    }),

    // Mobility
    swerveHousing: new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      metalness: 0.62,
      roughness: 0.32,
      envMapIntensity: 1.2,
    }),
    wheelTire: new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.06,
      roughness: 0.86,
      bumpMap: treadBump,
      bumpScale: 0.0024,
    }),
    wheelRim: new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.82,
      roughness: 0.24,
      envMapIntensity: 1.25,
    }),
    estopRed: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.25,
      roughness: 0.32,
    }),

    // Harnesses
    cablePower: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.12,
      roughness: 0.52,
    }),
    cableData: new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.12,
      roughness: 0.52,
    }),
  };
}
