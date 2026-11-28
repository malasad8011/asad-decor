import { useSyncExternalStore } from 'react';
import {
  Doc, Element, MaterialDef, Mode, Opening, ProjectRec, Tab, Template, Unit,
} from './types';
import { BUILTIN_MATERIALS } from './library';
import { bounds, defaultDoc, makeElement, makeOpening, normalizeElement, tvUnit, TV_DEFAULT, TvParams, uid } from './factory';
import { db } from './db';

export interface PickSlot { target: 'el' | 'wall' | 'floor' | 'skirt' | 'opening'; id?: string; field: string }
export type Dialog = null | 'projects' | 'export' | 'tv' | 'matNew' | 'colorNew' | 'photoSetup' | 'template';
export type AiAction = Record<string, unknown> & { op: string };

export interface AppState {
  doc: Doc; past: Doc[]; future: Doc[];
  sel: string[]; multi: boolean; snap: number; unit: Unit; mode: Mode;
  tab: Tab; panelOpen: boolean; pick: PickSlot | null; dialog: Dialog;
  project: { id: string; name: string; client: string; site: string };
  materials: MaterialDef[]; templates: Template[]; matVer: number;
  saving: 'idle' | 'dirty' | 'saved'; clipboard: Element[]; toast: string; ready: boolean;
  guides: boolean;
}

let state: AppState = {
  doc: defaultDoc(), past: [], future: [], sel: [], multi: false, snap: 1, unit: 'cm', mode: 'front',
  tab: 'lib', panelOpen: true, pick: null, dialog: null,
  project: { id: '', name: 'مشروع جديد', client: '', site: '' },
  materials: BUILTIN_MATERIALS, templates: [], matVer: 0, saving: 'idle', clipboard: [], toast: '', ready: false,
  guides: true,
};
const subs = new Set<() => void>();
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const getState = () => state;
export function setState(p: Partial<AppState>) { state = { ...state, ...p }; subs.forEach((f) => f()); }
export function useStore<T>(sel: (s: AppState) => T): T { return useSyncExternalStore(subscribe, () => sel(state)); }
export const subscribeStore = subscribe;

let toastT = 0;
export function toast(msg: string) {
  setState({ toast: msg });
  clearTimeout(toastT);
  toastT = window.setTimeout(() => setState({ toast: '' }), 2600);
}

/* ---------- history ---------- */
let lastKey = '', lastTime = 0, dragBase: Doc | null = null;

export function commit(fn: (d: Doc) => Doc, key?: string) {
  const s = state;
  const next = fn(s.doc);
  if (next === s.doc) return;
  const now = Date.now();
  const merge = !!key && key === lastKey && now - lastTime < 1200;
  lastKey = key ?? ''; lastTime = now;
  setState({ doc: next, past: merge ? s.past : [...s.past.slice(-99), s.doc], future: [], saving: 'dirty' });
}
export function undo() {
  const s = state; if (!s.past.length) return;
  const prev = s.past[s.past.length - 1]; lastKey = '';
  setState({ doc: prev, past: s.past.slice(0, -1), future: [s.doc, ...s.future].slice(0, 100), saving: 'dirty', sel: s.sel.filter((id) => prev.elements.some((e) => e.id === id)) });
}
export function redo() {
  const s = state; if (!s.future.length) return;
  const nxt = s.future[0]; lastKey = '';
  setState({ doc: nxt, past: [...s.past, s.doc], future: s.future.slice(1), saving: 'dirty', sel: s.sel.filter((id) => nxt.elements.some((e) => e.id === id)) });
}

/* ---------- selection ---------- */
function expandGroups(ids: string[]): string[] {
  const els = state.doc.elements; const set = new Set(ids);
  for (const e of els) if (set.has(e.id) && e.group) for (const o of els) if (o.group === e.group) set.add(o.id);
  return [...set];
}
export function select(ids: string[], additive = false) {
  const ex = expandGroups(ids);
  if (!additive) { setState({ sel: ex, tab: ex.length ? 'props' : state.tab }); return; }
  const all = ex.every((i) => state.sel.includes(i));
  setState({ sel: all ? state.sel.filter((i) => !ex.includes(i)) : [...new Set([...state.sel, ...ex])] });
}
export const selected = () => state.doc.elements.filter((e) => state.sel.includes(e.id));

