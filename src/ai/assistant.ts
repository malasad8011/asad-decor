import { AiAction, getState } from '../core/store';
import { bounds } from '../core/factory';

export const KEY_STORE = 'asad-ai-key';
export const getKey = () => { try { return localStorage.getItem(KEY_STORE) ?? ''; } catch { return ''; } };
export const setKey = (k: string) => { try { localStorage.setItem(KEY_STORE, k.trim()); } catch { /* ignore */ } };
export interface AiResult { say: string; actions: AiAction[]; offline?: boolean; template?: boolean }

const AR = '٠١٢٣٤٥٦٧٨٩';
const latin = (s: string) => s.replace(/[٠-٩]/g, (d) => String(AR.indexOf(d))).replace(/[٫،]/g, '.');

/* ---------------------------------------------------------------- offline */
function cm(text: string, re: RegExp): number | undefined {
  const m = text.match(re); if (!m) return undefined; const v = parseFloat(m[1]); if (!isFinite(v)) return undefined;
  const u = m[2] ?? '';
  if (/^(م|متر|أمتار|امتار)$/.test(u)) return v * 100; if (/^(مم|ملم)$/.test(u)) return v / 10; if (/^سم/.test(u)) return v;
  return v <= 12 ? v * 100 : v; // bare numbers: small => metres
}
const COLORS: [RegExp, string][] = [[/أسود|اسود/, 'cb-black'], [/أبيض|ابيض/, 'mdf-white'], [/رمادي/, 'mdf-grey'], [/جوز/, 'wood-walnut'], [/بلوط/, 'wood-oak'], [/ذهبي/, 'metal-gold'], [/ترافرتينو|ترافرتين/, 'tr-cream'], [/رخام/, 'ml-carrara'], [/بيج|كريمي/, 'paint-warm'], [/ساج/, 'wood-teak']];
const LEDC: [RegExp, string][] = [[/أزرق|ازرق/, '#4aa8ff'], [/أحمر|احمر/, '#ff4a4a'], [/أخضر|اخضر/, '#4aff8a'], [/بارد|أبيض|ابيض/, '#eaf4ff'], [/دافئ|اصفر|أصفر/, '#ffd9a0']];

function offline(raw: string): AiResult {
  const t = latin(raw); const acts: AiAction[] = []; const num = '([0-9]+(?:\\.[0-9]+)?)'; const unit = '\\s*(م|متر|أمتار|امتار|سم|سنتيمتر|مم|ملم)?';
  const sel = getState().sel;
  if (/مكتب[ةه]\s*(شاش|تلفز)|وحدة\s*(شاش|تلفز)/.test(t)) {
    const p: Record<string, number | boolean> = {};
    const w = cm(t, new RegExp('(?:بعرض|عرض)\\s*' + num + unit)); const h = cm(t, new RegExp('(?:وارتفاع|بارتفاع|ارتفاع)\\s*' + num + unit));
    const bg = cm(t, new RegExp('خلفية[^.]*?(?:بعرض|عرض)\\s*' + num + unit)); const inch = t.match(/(\d+)\s*بوصة/);
    if (w) p.totalW = w; if (h) p.totalH = h; if (bg) p.centerW = bg; if (inch) p.inches = +inch[1]; p.led = /led|إنارة|اضاءة|إضاءة/i.test(t);
    acts.push({ op: 'tv', params: p });
    return { say: 'تمت إضافة مكتبة الشاشة بالمقاسات المطلوبة. يمكنك تعديل كل عنصر منها.', actions: acts, offline: true };
  }
  if (/led|ليد|شريط\s*إنارة/i.test(t) && /أضف|اضف|ضيف|ركب/.test(t)) {
    const color = LEDC.find(([r]) => r.test(t))?.[1] ?? '#ffd9a0'; const vert = /رأسي|راسي|عمودي/.test(t);
    const len = cm(t, new RegExp('(?:بطول|طول)\\s*' + num + unit)) ?? 120;
    const b = sel.length ? getState().doc.elements.find((e) => e.id === sel[0]) : undefined;
    const x = b ? b.x : undefined; const y = b ? b.y - 3 : 150;
    acts.push({ op: 'add', el: { kind: 'led', name: 'شريط LED', orient: vert ? 'v' : 'h', len: b && !vert ? bounds(b).w : len, color, y: Math.max(0, y), z: 2, dir: /أسفل|اسفل|تحت/.test(t) ? 'down' : 'front', ...(x !== undefined ? { x } : {}) } });
    return { say: 'تمت إضافة شريط LED.', actions: acts, offline: true };
  }
  if (/خزان[ةه]|دولاب/.test(t) && /أضف|اضف|ضيف|انشئ|أنشئ|اعمل/.test(t)) {
    const w = cm(t, new RegExp('(?:بعرض|عرض)\\s*' + num + unit)) ?? 100; const h = cm(t, new RegExp('(?:وارتفاع|بارتفاع|ارتفاع)\\s*' + num + unit)) ?? 220; const d = cm(t, new RegExp('(?:وعمق|بعمق|عمق)\\s*' + num + unit)) ?? 55;
    const col = COLORS.find(([r]) => r.test(t))?.[1];
    acts.push({ op: 'add', el: { kind: 'cabinet', name: 'خزانة', w, h, d, sections: Math.max(1, Math.round(w / 60)), shelves: 3, doors: 1, ...(col ? { body: col, door: col } : {}) } });
    return { say: 'تمت إضافة الخزانة.', actions: acts, offline: true };
  }
  if (/باب|نافذ|شباك|مكيف/.test(t) && /أضف|اضف|ضيف/.test(t)) {
    const kind = /مكيف/.test(t) ? 'ac' : /باب/.test(t) ? 'door' : 'window';
    acts.push({ op: 'opening', el: { kind, w: cm(t, new RegExp('(?:بعرض|عرض)\\s*' + num + unit)), h: cm(t, new RegExp('(?:وارتفاع|بارتفاع|ارتفاع)\\s*' + num + unit)) } });
    return { say: 'تمت الإضافة. عدّل موضعها من خصائص الجدار.', actions: acts, offline: true };
  }
  if (/احذف|امسح|ازل/.test(t) && sel.length) return { say: 'تم حذف العناصر المحددة.', actions: [{ op: 'delete', ids: sel }], offline: true };
  if (/لون|اجعل|غير/.test(t) && sel.length) {
    const col = COLORS.find(([r]) => r.test(t))?.[1];
    if (col) return { say: 'تم تغيير الخامة/اللون للعنصر المحدد.', actions: [{ op: 'update', ids: sel, set: { body: col, door: col, mat: col } }], offline: true };
  }
  const wl = cm(t, new RegExp('عرض\\s*الجدار\\s*' + num + unit)), wh = cm(t, new RegExp('ارتفاع\\s*الجدار\\s*' + num + unit));
  if (wl || wh) return { say: 'تم تعديل أبعاد الجدار.', actions: [{ op: 'wall', set: { ...(wl ? { w: wl } : {}), ...(wh ? { h: wh } : {}) } }], offline: true };
  return { say: 'بدون اتصال أو مفتاح API أفهم أوامر مثل: «مكتبة شاشة بعرض 4 أمتار وارتفاع 2.70»، «أضف خزانة بعرض 120 سم»، «أضف شريط LED أفقي»، «اجعل لونها أسود»، «احذف». للطلبات المعقدة أدخل مفتاح Gemini من الإعدادات.', actions: [], offline: true };
}

