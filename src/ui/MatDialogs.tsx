import { useRef, useState } from 'react';
import { MAT_CATS } from '../core/library';
import { MatCat, MaterialDef } from '../core/types';
import { addMaterial, setState, toast } from '../core/store';
import { uid } from '../core/factory';
import { Color, Num, Range, Switch } from './fields';
import { hexToRgb } from '../3d/textures';

let draft: MaterialDef | null = null;
export function openMatEditor(m?: MaterialDef) { draft = m ? { ...m, id: m.builtin ? uid() : m.id, builtin: false, name: m.builtin ? m.name + ' (نسخة)' : m.name } : null; setState({ dialog: 'matNew' }); }
export const Modal = ({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) => (
  <div className="modal" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="dlg"><div className="dh"><b>{title}</b><button onClick={onClose}>✕</button></div><div className="db">{children}</div></div>
  </div>
);
const close = () => setState({ dialog: null });
const toHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

export async function loadScaled(file: File, max: number): Promise<{ url: string; canvas: HTMLCanvasElement }> {
  const bmp = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('bad image')); i.src = URL.createObjectURL(file); });
  const s = Math.min(1, max / Math.max(bmp.naturalWidth, bmp.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.naturalWidth * s); c.height = Math.round(bmp.naturalHeight * s);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); URL.revokeObjectURL(bmp.src);
  return { url: c.toDataURL('image/jpeg', 0.86), canvas: c };
}

/** Light analysis of a texture photo: average colour, streak direction, noise, seam mismatch -> suggested category/pattern. */
export function analyze(canvas: HTMLCanvasElement) {
  const S = 64; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!;
  g.drawImage(canvas, 0, 0, S, S); const d = g.getImageData(0, 0, S, S).data;
  const L = (i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  let r = 0, gg = 0, b = 0, mean = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; mean += L(i); }
  const n = S * S; r /= n; gg /= n; b /= n; mean /= n;
  let vx = 0, vy = 0, vr = 0, seam = 0;
  for (let y = 0; y < S - 1; y++) for (let x = 0; x < S - 1; x++) {
    const i = (y * S + x) * 4; vx += Math.abs(L(i) - L(i + 4)); vy += Math.abs(L(i) - L(i + S * 4)); vr += (L(i) - mean) ** 2;
  }
  for (let k = 0; k < S; k++) { seam += Math.abs(L((k * S) * 4) - L((k * S + S - 1) * 4)) + Math.abs(L(k * 4) - L(((S - 1) * S + k) * 4)); }
  const sd = Math.sqrt(vr / n); seam /= 2 * S;
  const streak = vx / Math.max(vy, 1); // >1 => changes mostly along x => vertical streaks (grain runs vertical)
  const hex = toHex(r, gg, b);
  let pattern = 'سادة', cat: MatCat = 'paint', proc: MaterialDef['proc'] = 'none';
  if (sd > 8) {
    if (streak > 1.5 || streak < 0.66) { pattern = 'عروق خشب'; cat = 'woodlike'; }
    else if (vx / n > 9) { pattern = 'حبيبات / حجر'; cat = 'stonelike'; }
    else { pattern = 'عروق رخام'; cat = 'marblelike'; }
  }
  return { hex, pattern, cat, rot: streak < 0.66 ? 90 : 0, seam, proc, mean };
}

