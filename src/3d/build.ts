import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { Cabinet, Custom, Doc, Element, Led, MaterialDef, Panel, Screen, Shelf } from '../core/types';
import { screenDims } from '../core/factory';
import { getMat, glowMat, plainMat, shade } from './textures';

RectAreaLightUniformsLib.init();

export interface BuildCtx { M: (id: string) => MaterialDef; req: () => void; lights: { n: number; max: number } }
const DT = 1.8; // door / drawer-front thickness (cm)

function boxGeo(w: number, h: number, d: number, m: MaterialDef) {
  const g = new THREE.BoxGeometry(Math.max(0.01, w), Math.max(0.01, h), Math.max(0.01, d));
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const th = ((m.rot || 0) * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th), tile = Math.max(1, m.tile || 60);
  for (let f = 0; f < 6; f++) {
    const [fw, fh] = dims[f];
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i; const x = uv.getX(k) * fw, y = uv.getY(k) * fh;
      uv.setXY(k, (x * c - y * s) / tile, (x * s + y * c) / tile);
    }
  }
  uv.needsUpdate = true; return g;
}

function box(ctx: BuildCtx, m: MaterialDef, w: number, h: number, d: number, x: number, y: number, z: number, p: THREE.Object3D) {
  const me = new THREE.Mesh(boxGeo(w, h, d, m), getMat(m, ctx.req));
  me.position.set(x + w / 2, y + h / 2, z + d / 2);
  me.castShadow = m.opacity >= 1; me.receiveShadow = true; p.add(me); return me;
}
function pbox(mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, p: THREE.Object3D, shadow = true) {
  const me = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.01, w), Math.max(0.01, h), Math.max(0.01, d)), mat);
  me.position.set(x + w / 2, y + h / 2, z + d / 2); me.castShadow = shadow; me.receiveShadow = true; p.add(me); return me;
}
function addLight(ctx: BuildCtx, parent: THREE.Object3D, color: string, intensity: number, w: number, h: number, pos: [number, number, number], dir: Led['dir']) {
  if (ctx.lights.n >= ctx.lights.max || intensity <= 0) return;
  ctx.lights.n++;
  const L = new THREE.RectAreaLight(color, intensity * 5, w, h); L.position.set(...pos);
  if (dir === 'front') L.rotation.y = Math.PI; else if (dir === 'down') L.rotation.x = -Math.PI / 2; else if (dir === 'up') L.rotation.x = Math.PI / 2;
  parent.add(L);
}
const glassFor = (kind: Cabinet['glass'], color: string) =>
  kind === 'black' ? plainMat('#050505', 0.05, 0, 0.88) : kind === 'white' ? plainMat('#ffffff', 0.1, 0, 0.82)
    : kind === 'color' ? plainMat(color, 0.05, 0, 0.55) : plainMat('#cfe8ff', 0.05, 0, 0.2);

/* ---------------------------------------------------------------- cabinet */
function leaf(ctx: BuildCtx, c: Cabinet, w: number, h: number, parent: THREE.Object3D, x0: number, dm: MaterialDef) {
  if (c.glass === 'none') { box(ctx, dm, w, h, DT, x0, 0, 0, parent); return; }
  const fw = Math.min(2.6, w / 3);
  box(ctx, dm, fw, h, DT, x0, 0, 0, parent); box(ctx, dm, fw, h, DT, x0 + w - fw, 0, 0, parent);
  box(ctx, dm, w - 2 * fw, fw, DT, x0 + fw, 0, 0, parent); box(ctx, dm, w - 2 * fw, fw, DT, x0 + fw, h - fw, 0, parent);
  pbox(glassFor(c.glass, c.glassColor), w - 2 * fw, h - 2 * fw, 0.5, x0 + fw, fw, DT / 2 - 0.25, parent, false);
}
function handleV(ctx: BuildCtx, c: Cabinet, parent: THREE.Object3D, hm: MaterialDef, x: number, y: number) {
  if (c.handle === 'none') return;
  if (c.handle === 'bar') box(ctx, hm, 1.2, 14, 1.4, x - 0.6, y - 7, DT, parent);
  else { const k = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.2, 20), getMat(hm, ctx.req)); k.rotation.x = Math.PI / 2; k.position.set(x, y, DT + 1.1); k.castShadow = true; parent.add(k); }
}

