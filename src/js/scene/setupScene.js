import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createRng } from '../utils/rng.js';

function createSparkleTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 250, 245, 1)');
  grad.addColorStop(0.3, 'rgba(255, 224, 235, 0.75)');
  grad.addColorStop(1, 'rgba(255, 224, 235, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

/**
 * Initializes the Three.js scene, camera, renderer, lighting, sparkles, and OrbitControls.
 */
export function createSceneContext(canvas) {
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    40,
    window.innerWidth / window.innerHeight,
    0.1,
    50
  );
  const defaultTarget = new THREE.Vector3(0, 0.55, 0);
  const defaultCameraPos = new THREE.Vector3(0, 1.45, 7.2);
  camera.position.copy(defaultCameraPos);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  // Warm window-lit lighting
  scene.add(new THREE.HemisphereLight(0xfff8f2, 0xd9a8b8, 1.25));

  const keyLight = new THREE.DirectionalLight(0xfff2e0, 1.75);
  keyLight.position.set(4, 6, 4.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffdbe8, 0.95);
  rimLight.position.set(-4.5, 3.5, -4);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0xffd0df, 0.65, 14);
  fillLight.position.set(0, -1.2, 3.5);
  scene.add(fillLight);

  // Ambient drifting sparkles
  const sparkleCount = 55;
  const sparklePositions = new Float32Array(sparkleCount * 3);
  const sparkleSpeeds = new Float32Array(sparkleCount);
  const sparkleRng = createRng(777);

  for (let i = 0; i < sparkleCount; i++) {
    const angle = sparkleRng() * Math.PI * 2;
    const radius = 1.6 + sparkleRng() * 2.1;
    sparklePositions[i * 3] = Math.cos(angle) * radius;
    sparklePositions[i * 3 + 1] = -2.0 + sparkleRng() * 4.4;
    sparklePositions[i * 3 + 2] = Math.sin(angle) * radius;
    sparkleSpeeds[i] = 0.15 + sparkleRng() * 0.25;
  }

  const sparkleGeo = new THREE.BufferGeometry();
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));

  const sparkleMat = new THREE.PointsMaterial({
    size: 0.16,
    map: createSparkleTexture(),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const sparkles = new THREE.Points(sparkleGeo, sparkleMat);
  scene.add(sparkles);

  // OrbitControls for touch-drag & pinch-zoom
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(defaultTarget);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 3.6;
  controls.maxDistance = 18;
  controls.minPolarAngle = 0.2;
  controls.maxPolarAngle = Math.PI * 0.78;
  controls.autoRotate = false;
  controls.autoRotateSpeed = 1.35;
  controls.update();

  function adjustCameraForAspect(resetPosition = false) {
    const aspect = window.innerWidth / window.innerHeight;
    camera.aspect = aspect;

    const halfFovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
    const tanHalfFov = Math.tan(halfFovRad);
    const fitHalfHeight = 3.05;
    const fitHalfWidth = 2.35;

    const distV = fitHalfHeight / tanHalfFov;
    const distH = fitHalfWidth / (tanHalfFov * Math.max(aspect, 0.35));
    const dist = Math.max(distV, distH);

    controls.maxDistance = Math.max(12, dist * 1.6);
    defaultCameraPos.set(0, defaultTarget.y + dist * 0.14, dist);

    if (resetPosition) {
      camera.position.copy(defaultCameraPos);
      controls.target.copy(defaultTarget);
      controls.update();
    }

    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  function resetView() {
    camera.position.copy(defaultCameraPos);
    controls.target.copy(defaultTarget);
    controls.update();
  }

  function updateSparkles(delta, elapsed) {
    const posAttr = sparkleGeo.attributes.position;
    for (let i = 0; i < sparkleCount; i++) {
      let y = posAttr.getY(i) + sparkleSpeeds[i] * delta;
      if (y > 2.4) y = -2.0;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
    sparkles.rotation.y = elapsed * 0.06;
  }

  return {
    scene,
    camera,
    renderer,
    controls,
    adjustCameraForAspect,
    resetView,
    updateSparkles,
  };
}