/* ----------------------------------------------------------------- Gemini */
const SYSTEM = `You are the design engine of "ASAD DECOR STUDIO AI", an Arabic interior-decor CAD app. Convert the user's request (text, photo or sketch) into JSON actions that edit the design. Reply ONLY with JSON: {"say":"short Arabic reply","actions":[...]}.
Units: centimetres. Wall front view: x = distance from wall's left edge, y = height above floor, z = protrusion from wall.
Actions:
- {"op":"add","el":{ELEMENT}}  (x omitted => centred)
- {"op":"update","ids":["id",...],"set":{fields}}  (ids omitted => current selection)
- {"op":"delete","ids":[...]}
- {"op":"wall","set":{"w":..,"h":..,"t":..}}
- {"op":"opening","el":{"kind":"door|window|ac|hole","x":..,"y":..,"w":..,"h":..}}
- {"op":"tv","params":{"totalW","totalH","inches","centerW","depth","tableH","tableD","drawers","hang","screenBottom","led":bool,"ledColor","side":"closed|open"}}  (full TV library)
- {"op":"template","label":"name","parts":[{"shape":"box|cyl","x","y","z","w","h","d","mat":"materialId"}]}  (NEW custom tool built from boxes/cylinders; coordinates relative to its own origin; max 120 parts)
ELEMENT kinds:
cabinet{name,x,y,z,w,h,d,t,sections,shelves,drawers,drawerH,doors,doorStyle:"hinged|sliding|none",glass:"none|clear|black|white|color",glassColor,handle:"bar|knob|none",body,door,handleMat,led:{on,color,intensity},open:0-1,openDrawers:0-1}
panel{name,x,y,z,w,h,t,style:"solid|slats|grooves|frames",slatW,gap,mat}
shelf{name,x,y,z,w,d,t,mat}  led{name,x,y,z,len,orient:"h|v",color,intensity,dir:"wall|front|down|up"}  screen{x,y,z,inches}
Materials fields (body,door,handleMat,mat) must use ids from the list. Never invent a new room or change the photo; edit only what is requested. Use real dimensions.`;

export async function runAssistant(text: string, image?: string): Promise<AiResult> {
  const key = getKey();
  if (!key || !navigator.onLine) { if (image) return { say: 'تحليل الصور يحتاج اتصالاً ومفتاح Gemini (من الإعدادات).', actions: [], offline: true }; return offline(text); }
  const s = getState(); const d = s.doc;
  const ctx = `Wall ${d.wall.w}x${d.wall.h}x${d.wall.t}cm. Selected: [${s.sel.join(',')}].\nElements:\n` +
    d.elements.slice(0, 60).map((e) => { const b = bounds(e); return `${e.id}|${e.kind}|${e.name}|x${Math.round(e.x)} y${Math.round(e.y)} w${Math.round(b.w)} h${Math.round(b.h)}`; }).join('\n') +
    `\nMaterial ids:\n` + s.materials.slice(0, 120).map((m) => `${m.id}=${m.name}`).join('; ');
  const parts: Record<string, unknown>[] = [{ text: `${ctx}\n\nRequest: ${text}` }];
  if (image) parts.push({ inline_data: { mime_type: 'image/jpeg', data: image.split(',')[1] } });
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.3 } }),
    });
    if (!r.ok) throw new Error(r.status === 400 || r.status === 403 ? 'مفتاح API غير صالح' : `خطأ ${r.status}`);
    const j = await r.json(); const raw = j?.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
    const o = JSON.parse(raw.replace(/^```json|```$/g, '')) as { say?: string; actions?: AiAction[] };
    const actions = (Array.isArray(o.actions) ? o.actions : []).filter((a) => a && typeof a.op === 'string').slice(0, 40);
    return { say: o.say || 'تم.', actions, template: actions.some((a) => a.op === 'template') };
  } catch (e) {
    const off = offline(text); return { ...off, say: `تعذر الاتصال بالمساعد (${(e as Error).message}). ${off.say}` };
  }
}