function buildCabinet(c: Cabinet, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const body = ctx.M(c.body), dm = ctx.M(c.door), hm = ctx.M(c.handleMat);
  const t = Math.max(0.8, c.t), W = c.w, H = c.h, D = Math.max(8, c.d - DT), S = Math.max(1, Math.round(c.sections));
  const B = (w: number, h: number, d: number, x: number, y: number, z: number, m = body, p: THREE.Object3D = g) => box(ctx, m, w, h, d, x, y, z, p);
  B(t, H, D, 0, 0, 0); B(t, H, D, W - t, 0, 0); B(W - 2 * t, t, D, t, 0, 0); B(W - 2 * t, t, D, t, H - t, 0);
  B(W - 2 * t, H - 2 * t, 0.8, t, t, 0);
  const so = W / S;
  for (let i = 1; i < S; i++) B(t, H - 2 * t, D - 0.8, i * so - t / 2, t, 0.8);
  const nDr = Math.round(c.drawers), dz = nDr > 0 ? nDr * c.drawerH : 0;
  const ns = Math.round(c.shelves);
  for (let i = 0; i < S; i++) {
    const x0 = i * so + (i === 0 ? t : t / 2), x1 = (i + 1) * so - (i === S - 1 ? t : t / 2), iw = x1 - x0;
    const y0 = t + dz, y1 = H - t;
    for (let k = 1; k <= ns; k++) B(iw, t, D - 2, x0, y0 + (k * (y1 - y0)) / (ns + 1) - t / 2, 1);
    for (let k = 0; k < nDr; k++) {
      const off = c.openDrawers * (D - 6);
      const fx = i * so + 0.2, fw = so - 0.4, fy = k * c.drawerH + 0.2, fh = c.drawerH - 0.4;
      box(ctx, dm, fw, fh, DT, fx, fy, D + off, g);
      const bm = body, bh = Math.max(4, c.drawerH - t - 3), bd = D - 8, bx = x0 + 1.5, bw = iw - 3, by = t + k * c.drawerH + 1;
      B(bw, 1, bd, bx, by, 3 + off, bm); B(1, bh, bd, bx, by, 3 + off, bm); B(1, bh, bd, bx + bw - 1, by, 3 + off, bm); B(bw, bh, 1, bx, by, 3 + off, bm);
      if (c.handle === 'bar') box(ctx, hm, Math.min(16, fw * 0.6), 1.2, 1.4, fx + fw / 2 - Math.min(16, fw * 0.6) / 2, fy + fh / 2 - 0.6, D + off + DT, g);
      else if (c.handle === 'knob') { const kn = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.2, 20), getMat(hm, ctx.req)); kn.rotation.x = Math.PI / 2; kn.position.set(fx + fw / 2, fy + fh / 2, D + off + DT + 1.1); g.add(kn); }
    }
    if (c.led.on) pbox(glowMat(c.led.color), iw * 0.92, 0.5, 0.8, x0 + iw * 0.04, H - t - 0.8, D - 3, g, false);
  }
  if (c.led.on) addLight(ctx, g, c.led.color, c.led.intensity, W * 0.8, 3, [W / 2, H - t - 1, D - 3], 'down');

  const yD = dz + 0.2, hD = H - dz - 0.4;
  if (c.doorStyle === 'hinged' && c.doors > 0) {
    const nd = Math.round(c.doors);
    for (let i = 0; i < S; i++) for (let j = 0; j < nd; j++) {
      const cell = (so - 0.4) / nd, dw = cell - (nd > 1 ? 0.1 : 0), x = i * so + 0.2 + j * cell;
      const left = nd > 1 ? j === 0 : i < S / 2;
      const pv = new THREE.Group(); pv.position.set(left ? x : x + dw, yD, D);
      pv.rotation.y = (left ? -1 : 1) * c.open * Math.PI * 0.58;
      const lx = left ? 0 : -dw;
      leaf(ctx, c, dw, hD, pv, lx, dm);
      handleV(ctx, c, pv, hm, left ? dw - 4 : -dw + 4, Math.min(Math.max(105 - yD, 10), hD - 10));
      g.add(pv);
    }
  } else if (c.doorStyle === 'sliding' && c.doors > 0) {
    const n = Math.max(2, Math.round(c.doors)); const lw = (W + 3 * (n - 1)) / n;
    for (let i = 0; i < n; i++) {
      const pv = new THREE.Group();
      pv.position.set(i * (lw - 3) - (i % 2 ? c.open * (lw - 6) : 0), yD, D + (i % 2) * (DT + 0.4));
      leaf(ctx, c, lw, hD, pv, 0, dm);
      handleV(ctx, c, pv, hm, i % 2 ? 4 : lw - 4, Math.min(Math.max(105 - yD, 10), hD - 10));
      g.add(pv);
    }
  }
  return g;
}

