import { Unit } from './types';

export const UNIT_LABEL: Record<Unit, string> = { m: 'م', cm: 'سم', mm: 'مم' };
export const toUnit = (cm: number, u: Unit) => (u === 'm' ? cm / 100 : u === 'mm' ? cm * 10 : cm);
export const fromUnit = (v: number, u: Unit) => (u === 'm' ? v * 100 : u === 'mm' ? v / 10 : v);
export const unitStep = (u: Unit) => (u === 'm' ? 0.01 : u === 'cm' ? 0.5 : 5);
export const fmt = (cm: number, u: Unit) => {
  const v = toUnit(cm, u);
  const s = u === 'm' ? v.toFixed(2) : u === 'cm' ? String(Math.round(v * 10) / 10) : String(Math.round(v));
  return `${s} ${UNIT_LABEL[u]}`;
};
export const round1 = (n: number) => Math.round(n * 10) / 10;
