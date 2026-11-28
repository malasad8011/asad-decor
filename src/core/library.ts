import { MatCat, MaterialDef } from './types';

export const MAT_CATS: { id: MatCat; name: string }[] = [
  { id: 'wood', name: 'الأخشاب' }, { id: 'woodlike', name: 'بديل الخشب' }, { id: 'stonelike', name: 'بديل الحجر' },
  { id: 'marblelike', name: 'بديل الرخام' }, { id: 'travertine', name: 'الترافرتينو' }, { id: 'chipboard', name: 'الشيبورد' },
  { id: 'mdf', name: 'MDF' }, { id: 'paint', name: 'الدهانات' }, { id: 'wallpaper', name: 'ورق الجدران' },
  { id: 'glass', name: 'الزجاج' }, { id: 'mirror', name: 'المرايا' }, { id: 'metal', name: 'المعادن' },
  { id: 'fabric', name: 'الأقمشة والجلود' }, { id: 'floor', name: 'الأرضيات' },
];

type P = MaterialDef['proc'];
const m = (id: string, name: string, cat: MatCat, color: string, proc: P, o: Partial<MaterialDef> = {}): MaterialDef => ({
  id, name, cat, color, proc, rough: 0.6, metal: 0, opacity: 1, tile: proc === 'wood' ? 120 : 100, rot: 0, builtin: true, ...o,
});

