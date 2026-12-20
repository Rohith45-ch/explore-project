import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { eng, MM_TO_M } from '../geometry/coords.js';

export const CAMERA_VIEWS = {
  ISO: { pos: [2.02, 1.44, 1.92], target: [-0.04, 0.58, 0.0] },
  TOP: { pos: [-0.04, 2.75, 0.01], target: [-0.04, 0.58, 0.0] },
  FRONT: { pos: [2.65, 0.72, 0.0], target: [-0.04, 0.62, 0.0] },
  LEFT: { pos: [-0.04, 0.72, -2.65], target: [-0.04, 0.62, 0.0] },
  RIGHT: { pos: [-0.04, 0.72, 2.65], target: [-0.04, 0.62, 0.0] },
  BACK: { pos: [-2.68, 0.72, 0.0], target: [-0.04, 0.62, 0.0] },
};

export function createViewerScene(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d131d);

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.02, 28);
  camera.position.set(...CAMERA_VIEWS.ISO.pos);

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  renderer.localClippingEnabled = true;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(...CAMERA_VIEWS.ISO.target);
  controls.minDistance = 0.25;
  controls.maxDistance = 7.0;
  controls.update();

  const transformControls = new TransformControls(camera, renderer.domElement);
  transformControls.setSize(0.75);
  const gizmoHelper = transformControls.getHelper();
  scene.add(gizmoHelper);

  transformControls.addEventListener('dragging-changed', (event) => {
    controls.enabled = !event.value;
  });

  // Studio CAD lighting
  const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x1e293b, 0.98);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
  keyLight.position.set(2.5, 3.6, 2.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.4;
  keyLight.shadow.camera.far = 9.0;
  keyLight.shadow.camera.left = -1.5;
  keyLight.shadow.camera.right = 1.5;
  keyLight.shadow.camera.top = 1.8;
  keyLight.shadow.camera.bottom = -0.6;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.4);
  rimLight.position.set(-2.5, 2.2, -2.0);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xf1f5f9, 1.15);
  fillLight.position.set(1.5, 1.4, -2.2);
  scene.add(fillLight);

  const rearFill = new THREE.DirectionalLight(0xe2e8f0, 1.0);
  rearFill.position.set(-2.6, 1.2, 1.0);
  scene.add(rearFill);

  // Studio floor disc + CAD grid
  const floorDisc = new THREE.Mesh(
    new THREE.CircleGeometry(2.8, 64),
    new THREE.MeshStandardMaterial({ color: 0x090d14, roughness: 0.92, metalness: 0.08 })
  );
  floorDisc.rotation.x = -Math.PI * 0.5;
  floorDisc.position.y = -0.0005;
  floorDisc.receiveShadow = true;
  floorDisc.name = 'STUDIO_FLOOR';
  scene.add(floorDisc);

  const grid = new THREE.GridHelper(4.4, 44, 0x263549, 0x151e2b);
  grid.position.y = 0.0002;
  grid.name = 'STUDIO_GRID';
  scene.add(grid);

  // CAD Coordinate triad (+X Red, +Y Green, +Z Blue)
  const triad = new THREE.Group();
  triad.position.copy(eng(380, 290, 2));
  const mkAxis = (dir, len, col) =>
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), dir.clone().multiplyScalar(len)]),
      new THREE.LineBasicMaterial({ color: col })
    );
  triad.add(mkAxis(new THREE.Vector3(1, 0, 0), 0.14, 0xef4444));
  triad.add(mkAxis(new THREE.Vector3(0, 0, -1), 0.14, 0x22c55e));
  triad.add(mkAxis(new THREE.Vector3(0, 1, 0), 0.14, 0x38bdf8));
  scene.add(triad);

  // Overall footprint size box
  const envGroup = new THREE.Group();
  envGroup.name = 'ENVELOPE_BOX';
  const boxGeom = new THREE.BoxGeometry(720 * MM_TO_M, 1280 * MM_TO_M, 460 * MM_TO_M);
  const line = new THREE.LineSegments(
    new THREE.EdgesGeometry(boxGeom),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8 })
  );
  line.position.copy(eng(-60, 0, 640));
  envGroup.add(line);
  envGroup.visible = false;
  scene.add(envGroup);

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
    const radius = Math.max(0.22, size.length() * 0.85);
    const dir = camera.position.clone().sub(controls.target).normalize();
    controls.target.copy(center);
    camera.position.copy(center).addScaledVector(dir, radius * 2.0);
    controls.update();
  }

  function setView(viewName) {
    const preset = CAMERA_VIEWS[viewName] || CAMERA_VIEWS.ISO;
    camera.position.set(...preset.pos);
    controls.target.set(...preset.target);
    controls.update();
  }

  function frameExploreView(active) {
    if (active) {
      camera.position.set(3.25, 2.05, 3.05);
      controls.target.set(-0.04, 0.58, 0.0);
    } else {
      camera.position.set(...CAMERA_VIEWS.ISO.pos);
      controls.target.set(...CAMERA_VIEWS.ISO.target);
    }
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
    transformControls,
    setView,
    frameExploreView,
    setSizeBoxVisible,
    setSelectionBox,
    updateSelectionBox,
    focusObject,
    resize,
  };
}
