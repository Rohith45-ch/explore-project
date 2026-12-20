import * as THREE from 'three';

export function createMaterials() {
  return {
    cadEdge: new THREE.LineBasicMaterial({ color: 0x0b1220, transparent: true, opacity: 0.25 }),
    // Pearl-white / Titanium sculptural body (matching Cleanibot C5)
    silverShell: new THREE.MeshStandardMaterial({
      color: 0xe8edf3,
      metalness: 0.16,
      roughness: 0.26,
      transparent: true,
      opacity: 1.0,
      depthWrite: true,
    }),
    matteBlackShell: new THREE.MeshStandardMaterial({
      color: 0x1a1e26,
      metalness: 0.18,
      roughness: 0.48,
      transparent: true,
      opacity: 1.0,
      depthWrite: true,
    }),
    darkTrim: new THREE.MeshStandardMaterial({
      color: 0x262d38,
      metalness: 0.3,
      roughness: 0.4,
      transparent: true,
      opacity: 1.0,
      depthWrite: true,
    }),
    glossBlackVisor: new THREE.MeshPhysicalMaterial({
      color: 0x070a10,
      metalness: 0.15,
      roughness: 0.08,
      clearcoat: 0.9,
      transparent: true,
      opacity: 1.0,
      depthWrite: true,
    }),
    cyanAccent: new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x3b82f6,
      emissiveIntensity: 1.1,
      metalness: 0.1,
      roughness: 0.15,
      transparent: true,
      opacity: 1.0,
    }),
    uvGlow: new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.85,
      metalness: 0.1,
      roughness: 0.2,
      transparent: true,
      opacity: 0.9,
    }),
    faceGlass: new THREE.MeshPhysicalMaterial({
      color: 0x0c1424,
      metalness: 0.08,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
    smokedGlass: new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.05,
      roughness: 0.15,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    aluFrame: new THREE.MeshStandardMaterial({ color: 0x9aa6b5, metalness: 0.72, roughness: 0.3 }),
    aluDark: new THREE.MeshStandardMaterial({ color: 0x38414d, metalness: 0.64, roughness: 0.36 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x737f8f, metalness: 0.84, roughness: 0.24 }),
    fastener: new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.88, roughness: 0.2 }),
    armBody: new THREE.MeshStandardMaterial({ color: 0x20252e, metalness: 0.44, roughness: 0.34 }),
    armCap: new THREE.MeshStandardMaterial({ color: 0x363e4a, metalness: 0.62, roughness: 0.28 }),
    pipeSleeve: new THREE.MeshStandardMaterial({
      color: 0x28303d,
      metalness: 0.2,
      roughness: 0.52,
      transparent: true,
      opacity: 1.0,
      depthWrite: true,
    }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x15181e, metalness: 0.04, roughness: 0.86 }),
    bristle: new THREE.MeshStandardMaterial({ color: 0x14b8a6, metalness: 0.05, roughness: 0.8 }),
    bristleDark: new THREE.MeshStandardMaterial({ color: 0x1f2630, metalness: 0.05, roughness: 0.86 }),
    spongeFoam: new THREE.MeshStandardMaterial({ color: 0x2dd4bf, metalness: 0.02, roughness: 0.85 }),
    spongeScour: new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.02, roughness: 0.9 }),
    mopCloth: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.02, roughness: 0.92 }),
    mopStrip: new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.05, roughness: 0.78 }),

    // 5-Tank HDPE translucent shells
    tankWaterShell: new THREE.MeshPhysicalMaterial({
      color: 0xbfe8ff, metalness: 0.0, roughness: 0.2, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide,
    }),
    tankNeutralShell: new THREE.MeshPhysicalMaterial({
      color: 0xa7f3d0, metalness: 0.0, roughness: 0.2, transparent: true, opacity: 0.44, depthWrite: false, side: THREE.DoubleSide,
    }),
    tankHoclShell: new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd, metalness: 0.0, roughness: 0.2, transparent: true, opacity: 0.44, depthWrite: false, side: THREE.DoubleSide,
    }),
    tankAcidShell: new THREE.MeshPhysicalMaterial({
      color: 0xfde68a, metalness: 0.0, roughness: 0.2, transparent: true, opacity: 0.46, depthWrite: false, side: THREE.DoubleSide,
    }),
    tankFragranceShell: new THREE.MeshPhysicalMaterial({
      color: 0xe9d5ff, metalness: 0.0, roughness: 0.2, transparent: true, opacity: 0.48, depthWrite: false, side: THREE.DoubleSide,
    }),
    tankRecoveryShell: new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1, metalness: 0.0, roughness: 0.24, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide,
    }),

    // 5 Tank liquids + dirty water (emissive subtly for realistic backlit sight-glass look)
    liqWater: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.28, metalness: 0.05, roughness: 0.16, transparent: true, opacity: 0.88 }),
    liqNeutral: new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.28, metalness: 0.05, roughness: 0.16, transparent: true, opacity: 0.88 }),
    liqHocl: new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x1d4ed8, emissiveIntensity: 0.28, metalness: 0.05, roughness: 0.16, transparent: true, opacity: 0.88 }),
    liqAcid: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.28, metalness: 0.05, roughness: 0.16, transparent: true, opacity: 0.9 }),
    liqFragrance: new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.28, metalness: 0.05, roughness: 0.16, transparent: true, opacity: 0.9 }),
    liqDirty: new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.05, roughness: 0.3, transparent: true, opacity: 0.82 }),

    // 6 Arm Pipes
    pipeWater: new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.15, roughness: 0.35 }),
    pipeNeutral: new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.15, roughness: 0.35 }),
    pipeHocl: new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.15, roughness: 0.35 }),
    pipeAcid: new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.15, roughness: 0.35 }),
    pipeFragrance: new THREE.MeshStandardMaterial({ color: 0xc084fc, metalness: 0.15, roughness: 0.35 }),
    pipeAirPurge: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.3, roughness: 0.3 }),

    batteryLfp: new THREE.MeshStandardMaterial({ color: 0x1e40af, metalness: 0.32, roughness: 0.38 }),
    pcbGreen: new THREE.MeshStandardMaterial({ color: 0x15803d, metalness: 0.25, roughness: 0.48 }),
    pcbBlue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.25, roughness: 0.45 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc26d3a, metalness: 0.84, roughness: 0.26 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd4a64a, metalness: 0.82, roughness: 0.26 }),
    redStop: new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.16, roughness: 0.32 }),
    yellowCollar: new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.12, roughness: 0.38 }),
    capBlack: new THREE.MeshStandardMaterial({ color: 0x16191f, metalness: 0.12, roughness: 0.52 }),
    cableBlack: new THREE.MeshStandardMaterial({ color: 0x1c2026, metalness: 0.08, roughness: 0.72 }),
    cablePower: new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.08, roughness: 0.55 }),
    cableData: new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.08, roughness: 0.55 }),
  };
}
