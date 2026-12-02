import * as THREE from 'three';

function createRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function quintic(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function buildNoiseOctaves(rng, periods, weights) {
  return periods.map((spec, idx) => {
    const periodX = Array.isArray(spec) ? spec[0] : spec;
    const periodY = Array.isArray(spec) ? spec[1] : spec;
    const grid = new Float32Array(periodX * periodY);
    for (let i = 0; i < grid.length; i += 1) {
      grid[i] = rng();
    }
    return {
      periodX,
      periodY,
      weight: weights ? weights[idx] : Math.pow(0.5, idx),
      grid,
    };
  });
}

function tileableValueNoise(u, v, periodX, periodY, grid) {
  const gx = u * periodX;
  const gy = v * periodY;
  const fx0 = Math.floor(gx);
  const fy0 = Math.floor(gy);
  const tx = quintic(gx - fx0);
  const ty = quintic(gy - fy0);

  const ix0 = ((fx0 % periodX) + periodX) % periodX;
  const iy0 = ((fy0 % periodY) + periodY) % periodY;
  const ix1 = (ix0 + 1) % periodX;
  const iy1 = (iy0 + 1) % periodY;

  const v00 = grid[iy0 * periodX + ix0];
  const v10 = grid[iy0 * periodX + ix1];
  const v01 = grid[iy1 * periodX + ix0];
  const v11 = grid[iy1 * periodX + ix1];

  const nx0 = v00 + (v10 - v00) * tx;
  const nx1 = v01 + (v11 - v01) * tx;
  return nx0 + (nx1 - nx0) * ty;
}

function sampleFbm(u, v, octaves) {
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves.length; i += 1) {
    const oct = octaves[i];
    sum += tileableValueNoise(u, v, oct.periodX, oct.periodY, oct.grid) * oct.weight;
    norm += oct.weight;
  }
  return norm > 0 ? sum / norm : 0.5;
}

