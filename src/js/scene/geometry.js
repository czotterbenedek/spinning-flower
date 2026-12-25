import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Creates a single cupped petal BufferGeometry with vertex colors.
 */
export function createPetalGeometry({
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
    const v = iv / vSegs;

    const widthProfile = Math.sin(Math.pow(v, widthPower) * Math.PI * 0.92);
    const tipTaper = v > 0.85 ? 1 - Math.pow((v - 0.85) / 0.15, 2) * tipTaperStrength : 1;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1;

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
 * Creates a green calyx (sepals) for the base of each flower.
 */
export function createCalyxGeometry(sepalCount = 5, radius = 0.05, sepalHeight = 0.24) {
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
export function createLeafGeometry(width = 0.34, length = 0.62) {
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
 * Creates a smoothly tapered, vertex-colored stem geometry along a 3D curve
 * with a subtle receptacle swell at the top and a solid cut-stem cap at the bottom.
 */
export function createTaperedStemGeometry(curve, {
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

/**
 * Builds a flat, softly arched satin ribbon strip along a 3D curve with
 * variable width, vertex shading, and optional swallowtail V-notch at the end.
 */
export function createSatinRibbonGeometry(curve, {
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

    widthDir.crossVectors(tangent, facing);
    if (widthDir.lengthSq() < 0.001) {
      widthDir.set(1, 0, 0);
    } else {
      widthDir.normalize();
    }
    normalDir.crossVectors(widthDir, tangent).normalize();

    const w = getWidth(t);

    for (let j = 0; j <= widthSegments; j++) {
      const u = (j / widthSegments) * 2 - 1;
      const offsetAcross = u * (w * 0.5);
      const pillowArch = (1 - u * u) * arch;

      const pt = P.clone()
        .addScaledVector(widthDir, offsetAcross)
        .addScaledVector(normalDir, pillowArch);

      if (swallowtail > 0 && t > 0.85) {
        const endBlend = (t - 0.85) / 0.15;
        const notch = (1 - Math.abs(u)) * swallowtail * endBlend;
        pt.addScaledVector(tangent, -notch);
      }

      positions.push(pt.x, pt.y, pt.z);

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
