import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../utils/rng.js';
import { createPetalGeometry, createCalyxGeometry } from '../scene/geometry.js';
import { addBouquetGreenery, addStemToBouquet } from '../scene/greenery.js';
import { addBouquetBow } from '../scene/bow.js';

/**
 * Builds a 3D sunflower head geometry (golden ray petals + textured dark brown disc).
 */
function createSunflowerHeadGeometry(variantSeed = 1) {
  const rng = createRng(variantSeed);
  const petalParts = [];

  const petalLayers = [
    {
      count: 16,
      width: 0.15,
      height: 0.44,
      tilt: 1.24,
      radius: 0.17,
      yOffset: 0.02,
      inner: new THREE.Color('#e68e09'),
      mid: new THREE.Color('#f9bc1e'),
      edge: new THREE.Color('#ffdf63'),
    },
    {
      count: 16,
      width: 0.16,
      height: 0.48,
      tilt: 1.44,
      radius: 0.18,
      yOffset: 0.0,
      inner: new THREE.Color('#ed9b11'),
      mid: new THREE.Color('#fcc428'),
      edge: new THREE.Color('#ffe578'),
    },
  ];

  petalLayers.forEach((layer, layerIdx) => {
    const step = (Math.PI * 2) / layer.count;
    const phase = layerIdx * (step * 0.5);

    for (let i = 0; i < layer.count; i++) {
      const petal = createPetalGeometry({
        width: layer.width * (0.9 + rng() * 0.18),
        height: layer.height * (0.92 + rng() * 0.15),
        cupDepth: 0.035,
        curlOut: 0.05,
        tiltAngle: layer.tilt + (rng() - 0.5) * 0.12,
        radialOffset: layer.radius,
        innerColor: layer.inner,
        midColor: layer.mid,
        edgeColor: layer.edge,
        uSegs: 6,
        vSegs: 8,
        twist: (rng() - 0.5) * 0.1,
        widthPower: 0.5,
        tipTaperStrength: 0.68,
        dipStrength: 0.0,
      });

      const angle = i * step + phase + (rng() - 0.5) * 0.08;
      petal.rotateY(angle);
      petal.translate(0, layer.yOffset, 0);
      petalParts.push(petal);
    }
  });

  const petalsGeo = mergeGeometries(petalParts, false);
  petalParts.forEach((p) => p.dispose());
  petalsGeo.computeVertexNormals();

  const discGeo = new THREE.SphereGeometry(0.21, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  discGeo.scale(1, 0.45, 1);
  discGeo.translate(0, 0.02, 0);

  const posAttr = discGeo.attributes.position;
  const discColors = new Float32Array(posAttr.count * 3);
  const darkCore = new THREE.Color('#472712');
  const midBrown = new THREE.Color('#6b3e1d');
  const pollenRim = new THREE.Color('#a8681f');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const radial = Math.min(1, Math.hypot(x, z) / 0.21);
    if (radial < 0.68) {
      tmpColor.lerpColors(darkCore, midBrown, radial / 0.68);
    } else {
      tmpColor.lerpColors(midBrown, pollenRim, (radial - 0.68) / 0.32);
    }
    discColors[i * 3] = tmpColor.r;
    discColors[i * 3 + 1] = tmpColor.g;
    discColors[i * 3 + 2] = tmpColor.b;
  }
  discGeo.setAttribute('color', new THREE.BufferAttribute(discColors, 3));

  return { petalsGeo, discGeo };
}

/**
 * Builds the Sunlit Sunflowers bouquet (19 blooms, no vase).
 */
export function buildSunflowersBouquet() {
  const bouquet = new THREE.Group();
  const rng = createRng(8842);

  const petalMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.56,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const discMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.0,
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
    color: new THREE.Color('#7fa14f'),
    roughness: 0.6,
    metalness: 0.02,
  });

  const sunflowerVariants = [
    createSunflowerHeadGeometry(401),
    createSunflowerHeadGeometry(402),
    createSunflowerHeadGeometry(403),
  ];
  const calyxGeo = createCalyxGeometry(7, 0.12, 0.28);

  const domeCenterY = 0.45;
  const domeRadius = 1.44;
  const rings = [
    { phi: 0.0, count: 1 },
    { phi: 0.46, count: 5 },
    { phi: 0.86, count: 7 },
    { phi: 1.22, count: 6 },
  ];
  const stemBottomCenter = new THREE.Vector3(0, -1.95, 0);
  const up = new THREE.Vector3(0, 1, 0);

  rings.forEach((ring, ringIdx) => {
    for (let i = 0; i < ring.count; i++) {
      const theta =
        ring.count === 1
          ? 0
          : (i / ring.count) * Math.PI * 2 + ringIdx * 0.55 + (rng() - 0.5) * 0.16;
      const phi = ring.phi + (ring.count === 1 ? 0 : (rng() - 0.5) * 0.07);

      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);
      const r = domeRadius + (rng() - 0.5) * 0.08;

      const pos = new THREE.Vector3(
        r * sinPhi * Math.cos(theta),
        domeCenterY + r * cosPhi,
        r * sinPhi * Math.sin(theta)
      );

      const flowerGroup = new THREE.Group();
      flowerGroup.position.copy(pos);

      const normal = new THREE.Vector3(
        sinPhi * Math.cos(theta),
        cosPhi,
        sinPhi * Math.sin(theta)
      ).normalize();

      flowerGroup.quaternion.setFromUnitVectors(up, normal);
      flowerGroup.rotateY(rng() * Math.PI * 2);
      flowerGroup.scale.setScalar(0.95 + rng() * 0.18);

      const variant = sunflowerVariants[Math.floor(rng() * sunflowerVariants.length)];
      flowerGroup.add(
        new THREE.Mesh(variant.petalsGeo, petalMaterial),
        new THREE.Mesh(variant.discGeo, discMaterial),
        new THREE.Mesh(calyxGeo, foliageMaterial)
      );
      bouquet.add(flowerGroup);

      addStemToBouquet(bouquet, {
        pos,
        normal,
        theta,
        sinPhi,
        stemBottomCenter,
        rng,
        stemMaterial,
        foliageMaterial,
        radius: 0.031,
      });
    }
  });

  addBouquetGreenery(bouquet, {
    rng,
    domeCenterY,
    domeRadius,
    foliageMaterial,
    fillerBudMaterial,
    leafCount: 24,
    sprigCount: 18,
    leafScaleRange: [1.05, 1.42],
  });

  addBouquetBow(bouquet, {
    y: -1.08,
    bandRadius: 0.205,
    color: '#f2d9b8',
  });

  bouquet.position.y = 0.08;
  return bouquet;
}
