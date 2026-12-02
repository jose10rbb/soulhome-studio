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

function drawWrappedRadial(ctx, size, x, y, r, innerRgba, outerRgba) {
  for (let ox = -size; ox <= size; ox += size) {
    for (let oy = -size; oy <= size; oy += size) {
      const cx = x + ox;
      const cy = y + oy;
      if (cx + r < 0 || cx - r > size || cy + r < 0 || cy - r > size) continue;
      const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
      grad.addColorStop(0, innerRgba);
      grad.addColorStop(1, outerRgba);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function configureTexture(canvas, repeat, isColor) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates seamless procedural microcement textures (albedo, bump, roughness).
 */
export function createMicrocementTextures({
  baseHex = '#DFD5C6',
  repeat = [2.2, 2.2],
  seed = 104729,
} = {}) {
  const size = 512;
  const rng = createRng(seed);
  const base = hexToRgb(baseHex);

  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = size;
  mapCanvas.height = size;
  const mapCtx = mapCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bumpCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d');

  mapCtx.fillStyle = baseHex;
  mapCtx.fillRect(0, 0, size, size);

  bumpCtx.fillStyle = 'rgb(128,128,128)';
  bumpCtx.fillRect(0, 0, size, size);

  // Matte architectural plaster roughness (~0.85)
  roughCtx.fillStyle = 'rgb(218,218,218)';
  roughCtx.fillRect(0, 0, size, size);

  // Broad trowel mottling patches (seamless wrapping)
  for (let i = 0; i < 64; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 45 + rng() * 115;
    const isLight = rng() > 0.48;
    const delta = isLight ? 18 : -19;
    const cr = clampByte(base.r + delta);
    const cg = clampByte(base.g + delta - 1);
    const cb = clampByte(base.b + delta - 2);
    const alpha = 0.09 + rng() * 0.11;

    drawWrappedRadial(
      mapCtx,
      size,
      x,
      y,
      r,
      `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`,
      `rgba(${cr},${cg},${cb},0)`
    );

    const bVal = isLight ? 148 : 108;
    drawWrappedRadial(
      bumpCtx,
      size,
      x,
      y,
      r * 0.85,
      `rgba(${bVal},${bVal},${bVal},0.16)`,
      `rgba(${bVal},${bVal},${bVal},0)`
    );

    const rVal = isLight ? 206 : 232;
    drawWrappedRadial(
      roughCtx,
      size,
      x,
      y,
      r * 0.9,
      `rgba(${rVal},${rVal},${rVal},0.22)`,
      `rgba(${rVal},${rVal},${rVal},0)`
    );
  }

  // Subtle mineral trowel sweeps
  for (let i = 0; i < 42; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 36 + rng() * 75;
    const angle = (rng() - 0.5) * Math.PI;
    const shade = rng() > 0.5 ? 14 : -14;
    const sr = clampByte(base.r + shade);
    const sg = clampByte(base.g + shade);
    const sb = clampByte(base.b + shade);

    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        const cx = x + ox;
        const cy = y + oy;
        if (cx + len < 0 || cx - len > size || cy + len < 0 || cy - len > size) continue;
        mapCtx.save();
        mapCtx.translate(cx, cy);
        mapCtx.rotate(angle);
        mapCtx.strokeStyle = `rgba(${sr},${sg},${sb},0.08)`;
        mapCtx.lineWidth = 4 + rng() * 8;
        mapCtx.lineCap = 'round';
        mapCtx.beginPath();
        mapCtx.moveTo(-len * 0.5, 0);
        mapCtx.quadraticCurveTo(0, (rng() - 0.5) * 14, len * 0.5, 0);
        mapCtx.stroke();
        mapCtx.restore();
      }
    }
  }

  // Fine mineral grain across pixel data
  const mapImg = mapCtx.getImageData(0, 0, size, size);
  const bumpImg = bumpCtx.getImageData(0, 0, size, size);
  const roughImg = roughCtx.getImageData(0, 0, size, size);
  const mData = mapImg.data;
  const bData = bumpImg.data;
  const rData = roughImg.data;

  for (let i = 0; i < mData.length; i += 4) {
    const n = (rng() - 0.5) * 12;
    mData[i] = clampByte(mData[i] + n);
    mData[i + 1] = clampByte(mData[i + 1] + n);
    mData[i + 2] = clampByte(mData[i + 2] + n);

    const bn = clampByte(bData[i] + (rng() - 0.5) * 26);
    bData[i] = bn;
    bData[i + 1] = bn;
    bData[i + 2] = bn;

    const rn = clampByte(rData[i] + (rng() - 0.5) * 18);
    rData[i] = rn;
    rData[i + 1] = rn;
    rData[i + 2] = rn;
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const map = configureTexture(mapCanvas, repeat, true);
  const bumpMap = configureTexture(bumpCanvas, repeat, false);
  const roughnessMap = configureTexture(roughCanvas, repeat, false);

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates fine smooth stone ("piedra lisa") textures for the shower tray.
 */
export function createStoneTrayTextures({
  baseHex = '#f6f6f3',
  repeat = [2, 2],
  seed = 204917,
} = {}) {
  const size = 512;
  const rng = createRng(seed);
  const base = hexToRgb(baseHex);
  const luma = (base.r * 0.299 + base.g * 0.587 + base.b * 0.114) / 255;
  const cloudContrast = luma > 0.7 || luma < 0.2 ? 9 : 12;

  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = size;
  mapCanvas.height = size;
  const mapCtx = mapCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bumpCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d');

  mapCtx.fillStyle = baseHex;
  mapCtx.fillRect(0, 0, size, size);

  bumpCtx.fillStyle = 'rgb(128,128,128)';
  bumpCtx.fillRect(0, 0, size, size);

  // Satin-matte stone roughness (~0.62)
  roughCtx.fillStyle = 'rgb(158,158,158)';
  roughCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 36; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 40 + rng() * 90;
    const dir = rng() > 0.5 ? 1 : -1;
    const cr = clampByte(base.r + dir * cloudContrast);
    const cg = clampByte(base.g + dir * cloudContrast);
    const cb = clampByte(base.b + dir * cloudContrast);

    drawWrappedRadial(
      mapCtx,
      size,
      x,
      y,
      r,
      `rgba(${cr},${cg},${cb},0.075)`,
      `rgba(${cr},${cg},${cb},0)`
    );
  }

  const mapImg = mapCtx.getImageData(0, 0, size, size);
  const bumpImg = bumpCtx.getImageData(0, 0, size, size);
  const roughImg = roughCtx.getImageData(0, 0, size, size);
  const mData = mapImg.data;
  const bData = bumpImg.data;
  const rData = roughImg.data;

  for (let i = 0; i < mData.length; i += 4) {
    const grain = (rng() - 0.5) * 7;
    mData[i] = clampByte(mData[i] + grain);
    mData[i + 1] = clampByte(mData[i + 1] + grain);
    mData[i + 2] = clampByte(mData[i + 2] + grain);

    const bn = clampByte(128 + (rng() - 0.5) * 20);
    bData[i] = bn;
    bData[i + 1] = bn;
    bData[i + 2] = bn;

    const rn = clampByte(158 + (rng() - 0.5) * 24);
    rData[i] = rn;
    rData[i + 1] = rn;
    rData[i + 2] = rn;
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const map = configureTexture(mapCanvas, repeat, true);
  const bumpMap = configureTexture(bumpCanvas, repeat, false);
  const roughnessMap = configureTexture(roughCanvas, repeat, false);

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}
