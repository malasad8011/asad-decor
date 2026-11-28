import {
  Cabinet, Element, Led, Opening, Panel, Screen, Shelf,
} from '../core/types';
import {
  addOpening, deleteOpening, getState, saveSelectionAsTemplate, setAmb, setFloor, setState, setWall, updateEl, updateOpening, useStore,
} from '../core/store';
import { Color, MatSlot, Num, Range, Section, Sel, Switch } from './fields';
import { screenDims } from '../core/factory';

const U = (id: string, patch: Record<string, unknown>) => updateEl(id, patch);

function CabinetProps({ c }: { c: Cabinet }) {
  const n = (k: keyof Cabinet) => (v: number) => U(c.id, { [k]: v });
  return (
    <>
      <Section title="الأبعاد">
        <Num label="العرض" v={c.w} set={n('w')} min={10} /><Num label="الارتفاع" v={c.h} set={n('h')} min={10} /><Num label="العمق" v={c.d} set={n('d')} min={8} />
        <Num label="سماكة الألواح" v={c.t} set={n('t')} min={0.8} max={6} />
      </Section>
      <Section title="التقسيم">
        <Num label="الأقسام" v={c.sections} set={n('sections')} int min={1} max={12} /><Num label="الأرفف بكل قسم" v={c.shelves} set={n('shelves')} int max={12} />
        <Num label="الأدراج" v={c.drawers} set={n('drawers')} int max={8} /><Num label="ارتفاع الدرج" v={c.drawerH} set={n('drawerH')} min={8} max={60} />
      </Section>
      <Section title="الأبواب">
        <Sel label="النوع" v={c.doorStyle} set={(v) => U(c.id, { doorStyle: v, doors: v === 'none' ? 0 : Math.max(c.doors, v === 'sliding' ? 2 : 1) })} opts={[['none', 'بدون'], ['hinged', 'مفصلي'], ['sliding', 'سحاب']]} />
        <Num label="عدد الدرف" v={c.doors} set={n('doors')} int max={4} />
        <Sel label="زجاج" v={c.glass} set={(v) => U(c.id, { glass: v })} opts={[['none', 'بدون'], ['clear', 'شفاف'], ['black', 'أسود'], ['white', 'أبيض'], ['color', 'ملون']]} />
        {c.glass === 'color' && <Color label="لون الزجاج" v={c.glassColor} set={(v) => U(c.id, { glassColor: v })} />}
        <Sel label="المقبض" v={c.handle} set={(v) => U(c.id, { handle: v })} opts={[['bar', 'عصا'], ['knob', 'كرة'], ['none', 'بدون']]} />
        <Range label="فتح الأبواب" v={c.open} set={n('open')} min={0} max={1} step={0.05} />
        <Range label="فتح الأدراج" v={c.openDrawers} set={n('openDrawers')} min={0} max={1} step={0.05} />
      </Section>
      <Section title="الخامات">
        <MatSlot label="الهيكل" id={c.body} target="el" elId={c.id} field="body" /><MatSlot label="الأبواب والواجهات" id={c.door} target="el" elId={c.id} field="door" />
        <MatSlot label="المقبض" id={c.handleMat} target="el" elId={c.id} field="handleMat" />
      </Section>
      <Section title="إنارة LED داخلية">
        <Switch label="تشغيل" v={c.led.on} set={(v) => U(c.id, { led: { ...c.led, on: v } })} />
        <Color label="اللون" v={c.led.color} set={(v) => U(c.id, { led: { ...c.led, color: v } })} />
        <Range label="الشدة" v={c.led.intensity} set={(v) => U(c.id, { led: { ...c.led, intensity: v } })} min={0} max={3} step={0.1} />
      </Section>
    </>
  );
}
function PanelProps({ p }: { p: Panel }) {
  const n = (k: keyof Panel) => (v: number) => U(p.id, { [k]: v });
  return (
    <>
      <Section title="الأبعاد"><Num label="العرض" v={p.w} set={n('w')} min={5} /><Num label="الارتفاع" v={p.h} set={n('h')} min={5} /><Num label="السماكة" v={p.t} set={n('t')} min={0.3} max={30} /></Section>
      <Section title="النمط">
        <Sel label="التصميم" v={p.style} set={(v) => U(p.id, { style: v })} opts={[['solid', 'لوح مصمت'], ['slats', 'شرائح طولية'], ['grooves', 'مجارٍ (كرف)'], ['frames', 'إطارات']]} />
        {p.style !== 'solid' && <><Num label={p.style === 'slats' ? 'عرض الشريحة' : p.style === 'frames' ? 'حجم الإطار' : 'الخطوة'} v={p.slatW} set={n('slatW')} min={1} max={60} /><Num label={p.style === 'slats' ? 'الفاصل' : 'عرض الخط'} v={p.gap} set={n('gap')} min={0.3} max={20} /></>}
      </Section>
      <Section title="الخامة"><MatSlot label="الخامة" id={p.mat} target="el" elId={p.id} field="mat" /></Section>
    </>
  );
}
function ShelfProps({ s }: { s: Shelf }) {
  const n = (k: keyof Shelf) => (v: number) => U(s.id, { [k]: v });
  return <><Section title="الأبعاد"><Num label="العرض" v={s.w} set={n('w')} min={5} /><Num label="العمق" v={s.d} set={n('d')} min={5} /><Num label="السماكة" v={s.t} set={n('t')} min={0.5} max={15} /></Section><Section title="الخامة"><MatSlot label="الخامة" id={s.mat} target="el" elId={s.id} field="mat" /></Section></>;
}
function LedProps({ l }: { l: Led }) {
  return (
    <Section title="إعدادات LED">
      <Num label="الطول" v={l.len} set={(v) => U(l.id, { len: v })} min={5} />
      <Sel label="الاتجاه" v={l.orient} set={(v) => U(l.id, { orient: v })} opts={[['h', 'أفقي'], ['v', 'رأسي']]} />
      <Sel label="جهة الإضاءة" v={l.dir} set={(v) => U(l.id, { dir: v })} opts={[['front', 'للأمام'], ['down', 'للأسفل'], ['up', 'للأعلى'], ['wall', 'للجدار']]} />
      <Color label="اللون" v={l.color} set={(v) => U(l.id, { color: v })} />
      <Range label="الشدة" v={l.intensity} set={(v) => U(l.id, { intensity: v })} min={0} max={3} step={0.1} />
    </Section>
  );
}
function ScreenProps({ s }: { s: Screen }) {
  const d = screenDims(s.inches);
  return (
    <Section title="الشاشة">
      <Sel label="الحجم" v={String(s.inches)} set={(v) => U(s.id, { inches: +v })} opts={[32, 43, 50, 55, 65, 75, 85, 98].map((i) => [String(i), `${i} بوصة`] as [string, string])} />
      <div className="f"><span>الأبعاد الفعلية</span><b>{Math.round(d.w)} × {Math.round(d.h)} سم</b></div>
    </Section>
  );
}