export function MatEditorDialog() {
  const [m, setM] = useState<MaterialDef>(() => draft ?? { id: uid(), name: 'خامة جديدة', cat: 'woodlike', color: '#b98c5a', rough: 0.6, metal: 0, opacity: 1, tile: 100, rot: 0 });
  const [info, setInfo] = useState(''); const fileRef = useRef<HTMLInputElement>(null);
  const up = (p: Partial<MaterialDef>) => setM((o) => ({ ...o, ...p }));
  const onFile = async (f?: File) => {
    if (!f) return;
    try {
      const { url, canvas } = await loadScaled(f, 1024); const a = analyze(canvas);
      up({ image: url, name: f.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'خامة', color: a.hex, cat: a.cat, rot: a.rot, mirror: a.seam > 14, rough: a.cat === 'marblelike' ? 0.2 : 0.6 });
      setInfo(`النقشة: ${a.pattern} — التكرار: ${a.seam > 14 ? 'معكوس لإخفاء الحواف' : 'عادي'}`);
    } catch { toast('تعذر قراءة الصورة'); }
  };
  const save = async () => { await addMaterial({ ...m, name: m.name.trim() || 'خامة', builtin: false }); toast('تم حفظ الخامة في المكتبة'); close(); };
  const prev = m.image ? { backgroundImage: `url(${m.image})`, backgroundSize: `${Math.max(20, m.tile / 2)}px`, transform: `rotate(${m.rot}deg)` } : { background: m.color };
  return (
    <Modal title="خامة جديدة من صورة" onClose={close}>
      <div className="row"><button className="primary" onClick={() => fileRef.current?.click()}>اختيار / تصوير الصورة</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} /></div>
      <div className="prev"><div style={prev} /></div>
      {info && <p className="muted">{info}</p>}
      <div className="grid">
        <div className="f wide"><span>اسم الخامة</span><input value={m.name} onChange={(e) => up({ name: e.target.value })} /></div>
        <div className="f"><span>القسم</span><select value={m.cat} onChange={(e) => up({ cat: e.target.value as MatCat })}>{MAT_CATS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <Color label="اللون" v={m.color} set={(v) => up({ color: v })} />
        <Num label="حجم التكرار (سم)" v={m.tile} set={(v) => up({ tile: v })} raw min={5} max={500} />
        <Num label="الاتجاه (درجة)" v={m.rot} set={(v) => up({ rot: v })} raw min={0} max={360} />
        <Range label="الخشونة" v={m.rough} set={(v) => up({ rough: v })} min={0} max={1} step={0.05} />
        <Range label="اللمعان المعدني" v={m.metal} set={(v) => up({ metal: v })} min={0} max={1} step={0.05} />
        <Range label="الشفافية" v={m.opacity} set={(v) => up({ opacity: v })} min={0.1} max={1} step={0.05} />
        <Switch label="تكرار معكوس (Tiling)" v={!!m.mirror} set={(v) => up({ mirror: v })} />
        <div className="f"><span>الشركة</span><input value={m.brand ?? ''} onChange={(e) => up({ brand: e.target.value })} /></div>
        <div className="f"><span>الرقم</span><input value={m.code ?? ''} onChange={(e) => up({ code: e.target.value })} /></div>
      </div>
      <div className="row end"><button onClick={close}>إلغاء</button><button className="primary" onClick={save}>حفظ في المكتبة</button></div>
    </Modal>
  );
}

export function ColorDialog() {
  const [m, setM] = useState<MaterialDef>({ id: uid(), name: '', cat: 'paint', color: '#d9c7a9', rough: 0.9, metal: 0, opacity: 1, tile: 100, rot: 0, brand: '', code: '' });
  const cvRef = useRef<HTMLCanvasElement>(null); const [hasImg, setHasImg] = useState(false); const fileRef = useRef<HTMLInputElement>(null);
  const up = (p: Partial<MaterialDef>) => setM((o) => ({ ...o, ...p }));
  const onFile = async (f?: File) => {
    if (!f) return; const { canvas } = await loadScaled(f, 700); const c = cvRef.current!; c.width = canvas.width; c.height = canvas.height; c.getContext('2d')!.drawImage(canvas, 0, 0); setHasImg(true);
  };
  const sample = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = cvRef.current!; const r = c.getBoundingClientRect(); const x = Math.floor(((e.clientX - r.left) / r.width) * c.width), y = Math.floor(((e.clientY - r.top) / r.height) * c.height);
    const d = c.getContext('2d')!.getImageData(Math.max(0, x - 3), Math.max(0, y - 3), 7, 7).data; let R = 0, G = 0, B = 0;
    for (let i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; } const n = d.length / 4; up({ color: toHex(R / n, G / n, B / n) });
  };
  void hexToRgb;
  const save = async () => { if (!m.name.trim()) return toast('أدخل اسم اللون'); await addMaterial({ ...m, builtin: false }); toast('تم حفظ اللون'); close(); };
  return (
    <Modal title="لون من كتالوج شركة" onClose={close}>
      <div className="row"><button onClick={() => fileRef.current?.click()}>صورة من الكتالوج (اضغط لأخذ اللون)</button><input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} /></div>
      <canvas ref={cvRef} className="samp" style={{ display: hasImg ? 'block' : 'none' }} onPointerDown={sample} />
      <div className="grid">
        <Color label="اللون" v={m.color} set={(v) => up({ color: v })} />
        <div className="f"><span>اسم اللون</span><input value={m.name} onChange={(e) => up({ name: e.target.value })} /></div>
        <div className="f"><span>رقم اللون</span><input value={m.code} onChange={(e) => up({ code: e.target.value })} /></div>
        <div className="f"><span>اسم الشركة</span><input value={m.brand} onChange={(e) => up({ brand: e.target.value })} /></div>
        <div className="f"><span>القسم</span><select value={m.cat} onChange={(e) => up({ cat: e.target.value as MatCat })}>{MAT_CATS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      </div>
      <div className="row end"><button onClick={close}>إلغاء</button><button className="primary" onClick={save}>حفظ</button></div>
    </Modal>
  );
}
