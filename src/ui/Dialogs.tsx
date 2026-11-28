import { useEffect, useRef, useState } from 'react';
import {
  addTv, deleteProject, exportProjectJson, getState, importProjectJson, listProjects, newProject, openProject, renameProject,
  saveCopy, setPhoto, setState, setWall, toast, useStore,
} from '../core/store';
import { ProjectRec } from '../core/types';
import { TV_DEFAULT, TvParams } from '../core/factory';
import { Color, Num, Sel, Switch } from './fields';
import { loadScaled, Modal } from './MatDialogs';
import { exportBeforeAfter, exportCsv, exportImage, exportReport, saveFile } from '../core/exporter';

const close = () => setState({ dialog: null });

/* ------------------------------------------------------------ projects */
export function ProjectsDialog() {
  const cur = useStore((s) => s.project); const [list, setList] = useState<ProjectRec[]>([]); const fileRef = useRef<HTMLInputElement>(null);
  const refresh = () => { void listProjects().then(setList); };
  useEffect(refresh, []);
  const groups = new Map<string, ProjectRec[]>(); for (const p of list) { const k = p.client || 'بدون عميل'; groups.set(k, [...(groups.get(k) ?? []), p]); }
  const backup = () => { void saveFile(`${cur.name || 'project'}.asad.json`, new Blob([exportProjectJson()], { type: 'application/json' })); };
  const restore = async (f?: File) => { if (!f) return; try { await importProjectJson(await f.text()); toast('تم استيراد المشروع'); close(); } catch { toast('ملف المشروع غير صالح'); } };
  return (
    <Modal title="المشاريع" onClose={close}>
      <div className="card">
        <b>المشروع الحالي</b>
        <div className="grid">
          <div className="f wide"><span>الاسم</span><input value={cur.name} onChange={(e) => renameProject({ name: e.target.value })} /></div>
          <div className="f"><span>العميل</span><input value={cur.client} onChange={(e) => renameProject({ client: e.target.value })} /></div>
          <div className="f"><span>الموقع</span><input value={cur.site} onChange={(e) => renameProject({ site: e.target.value })} /></div>
        </div>
        <div className="chips">
          <button className="primary" onClick={() => { const n = prompt('اسم المشروع الجديد', 'مشروع جديد'); if (n !== null) void newProject(n).then(() => { toast('تم إنشاء مشروع جديد'); close(); }); }}>+ مشروع جديد</button>
          <button onClick={() => void saveCopy().then(refresh)}>حفظ نسخة جديدة</button>
          <button onClick={backup}>نسخة احتياطية (ملف)</button>
          <button onClick={() => fileRef.current?.click()}>استيراد ملف مشروع</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => restore(e.target.files?.[0])} />
        </div>
      </div>
      {[...groups].map(([client, ps]) => (
        <section className="sec" key={client}><h4>{client}</h4>
          {ps.map((p) => (
            <div key={p.id} className={'card row' + (p.id === cur.id ? ' cur' : '')}>
              <div className="grow"><b>{p.name}</b><small className="muted"> {p.site} — {new Date(p.updated).toLocaleString('ar-SA')}</small></div>
              {p.id !== cur.id && <button onClick={() => void openProject(p.id).then(close)}>فتح</button>}
              <button className="danger" onClick={() => { if (confirm(`حذف المشروع «${p.name}» نهائياً؟`)) void deleteProject(p.id).then(refresh); }}>حذف</button>
            </div>
          ))}
        </section>
      ))}
    </Modal>
  );
}

