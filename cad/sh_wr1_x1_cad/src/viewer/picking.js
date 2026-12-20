import * as THREE from 'three';

const SHELL_IDS = new Set(['SHL-BASE-SKIRT', 'SHL-OUTER', 'SHL-TOP-LID', 'SHL-DOORS', 'LGT-ACCENT']);

export function createPartPicker({ camera, domElement, partMap, getViewStyle, isTransformDragging, onSelect }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const originalMaterials = new Map();
  let selectedId = null;
  let pointerDownPos = null;

  const highlightMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.45,
    metalness: 0.3,
    roughness: 0.3,
  });

  function clearHighlight() {
    for (const [mesh, mat] of originalMaterials.entries()) {
      mesh.material = mat;
    }
    originalMaterials.clear();
  }

  function getMeasuredBoundsMm(partId) {
    const obj = partMap[partId];
    if (!obj) return null;
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    if (box.isEmpty()) return null;
    const lenX = (box.max.x - box.min.x) * 1000;
    const widY = (box.max.z - box.min.z) * 1000;
    const hgtZ = (box.max.y - box.min.y) * 1000;
    return `${lenX.toFixed(0)} × ${widY.toFixed(0)} × ${hgtZ.toFixed(0)} mm`;
  }

  function selectPart(partId) {
    clearHighlight();
    selectedId = partId || null;
    if (selectedId && partMap[selectedId]) {
      partMap[selectedId].traverse((obj) => {
        if (obj.isMesh && !obj.userData.isLabel && obj.userData.partId === selectedId) {
          originalMaterials.set(obj, obj.material);
          obj.material = highlightMat;
        }
      });
    }
    if (onSelect) onSelect(selectedId, selectedId ? getMeasuredBoundsMm(selectedId) : null);
  }

  function isObjectAndParentsVisible(obj) {
    let cur = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  function pickAt(clientX, clientY) {
    if (isTransformDragging && isTransformDragging()) return null;
    const rect = domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const targets = Object.values(partMap);
    const hits = raycaster.intersectObjects(targets, true);
    const skipShell = getViewStyle && getViewStyle() === 'xray';

    for (const hit of hits) {
      if (!isObjectAndParentsVisible(hit.object)) continue;
      const id = hit.object.userData?.partId;
      if (!id) continue;
      if (skipShell && SHELL_IDS.has(id)) continue;
      selectPart(id);
      return id;
    }

    selectPart(null);
    return null;
  }

  domElement.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  domElement.addEventListener('pointerup', (e) => {
    if (!pointerDownPos) return;
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (dist <= 5) pickAt(e.clientX, e.clientY);
  });

  return {
    selectPart,
    getMeasuredBoundsMm,
    getSelectedId: () => selectedId,
    clearSelection: () => selectPart(null),
  };
}