function Common({ e }: { e: Element }) {
  return (
    <Section title="الموضع">
      <div className="f wide"><span>الاسم</span><input value={e.name} onChange={(ev) => U(e.id, { name: ev.target.value })} /></div>
      <Num label="من اليسار (س)" v={e.x} set={(v) => U(e.id, { x: v })} min={-500} /><Num label="من الأرض (ص)" v={e.y} set={(v) => U(e.id, { y: v })} min={-100} />
      <Num label="البروز عن الجدار" v={e.z} set={(v) => U(e.id, { z: v })} min={-50} max={300} />
    </Section>
  );
}

function OpeningRow({ o }: { o: Opening }) {
  const n = (k: keyof Opening) => (v: number) => updateOpening(o.id, { [k]: v });
  return (
    <div className="card">
      <div className="row"><input className="grow" value={o.name} onChange={(e) => updateOpening(o.id, { name: e.target.value })} /><button className="danger" onClick={() => deleteOpening(o.id)}>حذف</button></div>
      <div className="grid"><Num label="من اليسار" v={o.x} set={n('x')} min={0} /><Num label="الارتفاع عن الأرض" v={o.y} set={n('y')} min={0} /><Num label="العرض" v={o.w} set={n('w')} min={10} /><Num label="الارتفاع" v={o.h} set={n('h')} min={10} /></div>
      {o.kind !== 'hole' && <MatSlot label="الخامة" id={o.mat} target="opening" elId={o.id} field="mat" />}
    </div>
  );
}