/* ----------------------------------------------------------- TV builder */
export function TvDialog() {
  const [p, setP] = useState<TvParams>(TV_DEFAULT); const up = (x: Partial<TvParams>) => setP((o) => ({ ...o, ...x }));
  const n = (k: keyof TvParams, o: { min?: number; max?: number; int?: boolean } = {}) => <Num label={LBL[k]} v={p[k] as number} set={(v) => up({ [k]: v })} {...o} />;
  return (
    <Modal title="مصمم مكتبة الشاشة" onClose={close}>
      <div className="grid">
        {n('totalW', { min: 100 })}{n('totalH', { min: 100 })}{n('depth', { min: 15, max: 120 })}{n('centerW', { min: 60 })}
        <Sel label="حجم الشاشة" v={String(p.inches)} set={(v) => up({ inches: +v })} opts={[32, 43, 50, 55, 65, 75, 85].map((i) => [String(i), `${i} بوصة`] as [string, string])} />
        {n('screenBottom')}{n('hang')}{n('tableH', { min: 10, max: 80 })}{n('tableD', { min: 15, max: 80 })}{n('drawers', { int: true, min: 1, max: 6 })}
        <Sel label="الخزائن الجانبية" v={p.side} set={(v) => up({ side: v })} opts={[['closed', 'مغلقة بأبواب'], ['open', 'أرفف مفتوحة']]} />
        <Switch label="LED مخفي" v={p.led} set={(v) => up({ led: v })} />{p.led && <Color label="لون LED" v={p.ledColor} set={(v) => up({ ledColor: v })} />}
      </div>
      <p className="muted">ستُضاف العناصر كمجموعة (خلفية، خزائن جانبية، طاولة معلقة، شاشة، LED) وكلها قابلة للتعديل لاحقاً. الخامات تُغيَّر من لوحة الخصائص.</p>
      <div className="row end"><button onClick={close}>إلغاء</button><button className="primary" onClick={() => { addTv(p); close(); toast('تمت إضافة مكتبة الشاشة'); }}>إضافة للتصميم</button></div>
    </Modal>
  );
}
const LBL: Record<keyof TvParams, string> = {
  totalW: 'العرض الكلي', totalH: 'الارتفاع الكلي', inches: 'الشاشة', centerW: 'عرض الخلفية الوسطى', depth: 'عمق الخزائن', tableH: 'ارتفاع الطاولة', tableD: 'عمق الطاولة',
  drawers: 'عدد أقسام الطاولة', hang: 'ارتفاع الطاولة عن الأرض', screenBottom: 'أسفل الشاشة عن الأرض', led: '', ledColor: '', body: '', door: '', back: '', side: '',
};

/* --------------------------------------------------------- photo set-up */
export function PhotoDialog() {
  const doc = useStore((s) => s.doc); const ph = doc.photo;
  const [src, setSrc] = useState(ph?.src ?? ''); const [ratio, setRatio] = useState(4 / 3);
  const [c, setC] = useState<number[][]>(ph?.corners ?? [[0.12, 0.15], [0.88, 0.15], [0.88, 0.85], [0.12, 0.85]]);
  const [fov, setFov] = useState(ph?.fov ?? 55); const box = useRef<HTMLDivElement>(null); const fileRef = useRef<HTMLInputElement>(null); const drag = useRef(-1);
  useEffect(() => { if (src) { const i = new Image(); i.onload = () => setRatio(i.naturalWidth / i.naturalHeight); i.src = src; } }, [src]);
  const onFile = async (f?: File) => { if (!f) return; try { const { url } = await loadScaled(f, 1800); setSrc(url); setC([[0.12, 0.15], [0.88, 0.15], [0.88, 0.85], [0.12, 0.85]]); } catch { toast('تعذر قراءة الصورة'); } };
  const mv = (e: React.PointerEvent) => {
    if (drag.current < 0 || !box.current) return; const r = box.current.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    setC((o) => o.map((p, i) => (i === drag.current ? [x, y] : p)));
  };
  const apply = () => {
    if (!src) return toast('ارفع صورة أولاً');
    setPhoto({ src, corners: c.map((p) => [p[0], p[1]]) as [number, number][], fov }); setState({ mode: 'photo', dialog: null }); toast('تم ربط الصورة بالتصميم');
  };
  const labels = ['أعلى يسار', 'أعلى يمين', 'أسفل يمين', 'أسفل يسار'];
  return (
    <Modal title="التصميم على صورة المكان" onClose={close}>
      <div className="row"><button className="primary" onClick={() => fileRef.current?.click()}>{src ? 'تغيير الصورة' : 'رفع / تصوير صورة الجدار'}</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        {ph && <button className="danger" onClick={() => { setPhoto(undefined); if (getState().mode === 'photo') setState({ mode: 'front' }); close(); }}>إزالة الصورة</button>}</div>
      {src && (
        <>
          <p className="muted">1) أدخل مقاسات الجدار الفعلية  2) اسحب النقاط الأربع الملونة إلى زوايا الجدار على الصورة (الترتيب: أعلى يسار، أعلى يمين، أسفل يمين، أسفل يسار).</p>
          <div className="grid"><Num label="عرض الجدار" v={doc.wall.w} set={(v) => setWall({ w: v })} min={50} max={3000} /><Num label="ارتفاع الجدار" v={doc.wall.h} set={(v) => setWall({ h: v })} min={100} max={1500} />
            <Num label="زاوية عدسة الكاميرا (درجة)" v={fov} set={setFov} raw min={30} max={100} /></div>
          <div className="pbox" ref={box} style={{ aspectRatio: String(ratio) }} onPointerMove={mv} onPointerUp={() => { drag.current = -1; }} onPointerCancel={() => { drag.current = -1; }}>
            <img src={src} draggable={false} />
            <svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points={c.map((p) => `${p[0] * 100},${p[1] * 100}`).join(' ')} /></svg>
            {c.map((p, i) => <i key={i} className={'h h' + i} style={{ left: `${p[0] * 100}%`, top: `${p[1] * 100}%` }} onPointerDown={(e) => { drag.current = i; (e.target as Element).setPointerCapture(e.pointerId); }}><b>{labels[i]}</b></i>)}
          </div>
          <div className="row end"><button onClick={close}>إلغاء</button><button className="primary" onClick={apply}>تطبيق والبدء بالتصميم</button></div>
        </>
      )}
    </Modal>
  );
}

