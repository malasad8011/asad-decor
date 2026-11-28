import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Doc, Element, MaterialDef } from '../core/types';
import { FALLBACK_MAT } from '../core/library';
import { buildElement, buildStatic, BuildCtx } from './build';

function disposeTree(o: THREE.Object3D | null) {
  if (!o) return;
  o.traverse((c) => { if (c instanceof THREE.Mesh) c.geometry.dispose(); });
}
const stripPos = (e: Element) => JSON.stringify({ ...e, x: 0, y: 0, z: 0, locked: 0, hidden: 0 });

/** Keeps a THREE scene in sync with the document; only changed elements are rebuilt (cheap dragging). */
export class SceneSync {
  scene = new THREE.Scene();
  root = new THREE.Group();
  private staticG: THREE.Group | null = null;
  private staticSig = '';
  private els = new Map<string, { g: THREE.Group; sig: string }>();
  private selG = new THREE.Group();
  private hemi = new THREE.HemisphereLight(0xffffff, 0x9a9086, 0.7);
  private sun = new THREE.DirectionalLight(0xffffff, 1.5);
  private lights = { n: 0, max: 6 };
  private sunSig = '';

  constructor(renderer: THREE.WebGLRenderer, private photo: boolean, private req: () => void) {
    this.scene.add(this.root, this.selG, this.hemi, this.sun, this.sun.target);
    const pm = new THREE.PMREMGenerator(renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = photo ? 0.35 : 0.45;
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.4; this.sun.shadow.radius = 4;
  }

  private countLights() { let n = 0; this.root.traverse((o) => { if ((o as THREE.RectAreaLight).isRectAreaLight) n++; }); return n; }

  sync(doc: Doc, mats: MaterialDef[], matVer: number, sel: string[]) {
    const by = new Map(mats.map((m) => [m.id, m])); const M = (id: string) => by.get(id) ?? FALLBACK_MAT;
    const ctx: BuildCtx = { M, req: this.req, lights: this.lights };
    const ssig = JSON.stringify([doc.wall, doc.floor, doc.openings, matVer]);
    if (ssig !== this.staticSig) {
      if (this.staticG) { this.root.remove(this.staticG); disposeTree(this.staticG); }
      this.staticG = buildStatic(doc, ctx, { room: !this.photo, catcher: this.photo });
      this.root.add(this.staticG); this.staticSig = ssig;
    }
    const W = doc.wall.w, H = doc.wall.h;
    const sunSig = `${W}|${H}|${doc.amb}`;
    if (sunSig !== this.sunSig) {
      this.sunSig = sunSig;
      this.sun.position.set(W * 0.25, H * 1.6, Math.max(W, H) * 1.2); this.sun.target.position.set(W / 2, H / 2, 0);
      const s = this.sun.shadow.camera; const r = Math.max(W, H) * 0.9; s.left = -r; s.right = r; s.top = r; s.bottom = -r; s.near = 10; s.far = Math.max(W, H) * 4; s.updateProjectionMatrix();
      this.sun.intensity = 1.5 * doc.amb; this.hemi.intensity = 0.7 * doc.amb;
    }
    const alive = new Set<string>();
    for (const el of doc.elements) {
      if (el.hidden) continue; alive.add(el.id);
      const sig = stripPos(el) + matVer; let rec = this.els.get(el.id);
      if (!rec || rec.sig !== sig) {
        if (rec) { this.root.remove(rec.g); disposeTree(rec.g); }
        this.lights.n = this.countLights();
        const g = buildElement(el, ctx); g.traverse((o) => { o.userData.elId = el.id; });
        this.root.add(g); rec = { g, sig }; this.els.set(el.id, rec);
      }
      rec.g.position.set(el.x, el.y, el.z);
    }
    for (const [id, rec] of this.els) if (!alive.has(id)) { this.root.remove(rec.g); disposeTree(rec.g); this.els.delete(id); }

    for (const c of [...this.selG.children]) { this.selG.remove(c); (c as THREE.Box3Helper).geometry.dispose(); }
    for (const id of sel) {
      const rec = this.els.get(id); if (!rec) continue;
      rec.g.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(rec.g); if (b.isEmpty()) continue;
      const h = new THREE.Box3Helper(b, 0x00e0ff); h.raycast = () => { /* not pickable */ }; this.selG.add(h);
    }
  }

  groups(): THREE.Object3D[] { return [...this.els.values()].map((r) => r.g); }
  pick(rc: THREE.Raycaster): { id: string; point: THREE.Vector3 } | null {
    const hits = rc.intersectObjects(this.groups(), true);
    for (const h of hits) { const id = h.object.userData.elId as string | undefined; if (id) return { id, point: h.point }; }
    return null;
  }
  dispose() {
    for (const r of this.els.values()) disposeTree(r.g);
    disposeTree(this.staticG); this.els.clear();
  }
}
