import { Doc, MaterialDef, Unit } from './types';
import { bounds, KIND_NAME } from './factory';
import { fmt } from './units';
import { renderShot } from '../3d/shot';
import { toast } from './store';

declare global { interface Window { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: Record<string, any> } } } // eslint-disable-line @typescript-eslint/no-explicit-any

const blobToB64 = (b: Blob) => new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.readAsDataURL(b); });
const canvasBlob = (c: HTMLCanvasElement, type = 'image/png', q = 0.92) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), type, q));

/** Saves/shares a file: native share sheet on Android (Capacitor), Web Share if available, else a normal download. */
export async function saveFile(rawName: string, blob: Blob) {
  // ASCII-only file names: Arabic names are dropped by some browsers/WebViews. Keep the extension, add a timestamp.
  const dot = rawName.lastIndexOf('.'); const ext = dot > 0 ? rawName.slice(dot).replace(/[^\w.]/g, '') : '';
  const base = (dot > 0 ? rawName.slice(0, dot) : rawName).replace(/[^\x00-\x7F]/g, '').replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '') || 'asad-design';
  const d = new Date(); const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}`;
  const name = `${base}-${stamp}${ext}`;
  const cap = window.Capacitor;
  if (cap?.isNativePlatform?.() && cap.Plugins?.Filesystem && cap.Plugins?.Share) {
    try {
      const w = await cap.Plugins.Filesystem.writeFile({ path: name, data: await blobToB64(blob), directory: 'CACHE' });
      await cap.Plugins.Share.share({ title: name, url: w.uri, dialogTitle: 'حفظ / مشاركة' }); return;
    } catch { /* fall through to download */ }
  }
  const file = new File([blob], name, { type: blob.type });
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  if (nav.canShare?.({ files: [file] })) { try { await nav.share({ files: [file], title: name }); return; } catch { /* user cancelled or unsupported */ } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}

export async function exportImage(doc: Doc, mats: MaterialDef[], view: Parameters<typeof renderShot>[2], name: string, unit: Unit) {
  const c = await renderShot(doc, mats, view, 2000, unit);
  await saveFile(`${name}-${view}.png`, await canvasBlob(c)); toast('تم تصدير الصورة');
}

export async function exportBeforeAfter(doc: Doc, mats: MaterialDef[], name: string) {
  if (!doc.photo?.corners) { toast('وضع الصورة غير مجهز: ارفع صورة وحدد الزوايا أولاً'); return; }
  const after = await renderShot(doc, mats, 'photo', 1600);
  const img = new Image(); await new Promise<void>((r) => { img.onload = () => r(); img.src = doc.photo!.src; });
  const w = after.width, h = after.height; const out = document.createElement('canvas'); out.width = w * 2 + 12; out.height = h + 56;
  const g = out.getContext('2d')!; g.fillStyle = '#15151a'; g.fillRect(0, 0, out.width, out.height);
  g.drawImage(img, 0, 56, w, h); g.drawImage(after, w + 12, 56, w, h);
  g.fillStyle = '#c9a45c'; g.font = '700 30px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('قبل', w / 2, 28); g.fillText('بعد', w + 12 + w / 2, 28);
  await saveFile(`${name}-before-after.png`, await canvasBlob(out)); toast('تم تصدير قبل/بعد');
}

export interface Row { name: string; size: string; mats: string; area: number }
export function itemRows(doc: Doc, mats: MaterialDef[], unit: Unit): Row[] {
  const mn = (id: string) => mats.find((m) => m.id === id)?.name ?? id; const rows: Row[] = [];
  rows.push({ name: 'الجدار', size: `${fmt(doc.wall.w, unit)} × ${fmt(doc.wall.h, unit)} × ${fmt(doc.wall.t, unit)}`, mats: mn(doc.wall.mat), area: (doc.wall.w * doc.wall.h) / 1e4 });
  rows.push({ name: 'الأرضية / الوزرة', size: `وزرة ${fmt(doc.floor.skirtH, unit)}`, mats: `${mn(doc.floor.mat)} / ${mn(doc.floor.skirtMat)}`, area: 0 });
  for (const o of doc.openings) rows.push({ name: o.name, size: `${fmt(o.w, unit)} × ${fmt(o.h, unit)} (ارتفاع ${fmt(o.y, unit)})`, mats: mn(o.mat), area: (o.w * o.h) / 1e4 });
  for (const e of doc.elements) {
    const b = bounds(e); let m = '';
    if (e.kind === 'cabinet') m = `هيكل: ${mn(e.body)}، أبواب: ${mn(e.door)}${e.glass !== 'none' ? '، زجاج' : ''}`;
    else if (e.kind === 'panel' || e.kind === 'shelf') m = mn(e.mat);
    else if (e.kind === 'led') m = `لون ${e.color}`;
    else if (e.kind === 'custom') m = [...new Set(e.parts.map((p) => mn(p.mat)))].join('، ');
    rows.push({ name: e.name || KIND_NAME[e.kind], size: `${fmt(b.w, unit)} × ${fmt(b.h, unit)} × ${fmt(b.d, unit)}`, mats: m, area: e.kind === 'panel' ? (e.w * e.h) / 1e4 : 0 });
  }
  return rows;
}
export async function exportCsv(doc: Doc, mats: MaterialDef[], name: string, unit: Unit) {
  const q = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
  const lines = [['العنصر', 'المقاس', 'الخامات', 'المساحة م²'].map(q).join(',')];
  for (const r of itemRows(doc, mats, unit)) lines.push([r.name, r.size, r.mats, r.area ? r.area.toFixed(2) : ''].map(q).join(','));
  await saveFile(`${name}-items.csv`, new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' })); toast('تم تصدير القائمة');
}

/** One printable HTML report for the client: before/after, dimensioned plan, 3D views and the items list. */
export async function exportReport(doc: Doc, mats: MaterialDef[], p: { name: string; client: string; site: string }, unit: Unit) {
  const url = async (v: Parameters<typeof renderShot>[2]) => (await renderShot(doc, mats, v, 1400, unit)).toDataURL('image/jpeg', 0.88);
  const imgs: { t: string; u: string }[] = [];
  if (doc.photo?.corners) { imgs.push({ t: 'قبل', u: doc.photo.src }); imgs.push({ t: 'بعد', u: await url('photo') }); }
  imgs.push({ t: 'مخطط بالمقاسات', u: await url('plan') }, { t: 'منظور ثلاثي الأبعاد', u: await url('persp') }, { t: 'زاوية يمين', u: await url('right') }, { t: 'زاوية يسار', u: await url('left') });
  const rows = itemRows(doc, mats, unit).map((r) => `<tr><td>${r.name}</td><td>${r.size}</td><td>${r.mats}</td><td>${r.area ? r.area.toFixed(2) : ''}</td></tr>`).join('');
  const esc = (s: string) => s.replace(/[<>&]/g, '');
  const html = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(p.name)}</title>
<style>body{font-family:system-ui,Tahoma,sans-serif;margin:0;padding:24px;color:#1c1c20}h1{color:#9a7b32;margin:0}h2{border-bottom:2px solid #c9a45c;padding-bottom:4px}figure{margin:12px 0;break-inside:avoid}img{width:100%;border-radius:8px}figcaption{font-weight:700;margin-top:4px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ccc;padding:6px;text-align:right}th{background:#f1ece0}</style>
<h1>${esc(p.name)}</h1><p>العميل: ${esc(p.client || '-')} — الموقع: ${esc(p.site || '-')} — ${new Date().toLocaleDateString('ar-SA')}</p>
${imgs.map((i) => `<figure><img src="${i.u}"><figcaption>${i.t}</figcaption></figure>`).join('')}
<h2>قائمة العناصر والخامات</h2><table><tr><th>العنصر</th><th>المقاس</th><th>الخامات</th><th>م²</th></tr>${rows}</table></html>`;
  await saveFile(`${p.name}-report.html`, new Blob([html], { type: 'text/html;charset=utf-8' })); toast('تم تجهيز التقرير');
}
