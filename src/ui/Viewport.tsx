import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { SceneSync } from '../3d/sync';
import { cameraFromCorners } from '../3d/photoCam';
import { dragBegin, dragEnd, dragMove, getState, select, subscribeStore, useStore } from '../core/store';
import { drawDims } from './dims';

export default function Viewport() {
  const host = useRef<HTMLDivElement>(null);
  const mode = useStore((s) => s.mode);
  const hasCorners = useStore((s) => !!s.doc.photo?.corners);
  const kind: 'none' | 'room' | 'photo' = mode === 'photo' ? (hasCorners ? 'photo' : 'none') : 'room';

  useEffect(() => {
    if (kind === 'none') return;
    const isPhoto = kind === 'photo';
    const el = host.current!;
    el.style.touchAction = 'none';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(dpr);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (!isPhoto) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; }
    const cv = renderer.domElement; cv.style.position = 'absolute';
    const overlay = document.createElement('canvas'); overlay.style.cssText = 'position:absolute;pointer-events:none';
    const bg = new Image(); bg.draggable = false; bg.style.cssText = 'position:absolute;user-select:none;pointer-events:none';
    if (isPhoto) el.appendChild(bg);
    el.appendChild(cv); el.appendChild(overlay);

    let dirty = true; const req = () => { dirty = true; };
    const sync = new SceneSync(renderer, isPhoto, req);
    if (!isPhoto) sync.scene.background = new THREE.Color(0x26262c);
    const cam = new THREE.PerspectiveCamera(isPhoto ? 55 : 32, 1, 1, 50000);
    const controls = new OrbitControls(cam, cv);
    controls.enabled = !isPhoto; controls.zoomSpeed = 1.2;
    controls.addEventListener('change', req);
    const g2 = overlay.getContext('2d')!;
    let size = { w: 1, h: 1 }; const img = { w: 0, h: 0 }; let lastSrc = ''; let curMode = ''; let wallSig = ''; let laidOut = false;

    const photoCam = () => {
      const s = getState(); const ph = s.doc.photo; if (!ph?.corners || !img.w) return;
      cameraFromCorners(cam, ph.corners, s.doc.wall.w, s.doc.wall.h, img.w, img.h, ph.fov ?? 55);
    };
    const fit = () => {
      if (isPhoto) { photoCam(); req(); return; }
      const s = getState(); const W = s.doc.wall.w, H = s.doc.wall.h; const f = (cam.fov * Math.PI) / 180;
      const d = Math.max((H * 1.3) / (2 * Math.tan(f / 2)), (W * 1.25) / (2 * Math.tan(f / 2) * cam.aspect));
      cam.up.set(0, 1, 0);
      if (s.mode === 'front') { cam.position.set(W / 2, H / 2, d); controls.target.set(W / 2, H / 2, 0); }
      else { cam.position.set(W / 2 + d * 0.42, H * 0.62, d * 0.92); controls.target.set(W / 2, H * 0.45, 0); }
      cam.updateProjectionMatrix(); controls.update(); req();
    };
    const applyMode = () => {
      if (isPhoto) return;
      const front = getState().mode === 'front';
      controls.enableRotate = !front; controls.screenSpacePanning = true;
      controls.touches = { ONE: front ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
      controls.mouseButtons = { LEFT: front ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
      controls.maxPolarAngle = Math.PI * 0.52; controls.minDistance = 40; controls.maxDistance = 4000;
      fit();
    };
    const layout = () => {
      const cw = el.clientWidth, ch = el.clientHeight; if (!cw || !ch) return;
      let x = 0, y = 0, w = cw, h = ch;
      if (isPhoto) { if (!img.w) return; const sc = Math.min(cw / img.w, ch / img.h); w = Math.round(img.w * sc); h = Math.round(img.h * sc); x = Math.round((cw - w) / 2); y = Math.round((ch - h) / 2); }
      for (const c of isPhoto ? [cv, overlay, bg] : [cv, overlay]) { c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.width = w + 'px'; c.style.height = h + 'px'; }
      renderer.setSize(w, h, false); overlay.width = Math.round(w * dpr); overlay.height = Math.round(h * dpr);
      size = { w, h }; cam.aspect = w / h; cam.updateProjectionMatrix();
      if (!laidOut) { laidOut = true; applyMode(); } else if (isPhoto) photoCam();
      req();
    };
    bg.onload = () => { img.w = bg.naturalWidth; img.h = bg.naturalHeight; layout(); };

    const onStore = () => {
      const s = getState();
      if (isPhoto) { const src = s.doc.photo?.src ?? ''; if (src !== lastSrc) { lastSrc = src; bg.src = src; } photoCam(); }
      sync.sync(s.doc, s.materials, s.matVer, s.sel);
      if (!isPhoto) {
        const sig = `${s.doc.wall.w}|${s.doc.wall.h}`;
        if (s.mode !== curMode || sig !== wallSig) { const first = curMode === ''; curMode = s.mode; wallSig = sig; if (!first || laidOut) applyMode(); }
      }
      req();
    };
    const unsub = subscribeStore(onStore); onStore();
    const ro = new ResizeObserver(layout); ro.observe(el); layout();
    const onFit = () => fit(); window.addEventListener('asad-fit', onFit);

    /* ----- picking & dragging ----- */
    const rc = new THREE.Raycaster();
    const ray = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      rc.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam); return rc;
    };
    let drag: { start: THREE.Vector3; plane: THREE.Plane; moved: boolean; px: number; py: number } | null = null;
    let tapEmpty: { x: number; y: number } | null = null; const pointers = new Set<number>();
    const down = (e: PointerEvent) => {
      pointers.add(e.pointerId);
      if (pointers.size > 1) { if (drag) { dragEnd(); drag = null; } controls.enabled = !isPhoto; tapEmpty = null; return; }
      const r = ray(e); const hit = sync.pick(r);
      if (hit) {
        const st = getState(); const add = st.multi || e.shiftKey;
        if (!st.sel.includes(hit.id) || add) select([hit.id], add);
        const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -hit.point.z); const p = new THREE.Vector3();
        if (r.ray.intersectPlane(plane, p)) { drag = { start: p.clone(), plane, moved: false, px: e.clientX, py: e.clientY }; controls.enabled = false; dragBegin(); }
      } else tapEmpty = { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.px, e.clientY - drag.py) < 4) return;
      drag.moved = true; const p = new THREE.Vector3();
      if (ray(e).ray.intersectPlane(drag.plane, p)) dragMove(p.x - drag.start.x, p.y - drag.start.y);
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (drag) { dragEnd(); drag = null; controls.enabled = !isPhoto; }
      else if (tapEmpty && pointers.size === 0 && Math.hypot(e.clientX - tapEmpty.x, e.clientY - tapEmpty.y) < 6) select([]);
      tapEmpty = null;
    };
    el.addEventListener('pointerdown', down, true); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);

    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop); if (!dirty) return; dirty = false;
      renderer.render(sync.scene, cam);
      const s = getState(); g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (s.mode === 'photo' || s.mode === 'front') drawDims(g2, cam, size.w, size.h, s.doc, s.doc.elements.filter((x) => s.sel.includes(x.id)), s.unit, s.guides);
      else g2.clearRect(0, 0, size.w, size.h);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf); unsub(); ro.disconnect(); controls.dispose(); sync.dispose();
      window.removeEventListener('asad-fit', onFit); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      el.removeEventListener('pointerdown', down, true); renderer.dispose(); renderer.forceContextLoss();
      for (const c of [cv, overlay, bg]) if (c.parentNode === el) el.removeChild(c);
    };
  }, [kind]);

  return (
    <div className="viewport" ref={host}>
      {kind === 'none' && (
        <div className="empty">
          <p>{getState().doc.photo ? 'حدد زوايا الجدار الأربع على الصورة لربط التصميم بالمنظور' : 'ارفع صورة المكان لبدء التصميم عليها'}</p>
          <button className="primary" onClick={() => useStoreOpen()}>{getState().doc.photo ? 'تحديد زوايا الجدار' : 'رفع صورة المكان'}</button>
        </div>
      )}
    </div>
  );
}
import { setState } from '../core/store';
const useStoreOpen = () => setState({ dialog: 'photoSetup' });
