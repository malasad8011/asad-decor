import { Cabinet, Doc, Element, Kind, MaterialDef, Opening, Panel } from './types';

export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
export const screenDims = (inch: number) => ({ w: inch * 2.54 * 0.8716, h: inch * 2.54 * 0.4903 });
const num = (v: unknown, d: number, lo = 0, hi = 5000) => {
  const n = typeof v === 'number' && isFinite(v) ? v : d;
  return Math.min(hi, Math.max(lo, n));
};

export function bounds(e: Element): { w: number; h: number; d: number } {
  switch (e.kind) {
    case 'cabinet': return { w: e.w, h: e.h, d: e.d };
    case 'panel': return { w: e.w, h: e.h, d: e.t };
    case 'shelf': return { w: e.w, h: e.t, d: e.d };
    case 'led': return e.orient === 'h' ? { w: e.len, h: 2, d: 2 } : { w: 2, h: e.len, d: 2 };
    case 'screen': { const s = screenDims(e.inches); return { w: s.w, h: s.h, d: 4 }; }
    case 'custom': {
      let w = 1, h = 1, d = 1;
      for (const p of e.parts) { w = Math.max(w, p.x + p.w); h = Math.max(h, p.y + p.h); d = Math.max(d, p.z + p.d); }
      return { w, h, d };
    }
  }
}

export const KIND_NAME: Record<Kind, string> = {
  cabinet: 'خزانة', panel: 'لوح تكسية', shelf: 'رف', led: 'شريط LED', screen: 'شاشة', custom: 'عنصر مخصص',
};

export function makeElement(kind: Kind, over: Record<string, unknown> = {}): Element {
  const base = { id: uid(), name: KIND_NAME[kind], x: 0, y: 0, z: 0 };
  let el: Element;
  switch (kind) {
    case 'cabinet':
      el = {
        ...base, kind, w: 100, h: 220, d: 55, t: 1.8, sections: 2, shelves: 3, drawers: 0, drawerH: 20,
        doors: 1, doorStyle: 'hinged', glass: 'none', glassColor: '#88aacc', handle: 'bar',
        body: 'mdf-white', door: 'wood-walnut', handleMat: 'metal-gold',
        led: { on: false, color: '#ffd9a0', intensity: 1 }, open: 0, openDrawers: 0,
      };
      break;
    case 'panel':
      el = { ...base, kind, w: 200, h: 250, t: 3, style: 'solid', slatW: 4, gap: 2, mat: 'wood-oak' };
      break;
    case 'shelf': el = { ...base, kind, w: 100, d: 25, t: 3, mat: 'wood-oak' }; break;
    case 'led': el = { ...base, kind, len: 100, orient: 'h', color: '#ffd9a0', intensity: 1, dir: 'front' }; break;
    case 'screen': el = { ...base, kind, inches: 65, y: 90 }; break;
    default: el = { ...base, kind: 'custom', parts: [] };
  }
  return { ...el, ...(over as object) } as Element;
}

export function defaultDoc(): Doc {
  return {
    wall: { w: 500, h: 290, t: 15, mat: 'paint-warm' },
    floor: { mat: 'fl-parquet', rot: 0, skirtH: 10, skirtT: 1.5, skirtMat: 'mdf-white' },
    openings: [], elements: [], amb: 1,
  };
}

export function makeOpening(kind: Opening['kind'], over: Partial<Opening> = {}): Opening {
  const d: Record<Opening['kind'], Omit<Opening, 'id'>> = {
    door: { kind: 'door', name: 'باب', x: 20, y: 0, w: 90, h: 210, mat: 'wood-oak' },
    window: { kind: 'window', name: 'نافذة', x: 150, y: 100, w: 120, h: 120, mat: 'metal-alu' },
    ac: { kind: 'ac', name: 'مكيف', x: 300, y: 225, w: 90, h: 30, mat: 'paint-white' },
    hole: { kind: 'hole', name: 'فتحة', x: 100, y: 100, w: 60, h: 60, mat: 'paint-white' },
  };
  return { id: uid(), ...d[kind], ...over };
}

export interface TvParams {
  totalW: number; totalH: number; inches: number; centerW: number; depth: number;
  tableH: number; tableD: number; drawers: number; hang: number; screenBottom: number;
  led: boolean; ledColor: string; body: string; door: string; back: string; side: 'closed' | 'open';
}
export const TV_DEFAULT: TvParams = {
  totalW: 400, totalH: 270, inches: 65, centerW: 200, depth: 40, tableH: 30, tableD: 38, drawers: 3,
  hang: 45, screenBottom: 90, led: true, ledColor: '#ffd9a0', body: 'mdf-white', door: 'wood-walnut',
  back: 'tr-cream', side: 'closed',
};