function heightToNormalImageData(heightField, size, strength) {
  const imgData = new ImageData(size, size);
  const data = imgData.data;

  for (let y = 0; y < size; y += 1) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    const row = y * size;
    const rowM = ym * size;
    const rowP = yp * size;

    for (let x = 0; x < size; x += 1) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const hL = heightField[row + xm];
      const hR = heightField[row + xp];
      const hU = heightField[rowM + x];
      const hD = heightField[rowP + x];

      const nx = -(hR - hL) * strength;
      const ny = (hD - hU) * strength;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (row + x) * 4;
      data[idx] = clampByte((nx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = clampByte((ny * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = clampByte((nz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  return imgData;
}

function createCanvasFromImageData(imgData, size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d').putImageData(imgData, 0, 0);
  return canvas;
}

function configureTexture(canvas, repeat, isColor) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates seamless tileable warm matte microcement textures (albedo, normal, roughness).
 */
export function createMicrocementTextures({
  baseHex = '#D1C3AE',
  repeat = [1, 1],
  seed = 104729,
} = {}) {
  const size = 512;
  const rng = createRng(seed);
  const base = hexToRgb(baseHex);

  const warpU = buildNoiseOctaves(rng, [2, 4, 8], [0.58, 0.28, 0.14]);
  const warpV = buildNoiseOctaves(rng, [2, 4, 8], [0.58, 0.28, 0.14]);
  const mainOctaves = buildNoiseOctaves(rng, [2, 4, 8, 16, 32], [0.36, 0.28, 0.19, 0.11, 0.06]);
  const sweepOctaves = buildNoiseOctaves(rng, [2, 4, 8], [0.52, 0.32, 0.16]);

  const mapImg = new ImageData(size, size);
  const roughImg = new ImageData(size, size);
  const heightField = new Float32Array(size * size);

  const mData = mapImg.data;
  const rData = roughImg.data;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = y * size + x;
      const pIdx = idx * 4;

      const wu = (sampleFbm(u, v, warpU) - 0.5) * 0.24;
      const wv = (sampleFbm(u, v, warpV) - 0.5) * 0.24;

      const cloud = sampleFbm(u + wu, v + wv, mainOctaves);
      // Integer-periodic diagonal coordinates preserve seamless wrapping
      const diagU = u + v + wu * 0.8;
      const diagV = u - v + wv * 0.8;
      const sweep = sampleFbm(diagU, diagV, sweepOctaves);

      // Compensate multi-octave bilinear FBM variance contraction via smooth tanh stretch
      const rawBlend = cloud * 0.72 + sweep * 0.28 - 0.5;
      const blend = Math.tanh(rawBlend * 6.5); // smooth [-1..1]
      const delta = blend * 18;

      mData[pIdx] = clampByte(base.r + delta + (blend > 0 ? 1.5 : -0.5));
      mData[pIdx + 1] = clampByte(base.g + delta * 0.94);
      mData[pIdx + 2] = clampByte(base.b + delta * 0.86);
      mData[pIdx + 3] = 255;

      // Subtle broad trowel height (no noisy speckle)
      heightField[idx] = 0.5 + blend * 0.42;

      // High matte architectural plaster roughness (~0.86 - 0.96)
      const roughVal = clamp01(0.91 - blend * 0.048);
      const rByte = clampByte(roughVal * 255);
      rData[pIdx] = rByte;
      rData[pIdx + 1] = rByte;
      rData[pIdx + 2] = rByte;
      rData[pIdx + 3] = 255;
    }
  }

  const normalImg = heightToNormalImageData(heightField, size, 1.45);

  const map = configureTexture(createCanvasFromImageData(mapImg, size), repeat, true);
  const normalMap = configureTexture(createCanvasFromImageData(normalImg, size), repeat, false);
  const roughnessMap = configureTexture(createCanvasFromImageData(roughImg, size), repeat, false);

  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates seamless smooth honed mineral stone ("piedra lisa") textures for the shower tray.
 */
export function createStoneTrayTextures({
  baseHex = '#f4f3ef',
  repeat = [1, 1],
  seed = 204917,
} = {}) {
  const size = 512;
  const rng = createRng(seed);
  const base = hexToRgb(baseHex);
  const luma = (base.r * 0.299 + base.g * 0.587 + base.b * 0.114) / 255;
  const cloudContrast = luma > 0.72 || luma < 0.22 ? 4.8 : 7.8;

  const warpU = buildNoiseOctaves(rng, [2, 4], [0.65, 0.35]);
  const warpV = buildNoiseOctaves(rng, [2, 4], [0.65, 0.35]);
  const stoneOctaves = buildNoiseOctaves(rng, [2, 4, 8, 16], [0.42, 0.3, 0.18, 0.1]);
  const fineOctaves = buildNoiseOctaves(rng, [24, 48], [0.6, 0.4]);

  const mapImg = new ImageData(size, size);
  const roughImg = new ImageData(size, size);
  const heightField = new Float32Array(size * size);

  const mData = mapImg.data;
  const rData = roughImg.data;
  const baseRough = luma < 0.35 ? 0.77 : 0.72;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = y * size + x;
      const pIdx = idx * 4;

      const wu = (sampleFbm(u, v, warpU) - 0.5) * 0.14;
      const wv = (sampleFbm(u, v, warpV) - 0.5) * 0.14;
      const cloud = sampleFbm(u + wu, v + wv, stoneOctaves);
      const fine = sampleFbm(u, v, fineOctaves);

      const cloudNorm = Math.tanh((cloud - 0.5) * 4.5); // smooth [-1..1]
      const fineNorm = Math.tanh((fine - 0.5) * 4.0);
      const shift = cloudNorm * cloudContrast + fineNorm * 1.4;
      mData[pIdx] = clampByte(base.r + shift);
      mData[pIdx + 1] = clampByte(base.g + shift);
      mData[pIdx + 2] = clampByte(base.b + shift);
      mData[pIdx + 3] = 255;

      // Ultra-soft honed mineral relief (smooth stone, never rough slate)
      heightField[idx] = 0.5 + cloudNorm * 0.25 + fineNorm * 0.1;

      const roughVal = clamp01(baseRough - cloudNorm * 0.038 + fineNorm * 0.015);
      const rByte = clampByte(roughVal * 255);
      rData[pIdx] = rByte;
      rData[pIdx + 1] = rByte;
      rData[pIdx + 2] = rByte;
      rData[pIdx + 3] = 255;
    }
  }

  const normalImg = heightToNormalImageData(heightField, size, 0.52);

  const map = configureTexture(createCanvasFromImageData(mapImg, size), repeat, true);
  const normalMap = configureTexture(createCanvasFromImageData(normalImg, size), repeat, false);
  const roughnessMap = configureTexture(createCanvasFromImageData(roughImg, size), repeat, false);

  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates seamless acid-etched satin frosted glass textures (normal, roughness).
 */
export function createFrostedGlassTextures({
  repeat = [1, 1],
  seed = 319057,
} = {}) {
  const size = 256;
  const rng = createRng(seed);
  const etchOctaves = buildNoiseOctaves(rng, [6, 12, 24, 48], [0.35, 0.3, 0.22, 0.13]);

  const roughImg = new ImageData(size, size);
  const heightField = new Float32Array(size * size);
  const rData = roughImg.data;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = y * size + x;
      const pIdx = idx * 4;

      const nNorm = Math.tanh((sampleFbm(u, v, etchOctaves) - 0.5) * 5.0);
      heightField[idx] = 0.5 + nNorm * 0.45;

      // Satin frosted range: 0.46 - 0.56
      const roughVal = clamp01(0.51 + nNorm * 0.05);
      const rByte = clampByte(roughVal * 255);
      rData[pIdx] = rByte;
      rData[pIdx + 1] = rByte;
      rData[pIdx + 2] = rByte;
      rData[pIdx + 3] = 255;
    }
  }

  const normalImg = heightToNormalImageData(heightField, size, 0.32);

  const normalMap = configureTexture(createCanvasFromImageData(normalImg, size), repeat, false);
  const roughnessMap = configureTexture(createCanvasFromImageData(roughImg, size), repeat, false);

  return {
    normalMap,
    roughnessMap,
    dispose: () => {
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates seamless directional brushed metal textures (normal, roughness).
 */
export function createBrushedMetalTextures({
  baseRoughness = 0.26,
  repeat = [1, 1],
  seed = 441289,
} = {}) {
  const size = 256;
  const rng = createRng(seed);
  const brushOctaves = buildNoiseOctaves(
    rng,
    [
      [2, 32],
      [4, 64],
      [8, 96],
    ],
    [0.45, 0.35, 0.2]
  );

  const roughImg = new ImageData(size, size);
  const heightField = new Float32Array(size * size);
  const rData = roughImg.data;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = y * size + x;
      const pIdx = idx * 4;

      const nNorm = Math.tanh((sampleFbm(u, v, brushOctaves) - 0.5) * 4.5);
      heightField[idx] = 0.5 + nNorm * 0.45;

      const roughVal = Math.max(0.08, Math.min(0.92, baseRoughness + nNorm * 0.055));
      const rByte = clampByte(roughVal * 255);
      rData[pIdx] = rByte;
      rData[pIdx + 1] = rByte;
      rData[pIdx + 2] = rByte;
      rData[pIdx + 3] = 255;
    }
  }

  const normalImg = heightToNormalImageData(heightField, size, 0.65);

  const normalMap = configureTexture(createCanvasFromImageData(normalImg, size), repeat, false);
  const roughnessMap = configureTexture(createCanvasFromImageData(roughImg, size), repeat, false);

  return {
    normalMap,
    roughnessMap,
    dispose: () => {
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

function projectTriplanarUV(px, py, pz, nx, ny, nz, tileSizeM, ox, oy, oz) {
  const ax = Math.abs(nx);
  const ay = Math.abs(ny);
  const az = Math.abs(nz);

  if (ay >= ax && ay >= az) {
    return [(px + ox) / tileSizeM, (pz + oz) / tileSizeM];
  }
  if (ax >= ay && ax >= az) {
    return [(pz + oz) / tileSizeM, (py + oy) / tileSizeM];
  }
  return [(px + ox) / tileSizeM, (py + oy) / tileSizeM];
}

/**
 * Projects real-world metric UVs onto a BoxGeometry or non-indexed ExtrudeGeometry
 * so textures tile uniformly without stretching across variable dimensions.
 */
export function applyMetricBoxUVs(geometry, tileSizeM = 1.0, offset = [0, 0, 0]) {
  const pos = geometry.attributes.position;
  if (!pos) return geometry;

  let norm = geometry.attributes.normal;
  if (!norm) {
    geometry.computeVertexNormals();
    norm = geometry.attributes.normal;
  }

  const count = pos.count;
  const uvs = new Float32Array(count * 2);
  const [ox, oy, oz] = offset;

  if (geometry.index) {
    for (let i = 0; i < count; i += 1) {
      const [u, v] = projectTriplanarUV(
        pos.getX(i),
        pos.getY(i),
        pos.getZ(i),
        norm.getX(i),
        norm.getY(i),
        norm.getZ(i),
        tileSizeM,
        ox,
        oy,
        oz
      );
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = v;
    }
  } else {
    for (let i = 0; i + 2 < count; i += 3) {
      const x0 = pos.getX(i);
      const y0 = pos.getY(i);
      const z0 = pos.getZ(i);

      const e1x = pos.getX(i + 1) - x0;
      const e1y = pos.getY(i + 1) - y0;
      const e1z = pos.getZ(i + 1) - z0;

      const e2x = pos.getX(i + 2) - x0;
      const e2y = pos.getY(i + 2) - y0;
      const e2z = pos.getZ(i + 2) - z0;

      let fnx = e1y * e2z - e1z * e2y;
      let fny = e1z * e2x - e1x * e2z;
      let fnz = e1x * e2y - e1y * e2x;

      if (fnx === 0 && fny === 0 && fnz === 0) {
        fnx = norm.getX(i);
        fny = norm.getY(i);
        fnz = norm.getZ(i);
      }

      for (let k = 0; k < 3; k += 1) {
        const vi = i + k;
        const [u, v] = projectTriplanarUV(
          pos.getX(vi),
          pos.getY(vi),
          pos.getZ(vi),
          fnx,
          fny,
          fnz,
          tileSizeM,
          ox,
          oy,
          oz
        );
        uvs[vi * 2] = u;
        uvs[vi * 2 + 1] = v;
      }
    }
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.attributes.uv.needsUpdate = true;
  return geometry;
}

/**
 * Projects real-world cylindrical arc-length UVs onto extruded curved glass panels.
 */
export function applyCurvedArcMetricUVs(geometry, radius, tileSizeM = 1.0) {
  const pos = geometry.attributes.position;
  if (!pos) return geometry;

  let norm = geometry.attributes.normal;
  if (!norm) {
    geometry.computeVertexNormals();
    norm = geometry.attributes.normal;
  }

  const count = pos.count;
  const uvs = new Float32Array(count * 2);

  for (let i = 0; i + 2 < count; i += 3) {
    const x0 = pos.getX(i);
    const y0 = pos.getY(i);
    const z0 = pos.getZ(i);

    const e1x = pos.getX(i + 1) - x0;
    const e1y = pos.getY(i + 1) - y0;
    const e1z = pos.getZ(i + 1) - z0;

    const e2x = pos.getX(i + 2) - x0;
    const e2y = pos.getY(i + 2) - y0;
    const e2z = pos.getZ(i + 2) - z0;

    let fnx = e1y * e2z - e1z * e2y;
    let fny = e1z * e2x - e1x * e2z;
    let fnz = e1x * e2y - e1y * e2x;

    const len = Math.hypot(fnx, fny, fnz);
    const absNz = len > 0 ? Math.abs(fnz / len) : Math.abs(norm.getZ(i));

    for (let k = 0; k < 3; k += 1) {
      const vi = i + k;
      const vx = pos.getX(vi);
      const vy = pos.getY(vi);
      const vz = pos.getZ(vi);

      if (absNz >= 0.7) {
        uvs[vi * 2] = vx / tileSizeM;
        uvs[vi * 2 + 1] = vy / tileSizeM;
      } else {
        const angle = Math.atan2(-vy, vx);
        uvs[vi * 2] = (angle * radius) / tileSizeM;
        uvs[vi * 2 + 1] = vz / tileSizeM;
      }
    }
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.attributes.uv.needsUpdate = true;
  return geometry;
}