/* ------------------------------------------------------------------ others */
function buildPanel(p: Panel, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group(); const m = ctx.M(p.mat); const { w, h, t } = p;
  const dark = plainMat(shade(m.color, -0.7), 0.8);
  if (p.style === 'solid') box(ctx, m, w, h, t, 0, 0, 0, g);
  else if (p.style === 'slats') {
    let sw = Math.max(1, p.slatW); const gap = Math.max(0.3, p.gap);
    if (w / (sw + gap) > 200) sw = w / 200 - gap;
    const n = Math.max(1, Math.floor((w + gap) / (sw + gap))); const total = n * sw + (n - 1) * gap, ox = (w - total) / 2;
    pbox(dark, w, h, 0.6, 0, 0, 0, g);
    for (let i = 0; i < n; i++) box(ctx, m, sw, h, t, ox + i * (sw + gap), 0, 0.6, g);
  } else if (p.style === 'grooves') {
    box(ctx, m, w, h, t, 0, 0, 0, g);
    const step = Math.max(5, p.slatW * 4); const n = Math.floor(w / step);
    for (let i = 1; i <= n; i++) if (i * step < w - 1) pbox(dark, Math.max(0.5, p.gap), h, 0.25, i * step, 0, t, g, false);
  } else {
    box(ctx, m, w, h, t, 0, 0, 0, g);
    const cols = Math.max(1, Math.round(w / Math.max(20, p.slatW * 10))); const cw = w / cols;
    const rows = Math.max(1, Math.round(h / (cw * 1.4))); const ch = h / rows; const mw = Math.max(1.5, p.gap), ins = 4;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = i * cw + ins, y = j * ch + ins, fw = cw - 2 * ins, fh = ch - 2 * ins;
      box(ctx, m, fw, mw, 1.2, x, y, t, g); box(ctx, m, fw, mw, 1.2, x, y + fh - mw, t, g);
      box(ctx, m, mw, fh - 2 * mw, 1.2, x, y + mw, t, g); box(ctx, m, mw, fh - 2 * mw, 1.2, x + fw - mw, y + mw, t, g);
    }
  }
  return g;
}
function buildShelf(s: Shelf, ctx: BuildCtx): THREE.Group { const g = new THREE.Group(); box(ctx, ctx.M(s.mat), s.w, s.t, s.d, 0, 0, 0, g); return g; }
function buildLed(l: Led, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group(); const w = l.orient === 'h' ? l.len : 1.6, h = l.orient === 'h' ? 1.6 : l.len;
  pbox(glowMat(l.color), w, h, 1, 0, 0, 0, g, false);
  const lw = l.orient === 'h' ? l.len : 1.6, lh = l.orient === 'h' ? 1.6 : l.len;
  addLight(ctx, g, l.color, l.intensity, lw, l.dir === 'down' || l.dir === 'up' ? Math.max(2, Math.min(lh, 4)) : lh, [w / 2, h / 2, 0.5], l.dir);
  return g;
}
function buildScreen(s: Screen): THREE.Group {
  const g = new THREE.Group(); const { w, h } = screenDims(s.inches);
  pbox(plainMat('#0a0a0b', 0.4, 0.4), w, h, 3, 0, 0, 0, g);
  const glass = new THREE.MeshStandardMaterial({ color: '#07090d', roughness: 0.06, metalness: 0.5, emissive: '#0b1322', emissiveIntensity: 0.55 });
  pbox(glass, w - 1.4, h - 1.4, 0.3, 0.7, 0.7, 3, g, false);
  return g;
}
function buildCustom(c: Custom, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  for (const p of c.parts) {
    const m = ctx.M(p.mat);
    if (p.shape === 'cyl') {
      const me = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(p.w, p.d) / 2, Math.min(p.w, p.d) / 2, p.h, 28), getMat(m, ctx.req));
      me.position.set(p.x + p.w / 2, p.y + p.h / 2, p.z + p.d / 2); me.castShadow = true; me.receiveShadow = true; g.add(me);
    } else box(ctx, m, p.w, p.h, p.d, p.x, p.y, p.z, g);
  }
  return g;
}

export function buildElement(el: Element, ctx: BuildCtx): THREE.Group {
  switch (el.kind) {
    case 'cabinet': return buildCabinet(el, ctx);
    case 'panel': return buildPanel(el, ctx);
    case 'shelf': return buildShelf(el, ctx);
    case 'led': return buildLed(el, ctx);
    case 'screen': return buildScreen(el);
    case 'custom': return buildCustom(el, ctx);
  }
}

