import * as THREE from 'three';
import { Doc, Element, Unit } from '../core/types';
import { bounds } from '../core/factory';
import { fmt } from '../core/units';

/** Draws real-world dimensions (wall size, selected element size, gaps to wall edges) over the view. */
export function drawDims(g: CanvasRenderingContext2D, cam: THREE.Camera, w: number, h: number, doc: Doc, sel: Element[], unit: Unit, guides: boolean) {
  const P = (x: number, y: number, z: number): [number, number] => {
    const v = new THREE.Vector3(x, y, z).project(cam); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h];
  };
  const pill = (txt: string, x: number, y: number, col: string) => {
    g.font = '600 12px system-ui, sans-serif'; const tw = g.measureText(txt).width + 10;
    g.fillStyle = 'rgba(10,10,14,0.82)'; g.beginPath(); g.roundRect(x - tw / 2, y - 10, tw, 20, 6); g.fill();
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + 0.5);
  };
  const dim = (a: [number, number], b: [number, number], txt: string, col: string, off: [number, number]) => {
    const A: [number, number] = [a[0] + off[0], a[1] + off[1]], B: [number, number] = [b[0] + off[0], b[1] + off[1]];
    g.strokeStyle = col; g.lineWidth = 1.2; g.setLineDash([]);
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(A[0], A[1]); g.moveTo(b[0], b[1]); g.lineTo(B[0], B[1]); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
    pill(txt, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, col);
  };
  g.clearRect(0, 0, w, h);
  const { w: W, h: H } = doc.wall;
  if (guides) {
    dim(P(0, 0, 0), P(W, 0, 0), fmt(W, unit), '#ffd27a', [0, 26]);
    dim(P(0, 0, 0), P(0, H, 0), fmt(H, unit), '#ffd27a', [-26, 0]);
  }
  if (!sel.length) return;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, z = 0;
  for (const e of sel) { const b = bounds(e); x0 = Math.min(x0, e.x); y0 = Math.min(y0, e.y); x1 = Math.max(x1, e.x + b.w); y1 = Math.max(y1, e.y + b.h); z = Math.max(z, e.z + b.d); }
  const tl = P(x0, y1, z), tr = P(x1, y1, z), br = P(x1, y0, z), bl = P(x0, y0, z);
  g.save(); g.setLineDash([6, 4]); g.strokeStyle = '#00e0ff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(...tl); g.lineTo(...tr); g.lineTo(...br); g.lineTo(...bl); g.closePath(); g.stroke(); g.restore();
  dim(tl, tr, fmt(x1 - x0, unit), '#00e0ff', [0, -22]);
  dim(tr, br, fmt(y1 - y0, unit), '#00e0ff', [24, 0]);
  const gap = (a: [number, number], b: [number, number], v: number) => { if (v > 0.5 && guides) { g.strokeStyle = '#ffd27a'; g.setLineDash([3, 3]); g.lineWidth = 1; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([]); pill(fmt(v, unit), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, '#ffd27a'); } };
  const my = (y0 + y1) / 2, mx = (x0 + x1) / 2;
  gap(P(0, my, z), P(x0, my, z), x0); gap(P(x1, my, z), P(W, my, z), W - x1);
  gap(P(mx, 0, z), P(mx, y0, z), y0); gap(P(mx, y1, z), P(mx, H, z), H - y1);
}