/* ---------------------------------------------------------------- export */
export function ExportDialog() {
  const s = getState(); const [busy, setBusy] = useState(''); const hasPhoto = !!s.doc.photo?.corners;
  const run = async (label: string, f: () => Promise<void>) => { setBusy(label); try { await f(); } catch (e) { toast('تعذر التصدير: ' + (e as Error).message); } setBusy(''); };
  const { doc, materials, unit, project } = s; const nm = project.name || 'design';
  return (
    <Modal title="التصوير والتصدير" onClose={close}>
      {busy && <p className="banner">جاري التجهيز: {busy}…</p>}
      <div className="tiles big">
        {hasPhoto && <button disabled={!!busy} onClick={() => run('الصورة النهائية', () => exportImage(doc, materials, 'photo', nm, unit))}><span>🖼️</span>الصورة النهائية (على الصورة)</button>}
        {hasPhoto && <button disabled={!!busy} onClick={() => run('قبل وبعد', () => exportBeforeAfter(doc, materials, nm))}><span>↔️</span>قبل / بعد</button>}
        <button disabled={!!busy} onClick={() => run('مشهد 3D', () => exportImage(doc, materials, 'persp', nm, unit))}><span>🧊</span>مشهد ثلاثي الأبعاد</button>
        <button disabled={!!busy} onClick={() => run('زاوية يمين', () => exportImage(doc, materials, 'right', nm, unit))}><span>◪</span>زاوية يمين</button>
        <button disabled={!!busy} onClick={() => run('زاوية يسار', () => exportImage(doc, materials, 'left', nm, unit))}><span>◩</span>زاوية يسار</button>
        <button disabled={!!busy} onClick={() => run('واجهة أمامية', () => exportImage(doc, materials, 'front', nm, unit))}><span>▣</span>واجهة أمامية</button>
        <button disabled={!!busy} onClick={() => run('المخطط', () => exportImage(doc, materials, 'plan', nm, unit))}><span>📐</span>مخطط بالمقاسات</button>
        <button disabled={!!busy} onClick={() => run('القائمة', () => exportCsv(doc, materials, nm, unit))}><span>📋</span>قائمة العناصر والخامات</button>
        <button disabled={!!busy} onClick={() => run('التقرير', () => exportReport(doc, materials, project, unit))}><span>📄</span>تقرير كامل للعميل</button>
      </div>
      <p className="muted">على الجوال تظهر نافذة المشاركة/الحفظ. التقرير ملف HTML يمكن فتحه وطباعته PDF.</p>
    </Modal>
  );
}
