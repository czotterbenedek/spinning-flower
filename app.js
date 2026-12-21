import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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

// Seeded PRNG for consistent, organic bouquet layouts
function createRng(seed = 4219) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Creates a single cupped petal BufferGeometry with vertex colors.
 */
function createPetalGeometry({
  width = 0.34,
  height = 0.44,
  cupDepth = 0.14,
  curlOut = 0.08,
  tiltAngle = 0.4,
  radialOffset = 0.06,
  innerColor = new THREE.Color('#e3648a'),
  midColor = new THREE.Color('#f7a9bf'),
  edgeColor = new THREE.Color('#fde2eb'),
  uSegs = 10,
  vSegs = 12,
  twist = 0,
  widthPower = 0.65,
  tipTaperStrength = 0.32,
  dipStrength = 0.045,
}) {
  const positions = [];
  const colors = [];
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = base, 1 = tip

    const widthProfile = Math.sin(Math.pow(v, widthPower) * Math.PI * 0.92);
    const tipTaper = v > 0.85 ? 1 - Math.pow((v - 0.85) / 0.15, 2) * tipTaperStrength : 1;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1; // -1 .. +1

      const x = u * (width * 0.5) * widthProfile * tipTaper;
      let y = v * height;

      const centerDip = Math.exp(-u * u * 6) * Math.max(0, v - 0.88) * dipStrength * height;
      y -= centerDip;

      const cup = (1 - u * u) * Math.sin(v * Math.PI) * cupDepth;
      const rimCurl = v > 0.68 ? Math.pow((v - 0.68) / 0.32, 2) * curlOut * (0.6 + 0.4 * Math.abs(u)) : 0;
      const z = radialOffset + cup - rimCurl;

      const cosT = Math.cos(tiltAngle);
      const sinT = Math.sin(tiltAngle);
      const ty = y * cosT - z * sinT;
      const tz = y * sinT + z * cosT;

      const tw = twist * v;
      const rx = x * Math.cos(tw) - tz * Math.sin(tw);
      const rz = x * Math.sin(tw) + tz * Math.cos(tw);

      positions.push(rx, ty, rz);

      const c = new THREE.Color();
      if (v < 0.45) {
        c.lerpColors(innerColor, midColor, v / 0.45);
      } else {
        c.lerpColors(midColor, edgeColor, (v - 0.45) / 0.55);
      }
      const edgeMix = Math.pow(Math.abs(u), 2) * 0.25 * v;
      c.lerp(edgeColor, edgeMix);

      colors.push(c.r, c.g, c.b);
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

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
 * Builds a 3D sunflower head geometry (golden ray petals + textured dark brown disc).
 */
function createSunflowerHeadGeometry(variantSeed = 1) {
  const rng = createRng(variantSeed);
  const petalParts = [];

  // Two staggered rings of elongated golden ray petals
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

  // Domed seed disc with dark chocolate center and warm golden-brown pollen rim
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
 * Creates a green calyx (sepals) for the base of each flower.
 */
function createCalyxGeometry(sepalCount = 5, radius = 0.05, sepalHeight = 0.24) {
  const parts = [];
  for (let i = 0; i < sepalCount; i++) {
    const sepal = createPetalGeometry({
      width: 0.12,
      height: sepalHeight,
      cupDepth: 0.04,
      curlOut: 0.06,
      tiltAngle: 1.15,
      radialOffset: radius,
      innerColor: new THREE.Color('#2c5526'),
      midColor: new THREE.Color('#3c6e33'),
      edgeColor: new THREE.Color('#518542'),
      uSegs: 4,
      vSegs: 6,
    });
    sepal.rotateY((i * Math.PI * 2) / sepalCount);
    sepal.translate(0, -0.03, 0);
    parts.push(sepal);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/**
 * Creates a pointed leaf with a subtle midrib fold.
 */
function createLeafGeometry(width = 0.34, length = 0.62) {
  const uSegs = 6;
  const vSegs = 8;
  const positions = [];
  const colors = [];
  const indices = [];

  const baseColor = new THREE.Color('#274f22');
  const midColor = new THREE.Color('#386a2f');
  const tipColor = new THREE.Color('#4c833f');

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const profile = Math.sin(Math.pow(v, 0.72) * Math.PI);

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1;
      const x = u * (width * 0.5) * profile;
      const z = v * length;
      const arch = -Math.pow(v, 1.8) * 0.12;
      const crease = Math.abs(u) * 0.035 * Math.sin(v * Math.PI);
      const y = arch + crease;

      positions.push(x, y, z);

      const c = new THREE.Color();
      if (v < 0.5) {
        c.lerpColors(baseColor, midColor, v * 2);
      } else {
        c.lerpColors(midColor, tipColor, (v - 0.5) * 2);
      }
      colors.push(c.r, c.g, c.b);
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared helper to add gathered green stems, perimeter leaves, and collar filler sprigs.
 */
function addBouquetGreenery(bouquet, {
  rng,
  domeCenterY,
  domeRadius,
  stemBottomCenter,
  foliageMaterial,
  stemMaterial,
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
 * Creates a smoothly tapered, vertex-colored stem geometry along a 3D curve
 * with a subtle receptacle swell at the top and a solid cut-stem cap at the bottom.
 */
function createTaperedStemGeometry(curve, {
  tubularSegments = 20,
  radialSegments = 8,
  radiusTop = 0.03,
  radiusBottom = 0.021,
  topColor = new THREE.Color('#4f823b'),
  midColor = new THREE.Color('#325c26'),
  bottomColor = new THREE.Color('#467135'),
} = {}) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const colors = [];
  const indices = [];
  const vertex = new THREE.Vector3();
  const c = new THREE.Color();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const P = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Subtle swelling right beneath the flower calyx, then gentle taper
    const swell = Math.exp(-t * 14) * 0.28;
    const radius = THREE.MathUtils.lerp(radiusTop, radiusBottom, t) * (1 + swell);

    if (t < 0.55) {
      c.lerpColors(topColor, midColor, t / 0.55);
    } else {
      c.lerpColors(midColor, bottomColor, (t - 0.55) / 0.45);
    }

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      vertex.x = P.x + radius * (cos * N.x + sin * B.x);
      vertex.y = P.y + radius * (cos * N.y + sin * B.y);
      vertex.z = P.z + radius * (cos * N.z + sin * B.z);

      positions.push(vertex.x, vertex.y, vertex.z);
      colors.push(c.r, c.g, c.b);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = (radialSegments + 1) * i + j;
      const b = (radialSegments + 1) * (i + 1) + j;
      const cIdx = (radialSegments + 1) * (i + 1) + (j + 1);
      const d = (radialSegments + 1) * i + (j + 1);
      indices.push(a, b, d, b, cIdx, d);
    }
  }

  // Solid cut-end cap at the bottom of the stem
  const endPoint = curve.getPointAt(1);
  const centerIdx = positions.length / 3;
  positions.push(endPoint.x, endPoint.y, endPoint.z);
  colors.push(bottomColor.r * 1.15, bottomColor.g * 1.15, bottomColor.b * 1.15);

  const lastRingStart = (radialSegments + 1) * tubularSegments;
  for (let j = 0; j < radialSegments; j++) {
    indices.push(lastRingStart + j, centerIdx, lastRingStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const sharedStemLeafGeo = createLeafGeometry(0.18, 0.36);

function addStemToBouquet(bouquet, {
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
  // Start just inside the calyx base
  const stemStart = pos.clone().addScaledVector(normal, -0.05);

  // Hand-tied florist spiral: stems curve outward, gather into a twisted waist, then flare softly at the cut ends
  const spiralDir = 1;
  const waistTwist = spiralDir * (0.42 + rng() * 0.14);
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

  // Add a delicate small leaf along ~45% of outer/mid stems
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

/**
 * Builds a flat, softly arched satin ribbon strip along a 3D curve with
 * variable width, vertex shading, and optional swallowtail V-notch at the end.
 */
function createSatinRibbonGeometry(curve, {
  tubularSegments = 28,
  widthSegments = 6,
  getWidth = () => 0.12,
  arch = 0.012,
  swallowtail = 0,
  baseColor = new THREE.Color('#e686a3'),
  creaseColor = new THREE.Color('#b85877'),
  highlightColor = new THREE.Color('#f7bfd0'),
  facing = new THREE.Vector3(0, 0, 1),
} = {}) {
  const positions = [];
  const colors = [];
  const indices = [];

  const tangent = new THREE.Vector3();
  const widthDir = new THREE.Vector3();
  const normalDir = new THREE.Vector3();
  const c = new THREE.Color();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const P = curve.getPointAt(t);
    curve.getTangentAt(t, tangent).normalize();

    // Keep the flat face of the ribbon oriented cleanly toward the viewer
    widthDir.crossVectors(tangent, facing);
    if (widthDir.lengthSq() < 0.001) {
      widthDir.set(1, 0, 0);
    } else {
      widthDir.normalize();
    }
    normalDir.crossVectors(widthDir, tangent).normalize();

    const w = getWidth(t);

    for (let j = 0; j <= widthSegments; j++) {
      const u = (j / widthSegments) * 2 - 1; // -1 .. +1
      const offsetAcross = u * (w * 0.5);
      const pillowArch = (1 - u * u) * arch;

      const pt = P.clone()
        .addScaledVector(widthDir, offsetAcross)
        .addScaledVector(normalDir, pillowArch);

      // Optional V-notch swallowtail cut at the end of ribbon tails
      if (swallowtail > 0 && t > 0.85) {
        const endBlend = (t - 0.85) / 0.15;
        const notch = (1 - Math.abs(u)) * swallowtail * endBlend;
        pt.addScaledVector(tangent, -notch);
      }

      positions.push(pt.x, pt.y, pt.z);

      // Subtle satin fold shading: deeper near knot (t=0/1 on loops), brighter in middle
      const foldShade = Math.sin(t * Math.PI);
      c.lerpColors(creaseColor, baseColor, 0.35 + 0.65 * foldShade);
      c.lerp(highlightColor, (1 - u * u) * 0.25 * foldShade);
      colors.push(c.r, c.g, c.b);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < widthSegments; j++) {
      const a = i * (widthSegments + 1) + j;
      const b = a + 1;
      const cIdx = a + (widthSegments + 1);
      const d = cIdx + 1;
      indices.push(a, b, d, a, d, cIdx);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Adds a 3D satin ribbon wrap and sculpted bow around the pinched waist of the stems.
 */
function addBouquetBow(bouquet, {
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

  // 1. Wrapped satin band hugging the gathered stems
  const bandGeo = new THREE.CylinderGeometry(bandRadius, bandRadius * 1.03, 0.105, 28, 1, false);
  bowGroup.add(new THREE.Mesh(bandGeo, bandMat));

  // Subtle folded trim ridges along top and bottom of the band
  const trimGeo = new THREE.TorusGeometry(bandRadius + 0.002, 0.011, 8, 28);
  trimGeo.rotateX(Math.PI * 0.5);
  const topTrim = new THREE.Mesh(trimGeo, bandMat);
  topTrim.position.y = 0.046;
  const botTrim = new THREE.Mesh(trimGeo, bandMat);
  botTrim.position.y = -0.046;
  bowGroup.add(topTrim, botTrim);

  // 2. Pinched fabric center knot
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

  // 3. Left & right wide, pinched satin bow loops + swallowtail ribbons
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

    // Flowing ribbon tails with V-notched swallowtail ends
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

/**
 * Bouquet 1: Blush Pink Roses (27 blooms, no vase).
 */
function buildRosesBouquet() {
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
    stemBottomCenter,
    foliageMaterial,
    stemMaterial,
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

/**
 * Bouquet 2: Sunlit Sunflowers (19 blooms, no vase).
 */
function buildSunflowersBouquet() {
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
    stemBottomCenter,
    foliageMaterial,
    stemMaterial,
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

/**
 * Creates a soft radial glow texture for ambient sunlight sparkles.
 */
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

// Scene setup
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  40,
  window.innerWidth / window.innerHeight,
  0.1,
  50
);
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
const hemiLight = new THREE.HemisphereLight(0xfff8f2, 0xd9a8b8, 1.25);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff2e0, 1.75);
keyLight.position.set(4, 6, 4.5);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xffdbe8, 0.95);
rimLight.position.set(-4.5, 3.5, -4);
scene.add(rimLight);

const fillLight = new THREE.PointLight(0xffd0df, 0.65, 14);
fillLight.position.set(0, -1.2, 3.5);
scene.add(fillLight);

// Bouquet catalog & lazy cache
const BOUQUET_CATALOG = {
  'blush-roses': {
    subtitle: 'Blush Pink Roses',
    title: 'For You, Always',
    builder: buildRosesBouquet,
    group: null,
  },
  sunflowers: {
    subtitle: 'Sunlit Sunflowers',
    title: 'You Are My Sunshine',
    builder: buildSunflowersBouquet,
    group: null,
  },
};

let activeBouquetGroup = null;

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
const defaultTarget = new THREE.Vector3(0, 0.55, 0);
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

// State
let isStageVisible = false;
let isSpinning = true;
let entranceProgress = 0;
let hintTimeoutId = null;

function adjustCameraForAspect() {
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

  if (!isStageVisible) {
    camera.position.copy(defaultCameraPos);
    controls.target.copy(defaultTarget);
    controls.update();
  }

  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}

adjustCameraForAspect();
window.addEventListener('resize', adjustCameraForAspect);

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

  camera.position.copy(defaultCameraPos);
  controls.target.copy(defaultTarget);
  controls.autoRotate = isSpinning;
  controls.update();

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

resetViewBtn.addEventListener('click', () => {
  camera.position.copy(defaultCameraPos);
  controls.target.copy(defaultTarget);
  controls.update();
});

// Animation loop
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

  const posAttr = sparkleGeo.attributes.position;
  for (let i = 0; i < sparkleCount; i++) {
    let y = posAttr.getY(i) + sparkleSpeeds[i] * delta;
    if (y > 2.4) y = -2.0;
    posAttr.setY(i, y);
  }
  posAttr.needsUpdate = true;
  sparkles.rotation.y = elapsed * 0.06;

  controls.update();
  renderer.render(scene, camera);
}

animate();
