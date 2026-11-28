import { useEffect, useState } from 'react';
import {
  align, copySel, deleteSel, distribute, duplicateSel, groupSel, initApp, paste, redo, setState, showAll, toggleHide, toggleLock, undo, ungroupSel, useStore,
} from './core/store';
import { Unit } from './core/types';
import Viewport from './ui/Viewport';
import Props from './ui/Props';
import Library from './ui/Library';
import Materials from './ui/Materials';
import Assistant from './ui/Assistant';
import { ExportDialog, PhotoDialog, ProjectsDialog, TvDialog } from './ui/Dialogs';
import { ColorDialog, MatEditorDialog } from './ui/MatDialogs';

const TABS: [string, string][] = [['props', 'الخصائص'], ['lib', 'العناصر'], ['mats', 'الخامات'], ['ai', 'المساعد']];

export default function App() {
  const s = useStore((x) => x);
  const [menu, setMenu] = useState<'' | 'align' | 'more'>('');
  useEffect(() => { void initApp(); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement; if (/INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
      const c = e.ctrlKey || e.metaKey;
      if (c && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if (c && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
      else if (c && e.key.toLowerCase() === 'c') copySel(); else if (c && e.key.toLowerCase() === 'v') paste();
      else if (c && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSel(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') deleteSel();
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  const hasSel = s.sel.length > 0; const hiddenCount = s.doc.elements.filter((e) => e.hidden).length;
  const T = (txt: string, onClick: () => void, dis = false, on = false) => <button className={'tb' + (on ? ' on' : '')} disabled={dis} onClick={() => { onClick(); setMenu(''); }}>{txt}</button>;

  if (!s.ready) return <div className="splash">ASAD DECOR STUDIO AI…</div>;
  return (
    <div className="app">
      <header>
        <button className="logo" onClick={() => setState({ dialog: 'projects' })} title="المشاريع">☰</button>
        <button className="pname" onClick={() => setState({ dialog: 'projects' })}>{s.project.name}<small>{s.project.client}</small></button>
        <span className={'save ' + s.saving}>{s.saving === 'dirty' ? '● جارٍ الحفظ' : '✓ محفوظ'}</span>
        <div className="seg">
          {([['front', 'واجهة'], ['3d', '3D'], ['photo', 'الصورة']] as const).map(([m, n]) => <button key={m} className={s.mode === m ? 'on' : ''} onClick={() => setState({ mode: m })}>{n}</button>)}
        </div>
        <select className="unit" value={s.unit} onChange={(e) => setState({ unit: e.target.value as Unit })}><option value="cm">سم</option><option value="m">م</option><option value="mm">مم</option></select>
        <button onClick={undo} disabled={!s.past.length} title="تراجع">↶</button><button onClick={redo} disabled={!s.future.length} title="إعادة">↷</button>
        <button className="primary" onClick={() => setState({ dialog: 'export' })}>تصدير</button>
      </header>
      <div className="body">
        <aside className="tools">
          {T('➕', () => setState({ tab: 'lib', panelOpen: true }))}
          {T('⧉', duplicateSel, !hasSel)}{T('⎘', copySel, !hasSel)}{T('⎗', paste, !s.clipboard.length)}
          {T('🗑', deleteSel, !hasSel)}{T(s.multi ? '☑' : '☐', () => setState({ multi: !s.multi }), false, s.multi)}
          {T('🔒', toggleLock, !hasSel)}{T('👁', () => toggleHide(), !hasSel)}{hiddenCount > 0 && T('👁‍🗨', showAll)}
          {T('▣', groupSel, s.sel.length < 2)}{T('▢', ungroupSel, !hasSel)}
          <button className={'tb' + (menu === 'align' ? ' on' : '')} disabled={!hasSel} onClick={() => setMenu(menu === 'align' ? '' : 'align')}>⇆</button>
          {T('⌖', () => window.dispatchEvent(new Event('asad-fit')))}
          {T('📏', () => setState({ guides: !s.guides }), false, s.guides)}
          {T('⚙', () => setState({ snap: s.snap === 1 ? 0 : s.snap === 0 ? 5 : 1 }))}<small className="snap">{s.snap ? `خطوة ${s.snap}` : 'حر'}</small>
          {menu === 'align' && (
            <div className="pop">
              <button onClick={() => align('left')}>⇤ يسار</button><button onClick={() => align('centerH')}>↔ وسط</button><button onClick={() => align('right')}>⇥ يمين</button>
              <button onClick={() => align('top')}>⤒ أعلى</button><button onClick={() => align('centerV')}>↕ وسط</button><button onClick={() => align('bottom')}>⤓ أسفل</button>
              <button onClick={() => distribute('h')}>توزيع أفقي</button><button onClick={() => distribute('v')}>توزيع رأسي</button>
            </div>
          )}
        </aside>
        <main><Viewport />{s.toast && <div className="toast">{s.toast}</div>}
          <button className="ai-fab" onClick={() => setState({ tab: 'ai', panelOpen: true })}>✨ المساعد</button>
          {!s.panelOpen && <button className="open-panel" onClick={() => setState({ panelOpen: true })}>◀</button>}
        </main>
        {s.panelOpen && (
          <aside className="panel">
            <div className="tabs">{TABS.map(([k, n]) => <button key={k} className={s.tab === k ? 'on' : ''} onClick={() => setState({ tab: k as typeof s.tab })}>{n}</button>)}<button onClick={() => setState({ panelOpen: false })}>▶</button></div>
            <div className="scroll">{s.tab === 'props' ? <Props /> : s.tab === 'lib' ? <Library /> : s.tab === 'mats' ? <Materials /> : <Assistant />}</div>
          </aside>
        )}
      </div>
      {s.dialog === 'projects' && <ProjectsDialog />}{s.dialog === 'export' && <ExportDialog />}{s.dialog === 'tv' && <TvDialog />}
      {s.dialog === 'photoSetup' && <PhotoDialog />}{s.dialog === 'matNew' && <MatEditorDialog />}{s.dialog === 'colorNew' && <ColorDialog />}
    </div>
  );
}
