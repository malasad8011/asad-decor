import * as THREE from 'three';
import { MaterialDef } from '../core/types';

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function hexToRgb(h: string): [number, number, number] {
  let s = h.replace('#', ''); if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  const n = parseInt(s.padEnd(6, '0').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function shade(h: string, a: number) {
  const [r, g, b] = hexToRgb(h); const f = (c: number) => Math.max(0, Math.min(255, Math.round(a >= 0 ? c + (255 - c) * a : c * (1 + a))));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

/** Procedural, deterministic texture (wood grain, marble veins, stone speckle, travertine pores). */
export function procCanvas(kind: NonNullable<MaterialDef['proc']>, color: string, S = 512): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d')!; const R = rng(hash(kind + color));
  x.fillStyle = color; x.fillRect(0, 0, S, S);
  if (kind === 'wood') {
    const ph = [R() * 6.28, R() * 6.28, R() * 6.28];
    for (let y = 0; y < S; y++) {
      const a = (y / S) * Math.PI * 2;
      const n = Math.sin(a * 3 + ph[0]) * 0.5 + Math.sin(a * 7 + ph[1]) * 0.3 + Math.sin(a * 19 + ph[2]) * 0.2;
      x.fillStyle = shade(color, n * 0.16); x.fillRect(0, y, S, 1);
    }
    for (let i = 0; i < 520; i++) {
      const y = R() * S, len = 40 + R() * 240, x0 = R() * S, dy = (R() - 0.5) * 3;
      x.strokeStyle = shade(color, (R() - 0.65) * 0.55); x.globalAlpha = 0.07 + R() * 0.13; x.lineWidth = 0.5 + R() * 1.3;
      for (const off of [0, -S]) { x.beginPath(); x.moveTo(x0 + off, y); x.lineTo(x0 + off + len, y + dy); x.stroke(); }
    }
    x.globalAlpha = 1;
  } else if (kind === 'marble') {
    for (let i = 0; i < 6; i++) {
      let px = R() * S, py = 0; x.beginPath(); x.moveTo(px, py);
      while (py < S) { px += (R() - 0.5) * 40; py += 10 + R() * 18; x.lineTo(px, py); }
      x.strokeStyle = shade(color, -0.5); x.globalAlpha = 0.18 + R() * 0.25; x.lineWidth = 0.6 + R() * 2.2; x.stroke();
    }
    for (let i = 0; i < 14; i++) {
      let px = R() * S, py = R() * S; x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 8; k++) { px += (R() - 0.5) * 60; py += (R() - 0.5) * 60; x.lineTo(px, py); }
      x.strokeStyle = shade(color, -0.35); x.globalAlpha = 0.1 + R() * 0.12; x.lineWidth = 0.4 + R() * 0.8; x.stroke();
    }
    for (let i = 0; i < 10; i++) {
      const g = x.createRadialGradient(R() * S, R() * S, 0, R() * S, R() * S, 120 + R() * 100);
      g.addColorStop(0, shade(color, R() > 0.5 ? 0.2 : -0.18)); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalAlpha = 0.18; x.fillStyle = g; x.fillRect(0, 0, S, S);
    }
    x.globalAlpha = 1;
  } else if (kind === 'stone') {
    for (let i = 0; i < 40; i++) {
      const gx = R() * S, gy = R() * S;
      const g = x.createRadialGradient(gx, gy, 0, gx, gy, 30 + R() * 80);
      g.addColorStop(0, shade(color, (R() - 0.5) * 0.3)); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalAlpha = 0.35; x.fillStyle = g; x.fillRect(0, 0, S, S);
    }
    for (let i = 0; i < 7000; i++) { x.globalAlpha = 0.25 + R() * 0.4; x.fillStyle = shade(color, (R() - 0.5) * 0.5); const s = 1 + R() * 2.2; x.fillRect(R() * S, R() * S, s, s); }
    x.globalAlpha = 1;
  } else if (kind === 'travertine') {
    let y = 0;
    while (y < S) { const h = 6 + R() * 30; x.fillStyle = shade(color, (R() - 0.5) * 0.14); x.fillRect(0, y, S, h); y += h; }
    for (let i = 0; i < 800; i++) {
      x.globalAlpha = 0.15 + R() * 0.3; x.fillStyle = shade(color, -0.35 - R() * 0.2);
      x.beginPath(); x.ellipse(R() * S, R() * S, 1.5 + R() * 8, 0.6 + R() * 1.4, 0, 0, 7); x.fill();
    }
    for (let i = 0; i < 60; i++) { x.globalAlpha = 0.1; x.strokeStyle = shade(color, -0.4); x.lineWidth = 0.6; const yy = R() * S; x.beginPath(); x.moveTo(0, yy); x.lineTo(S, yy + (R() - 0.5) * 4); x.stroke(); }
    x.globalAlpha = 1;
  } else if (kind === 'grain') {
    for (let i = 0; i < 9000; i++) { x.globalAlpha = 0.5; x.fillStyle = shade(color, (R() - 0.5) * 0.14); x.fillRect(R() * S, R() * S, 2, 2); }
    x.globalAlpha = 1;
  }
  return c;
}

const swatchCache = new Map<string, string>();
/** Small preview for the materials library. */
export function swatchURL(m: MaterialDef): string | null {
  if (m.image) return m.image;
  if (!m.proc || m.proc === 'none') return null;
  const k = m.proc + m.color; let u = swatchCache.get(k);
  if (!u) { u = procCanvas(m.proc, m.color, 96).toDataURL('image/jpeg', 0.7); swatchCache.set(k, u); }
  return u;
}

const matCache = new Map<string, THREE.MeshStandardMaterial>();
const sig = (m: MaterialDef) => [m.id, m.color, m.proc, m.rough, m.metal, m.opacity, m.mirror ? 1 : 0, m.image ? m.image.length : 0].join('|');

export function getMat(m: MaterialDef, req: () => void): THREE.MeshStandardMaterial {
  const key = sig(m); const hit = matCache.get(key); if (hit) return hit;
  const textured = !!m.image || (!!m.proc && m.proc !== 'none');
  const mat = new THREE.MeshStandardMaterial({ color: textured ? '#ffffff' : m.color, roughness: m.rough, metalness: m.metal });
  if (m.opacity < 1) { mat.transparent = true; mat.opacity = m.opacity; mat.depthWrite = m.opacity > 0.6; }
  const wrap = m.mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
  if (m.image) {
    new THREE.TextureLoader().load(m.image, (t) => {
      t.wrapS = t.wrapT = wrap; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      mat.map = t; mat.needsUpdate = true; req();
    });
  } else if (m.proc && m.proc !== 'none') {
    const t = new THREE.CanvasTexture(procCanvas(m.proc, m.color));
    t.wrapS = t.wrapT = wrap; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    mat.map = t;
    if (m.proc !== 'grain') { mat.bumpMap = t; mat.bumpScale = m.proc === 'wood' ? 0.5 : 0.8; }
  }
  matCache.set(key, mat); return mat;
}

const plainCache = new Map<string, THREE.Material>();
export function plainMat(color: string, rough = 0.5, metal = 0, opacity = 1): THREE.MeshStandardMaterial {
  const k = [color, rough, metal, opacity].join('|'); let m = plainCache.get(k) as THREE.MeshStandardMaterial | undefined;
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, transparent: opacity < 1, opacity, depthWrite: opacity > 0.6 }); plainCache.set(k, m); }
  return m;
}
export function glowMat(color: string): THREE.MeshBasicMaterial {
  const k = 'glow' + color; let m = plainCache.get(k) as THREE.MeshBasicMaterial | undefined;
  if (!m) { m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); plainCache.set(k, m); }
  return m;
}
