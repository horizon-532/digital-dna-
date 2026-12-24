import * as THREE from 'three';
import { PlanetAppearance } from '../types/universe';

interface PlanetTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  ringMap?: THREE.CanvasTexture;
}

const textureCache = new Map<string, PlanetTextureSet>();
let cachedSunHalo: THREE.CanvasTexture | null = null;
let cachedStarSprite: THREE.CanvasTexture | null = null;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Fast tileable 2D value noise using periodic x wrap so equirectangular planets have zero seam
function hash2(ix: number, iy: number, periodX: number, seed: number): number {
  const wx = ((ix % periodX) + periodX) % periodX;
  const n = Math.sin(wx * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoisePeriodic(x: number, y: number, periodX: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy, periodX, seed);
  const b = hash2(ix + 1, iy, periodX, seed);
  const c = hash2(ix, iy + 1, periodX, seed);
  const d = hash2(ix + 1, iy + 1, periodX, seed);

  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

function fbmPeriodic(u: number, v: number, baseFreqX: number, seed: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freqX = baseFreqX;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoisePeriodic(u * freqX, v * freqX * 0.5, freqX, seed + i * 17);
    norm += amp;
    freqX *= 2;
    amp *= 0.5;
  }
  return sum / norm;
}

function createRingTexture(ringColor: string, seed: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  const [r, g, b] = hexToRgb(ringColor);

  const image = ctx.createImageData(size, 16);
  for (let x = 0; x < size; x++) {
    const t = x / (size - 1);
    const edgeFade = smoothstep(0.0, 0.14, t) * (1 - smoothstep(0.84, 1.0, t));
    const bandA = Math.sin(t * 42 + seed * 0.1) * 0.5 + 0.5;
    const bandB = Math.sin(t * 115 + seed * 0.37) * 0.5 + 0.5;
    const cassiniGap = 1 - smoothstep(0.56, 0.61, t) * (1 - smoothstep(0.64, 0.69, t)) * 0.78;
    const alpha = clamp(edgeFade * (0.3 + bandA * 0.45 + bandB * 0.25) * cassiniGap, 0, 1);

    const tone = 0.72 + bandA * 0.28;
    const cr = clamp(Math.round(r * tone), 0, 255);
    const cg = clamp(Math.round(g * tone), 0, 255);
    const cb = clamp(Math.round(b * tone), 0, 255);
    const ca = Math.round(alpha * 215);

    for (let y = 0; y < 16; y++) {
      const idx = (y * size + x) * 4;
      image.data[idx] = cr;
      image.data[idx + 1] = cg;
      image.data[idx + 2] = cb;
      image.data[idx + 3] = ca;
    }
  }
  ctx.putImageData(image, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function getPlanetTextures(planet: PlanetAppearance): PlanetTextureSet {
  const key = `${planet.archetype}:${planet.primaryColor}:${planet.secondaryColor}:${planet.textureSeed}:${planet.hasRings ? planet.ringColor : 'nr'}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const width = 512;
  const height = 256;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const colorCtx = colorCanvas.getContext('2d')!;
  const colorImg = colorCtx.createImageData(width, height);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bumpCtx = bumpCanvas.getContext('2d')!;
  const bumpImg = bumpCtx.createImageData(width, height);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(width, height);

  const [pR, pG, pB] = hexToRgb(planet.primaryColor);
  const [sR, sG, sB] = hexToRgb(planet.secondaryColor);
  const [aR, aG, aB] = hexToRgb(planet.atmosphereColor);
  const seed = planet.textureSeed % 1000;

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    const lat = Math.abs(v - 0.5) * 2; // 0 equator -> 1 pole
    const polarCap = smoothstep(0.76, 0.94, lat);

    for (let x = 0; x < width; x++) {
      const u = x / width;
      const idx = (y * width + x) * 4;

      const base = fbmPeriodic(u, v, 6, seed, 4);
      const detail = fbmPeriodic(u, v, 14, seed + 53, 3);
      let r = pR;
      let g = pG;
      let b = pB;
      let bump = base;
      let rough = 0.72;

      if (planet.archetype === 'gas-giant') {
        const warp = (detail - 0.5) * 0.08;
        const band = Math.sin((v + warp) * Math.PI * 11 + base * 2.1) * 0.5 + 0.5;
        const fineBand = Math.sin((v + warp * 0.6) * Math.PI * 24) * 0.5 + 0.5;
        const blend = clamp(band * 0.72 + fineBand * 0.28, 0, 1);

        r = lerp(pR, sR, blend);
        g = lerp(pG, sG, blend);
        b = lerp(pB, sB, blend);

        // Subtle storm swirl highlight
        const stormDist = Math.hypot((u - 0.36) * 2.6, (v - 0.62) * 6.5);
        if (stormDist < 0.25) {
          const sMix = 1 - stormDist / 0.25;
          r = lerp(r, Math.min(255, sR + 40), sMix * 0.45);
          g = lerp(g, Math.min(255, sG + 32), sMix * 0.4);
          b = lerp(b, Math.min(255, sB + 45), sMix * 0.45);
        }

        // Darken poles slightly
        r = lerp(r, pR * 0.55, polarCap * 0.65);
        g = lerp(g, pG * 0.55, polarCap * 0.65);
        b = lerp(b, pB * 0.65, polarCap * 0.65);

        bump = blend * 0.3 + detail * 0.15;
        rough = 0.78;
      } else if (planet.archetype === 'oceanic' || planet.archetype === 'terrestrial') {
        const elev = base * 0.78 + detail * 0.22;
        const isLand = elev > 0.52;

        if (isLand) {
          const h = smoothstep(0.52, 0.85, elev);
          r = lerp(sR * 0.58, sR * 1.05, h);
          g = lerp(sG * 0.62, sG * 1.02, h);
          b = lerp(sB * 0.55, sB * 0.9, h);
          bump = 0.55 + h * 0.45;
          rough = 0.82;
        } else {
          const depth = smoothstep(0.2, 0.52, elev);
          r = lerp(pR * 0.45, pR * 1.15, depth);
          g = lerp(pG * 0.5, pG * 1.15, depth);
          b = lerp(pB * 0.62, pB * 1.18, depth);
          bump = 0.22;
          rough = 0.26;
        }

        // Subtle cloud wisps
        const clouds = fbmPeriodic(u + 0.13, v, 8, seed + 199, 3);
        const cloudMask = smoothstep(0.61, 0.82, clouds) * 0.46;
        r = lerp(r, 232, cloudMask);
        g = lerp(g, 240, cloudMask);
        b = lerp(b, 250, cloudMask);

        // Ice poles
        r = lerp(r, 214, polarCap * 0.82);
        g = lerp(g, 226, polarCap * 0.82);
        b = lerp(b, 240, polarCap * 0.82);
      } else if (planet.archetype === 'nebula-blue' || planet.archetype === 'ringed-amber') {
        const ridge = Math.abs(base - 0.5) * 2;
        const mix = clamp(ridge * 0.72 + detail * 0.38, 0, 1);
        r = lerp(pR, sR, mix);
        g = lerp(pG, sG, mix);
        b = lerp(pB, sB, mix);

        // Crisp luminous tectonic veins
        const vein = smoothstep(0.76, 0.91, detail);
        r = lerp(r, aR, vein * 0.45);
        g = lerp(g, aG, vein * 0.45);
        b = lerp(b, aB, vein * 0.5);

        bump = mix;
        rough = lerp(0.68, 0.38, vein);
      } else if (planet.archetype === 'volcanic') {
        const elev = base * 0.7 + detail * 0.3;
        const magma = 1 - smoothstep(0.32, 0.46, elev);
        r = lerp(pR * 0.42, 248, magma * 0.88);
        g = lerp(pG * 0.38, 152, magma * 0.78);
        b = lerp(pB * 0.35, 34, magma * 0.45);
        // Mineral ridges
        const ash = smoothstep(0.55, 0.88, elev);
        r = lerp(r, sR * 0.65, ash * 0.5);
        g = lerp(g, sG * 0.58, ash * 0.5);
        b = lerp(b, sB * 0.5, ash * 0.5);
        bump = elev;
        rough = lerp(0.86, 0.35, magma);
      } else if (planet.archetype === 'ice-world') {
        const crack = Math.abs(detail - 0.5) * 2;
        const frost = smoothstep(0.25, 0.82, base);
        r = lerp(pR, sR, frost);
        g = lerp(pG, sG, frost);
        b = lerp(pB, sB, frost);
        const fracture = 1 - smoothstep(0.02, 0.14, crack);
        r = lerp(r, aR, fracture * 0.36);
        g = lerp(g, aG, fracture * 0.36);
        b = lerp(b, aB, fracture * 0.42);
        bump = 0.35 + frost * 0.55 - fracture * 0.25;
        rough = lerp(0.28, 0.62, frost);
      } else {
        // Arid / rocky world with dust basins and subtle craters
        const h = clamp(base * 0.74 + detail * 0.26, 0, 1);
        r = lerp(pR * 0.68, sR * 1.04, h);
        g = lerp(pG * 0.65, sG * 1.0, h);
        b = lerp(pB * 0.62, sB * 0.96, h);
        r = lerp(r, 200, polarCap * 0.35);
        g = lerp(g, 194, polarCap * 0.35);
        b = lerp(b, 188, polarCap * 0.35);
        bump = h;
        rough = 0.88;
      }

      colorImg.data[idx] = clamp(Math.round(r), 0, 255);
      colorImg.data[idx + 1] = clamp(Math.round(g), 0, 255);
      colorImg.data[idx + 2] = clamp(Math.round(b), 0, 255);
      colorImg.data[idx + 3] = 255;

      const bVal = clamp(Math.round(bump * 255), 0, 255);
      bumpImg.data[idx] = bVal;
      bumpImg.data[idx + 1] = bVal;
      bumpImg.data[idx + 2] = bVal;
      bumpImg.data[idx + 3] = 255;

      const rVal = clamp(Math.round(rough * 255), 0, 255);
      roughImg.data[idx] = rVal;
      roughImg.data[idx + 1] = rVal;
      roughImg.data[idx + 2] = rVal;
      roughImg.data[idx + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.needsUpdate = true;

  const result: PlanetTextureSet = {
    map,
    bumpMap,
    roughnessMap,
    ringMap: planet.hasRings ? createRingTexture(planet.ringColor, seed) : undefined,
  };

  textureCache.set(key, result);
  return result;
}

export function getSunHaloTexture(): THREE.CanvasTexture {
  if (cachedSunHalo) return cachedSunHalo;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 4, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 245, 200, 0.95)');
  grad.addColorStop(0.18, 'rgba(251, 191, 64, 0.56)');
  grad.addColorStop(0.42, 'rgba(217, 119, 6, 0.22)');
  grad.addColorStop(0.72, 'rgba(146, 64, 14, 0.06)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedSunHalo = tex;
  return tex;
}

export function getStarSpriteTexture(): THREE.CanvasTexture {
  if (cachedStarSprite) return cachedStarSprite;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(226, 238, 255, 0.65)');
  grad.addColorStop(1.0, 'rgba(226, 238, 255, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedStarSprite = tex;
  return tex;
}