function WallProps() {
  const doc = useStore((s) => s.doc);
  const { wall, floor } = doc;
  return (
    <>
      <Section title="الجدار">
        <Num label="العرض" v={wall.w} set={(v) => setWall({ w: v })} min={50} max={3000} /><Num label="الارتفاع" v={wall.h} set={(v) => setWall({ h: v })} min={100} max={1500} />
        <Num label="السماكة" v={wall.t} set={(v) => setWall({ t: v })} min={5} max={100} />
        <MatSlot label="خامة الجدار" id={wall.mat} target="wall" field="mat" />
      </Section>
      <Section title="الأرضية والوزرة">
        <MatSlot label="الأرضية" id={floor.mat} target="floor" field="mat" />
        <Num label="اتجاه النقشة (درجة)" v={floor.rot} set={(v) => setFloor({ rot: v })} raw min={0} max={360} />
        <Num label="ارتفاع الوزرة" v={floor.skirtH} set={(v) => setFloor({ skirtH: v })} max={60} /><Num label="سماكة الوزرة" v={floor.skirtT} set={(v) => setFloor({ skirtT: v })} min={0.3} max={10} />
        <MatSlot label="خامة الوزرة" id={floor.skirtMat} target="skirt" field="mat" />
      </Section>
      <Section title="الإضاءة العامة"><Range label="شدة الإضاءة" v={doc.amb} set={setAmb} min={0.2} max={2} step={0.05} /></Section>
      <section className="sec">
        <h4>الأبواب والنوافذ والمكيفات</h4>
        <div className="chips">
          <button onClick={() => addOpening('door')}>+ باب</button><button onClick={() => addOpening('window')}>+ نافذة</button>
          <button onClick={() => addOpening('ac')}>+ مكيف</button><button onClick={() => addOpening('hole')}>+ فتحة</button>
        </div>
        {doc.openings.map((o) => <OpeningRow key={o.id} o={o} />)}
      </section>
      <section className="sec"><h4>الصورة الحقيقية</h4><div className="chips"><button onClick={() => setState({ dialog: 'photoSetup' })}>{doc.photo ? 'تعديل الصورة والزوايا' : 'رفع صورة المكان'}</button></div></section>
    </>
  );
}

export default function Props() {
  const els = useStore((s) => s.doc.elements); const ids = useStore((s) => s.sel);
  const sel = els.filter((e) => ids.includes(e.id));
  if (!sel.length) return <div className="pad"><WallProps /></div>;
  if (sel.length > 1) {
    return (
      <div className="pad">
        <section className="sec"><h4>تحديد متعدد ({sel.length})</h4><p className="muted">اسحب لتحريك المجموعة. استخدم أدوات المحاذاة والتجميع من الشريط الجانبي.</p>
          <div className="chips"><button onClick={() => { const n = prompt('اسم القالب'); if (n) saveSelectionAsTemplate(n); }}>حفظ كقالب في المكتبة</button></div></section>
      </div>
    );
  }
  const e = sel[0];
  return (
    <div className="pad">
      {e.locked && <p className="muted">🔒 العنصر مقفل — ألغِ القفل للتعديل بالسحب.</p>}
      <Common e={e} />
      {e.kind === 'cabinet' && <CabinetProps c={e} />}{e.kind === 'panel' && <PanelProps p={e} />}{e.kind === 'shelf' && <ShelfProps s={e} />}
      {e.kind === 'led' && <LedProps l={e} />}{e.kind === 'screen' && <ScreenProps s={e} />}
      {e.kind === 'custom' && <p className="muted">عنصر مخصص ({e.parts.length} قطعة) — يمكن نقله ونسخه وحفظه كقالب.</p>}
      <div className="chips"><button onClick={() => { const n = prompt('اسم القالب', e.name); if (n) saveSelectionAsTemplate(n); }}>حفظ كقالب</button><button onClick={() => getState().sel.length && setState({ tab: 'mats' })}>اختيار خامة</button></div>
    </div>
  );
}