/* ---------- elements ---------- */
const mapEls = (d: Doc, f: (e: Element) => Element): Doc => ({ ...d, elements: d.elements.map(f) });
export function updateEl(id: string, patch: Record<string, unknown>, key?: string) {
  commit((d) => mapEls(d, (e) => (e.id === id ? ({ ...e, ...patch } as Element) : e)), key ?? `u${id}${Object.keys(patch).join()}`);
}
export function updateSel(patch: Record<string, unknown>, key?: string) {
  const ids = state.sel;
  commit((d) => mapEls(d, (e) => (ids.includes(e.id) ? ({ ...e, ...patch } as Element) : e)), key ?? `s${Object.keys(patch).join()}`);
}
export function addElements(els: Element[], sel = true) {
  commit((d) => ({ ...d, elements: [...d.elements, ...els] }));
  if (sel) setState({ sel: els.map((e) => e.id), tab: 'props' });
}
/** Add a new element of the given kind centred on the wall. */
export function addKind(kind: Element['kind'], over: Record<string, unknown> = {}) {
  const el = makeElement(kind, over);
  const b = bounds(el);
  if (over.x === undefined) el.x = Math.max(0, (state.doc.wall.w - b.w) / 2);
  addElements([el]);
}
export function deleteSel() {
  const ids = state.sel; if (!ids.length) return;
  commit((d) => ({ ...d, elements: d.elements.filter((e) => !ids.includes(e.id) || e.locked) }));
  setState({ sel: [] });
}
function cloneEls(src: Element[], dx: number, dy: number): Element[] {
  const gmap = new Map<string, string>();
  return src.map((e) => {
    let g = e.group; if (g) { if (!gmap.has(g)) gmap.set(g, uid()); g = gmap.get(g); }
    return { ...JSON.parse(JSON.stringify(e)), id: uid(), x: e.x + dx, y: e.y, z: e.z, group: g, locked: false, name: e.name } as Element;
  }).map((e) => { void dy; return e; });
}
export function duplicateSel() {
  const s = selected(); if (!s.length) return;
  const w = Math.max(...s.map((e) => bounds(e).w));
  const c = cloneEls(s, w + 2, 0); addElements(c);
}
export function copySel() { setState({ clipboard: JSON.parse(JSON.stringify(selected())) }); toast('تم النسخ'); }
export function paste() {
  const c = state.clipboard; if (!c.length) return;
  addElements(cloneEls(c, 15, 0));
}
export function toggleLock() {
  const s = selected(); if (!s.length) return; const v = !s.every((e) => e.locked);
  updateSel({ locked: v }, 'lock');
}
export function toggleHide(id?: string) {
  const ids = id ? [id] : state.sel;
  const els = state.doc.elements.filter((e) => ids.includes(e.id)); if (!els.length) return;
  const v = !els.every((e) => e.hidden);
  commit((d) => mapEls(d, (e) => (ids.includes(e.id) ? ({ ...e, hidden: v } as Element) : e)));
}
export function showAll() { commit((d) => mapEls(d, (e) => (e.hidden ? ({ ...e, hidden: false } as Element) : e))); }
export function groupSel() {
  if (state.sel.length < 2) return toast('حدد عنصرين أو أكثر للتجميع');
  const g = uid(); updateSel({ group: g }, 'grp' + g);
}
export function ungroupSel() { updateSel({ group: undefined }, 'ungrp'); }

export function align(mode: 'left' | 'right' | 'centerH' | 'top' | 'bottom' | 'centerV') {
  const sel = selected().filter((e) => !e.locked); if (!sel.length) return;
  const bs = sel.map((e) => ({ e, b: bounds(e) }));
  const wall = state.doc.wall;
  const many = sel.length > 1;
  const L = many ? Math.min(...bs.map((o) => o.e.x)) : 0, R = many ? Math.max(...bs.map((o) => o.e.x + o.b.w)) : wall.w;
  const B = many ? Math.min(...bs.map((o) => o.e.y)) : 0, T = many ? Math.max(...bs.map((o) => o.e.y + o.b.h)) : wall.h;
  commit((d) => mapEls(d, (e) => {
    const o = bs.find((x) => x.e.id === e.id); if (!o) return e;
    const { w, h } = o.b; const p: Record<string, number> = {};
    if (mode === 'left') p.x = L; if (mode === 'right') p.x = R - w; if (mode === 'centerH') p.x = (L + R) / 2 - w / 2;
    if (mode === 'bottom') p.y = B; if (mode === 'top') p.y = T - h; if (mode === 'centerV') p.y = (B + T) / 2 - h / 2;
    return { ...e, ...p } as Element;
  }));
}
export function distribute(axis: 'h' | 'v') {
  const sel = selected().filter((e) => !e.locked); if (sel.length < 3) return toast('التوزيع يحتاج 3 عناصر على الأقل');
  const bs = sel.map((e) => ({ e, b: bounds(e) })).sort((a, b) => (axis === 'h' ? a.e.x - b.e.x : a.e.y - b.e.y));
  const size = (o: typeof bs[0]) => (axis === 'h' ? o.b.w : o.b.h);
  const start = axis === 'h' ? bs[0].e.x : bs[0].e.y; const last = bs[bs.length - 1];
  const end = (axis === 'h' ? last.e.x : last.e.y) + size(last);
  const gap = (end - start - bs.reduce((s, o) => s + size(o), 0)) / (bs.length - 1);
  const pos = new Map<string, number>(); let cur = start;
  for (const o of bs) { pos.set(o.e.id, cur); cur += size(o) + gap; }
  commit((d) => mapEls(d, (e) => (pos.has(e.id) ? ({ ...e, [axis === 'h' ? 'x' : 'y']: pos.get(e.id) } as Element) : e)));
}

