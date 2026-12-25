import * as THREE from 'three';
import { createSatinRibbonGeometry } from './geometry.js';

/**
 * Adds a 3D satin ribbon wrap and sculpted bow around the pinched waist of the stems.
 */
export function addBouquetBow(bouquet, {
  y = -1.08,
  bandRadius = 0.195,
  color = '#e686a3',
} = {}) {
  const bowGroup = new THREE.Group();
  bowGroup.position.y = y;

  const baseColor = new THREE.Color(color);
  const creaseColor = baseColor.clone().multiplyScalar(0.72);
  const highlightColor = baseColor.clone().lerp(new THREE.Color('#ffffff'), 0.42);

  const ribbonMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.04,
    sheen: 0.85,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color('#ffffff'),
    side: THREE.DoubleSide,
  });

  const bandMat = new THREE.MeshPhysicalMaterial({
    color: baseColor,
    roughness: 0.36,
    metalness: 0.04,
    sheen: 0.85,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color('#ffffff'),
  });

  const bandGeo = new THREE.CylinderGeometry(bandRadius, bandRadius * 1.03, 0.105, 28, 1, false);
  bowGroup.add(new THREE.Mesh(bandGeo, bandMat));

  const trimGeo = new THREE.TorusGeometry(bandRadius + 0.002, 0.011, 8, 28);
  trimGeo.rotateX(Math.PI * 0.5);
  const topTrim = new THREE.Mesh(trimGeo, bandMat);
  topTrim.position.y = 0.046;
  const botTrim = new THREE.Mesh(trimGeo, bandMat);
  botTrim.position.y = -0.046;
  bowGroup.add(topTrim, botTrim);

  const knotCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.058, bandRadius - 0.01),
    new THREE.Vector3(0, 0.02, bandRadius + 0.042),
    new THREE.Vector3(0, -0.02, bandRadius + 0.042),
    new THREE.Vector3(0, -0.058, bandRadius - 0.01),
  ]);
  const knotGeo = createSatinRibbonGeometry(knotCurve, {
    tubularSegments: 14,
    widthSegments: 6,
    getWidth: (t) => 0.068 + Math.sin(t * Math.PI) * 0.024,
    arch: 0.016,
    baseColor,
    creaseColor,
    highlightColor,
    facing: new THREE.Vector3(0, 0, 1),
  });
  bowGroup.add(new THREE.Mesh(knotGeo, ribbonMat));

  [-1, 1].forEach((side) => {
    const loopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.02, 0.015, bandRadius + 0.02),
      new THREE.Vector3(side * 0.16, 0.135, bandRadius + 0.075),
      new THREE.Vector3(side * 0.36, 0.085, bandRadius + 0.045),
      new THREE.Vector3(side * 0.35, -0.055, bandRadius + 0.01),
      new THREE.Vector3(side * 0.16, -0.07, bandRadius + 0.025),
      new THREE.Vector3(side * 0.02, -0.015, bandRadius + 0.015),
    ]);

    const loopGeo = createSatinRibbonGeometry(loopCurve, {
      tubularSegments: 32,
      widthSegments: 6,
      getWidth: (t) => 0.036 + Math.pow(Math.sin(t * Math.PI), 0.75) * 0.115,
      arch: 0.014,
      baseColor,
      creaseColor,
      highlightColor,
      facing: new THREE.Vector3(0, 0, 1),
    });
    bowGroup.add(new THREE.Mesh(loopGeo, ribbonMat));

    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.025, -0.02, bandRadius + 0.018),
      new THREE.Vector3(side * 0.095, -0.20, bandRadius + 0.065),
      new THREE.Vector3(side * 0.175, -0.42, bandRadius + 0.04),
      new THREE.Vector3(side * 0.245, -0.66, bandRadius + 0.085),
    ]);

    const tailGeo = createSatinRibbonGeometry(tailCurve, {
      tubularSegments: 22,
      widthSegments: 6,
      getWidth: (t) => 0.048 + t * 0.052,
      arch: 0.008,
      swallowtail: 0.055,
      baseColor,
      creaseColor,
      highlightColor,
      facing: new THREE.Vector3(0, 0, 1),
    });
    bowGroup.add(new THREE.Mesh(tailGeo, ribbonMat));
  });

  bouquet.add(bowGroup);
}
