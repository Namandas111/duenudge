"use client";
import { useEffect, useState } from "react";
import { CURRENCIES, STAGES, daysLate, draft, lateFee, money, nice, today } from "@/lib/nudge";
const shift = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
function useBase() {
  const [v, set] = useState({ amount: "", cur: "USD", pct: "1.5", due: "", on: "" });
  useEffect(() => set((x) => ({ ...x, due: shift(-14), on: today() })), []);
  const bind = (k: keyof typeof v) => ({ value: v[k], onChange: (e: { target: { value: string } }) => set({ ...v, [k]: e.target.value }) });
  return { v, bind, cents: Math.round((Number(v.amount) || 0) * 100) };
}
const Cur = (p: object) => <label>Currency<select {...p}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></label>;
export function FeeCalc() {
  const { v, bind, cents } = useBase();
  const late = v.due && v.on ? Math.max(0, daysLate(v.due, v.on)) : 0, fee = lateFee(cents, Number(v.pct) || 0, late);
  return (
    <div className="tool">
      <div className="fields">
        <label>Invoice amount<input type="number" min="0" step="0.01" inputMode="decimal" placeholder="0.00" {...bind("amount")} /></label>
        <Cur {...bind("cur")} />
        <label>Late fee, % per month<input type="number" min="0" max="10" step="0.1" {...bind("pct")} /></label>
        <label>Due date<input type="date" {...bind("due")} /></label>
        <label>Paid or today's date<input type="date" {...bind("on")} /></label>
      </div>
      <output className="slip canary"><span>Days late</span><b>{late}</b><span>Late fee</span><b>{money(fee, v.cur)}</b><span>New balance</span><b className="big">{money(cents + fee, v.cur)}</b></output>
    </div>);
}
export function MailGen() {
  const { v, bind, cents } = useBase();
  const [t, set] = useState({ client: "", number: "", from: "" }), [stage, setStage] = useState(1), [note, setNote] = useState("");
  const f = (k: keyof typeof t) => ({ value: t[k], onChange: (e: { target: { value: string } }) => set({ ...t, [k]: e.target.value }) });
  const late = Math.max(1, STAGES[stage].day);
  const m = draft({ stage, client: t.client || "[client]", number: t.number || "[number]", amount: cents ? money(cents, v.cur) : "[amount]", due: v.due ? nice(v.due) : "[due date]", late: v.due ? Math.max(late, daysLate(v.due)) : late, from: t.from || "[your name]" });
  return (
    <div className="tool">
      <div className="fields">
        <label>Client name<input {...f("client")} /></label>
        <label>Invoice number<input {...f("number")} /></label>
        <label>Amount<input type="number" min="0" step="0.01" {...bind("amount")} /></label>
        <Cur {...bind("cur")} />
        <label>Due date<input type="date" {...bind("due")} /></label>
        <label>Your name<input {...f("from")} /></label>
        <label>Tone<select value={stage} onChange={(e) => setStage(Number(e.target.value))}>{STAGES.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}</select></label>
      </div>
      <div className={`slip letter ${STAGES[stage].copy}`}><h2>{m.subject}</h2><pre>{m.body}</pre>
        <button className="btn" onClick={async () => { await navigator.clipboard.writeText(`${m.subject}\n\n${m.body}`); setNote("Copied."); }}>Copy email</button> <span role="status">{note}</span></div>
    </div>);
}