/* drag with a single history entry */
export const snapV = (v: number) => (state.snap > 0 ? Math.round(v / state.snap) * state.snap : v);
export function dragBegin() { dragBase = state.doc; }
export function dragMove(dx: number, dy: number) {
  if (!dragBase) return;
  const base = dragBase; const ids = state.sel; const W = base.wall.w, H = base.wall.h;
  setState({
    saving: 'dirty',
    doc: {
      ...base, elements: base.elements.map((e) => {
        if (!ids.includes(e.id) || e.locked) return e;
        const b = bounds(e);
        const x = Math.min(Math.max(snapV(e.x + dx), -b.w + 5), W - 5), y = Math.min(Math.max(snapV(e.y + dy), 0), H - b.h);
        return { ...e, x, y } as Element;
      }),
    },
  });
}
export function dragEnd() {
  if (dragBase && state.doc !== dragBase) setState({ past: [...state.past.slice(-99), dragBase], future: [] });
  dragBase = null;
}

/* ---------- wall / floor / openings ---------- */
export function setWall(patch: Partial<Doc['wall']>) { commit((d) => ({ ...d, wall: { ...d.wall, ...patch } }), 'wall' + Object.keys(patch).join()); }
export function setFloor(patch: Partial<Doc['floor']>) { commit((d) => ({ ...d, floor: { ...d.floor, ...patch } }), 'floor' + Object.keys(patch).join()); }
export function setAmb(v: number) { commit((d) => ({ ...d, amb: v }), 'amb'); }
export function addOpening(kind: Opening['kind']) { commit((d) => ({ ...d, openings: [...d.openings, makeOpening(kind)] })); }
export function updateOpening(id: string, p: Partial<Opening>) {
  commit((d) => ({ ...d, openings: d.openings.map((o) => (o.id === id ? { ...o, ...p } : o)) }), 'op' + id + Object.keys(p).join());
}
export function deleteOpening(id: string) { commit((d) => ({ ...d, openings: d.openings.filter((o) => o.id !== id) })); }
export function setPhoto(photo: Doc['photo']) { commit((d) => ({ ...d, photo })); }

/* ---------- material picking ---------- */
export function startPick(p: PickSlot) { setState({ pick: p, tab: 'mats' }); }
export function applyPick(matId: string) {
  const p = state.pick; if (!p) return;
  if (p.target === 'el' && p.id) updateEl(p.id, { [p.field]: matId }, 'pick');
  else if (p.target === 'wall') setWall({ mat: matId });
  else if (p.target === 'floor') setFloor({ mat: matId });
  else if (p.target === 'skirt') setFloor({ skirtMat: matId });
  else if (p.target === 'opening' && p.id) updateOpening(p.id, { mat: matId });
  setState({ pick: null, tab: 'props' });
}
/** Apply a material to the main slot(s) of the selection (used when nothing is being picked). */
export function applyToSelection(matId: string) {
  const sel = selected(); if (!sel.length) return toast('حدد عنصراً أو اختر خانة خامة من الخصائص');
  commit((d) => mapEls(d, (e) => {
    if (!state.sel.includes(e.id)) return e;
    if (e.kind === 'cabinet') return { ...e, body: matId, door: matId };
    if (e.kind === 'panel' || e.kind === 'shelf') return { ...e, mat: matId };
    return e;
  }));
}

