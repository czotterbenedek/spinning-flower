import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../utils/rng.js';
import { createPetalGeometry, createCalyxGeometry } from '../scene/geometry.js';
import { addBouquetGreenery, addStemToBouquet } from '../scene/greenery.js';
import { addBouquetBow } from '../scene/bow.js';

/**
 * Builds a multi-layered 3D rose head geometry (petals only, merged).
 */
function createRoseHeadGeometry(variantSeed = 1, bloomOpenness = 1.0) {
  const rng = createRng(variantSeed);
  const parts = [];

  const layers = [
    {
      count: 4,
      width: 0.22,
      height: 0.32,
      cupDepth: 0.11,
      curlOut: 0.02,
      tilt: 0.14 * bloomOpenness,
      radius: 0.035,
      yOffset: 0.02,
      inner: new THREE.Color('#dc577f'),
      mid: new THREE.Color('#ef7fa1'),
      edge: new THREE.Color('#f9b8cb'),
    },
    {
      count: 5,
      width: 0.30,
      height: 0.38,
      cupDepth: 0.13,
      curlOut: 0.045,
      tilt: 0.34 * bloomOpenness,
      radius: 0.065,
      yOffset: 0.01,
      inner: new THREE.Color('#e4668d'),
      mid: new THREE.Color('#f493b0'),
      edge: new THREE.Color('#fbc9d8'),
    },
    {
      count: 7,
      width: 0.38,
      height: 0.43,
      cupDepth: 0.14,
      curlOut: 0.075,
      tilt: 0.62 * bloomOpenness,
      radius: 0.095,
      yOffset: 0.0,
      inner: new THREE.Color('#eb7699'),
      mid: new THREE.Color('#f7a9c0'),
      edge: new THREE.Color('#fde0e9'),
    },
    {
      count: 8,
      width: 0.44,
      height: 0.46,
      cupDepth: 0.13,
      curlOut: 0.105,
      tilt: 0.94 * bloomOpenness,
      radius: 0.125,
      yOffset: -0.02,
      inner: new THREE.Color('#ee82a3'),
      mid: new THREE.Color('#f9b7ca'),
      edge: new THREE.Color('#fff0f5'),
    },
  ];

  layers.forEach((layer, layerIdx) => {
    const angleStep = (Math.PI * 2) / layer.count;
    const phaseOffset = layerIdx * 0.52;

    for (let i = 0; i < layer.count; i++) {
      const petal = createPetalGeometry({
        width: layer.width * (0.94 + rng() * 0.12),
        height: layer.height * (0.95 + rng() * 0.1),
        cupDepth: layer.cupDepth,
        curlOut: layer.curlOut * (0.85 + rng() * 0.3),
        tiltAngle: layer.tilt + (rng() - 0.5) * 0.08,
        radialOffset: layer.radius,
        innerColor: layer.inner,
        midColor: layer.mid,
        edgeColor: layer.edge,
        twist: (rng() - 0.5) * 0.12,
      });

      const angle = i * angleStep + phaseOffset + (rng() - 0.5) * 0.14;
      petal.rotateY(angle);
      petal.translate(0, layer.yOffset + (rng() - 0.5) * 0.015, 0);
      parts.push(petal);
    }
  });

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/**
 * Builds the Blush Pink Roses bouquet (27 blooms, no vase).
 */
export function buildRosesBouquet() {
  const bouquet = new THREE.Group();
  const rng = createRng(2026);

  const petalMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.52,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const foliageMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.58,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const stemMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.6,
    metalness: 0.02,
  });

  const fillerBudMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#77994c'),
    roughness: 0.6,
    metalness: 0.02,
  });

  const roseVariants = [
    createRoseHeadGeometry(101, 0.94),
    createRoseHeadGeometry(202, 1.02),
    createRoseHeadGeometry(303, 1.08),
  ];
  const calyxGeo = createCalyxGeometry(5, 0.05, 0.24);

  const domeCenterY = 0.45;
  const domeRadius = 1.48;
  const rings = [
    { phi: 0.0, count: 1 },
    { phi: 0.42, count: 5 },
    { phi: 0.80, count: 9 },
    { phi: 1.18, count: 12 },
  ];
  const stemBottomCenter = new THREE.Vector3(0, -1.95, 0);
  const up = new THREE.Vector3(0, 1, 0);

  rings.forEach((ring, ringIdx) => {
    for (let i = 0; i < ring.count; i++) {
      const theta =
        ring.count === 1
          ? 0
          : (i / ring.count) * Math.PI * 2 + ringIdx * 0.45 + (rng() - 0.5) * 0.14;
      const phi = ring.phi + (ring.count === 1 ? 0 : (rng() - 0.5) * 0.07);

      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);
      const r = domeRadius + (rng() - 0.5) * 0.08;

      const pos = new THREE.Vector3(
        r * sinPhi * Math.cos(theta),
        domeCenterY + r * cosPhi,
        r * sinPhi * Math.sin(theta)
      );

      const roseGroup = new THREE.Group();
      roseGroup.position.copy(pos);

      const normal = new THREE.Vector3(
        sinPhi * Math.cos(theta),
        cosPhi,
        sinPhi * Math.sin(theta)
      ).normalize();

      roseGroup.quaternion.setFromUnitVectors(up, normal);
      roseGroup.rotateY(rng() * Math.PI * 2);
      roseGroup.scale.setScalar(0.92 + rng() * 0.16);

      const variantGeo = roseVariants[Math.floor(rng() * roseVariants.length)];
      roseGroup.add(
        new THREE.Mesh(variantGeo, petalMaterial),
        new THREE.Mesh(calyxGeo, foliageMaterial)
      );
      bouquet.add(roseGroup);

      addStemToBouquet(bouquet, {
        pos,
        normal,
        theta,
        sinPhi,
        stemBottomCenter,
        rng,
        stemMaterial,
        foliageMaterial,
      });
    }
  });

  addBouquetGreenery(bouquet, {
    rng,
    domeCenterY,
    domeRadius,
    foliageMaterial,
    fillerBudMaterial,
  });

  addBouquetBow(bouquet, {
    y: -1.08,
    bandRadius: 0.195,
    color: '#e686a3',
  });

  bouquet.position.y = 0.08;
  return bouquet;
}
