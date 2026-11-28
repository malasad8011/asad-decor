import * as THREE from 'three';
import { Doc, MaterialDef, Unit } from '../core/types';
import { bounds } from '../core/factory';
import { fmt } from '../core/units';
import { SceneSync } from './sync';
import { cameraFromCorners } from './photoCam';

export type ShotView = 'front' | 'left' | 'right' | 'persp' | 'photo' | 'plan';
const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img')); i.src = src; });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Renders the current design off-screen (own renderer) at high quality. */
export async function renderShot(doc: Doc, mats: MaterialDef[], view: ShotView, width = 1600, unit: Unit = 'cm'): Promise<HTMLCanvasElement> {
  let w = width, h = Math.round(width * 0.625); let photo: HTMLImageElement | null = null;
  if (view === 'photo') {
    if (!doc.photo?.corners) throw new Error('no photo');
    photo = await loadImg(doc.photo.src); const s = Math.min(1, width / photo.naturalWidth);
    w = Math.round(photo.naturalWidth * s); h = Math.round(photo.naturalHeight * s);
  }
  const isPhoto = view === 'photo';
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (!isPhoto) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; }
  const sync = new SceneSync(renderer, isPhoto, () => { /* offscreen: we wait instead */ });
  if (!isPhoto) sync.scene.background = new THREE.Color(view === 'plan' ? 0xf3f1ec : 0x26262c);
  const cam = new THREE.PerspectiveCamera(32, w / h, 1, 50000);
  const W = doc.wall.w, H = doc.wall.h;
  if (isPhoto) cameraFromCorners(cam, doc.photo!.corners!, W, H, w, h, doc.photo!.fov ?? 55);
  else {
    const f = (cam.fov * Math.PI) / 180;
    const d = Math.max((H * 1.3) / (2 * Math.tan(f / 2)), (W * 1.25) / (2 * Math.tan(f / 2) * cam.aspect));
    cam.up.set(0, 1, 0);
    if (view === 'front' || view === 'plan') { cam.position.set(W / 2, H / 2, d); cam.lookAt(W / 2, H / 2, 0); }
    else if (view === 'left') { cam.position.set(W / 2 - d * 0.62, H * 0.6, d * 0.85); cam.lookAt(W / 2, H * 0.45, 0); }
    else if (view === 'right') { cam.position.set(W / 2 + d * 0.62, H * 0.6, d * 0.85); cam.lookAt(W / 2, H * 0.45, 0); }
    else { cam.position.set(W / 2 + d * 0.42, H * 0.62, d * 0.92); cam.lookAt(W / 2, H * 0.45, 0); }
  }
  cam.updateMatrixWorld(true);
  sync.sync(doc, mats, 1, []);
  for (let i = 0; i < 3; i++) { renderer.render(sync.scene, cam); await wait(i === 0 ? 120 : 250); }
  renderer.render(sync.scene, cam);

  const out = document.createElement('canvas'); out.width = w; out.height = h; const g = out.getContext('2d')!;
  if (photo) g.drawImage(photo, 0, 0, w, h);
  g.drawImage(renderer.domElement, 0, 0, w, h);
  if (view === 'plan') drawPlan(g, cam, w, h, doc, unit);
  sync.dispose(); renderer.dispose(); renderer.forceContextLoss();
  return out;
}

function drawPlan(g: CanvasRenderingContext2D, cam: THREE.Camera, w: number, h: number, doc: Doc, unit: Unit) {
  const P = (x: number, y: number, z: number): [number, number] => { const v = new THREE.Vector3(x, y, z).project(cam); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]; };
  const s = w / 1600; const pill = (t: string, x: number, y: number, c: string) => {
    g.font = `600 ${Math.round(15 * s + 4)}px system-ui, sans-serif`; const tw = g.measureText(t).width + 12;
    g.fillStyle = 'rgba(15,15,20,0.85)'; g.beginPath(); g.roundRect(x - tw / 2, y - 12 * s - 3, tw, 24 * s + 6, 6); g.fill();
    g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y);
  };
  const W = doc.wall.w, H = doc.wall.h;
  g.lineWidth = 2 * s; g.strokeStyle = '#ffd27a';
  const a = P(0, 0, 0), b = P(W, 0, 0), c = P(0, H, 0);
  g.beginPath(); g.moveTo(a[0], a[1] + 30 * s); g.lineTo(b[0], b[1] + 30 * s); g.moveTo(a[0] - 30 * s, a[1]); g.lineTo(c[0] - 30 * s, c[1]); g.stroke();
  pill(fmt(W, unit), (a[0] + b[0]) / 2, a[1] + 30 * s, '#ffd27a'); pill(fmt(H, unit), a[0] - 30 * s, (a[1] + c[1]) / 2, '#ffd27a');
  for (const e of doc.elements) {
    if (e.hidden) continue; const bd = bounds(e); const z = bd.d + e.z;
    const tl = P(e.x, e.y + bd.h, z), br = P(e.x + bd.w, e.y, z);
    g.strokeStyle = '#00b8d4'; g.lineWidth = 1.5 * s; g.setLineDash([6, 4]); g.strokeRect(tl[0], tl[1], br[0] - tl[0], br[1] - tl[1]); g.setLineDash([]);
    if (e.kind !== 'led') pill(`${fmt(bd.w, unit)} × ${fmt(bd.h, unit)}`, (tl[0] + br[0]) / 2, (tl[1] + br[1]) / 2, '#7ae6ff');
  }
}