/* ---------- materials & templates ---------- */
export async function addMaterial(m: MaterialDef) {
  await db.put('materials', m);
  const rest = state.materials.filter((x) => x.id !== m.id);
  setState({ materials: [...rest, m], matVer: state.matVer + 1 });
}
export async function deleteMaterial(id: string) {
  await db.del('materials', id);
  setState({ materials: state.materials.filter((m) => m.id !== id), matVer: state.matVer + 1 });
}
export async function addTemplate(name: string, elements: Element[]) {
  const t: Template = { id: uid(), name, elements: JSON.parse(JSON.stringify(elements)) };
  await db.put('templates', t);
  setState({ templates: [...state.templates, t] });
}
export async function deleteTemplate(id: string) { await db.del('templates', id); setState({ templates: state.templates.filter((t) => t.id !== id) }); }
export function insertTemplate(t: Template) {
  const minX = Math.min(...t.elements.map((e) => e.x)); const maxX = Math.max(...t.elements.map((e) => e.x + bounds(e).w));
  const off = (state.doc.wall.w - (maxX - minX)) / 2 - minX;
  const gmap = new Map<string, string>();
  const els = t.elements.map((e) => {
    let g = e.group; if (g) { if (!gmap.has(g)) gmap.set(g, uid()); g = gmap.get(g); }
    return { ...JSON.parse(JSON.stringify(e)), id: uid(), x: Math.max(0, e.x + off), group: g } as Element;
  });
  addElements(els);
}
export function saveSelectionAsTemplate(name: string) {
  const s = selected(); if (!s.length) return toast('حدد عناصر لحفظها كقالب');
  void addTemplate(name || 'قالب جديد', s).then(() => toast('تم حفظ القالب في المكتبة'));
}
export function addTv(p: TvParams = TV_DEFAULT) { addElements(tvUnit(p, state.doc.wall.w)); }

/* ---------- AI actions (single undo step) ---------- */
export function applyActions(acts: AiAction[]): number {
  let doc = state.doc; const newSel: string[] = []; let n = 0;
  const mats = state.materials;
  for (const a of acts) {
    switch (a.op) {
      case 'add': {
        const raw = (a.el ?? {}) as Record<string, unknown>;
        const el = normalizeElement(raw, mats);
        if (el) {
          if (raw.x === undefined) el.x = Math.max(0, (doc.wall.w - bounds(el).w) / 2);
          doc = { ...doc, elements: [...doc.elements, el] }; newSel.push(el.id); n++;
        }
        break;
      }
      case 'update': {
        const ids = Array.isArray(a.ids) ? (a.ids as string[]) : typeof a.id === 'string' ? [a.id] : state.sel;
        const set = (a.set ?? {}) as Record<string, unknown>;
        doc = {
          ...doc, elements: doc.elements.map((e) => {
            if (!ids.includes(e.id)) return e;
            const merged = normalizeElement({ ...e, ...set, kind: e.kind }, mats);
            if (!merged) return e;
            n++; return { ...merged, id: e.id, group: e.group, locked: e.locked, hidden: e.hidden } as Element;
          }),
        };
        break;
      }
      case 'delete': {
        const ids = Array.isArray(a.ids) ? (a.ids as string[]) : state.sel;
        doc = { ...doc, elements: doc.elements.filter((e) => !ids.includes(e.id)) }; n++;
        break;
      }
      case 'wall': {
        const s = (a.set ?? {}) as Record<string, number>;
        const c = (v: unknown, d: number) => (typeof v === 'number' && v >= 10 && v <= 3000 ? v : d);
        doc = { ...doc, wall: { ...doc.wall, w: c(s.w, doc.wall.w), h: c(s.h, doc.wall.h), t: c(s.t, doc.wall.t) } }; n++;
        break;
      }
      case 'opening': {
        const o = (a.el ?? {}) as Partial<Opening>;
        const kind = (['door', 'window', 'ac', 'hole'] as const).includes(o.kind as 'door') ? (o.kind as Opening['kind']) : 'window';
        const num = (v: unknown, d: number) => (typeof v === 'number' && isFinite(v) ? v : d);
        const base = makeOpening(kind);
        doc = { ...doc, openings: [...doc.openings, { ...base, x: num(o.x, base.x), y: num(o.y, base.y), w: Math.max(10, num(o.w, base.w)), h: Math.max(10, num(o.h, base.h)) }] }; n++;
        break;
      }
      case 'tv': {
        const p = { ...TV_DEFAULT, ...(a.params as Partial<TvParams>) };
        const els = tvUnit(p, doc.wall.w); doc = { ...doc, elements: [...doc.elements, ...els] }; newSel.push(...els.map((e) => e.id)); n++;
        break;
      }
      case 'template': {
        const el = normalizeElement({ kind: 'custom', name: String(a.label ?? 'عنصر مخصص'), parts: a.parts }, mats);
        if (el && el.kind === 'custom' && el.parts.length) {
          el.x = Math.max(0, (doc.wall.w - bounds(el).w) / 2);
          doc = { ...doc, elements: [...doc.elements, el] }; newSel.push(el.id); n++;
        }
        break;
      }
    }
  }
  if (n) { commit(() => doc); if (newSel.length) setState({ sel: newSel }); }
  return n;
}

