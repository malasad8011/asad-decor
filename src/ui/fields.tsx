import { ReactNode, useEffect, useRef, useState } from 'react';
import { fromUnit, toUnit, unitStep } from '../core/units';
import { startPick, useStore } from '../core/store';
import { swatchURL } from '../3d/textures';
import { MaterialDef } from '../core/types';

const AR = '٠١٢٣٤٥٦٧٨٩';
const norm = (s: string) => s.replace(/[٠-٩]/g, (d) => String(AR.indexOf(d))).replace(/[٫,]/g, '.');
const r2 = (n: number) => Math.round(n * 100) / 100;

export function Num({ label, v, set, min = 0, max = 6000, int = false, raw = false }: { label: string; v: number; set: (n: number) => void; min?: number; max?: number; int?: boolean; raw?: boolean }) {
  const unit = useStore((s) => s.unit);
  const shown = r2(raw || int ? v : toUnit(v, unit));
  const [txt, setTxt] = useState(String(shown)); const foc = useRef(false);
  useEffect(() => { if (!foc.current) setTxt(String(shown)); }, [shown]);
  const put = (n: number) => { if (!isFinite(n)) return; const val = raw || int ? n : fromUnit(n, unit); set(Math.min(max, Math.max(min, int ? Math.round(val) : val))); };
  const step = raw || int ? (int ? 1 : 0.1) : unitStep(unit);
  return (
    <div className="f">
      <span>{label}</span>
      <div className="num">
        <button type="button" onClick={() => put(shown - step)}>−</button>
        <input inputMode="decimal" value={txt} onFocus={() => { foc.current = true; }} onBlur={() => { foc.current = false; setTxt(String(shown)); }}
          onChange={(e) => { setTxt(e.target.value); const n = parseFloat(norm(e.target.value)); if (isFinite(n)) put(n); }} />
        <button type="button" onClick={() => put(shown + step)}>+</button>
      </div>
    </div>
  );
}

export function Sel<T extends string>({ label, v, set, opts }: { label: string; v: T; set: (v: T) => void; opts: [T, string][] }) {
  return <div className="f"><span>{label}</span><select value={v} onChange={(e) => set(e.target.value as T)}>{opts.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></div>;
}
export function Switch({ label, v, set }: { label: string; v: boolean; set: (v: boolean) => void }) {
  return <button type="button" className={'sw' + (v ? ' on' : '')} onClick={() => set(!v)}><i />{label}</button>;
}
export function Range({ label, v, set, min, max, step }: { label: string; v: number; set: (n: number) => void; min: number; max: number; step: number }) {
  return <div className="f"><span>{label} {r2(v)}</span><input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(+e.target.value)} /></div>;
}
export function Color({ label, v, set }: { label: string; v: string; set: (v: string) => void }) {
  return <div className="f"><span>{label}</span><input type="color" value={v} onChange={(e) => set(e.target.value)} /></div>;
}
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="sec"><h4>{title}</h4><div className="grid">{children}</div></section>;
}

export function Swatch({ m, size = 40 }: { m: MaterialDef; size?: number }) {
  const u = swatchURL(m);
  const style = u ? { backgroundImage: `url(${u})`, backgroundSize: 'cover' } : { background: m.color };
  return <span className={'swatch' + (m.cat === 'glass' || m.cat === 'mirror' ? ' glassy' : '')} style={{ width: size, height: size, ...style }} />;
}

export function MatSlot({ label, id, target, elId, field }: { label: string; id: string; target: 'el' | 'wall' | 'floor' | 'skirt' | 'opening'; elId?: string; field: string }) {
  const m = useStore((s) => s.materials.find((x) => x.id === id));
  const pick = useStore((s) => s.pick);
  const active = pick && pick.target === target && pick.id === elId && pick.field === field;
  return (
    <button type="button" className={'slot' + (active ? ' active' : '')} onClick={() => startPick({ target, id: elId, field })}>
      {m ? <Swatch m={m} size={30} /> : <span className="swatch" style={{ width: 30, height: 30 }} />}
      <span><small>{label}</small><b>{m?.name ?? 'اختر خامة'}</b></span>
    </button>
  );
}
