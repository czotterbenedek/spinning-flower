import * as THREE from 'three';
import { createLeafGeometry, createTaperedStemGeometry } from './geometry.js';

const sharedStemLeafGeo = createLeafGeometry(0.18, 0.36);

/**
 * Adds perimeter rose leaves and collar filler sprigs around the bouquet dome.
 */
export function addBouquetGreenery(bouquet, {
  rng,
  domeCenterY,
  domeRadius,
  foliageMaterial,
  fillerBudMaterial,
  leafCount = 24,
  sprigCount = 22,
  leafScaleRange = [0.95, 1.3],
}) {
  const leafGeo = createLeafGeometry(0.38, 0.72);
  const smallLeafGeo = createLeafGeometry(0.28, 0.54);
  const fillerBudGeo = new THREE.SphereGeometry(0.032, 7, 6);

  for (let i = 0; i < leafCount; i++) {
    const theta = (i / leafCount) * Math.PI * 2 + (rng() - 0.5) * 0.18;
    const phi = 1.24 + (rng() - 0.5) * 0.2;
    const r = domeRadius * 0.88;

    const leafPivot = new THREE.Group();
    leafPivot.position.set(
      r * Math.sin(phi) * Math.cos(theta),
      domeCenterY + r * Math.cos(phi) - 0.08,
      r * Math.sin(phi) * Math.sin(theta)
    );

    leafPivot.rotation.y = -theta + Math.PI * 0.5 + (rng() - 0.5) * 0.35;
    leafPivot.rotation.x = 0.38 + rng() * 0.32;
    leafPivot.rotation.z = (rng() - 0.5) * 0.28;

    const leaf = new THREE.Mesh(i % 2 === 0 ? leafGeo : smallLeafGeo, foliageMaterial);
    const s = leafScaleRange[0] + rng() * (leafScaleRange[1] - leafScaleRange[0]);
    leaf.scale.setScalar(s);
    leafPivot.add(leaf);
    bouquet.add(leafPivot);
  }

  for (let i = 0; i < sprigCount; i++) {
    const theta = (i / sprigCount) * Math.PI * 2 + rng() * 0.25;
    const phi = 1.24 + rng() * 0.24;
    const r = domeRadius * (0.86 + rng() * 0.08);

    const sprig = new THREE.Group();
    sprig.position.set(
      r * Math.sin(phi) * Math.cos(theta),
      domeCenterY + r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta)
    );

    const normal = sprig.position
      .clone()
      .sub(new THREE.Vector3(0, domeCenterY, 0))
      .normalize();
    sprig.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

    for (let b = 0; b < 4; b++) {
      const bud = new THREE.Mesh(fillerBudGeo, fillerBudMaterial);
      bud.position.set(
        (rng() - 0.5) * 0.24,
        0.08 + rng() * 0.18,
        (rng() - 0.5) * 0.24
      );
      bud.scale.setScalar(0.8 + rng() * 0.5);
      sprig.add(bud);
    }
    bouquet.add(sprig);
  }
}

/**
 * Adds a hand-tied spiral stem with optional mid-stem leaf.
 */
export function addStemToBouquet(bouquet, {
  pos,
  normal,
  theta,
  sinPhi,
  stemBottomCenter,
  rng,
  stemMaterial,
  foliageMaterial,
  radius = 0.027,
}) {
  const stemStart = pos.clone().addScaledVector(normal, -0.05);

  const waistTwist = 0.42 + rng() * 0.14;
  const endTwist = waistTwist * 1.55;

  const upperRadius = Math.hypot(stemStart.x, stemStart.z);
  const upperControl = new THREE.Vector3(
    Math.cos(theta + waistTwist * 0.25) * (upperRadius * 0.78 + 0.05),
    THREE.MathUtils.lerp(stemStart.y, -1.05, 0.35),
    Math.sin(theta + waistTwist * 0.25) * (upperRadius * 0.78 + 0.05)
  );

  const waistRadius = (0.08 + rng() * 0.07) * (0.35 + sinPhi * 0.65);
  const waistPoint = new THREE.Vector3(
    Math.cos(theta + waistTwist) * waistRadius,
    -1.08 + (rng() - 0.5) * 0.08,
    Math.sin(theta + waistTwist) * waistRadius
  );

  const endRadius = (0.22 + rng() * 0.12) * (0.3 + sinPhi * 0.75);
  const stemEnd = new THREE.Vector3(
    stemBottomCenter.x + Math.cos(theta + endTwist) * endRadius,
    stemBottomCenter.y + (rng() - 0.5) * 0.24,
    stemBottomCenter.z + Math.sin(theta + endTwist) * endRadius
  );

  const curve = new THREE.CatmullRomCurve3([stemStart, upperControl, waistPoint, stemEnd]);
  const stemGeo = createTaperedStemGeometry(curve, {
    tubularSegments: 20,
    radialSegments: 8,
    radiusTop: radius * 1.12,
    radiusBottom: radius * 0.78,
  });
  bouquet.add(new THREE.Mesh(stemGeo, stemMaterial));

  if (foliageMaterial && sinPhi > 0.35 && rng() < 0.45) {
    const tLeaf = 0.26 + rng() * 0.16;
    const leafPos = curve.getPointAt(tLeaf);
    const leafPivot = new THREE.Group();
    leafPivot.position.copy(leafPos);
    leafPivot.rotation.y = -(theta + waistTwist * 0.4) + Math.PI * 0.5 + (rng() - 0.5) * 0.7;
    leafPivot.rotation.x = 0.45 + rng() * 0.35;
    leafPivot.rotation.z = (rng() - 0.5) * 0.35;

    const stemLeaf = new THREE.Mesh(sharedStemLeafGeo, foliageMaterial);
    stemLeaf.scale.setScalar(0.85 + rng() * 0.35);
    leafPivot.add(stemLeaf);
    bouquet.add(leafPivot);
  }
}
