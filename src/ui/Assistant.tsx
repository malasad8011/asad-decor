import { useRef, useState } from 'react';
import { getKey, runAssistant, setKey } from '../ai/assistant';
import { applyActions, getState, saveSelectionAsTemplate, toast, undo } from '../core/store';
import { loadScaled } from './MatDialogs';

interface Msg { who: 'me' | 'ai'; text: string; tpl?: boolean; img?: string }

export default function Assistant() {
  const [msgs, setMsgs] = useState<Msg[]>([{ who: 'ai', text: 'أنا مساعد التصميم. اكتب طلبك أو أرسل صورة/رسماً يدوياً وسأحوّله إلى عناصر قابلة للتعديل.' }]);
  const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const [img, setImg] = useState(''); const [key, setK] = useState(getKey());
  const [cfg, setCfg] = useState(false); const fileRef = useRef<HTMLInputElement>(null); const endRef = useRef<HTMLDivElement>(null);
  const send = async () => {
    const text = q.trim(); if ((!text && !img) || busy) return;
    const im = img; setQ(''); setImg(''); setMsgs((m) => [...m, { who: 'me', text: text || 'حوّل هذه الصورة إلى تصميم', img: im }]); setBusy(true);
    const r = await runAssistant(text || 'حوّل هذه الصورة/الرسم إلى عناصر تصميم قابلة للتحرير بمقاسات واقعية', im || undefined);
    const n = r.actions.length ? applyActions(r.actions) : 0; setBusy(false);
    setMsgs((m) => [...m, { who: 'ai', text: r.say + (r.actions.length ? (n ? ` (نُفِّذ ${n} إجراء — يمكنك التراجع)` : ' (لم يمكن تنفيذ الإجراءات)') : ''), tpl: r.template && n > 0 }]);
    setTimeout(() => endRef.current?.scrollIntoView(), 50);
  };
  const onFile = async (f?: File) => { if (f) { try { setImg((await loadScaled(f, 1280)).url); } catch { toast('تعذر قراءة الصورة'); } } };
  return (
    <div className="ai">
      <div className="chat">
        {msgs.map((m, i) => (
          <div key={i} className={'msg ' + m.who}>{m.img && <img src={m.img} />}{m.text}
            {m.tpl && <div className="chips"><button className="primary" onClick={() => { const n = prompt('اسم الأداة الجديدة', getState().doc.elements.find((e) => getState().sel.includes(e.id))?.name ?? ''); if (n) saveSelectionAsTemplate(n); }}>اعتماد وحفظ في المكتبة</button><button onClick={undo}>رفض (تراجع)</button></div>}
          </div>
        ))}
        {busy && <div className="msg ai">جاري التنفيذ…</div>}<div ref={endRef} />
      </div>
      {img && <div className="row"><img className="thumb" src={img} /><button onClick={() => setImg('')}>إزالة الصورة</button></div>}
      <div className="row">
        <button onClick={() => fileRef.current?.click()} title="إرسال صورة أو رسم">📎</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        <input className="grow" value={q} placeholder="مثال: مكتبة شاشة بعرض 4 أمتار وارتفاع 2.70…" onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void send()} />
        <button className="primary" disabled={busy} onClick={() => void send()}>إرسال</button>
        <button onClick={() => setCfg(!cfg)}>⚙️</button>
      </div>
      {cfg && (
        <div className="card"><div className="f"><span>مفتاح Gemini API (يُحفظ على جهازك فقط)</span><input type="password" value={key} onChange={(e) => { setK(e.target.value); setKey(e.target.value); }} /></div>
          <p className="muted">بدون مفتاح أو إنترنت تعمل كل أدوات التصميم، ويفهم المساعد الأوامر البسيطة محلياً.</p></div>
      )}
    </div>
  );
}
