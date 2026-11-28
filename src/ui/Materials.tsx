import { useState } from 'react';
import { MAT_CATS } from '../core/library';
import { MatCat, MaterialDef } from '../core/types';
import { applyPick, applyToSelection, deleteMaterial, setState, toast, useStore } from '../core/store';
import { Swatch } from './fields';
import { openMatEditor } from './MatDialogs';

export default function Materials() {
  const mats = useStore((s) => s.materials); const pick = useStore((s) => s.pick);
  const [cat, setCat] = useState<MatCat | 'all'>('all'); const [q, setQ] = useState(''); const [focus, setFocus] = useState<MaterialDef | null>(null);
  const list = mats.filter((m) => (cat === 'all' || m.cat === cat) && (!q || (m.name + (m.brand ?? '') + (m.code ?? '')).includes(q)));
  const choose = (m: MaterialDef) => { setFocus(m); if (pick) applyPick(m.id); else applyToSelection(m.id); };
  return (
    <div className="pad">
      {pick && <div className="banner">اختر الخامة للتطبيق <button onClick={() => setState({ pick: null })}>إلغاء</button></div>}
      <div className="chips">
        <button className="primary" onClick={() => openMatEditor()}>📷 خامة من صورة</button>
        <button onClick={() => setState({ dialog: 'colorNew' })}>🎨 لون من كتالوج</button>
      </div>
      <input className="search" placeholder="بحث بالاسم أو الشركة أو الرقم" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="cats">
        <button className={cat === 'all' ? 'on' : ''} onClick={() => setCat('all')}>الكل</button>
        {MAT_CATS.map((c) => <button key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => setCat(c.id)}>{c.name}</button>)}
      </div>
      <div className="mats">
        {list.map((m) => (
          <button key={m.id} className={'mat' + (focus?.id === m.id ? ' on' : '')} onClick={() => choose(m)}>
            <Swatch m={m} size={52} /><small>{m.name}</small>{m.code && <small className="muted">{m.brand} {m.code}</small>}
          </button>
        ))}
      </div>
      {focus && (
        <div className="card">
          <div className="row"><Swatch m={focus} size={36} /><b className="grow">{focus.name}</b></div>
          <div className="chips">
            <button onClick={() => openMatEditor(focus)}>{focus.builtin ? 'نسخ وتعديل' : 'تعديل'}</button>
            {!focus.builtin && <button className="danger" onClick={() => { if (confirm('حذف الخامة؟')) { void deleteMaterial(focus.id); setFocus(null); toast('تم حذف الخامة'); } }}>حذف</button>}
          </div>
        </div>
      )}
    </div>
  );
}
