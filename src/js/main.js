import * as THREE from 'three';
import { BOUQUET_CATALOG } from './bouquets/index.js';
import { createSceneContext } from './scene/setupScene.js';

// DOM Elements
const greetingScreen = document.getElementById('greeting-screen');
const openBtn = document.getElementById('open-btn');
const inventoryScreen = document.getElementById('inventory-screen');
const bouquetStage = document.getElementById('bouquet-stage');
const backToInventoryBtn = document.getElementById('back-to-inventory-btn');
const stageTitle = document.getElementById('stage-title');
const stageSubtitle = document.getElementById('stage-subtitle');
const canvas = document.getElementById('rose-canvas');
const interactionHint = document.getElementById('interaction-hint');
const toggleSpinBtn = document.getElementById('toggle-spin-btn');
const resetViewBtn = document.getElementById('reset-view-btn');
const iconPause = document.getElementById('icon-pause');
const iconPlay = document.getElementById('icon-play');

const {
  scene,
  camera,
  renderer,
  controls,
  adjustCameraForAspect,
  resetView,
  updateSparkles,
} = createSceneContext(canvas);

// App state
let activeBouquetGroup = null;
let isStageVisible = false;
let isSpinning = true;
let entranceProgress = 0;
let hintTimeoutId = null;

adjustCameraForAspect(true);
window.addEventListener('resize', () => adjustCameraForAspect(!isStageVisible));

function fadeOutHint() {
  if (interactionHint && !interactionHint.classList.contains('is-faded')) {
    interactionHint.classList.add('is-faded');
  }
}

controls.addEventListener('start', fadeOutHint);

// Navigation: Greeting -> Inventory
openBtn.addEventListener('click', () => {
  greetingScreen.classList.add('is-exiting');
  inventoryScreen.classList.remove('is-hidden');
});

// Navigation: Inventory -> 3D Bouquet Stage
function openBouquet(bouquetId) {
  const entry = BOUQUET_CATALOG[bouquetId];
  if (!entry) return;

  if (!entry.group) {
    entry.group = entry.builder();
    scene.add(entry.group);
  }

  Object.values(BOUQUET_CATALOG).forEach((item) => {
    if (item.group) item.group.visible = false;
  });

  activeBouquetGroup = entry.group;
  activeBouquetGroup.visible = true;
  activeBouquetGroup.scale.setScalar(0.65);

  stageSubtitle.textContent = entry.subtitle;
  stageTitle.textContent = entry.title;

  entranceProgress = 0;
  isStageVisible = true;

  resetView();
  controls.autoRotate = isSpinning;

  inventoryScreen.classList.add('is-hidden');
  bouquetStage.classList.remove('is-hidden');

  if (hintTimeoutId) window.clearTimeout(hintTimeoutId);
  interactionHint.classList.remove('is-faded');
  hintTimeoutId = window.setTimeout(fadeOutHint, 5200);
}

document.querySelectorAll('[data-open-bouquet]').forEach((btn) => {
  btn.addEventListener('click', () => {
    openBouquet(btn.getAttribute('data-open-bouquet'));
  });
});

// Navigation: 3D Bouquet Stage -> Inventory
backToInventoryBtn.addEventListener('click', () => {
  isStageVisible = false;
  controls.autoRotate = false;
  if (hintTimeoutId) window.clearTimeout(hintTimeoutId);

  bouquetStage.classList.add('is-hidden');
  inventoryScreen.classList.remove('is-hidden');
});

toggleSpinBtn.addEventListener('click', () => {
  isSpinning = !isSpinning;
  if (isStageVisible) {
    controls.autoRotate = isSpinning;
  }
  iconPause.classList.toggle('is-hidden', !isSpinning);
  iconPlay.classList.toggle('is-hidden', isSpinning);
  toggleSpinBtn.setAttribute('aria-label', isSpinning ? 'Pause rotation' : 'Resume rotation');
});

resetViewBtn.addEventListener('click', resetView);

// Render loop
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (activeBouquetGroup && isStageVisible) {
    if (entranceProgress < 1) {
      entranceProgress = Math.min(1, entranceProgress + delta * 1.15);
      const eased = 1 - Math.pow(1 - entranceProgress, 3);
      activeBouquetGroup.scale.setScalar(0.65 + 0.35 * eased);
    }

    activeBouquetGroup.position.y = 0.08 + Math.sin(elapsed * 1.1) * 0.035;
  }

  updateSparkles(delta, elapsed);
  controls.update();
  renderer.render(scene, camera);
}

animate();