export const BUILTIN_MATERIALS: MaterialDef[] = [
  m('wood-walnut', 'خشب جوز', 'wood', '#5b3a29', 'wood', { rough: 0.5 }),
  m('wood-oak', 'خشب بلوط', 'wood', '#b98c5a', 'wood'),
  m('wood-teak', 'خشب ساج', 'wood', '#8a5a2b', 'wood'),
  m('wood-beech', 'خشب زان فاتح', 'wood', '#d6b98c', 'wood'),
  m('wood-mahogany', 'خشب ماهوجني', 'wood', '#4a2316', 'wood', { rough: 0.45 }),
  m('wl-oakgrey', 'بديل بلوط رمادي', 'woodlike', '#9a8f84', 'wood'),
  m('wl-walnut', 'بديل جوز داكن', 'woodlike', '#3d2a20', 'wood', { rough: 0.5 }),
  m('wl-light', 'بديل خشب فاتح', 'woodlike', '#b8b1a8', 'wood'),
  m('wl-beige', 'بديل خشب بيج', 'woodlike', '#c8ad88', 'wood'),
  m('sl-grey', 'بديل حجر رمادي', 'stonelike', '#8d8d8a', 'stone', { rough: 0.8 }),
  m('sl-white', 'بديل حجر أبيض', 'stonelike', '#d9d6cf', 'stone', { rough: 0.8 }),
  m('sl-black', 'بديل حجر أسود', 'stonelike', '#2b2b2e', 'stone', { rough: 0.7 }),
  m('ml-carrara', 'بديل رخام كرارا', 'marblelike', '#eeeeec', 'marble', { rough: 0.15, tile: 120, mirror: true }),
  m('ml-black', 'بديل رخام أسود', 'marblelike', '#1c1c1f', 'marble', { rough: 0.15, tile: 120, mirror: true }),
  m('ml-beige', 'بديل رخام بيج', 'marblelike', '#e3d8c3', 'marble', { rough: 0.2, tile: 120, mirror: true }),
  m('tr-cream', 'ترافرتينو كريمي', 'travertine', '#d9c9a8', 'travertine', { rough: 0.7, mirror: true }),
  m('tr-grey', 'ترافرتينو رمادي', 'travertine', '#bdb5a6', 'travertine', { rough: 0.7, mirror: true }),
  m('cb-white', 'شيبورد أبيض', 'chipboard', '#f2f2f0', 'grain', { rough: 0.55, tile: 60 }),
  m('cb-grey', 'شيبورد رمادي', 'chipboard', '#8a8a8a', 'grain', { rough: 0.55, tile: 60 }),
  m('cb-black', 'شيبورد أسود', 'chipboard', '#252525', 'grain', { rough: 0.55, tile: 60 }),
  m('mdf-raw', 'MDF خام', 'mdf', '#c9a77c', 'grain', { rough: 0.8, tile: 60 }),
  m('mdf-white', 'MDF أبيض مطفي', 'mdf', '#f4f4f2', 'none', { rough: 0.7 }),
  m('mdf-grey', 'MDF رمادي مطفي', 'mdf', '#6f7378', 'none', { rough: 0.7 }),
  m('paint-white', 'دهان أبيض', 'paint', '#f3f1ec', 'none', { rough: 0.9 }),
  m('paint-beige', 'دهان بيج', 'paint', '#d9c7a9', 'none', { rough: 0.9 }),
  m('paint-warm', 'دهان كريمي دافئ', 'paint', '#e8dcc6', 'none', { rough: 0.9 }),
  m('paint-grey', 'دهان رمادي', 'paint', '#8d9096', 'none', { rough: 0.9 }),
  m('paint-black', 'أسود مطفي', 'paint', '#151515', 'none', { rough: 0.9 }),
  m('paint-olive', 'أخضر زيتي', 'paint', '#6f7a58', 'none', { rough: 0.9 }),
  m('wp-linen', 'ورق جدران كتان', 'wallpaper', '#cfc6b4', 'grain', { rough: 0.95, tile: 40 }),
  m('wp-grey', 'ورق جدران رمادي', 'wallpaper', '#9b9ca0', 'grain', { rough: 0.95, tile: 40 }),
  m('gl-clear', 'زجاج شفاف', 'glass', '#cfe8ff', 'none', { rough: 0.05, opacity: 0.2 }),
  m('gl-black', 'زجاج أسود', 'glass', '#050505', 'none', { rough: 0.05, opacity: 0.85 }),
  m('gl-white', 'زجاج أبيض', 'glass', '#ffffff', 'none', { rough: 0.1, opacity: 0.8 }),
  m('gl-bronze', 'زجاج برونزي', 'glass', '#8a6a3a', 'none', { rough: 0.05, opacity: 0.5 }),
  m('mi-clear', 'مرآة', 'mirror', '#ffffff', 'none', { rough: 0.02, metal: 1 }),
  m('mi-bronze', 'مرآة برونزية', 'mirror', '#c9a27a', 'none', { rough: 0.03, metal: 1 }),
  m('metal-alu', 'ألمنيوم مطفي', 'metal', '#b5b8bb', 'none', { rough: 0.35, metal: 1 }),
  m('metal-gold', 'ذهبي مصقول', 'metal', '#c9a45c', 'none', { rough: 0.25, metal: 1 }),
  m('metal-black', 'أسود معدني', 'metal', '#1b1b1d', 'none', { rough: 0.4, metal: 0.9 }),
  m('metal-copper', 'نحاسي', 'metal', '#b87333', 'none', { rough: 0.3, metal: 1 }),
  m('fb-grey', 'قماش رمادي', 'fabric', '#7d7f84', 'grain', { rough: 1, tile: 30 }),
  m('fb-leather', 'جلد بني', 'fabric', '#5a3a28', 'grain', { rough: 0.55, tile: 30 }),
  m('fl-parquet', 'باركيه بلوط', 'floor', '#b98c5a', 'wood', { rough: 0.5, tile: 120 }),
  m('fl-porcelain', 'بورسلان رمادي', 'floor', '#a7a9ad', 'stone', { rough: 0.3, tile: 80, mirror: true }),
  m('fl-marble', 'رخام أبيض', 'floor', '#ecebe8', 'marble', { rough: 0.15, tile: 100, mirror: true }),
  m('fl-beige', 'بلاط بيج', 'floor', '#d8c9ac', 'stone', { rough: 0.4, tile: 60, mirror: true }),
];

export const FALLBACK_MAT: MaterialDef = BUILTIN_MATERIALS[22];