/* ---------- projects & persistence ---------- */
const LAST = 'asad-last-project';
let saveT = 0;
async function saveNow() {
  const s = state; if (!s.project.id) return;
  const rec: ProjectRec = { id: s.project.id, name: s.project.name, client: s.project.client, site: s.project.site, updated: Date.now(), doc: s.doc };
  await db.put('projects', rec);
  if (state.saving === 'dirty') setState({ saving: 'saved' });
}
export const flushSave = saveNow;
export const listProjects = () => db.all<ProjectRec>('projects').then((l) => l.sort((a, b) => b.updated - a.updated));

function loadInto(r: ProjectRec) {
  setState({
    doc: r.doc, past: [], future: [], sel: [], pick: null, saving: 'saved',
    project: { id: r.id, name: r.name, client: r.client, site: r.site },
    mode: r.doc.photo?.corners ? 'photo' : state.mode === 'photo' ? 'front' : state.mode,
  });
  try { localStorage.setItem(LAST, r.id); } catch { /* ignore */ }
}
export async function newProject(name = 'مشروع جديد', client = '', site = '') {
  await saveNow();
  const r: ProjectRec = { id: uid(), name, client, site, updated: Date.now(), doc: defaultDoc() };
  await db.put('projects', r); loadInto(r);
}
export async function openProject(id: string) {
  await saveNow(); const r = await db.get<ProjectRec>('projects', id); if (r) { loadInto(r); toast('تم فتح المشروع'); }
}
export async function saveCopy() {
  await saveNow();
  const r: ProjectRec = { id: uid(), name: state.project.name + ' (نسخة)', client: state.project.client, site: state.project.site, updated: Date.now(), doc: state.doc };
  await db.put('projects', r); loadInto(r); toast('تم حفظ نسخة جديدة');
}
export function renameProject(p: Partial<AppState['project']>) { setState({ project: { ...state.project, ...p }, saving: 'dirty' }); }
export async function deleteProject(id: string) {
  await db.del('projects', id);
  if (state.project.id === id) { const l = await listProjects(); if (l[0]) loadInto(l[0]); else await newProject(); }
}
export function exportProjectJson(): string {
  const used = new Set<string>(); const d = state.doc;
  const addU = (id: string) => used.add(id);
  addU(d.wall.mat); addU(d.floor.mat); addU(d.floor.skirtMat); d.openings.forEach((o) => addU(o.mat));
  for (const e of d.elements) {
    const r = e as unknown as Record<string, unknown>;
    for (const k of ['body', 'door', 'handleMat', 'mat']) if (typeof r[k] === 'string') addU(r[k] as string);
    if (e.kind === 'custom') e.parts.forEach((p) => addU(p.mat));
  }
  const mats = state.materials.filter((m) => !m.builtin && used.has(m.id));
  return JSON.stringify({ app: 'asad-decor-studio', v: 1, project: state.project, doc: d, materials: mats });
}
export async function importProjectJson(text: string) {
  const j = JSON.parse(text);
  if (j.app !== 'asad-decor-studio' || !j.doc) throw new Error('ملف غير صالح');
  for (const m of (j.materials ?? []) as MaterialDef[]) await addMaterial(m);
  await saveNow();
  const r: ProjectRec = { id: uid(), name: (j.project?.name ?? 'مستورد') + ' (مستورد)', client: j.project?.client ?? '', site: j.project?.site ?? '', updated: Date.now(), doc: j.doc };
  await db.put('projects', r); loadInto(r);
}

export async function initApp() {
  try {
    const [mats, tpls] = await Promise.all([db.all<MaterialDef>('materials'), db.all<Template>('templates')]);
    setState({ materials: [...BUILTIN_MATERIALS, ...mats], templates: tpls, matVer: 1 });
    const last = localStorage.getItem(LAST);
    const rec = last ? await db.get<ProjectRec>('projects', last) : undefined;
    if (rec) loadInto(rec); else { const l = await listProjects(); if (l[0]) loadInto(l[0]); else await newProject(); }
  } catch { /* storage unavailable: work in memory */ }
  subscribe(() => {
    if (state.saving !== 'dirty' || !state.project.id) return;
    clearTimeout(saveT); saveT = window.setTimeout(() => { void saveNow(); }, 700);
  });
  window.addEventListener('pagehide', () => { void saveNow(); });
  setState({ ready: true });
}