/* -------------------------------------------------------------- wall & room */
export function buildStatic(doc: Doc, ctx: BuildCtx, o: { room: boolean; catcher: boolean }): THREE.Group {
  const g = new THREE.Group(); const { wall: w, floor: f } = doc;
  const clampOp = doc.openings.map((p) => ({ ...p, x: Math.max(0, Math.min(p.x, w.w - 5)), w: Math.min(p.w, w.w - Math.max(0, p.x)), h: Math.min(p.h, w.h - 2 - Math.max(0, p.y)) }));
  if (o.room) {
    const wm = ctx.M(w.mat);
    const shape = new THREE.Shape(); shape.moveTo(0, 0);
    const doors = clampOp.filter((p) => p.kind === 'door' && p.y <= 0.01).sort((a, b) => a.x - b.x);
    for (const d of doors) { shape.lineTo(d.x, 0); shape.lineTo(d.x, d.h); shape.lineTo(d.x + d.w, d.h); shape.lineTo(d.x + d.w, 0); }
    shape.lineTo(w.w, 0); shape.lineTo(w.w, w.h); shape.lineTo(0, w.h); shape.closePath();
    for (const p of clampOp) {
      if (p.kind === 'ac' || (p.kind === 'door' && p.y <= 0.01)) continue;
      const hole = new THREE.Path(); hole.moveTo(p.x, p.y); hole.lineTo(p.x + p.w, p.y); hole.lineTo(p.x + p.w, p.y + p.h); hole.lineTo(p.x, p.y + p.h); hole.closePath(); shape.holes.push(hole);
    }
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w.t, bevelEnabled: false }); geo.translate(0, 0, -w.t);
    const uv = geo.attributes.uv as THREE.BufferAttribute; const th = (wm.rot * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th), tile = Math.max(1, wm.tile);
    for (let i = 0; i < uv.count; i++) { const x = uv.getX(i), y = uv.getY(i); uv.setXY(i, (x * c - y * s) / tile, (x * s + y * c) / tile); }
    const mesh = new THREE.Mesh(geo, getMat(wm, ctx.req)); mesh.receiveShadow = true; g.add(mesh);

    for (const p of clampOp) {
      const om = ctx.M(p.mat); const frame = plainMat('#e8e4dc', 0.6);
      if (p.kind === 'door') {
        const y0 = Math.max(p.y, 0);
        box(ctx, om, p.w - 4, p.h - 3, 4, p.x + 2, y0, -w.t / 2 - 2, g);
        pbox(frame, 5, p.h, w.t + 1, p.x, y0, -w.t, g); pbox(frame, 5, p.h, w.t + 1, p.x + p.w - 5, y0, -w.t, g); pbox(frame, p.w, 5, w.t + 1, p.x, y0 + p.h - 5, -w.t, g);
        pbox(plainMat('#c9a45c', 0.3, 1), 1.4, 12, 1.6, p.x + p.w - 12, y0 + p.h * 0.48, -w.t / 2 + 2, g);
      } else if (p.kind === 'window') {
        const fm = getMat(om, ctx.req); const fw = 5;
        for (const [x, y, ww, hh] of [[p.x, p.y, p.w, fw], [p.x, p.y + p.h - fw, p.w, fw], [p.x, p.y, fw, p.h], [p.x + p.w - fw, p.y, fw, p.h], [p.x + p.w / 2 - 1.5, p.y, 3, p.h]]) pbox(fm, ww, hh, w.t * 0.6, x, y, -w.t * 0.8, g);
        pbox(plainMat('#cfe8ff', 0.05, 0, 0.3), p.w - 2 * fw, p.h - 2 * fw, 0.6, p.x + fw, p.y + fw, -w.t / 2, g, false);
        pbox(frame, p.w + 8, 3, 12, p.x - 4, p.y - 3, 0, g);
      } else if (p.kind === 'ac') {
        pbox(plainMat('#f4f4f2', 0.4), p.w, p.h, 22, p.x, p.y, 0, g);
        pbox(plainMat('#2a2a2c', 0.6), p.w - 6, 2.5, 1, p.x + 3, p.y + 4, 22, g, false);
      }
    }
    const fl = new THREE.PlaneGeometry(w.w + 300, 360); fl.rotateX(-Math.PI / 2);
    const fm = ctx.M(f.mat); const fuv = fl.attributes.uv as THREE.BufferAttribute;
    const fth = ((fm.rot + f.rot) * Math.PI) / 180, fc = Math.cos(fth), fs = Math.sin(fth), ft = Math.max(1, fm.tile);
    for (let i = 0; i < fuv.count; i++) { const x = fuv.getX(i) * (w.w + 300), y = fuv.getY(i) * 360; fuv.setXY(i, (x * fc - y * fs) / ft, (x * fs + y * fc) / ft); }
    const floor = new THREE.Mesh(fl, getMat(fm, ctx.req)); floor.position.set(w.w / 2, 0, 180); floor.receiveShadow = true; g.add(floor);
    if (f.skirtH > 0) {
      const sm = ctx.M(f.skirtMat); let cx = 0;
      for (const d of doors.concat([{ x: w.w, w: 0 } as typeof doors[0]])) { if (d.x > cx) box(ctx, sm, d.x - cx, f.skirtH, f.skirtT, cx, 0, 0, g); cx = d.x + d.w; }
    }
  }
  if (o.catcher) {
    const cm = new THREE.ShadowMaterial({ opacity: 0.4 });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(w.w, w.h), cm); pl.position.set(w.w / 2, w.h / 2, 0.02); pl.receiveShadow = true; g.add(pl);
  }
  return g;
}
