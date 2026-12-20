import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { eng, MM_TO_M } from '../geometry/coords.js';

export const CAMERA_VIEWS = {
  '3D': { pos: [1.55, 1.22, 1.45], target: [0.02, 0.54, 0.0] },
  Front: { pos: [1.95, 0.58, 0.0], target: [0.0, 0.54, 0.0] },
  Side: { pos: [0.0, 0.58, -1.95], target: [0.02, 0.54, 0.0] },
  Top: { pos: [0.02, 2.35, 0.01], target: [0.02, 0.54, 0.0] },
  Rear: { pos: [-1.95, 0.58, 0.0], target: [0.0, 0.54, 0.0] },
};

export function createViewerScene(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.02, 25);
  camera.position.set(...CAMERA_VIEWS['3D'].pos);

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.localClippingEnabled = true;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(...CAMERA_VIEWS['3D'].target);
  controls.minDistance = 0.25;
  controls.maxDistance = 6.0;
  controls.update();

  // Studio lighting: hemisphere + warm key + cool rim + subtle back fill
  const hemi = new THREE.HemisphereLight(0xcbd5e1, 0x0f172a, 0.72);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.15);
  keyLight.position.set(2.2, 3.2, 2.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.4;
  keyLight.shadow.camera.far = 9.0;
  keyLight.shadow.camera.left = -1.2;
  keyLight.shadow.camera.right = 1.2;
  keyLight.shadow.camera.top = 1.5;
  keyLight.shadow.camera.bottom = -0.5;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.25);
  rimLight.position.set(-2.2, 2.0, -1.8);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.6);
  fillLight.position.set(0.0, 1.2, -2.5);
  scene.add(fillLight);

  // Dark floor disc + subtle dark grid
  const floorDisc = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 64),
    new THREE.MeshStandardMaterial({ color: 0x0a0d12, roughness: 0.92, metalness: 0.08 })
  );
  floorDisc.rotation.x = -Math.PI * 0.5;
  floorDisc.position.y = -0.0005;
  floorDisc.receiveShadow = true;
  floorDisc.name = 'STUDIO_FLOOR';
  scene.add(floorDisc);

  const grid = new THREE.GridHelper(3.6, 36, 0x243042, 0x141b26);
  grid.position.y = 0.0002;
  grid.name = 'STUDIO_GRID';
  scene.add(grid);

  // Subtle CAD coordinate triad near front-left floor corner (+X red, +Y green, +Z blue)
  const triad = new THREE.Group();
  triad.position.copy(eng(360, 260, 2));
  const mkAxis = (dir, len, col) => {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), dir.clone().multiplyScalar(len)]);
    return new THREE.Line(g, new THREE.LineBasicMaterial({ color: col }));
  };
  triad.add(mkAxis(new THREE.Vector3(1, 0, 0), 0.12, 0xef4444)); // +X forward
  triad.add(mkAxis(new THREE.Vector3(0, 0, -1), 0.12, 0x22c55e)); // +Y left
  triad.add(mkAxis(new THREE.Vector3(0, 1, 0), 0.12, 0x38bdf8)); // +Z up
  scene.add(triad);

  // Envelope size box (640 x 430 x 1120 mm)
  const envGroup = new THREE.Group();
  envGroup.name = 'ENVELOPE_BOX';
  const boxGeom = new THREE.BoxGeometry(640 * MM_TO_M, 1120 * MM_TO_M, 430 * MM_TO_M);
  const edges = new THREE.EdgesGeometry(boxGeom);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
  );
  line.position.copy(eng(0, 0, 560));
  envGroup.add(line);
  envGroup.visible = false;
  scene.add(envGroup);

  // Selected part CAD bounding wireframe helper
  const selBoxGroup = new THREE.Group();
  selBoxGroup.name = 'CAD_SELECTION_BOX';
  scene.add(selBoxGroup);
  let selBoxHelper = null;

  function setSelectionBox(targetObj) {
    if (selBoxHelper) {
      selBoxGroup.remove(selBoxHelper);
      selBoxHelper.geometry.dispose();
      selBoxHelper.material.dispose();
      selBoxHelper = null;
    }
    if (targetObj) {
      selBoxHelper = new THREE.BoxHelper(targetObj, 0x38bdf8);
      selBoxGroup.add(selBoxHelper);
    }
  }

  function updateSelectionBox() {
    if (selBoxHelper) selBoxHelper.update();
  }

  function focusObject(targetObj) {
    if (!targetObj) return;
    targetObj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(targetObj);
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(0.18, size.length() * 0.85);
    const dir = camera.position.clone().sub(controls.target).normalize();
    controls.target.copy(center);
    camera.position.copy(center).addScaledVector(dir, radius * 2.0);
    controls.update();
  }

  function setView(viewName) {
    const preset = CAMERA_VIEWS[viewName] || CAMERA_VIEWS['3D'];
    camera.position.set(...preset.pos);
    controls.target.set(...preset.target);
    controls.update();
  }

  function setSizeBoxVisible(visible) {
    envGroup.visible = Boolean(visible);
  }

  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  return {
    scene,
    camera,
    renderer,
    controls,
    setView,
    setSizeBoxVisible,
    setSelectionBox,
    updateSelectionBox,
    focusObject,
    resize,
  };
}