export function tvUnit(p: TvParams, wallW: number): Element[] {
  const group = uid();
  const sideW = Math.max(30, (p.totalW - p.centerW) / 2);
  const x0 = Math.max(0, (wallW - p.totalW) / 2);
  const out: Element[] = [];
  const side = (x: number, name: string) =>
    makeElement('cabinet', {
      name, x, y: 0, w: sideW, h: p.totalH, d: p.depth, sections: 1, shelves: p.side === 'open' ? 6 : 4,
      drawers: p.side === 'open' ? 0 : 1, drawerH: 30, doors: p.side === 'open' ? 0 : 1,
      body: p.body, door: p.door, group,
    });
  out.push(side(x0, 'خزانة جانبية يمين'), side(x0 + p.totalW - sideW, 'خزانة جانبية يسار'));
  out.push(makeElement('panel', { name: 'خلفية الشاشة', x: x0 + sideW, y: 0, w: p.centerW, h: p.totalH, t: 3, style: 'solid', mat: p.back, group }));
  const tw = p.centerW;
  out.push(makeElement('cabinet', {
    name: 'طاولة الشاشة المعلقة', x: x0 + sideW, y: p.hang, z: 3, w: tw, h: p.tableH, d: p.tableD,
    sections: Math.max(1, p.drawers), shelves: 0, drawers: 1, drawerH: p.tableH, doors: 0, doorStyle: 'none',
    body: p.body, door: p.door, group,
  }));
  const sc = screenDims(p.inches);
  out.push(makeElement('screen', {
    name: `شاشة ${p.inches} بوصة`, inches: p.inches, x: x0 + sideW + (p.centerW - sc.w) / 2,
    y: Math.max(p.screenBottom, p.hang + p.tableH + 8), z: 3, group,
  }));
  if (p.led) {
    out.push(makeElement('led', { name: 'LED أسفل الطاولة', len: tw - 6, orient: 'h', color: p.ledColor, x: x0 + sideW + 3, y: p.hang - 3, z: 4, dir: 'down', group }));
    for (const [i, xx] of [x0 + sideW, x0 + sideW + p.centerW - 2].entries())
      out.push(makeElement('led', { name: `LED رأسي ${i + 1}`, len: p.totalH * 0.6, orient: 'v', color: p.ledColor, x: xx, y: p.hang + p.tableH + 10, z: 3.2, dir: 'front', group }));
  }
  return out;
}

/** Validates/normalizes an element coming from the AI or a file so the engine never breaks. */
export function normalizeElement(raw: unknown, mats: MaterialDef[]): Element | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const kinds: Kind[] = ['cabinet', 'panel', 'shelf', 'led', 'screen', 'custom'];
  if (!kinds.includes(r.kind as Kind)) return null;
  const kind = r.kind as Kind;
  const has = (id: unknown, d: string) => (typeof id === 'string' && mats.some((m) => m.id === id) ? id : d);
  const def = makeElement(kind) as unknown as Record<string, unknown>;
  const out: Record<string, unknown> = { ...def };
  for (const k of Object.keys(def)) {
    const v = r[k];
    if (v === undefined || k === 'id') continue;
    if (typeof def[k] === 'number') out[k] = num(v, def[k] as number, k === 'x' || k === 'z' ? -500 : 0, 6000);
    else if (typeof def[k] === 'string') {
      if (['body', 'door', 'handleMat', 'mat'].includes(k)) out[k] = has(v, def[k] as string);
      else if (typeof v === 'string') out[k] = v.slice(0, 80);
    } else if (k === 'led' && v && typeof v === 'object') {
      const l = v as Record<string, unknown>;
      out.led = { on: !!l.on, color: typeof l.color === 'string' ? l.color : '#ffd9a0', intensity: num(l.intensity, 1, 0, 5) };
    } else if (k === 'parts' && Array.isArray(v)) {
      out.parts = v.slice(0, 120).map((p: Record<string, unknown>) => ({
        shape: p.shape === 'cyl' ? 'cyl' : 'box', x: num(p.x, 0, -500), y: num(p.y, 0, -500), z: num(p.z, 0, -500),
        w: num(p.w, 5, 0.2), h: num(p.h, 5, 0.2), d: num(p.d, 5, 0.2), mat: has(p.mat, 'wood-oak'),
      }));
    }
  }
  out.id = uid();
  if (kind === 'cabinet') {
    const c = out as unknown as Cabinet;
    c.sections = Math.round(num(c.sections, 1, 1, 12)); c.shelves = Math.round(num(c.shelves, 0, 0, 12));
    c.drawers = Math.round(num(c.drawers, 0, 0, 8)); c.doors = Math.round(num(c.doors, 1, 0, 4));
    c.open = num(c.open, 0, 0, 1); c.openDrawers = num(c.openDrawers, 0, 0, 1);
    if (!['hinged', 'sliding', 'none'].includes(c.doorStyle)) c.doorStyle = 'hinged';
    if (!['none', 'clear', 'black', 'white', 'color'].includes(c.glass)) c.glass = 'none';
    if (!['bar', 'knob', 'none'].includes(c.handle)) c.handle = 'bar';
    if (c.doors === 0) c.doorStyle = 'none';
  }
  if (kind === 'panel') {
    const p = out as unknown as Panel;
    if (!['solid', 'slats', 'grooves', 'frames'].includes(p.style)) p.style = 'solid';
    p.slatW = Math.max(1, p.slatW); p.gap = Math.max(0.5, p.gap);
  }
  if (kind === 'led') {
    const l = out as unknown as { orient: string; dir: string };
    if (!['h', 'v'].includes(l.orient)) l.orient = 'h';
    if (!['wall', 'front', 'down', 'up'].includes(l.dir)) l.dir = 'front';
  }
  return out as unknown as Element;
}
