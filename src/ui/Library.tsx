import { addKind, deleteTemplate, insertTemplate, setState, useStore } from '../core/store';

const ITEMS: { name: string; icon: string; make: () => void }[] = [
  { name: 'خزانة ملابس', icon: '🚪', make: () => addKind('cabinet', { name: 'خزانة ملابس', w: 200, h: 250, d: 60, sections: 2, shelves: 4, drawers: 2, doors: 2 }) },
  { name: 'خزانة تخزين', icon: '🗄️', make: () => addKind('cabinet', { name: 'وحدة تخزين', w: 90, h: 120, d: 40, sections: 1, shelves: 2, doors: 1 }) },
  { name: 'خزانة سحاب', icon: '↔️', make: () => addKind('cabinet', { name: 'خزانة سحاب', w: 240, h: 250, d: 60, sections: 3, shelves: 3, doors: 3, doorStyle: 'sliding' }) },
  { name: 'خزانة زجاجية', icon: '🪟', make: () => addKind('cabinet', { name: 'خزانة زجاجية', w: 100, h: 200, d: 40, sections: 1, shelves: 4, doors: 1, glass: 'clear' }) },
  { name: 'طاولة شاشة معلقة', icon: '📺', make: () => addKind('cabinet', { name: 'طاولة شاشة معلقة', w: 200, h: 30, d: 38, y: 45, sections: 3, shelves: 0, drawers: 1, drawerH: 30, doors: 0, doorStyle: 'none', z: 3 }) },
  { name: 'طاولة جانبية', icon: '🧰', make: () => addKind('cabinet', { name: 'طاولة جانبية', w: 50, h: 55, d: 40, sections: 1, shelves: 0, drawers: 2, drawerH: 25, doors: 0, doorStyle: 'none' }) },
  { name: 'رف عائم', icon: '➖', make: () => addKind('shelf', { name: 'رف عائم', y: 140, w: 100, d: 25, t: 3 }) },
  { name: 'رف ديكوري', icon: '▭', make: () => addKind('shelf', { name: 'رف ديكوري', y: 120, w: 60, d: 18, t: 2, mat: 'metal-gold' }) },
  { name: 'شاشة', icon: '🖥️', make: () => addKind('screen', { y: 100, z: 3 }) },
  { name: 'LED أفقي', icon: '💡', make: () => addKind('led', { name: 'شريط LED أفقي', y: 150, z: 1, orient: 'h', len: 150 }) },
  { name: 'LED رأسي', icon: '🔆', make: () => addKind('led', { name: 'شريط LED رأسي', y: 60, z: 1, orient: 'v', len: 150 }) },
];
const PANELS: { name: string; icon: string; over: Record<string, unknown> }[] = [
  { name: 'ألواح بديل خشب', icon: '🟫', over: { name: 'ألواح بديل خشب', mat: 'wl-oakgrey', style: 'solid' } },
  { name: 'بديل حجر', icon: '🪨', over: { name: 'تكسية حجر', mat: 'sl-grey', style: 'solid' } },
  { name: 'بديل رخام', icon: '⬜', over: { name: 'تكسية رخام', mat: 'ml-carrara', style: 'solid' } },
  { name: 'ترافرتينو', icon: '🟨', over: { name: 'ترافرتينو', mat: 'tr-cream', style: 'solid' } },
  { name: 'شيبورد', icon: '▦', over: { name: 'ألواح شيبورد', mat: 'cb-grey', style: 'solid', t: 1.8 } },
  { name: 'MDF', icon: '▩', over: { name: 'ألواح MDF', mat: 'mdf-white', style: 'solid', t: 1.8 } },
  { name: 'شرائح خشبية طولية', icon: '𝍪', over: { name: 'شرائح خشبية', mat: 'wood-walnut', style: 'slats', slatW: 4, gap: 2 } },
  { name: 'ديكور كرف', icon: '▥', over: { name: 'كرف', mat: 'mdf-white', style: 'grooves', slatW: 5, gap: 0.8, t: 2 } },
  { name: 'إطارات جدارية', icon: '🔲', over: { name: 'إطارات', mat: 'mdf-white', style: 'frames', slatW: 6, gap: 2 } },
  { name: 'فاصل جداري', icon: '┃', over: { name: 'فاصل جداري', mat: 'wood-oak', style: 'slats', slatW: 3, gap: 5, w: 120, h: 260, z: 20 } },
  { name: 'مرآة', icon: '🪞', over: { name: 'مرآة', mat: 'mi-clear', style: 'solid', w: 100, h: 180, t: 1 } },
  { name: 'ورق جدران', icon: '🧻', over: { name: 'ورق جدران', mat: 'wp-linen', style: 'solid', t: 0.4 } },
  { name: 'ألواح هندسية', icon: '◆', over: { name: 'ألواح هندسية', mat: 'wood-walnut', style: 'frames', slatW: 4, gap: 1.5 } },
];

export default function Library() {
  const templates = useStore((s) => s.templates);
  return (
    <div className="pad">
      <section className="sec">
        <h4>مكتبات الشاشة</h4>
        <div className="chips"><button className="primary" onClick={() => setState({ dialog: 'tv' })}>📺 مصمم مكتبة الشاشة</button></div>
      </section>
      <section className="sec"><h4>خزائن وطاولات وأرفف وإضاءة</h4>
        <div className="tiles">{ITEMS.map((i) => <button key={i.name} onClick={i.make}><span>{i.icon}</span>{i.name}</button>)}</div></section>
      <section className="sec"><h4>التكسيات والألواح الجدارية</h4>
        <div className="tiles">{PANELS.map((i) => <button key={i.name} onClick={() => addKind('panel', i.over)}><span>{i.icon}</span>{i.name}</button>)}</div></section>
      <section className="sec"><h4>قوالبي وأدوات الذكاء الاصطناعي</h4>
        {!templates.length && <p className="muted">احفظ أي عنصر محدد كقالب، أو اطلب من المساعد إنشاء أداة جديدة ثم اعتمدها لتظهر هنا.</p>}
        <div className="tiles">{templates.map((t) => (
          <div key={t.id} className="tile2"><button onClick={() => insertTemplate(t)}><span>⭐</span>{t.name}</button><i onClick={() => { if (confirm('حذف القالب؟')) void deleteTemplate(t.id); }}>✕</i></div>
        ))}</div></section>
    </div>
  );
}
