"use client";
import { useState } from "react";
import { money } from "@/lib/nudge";
export default function Items({ currencies, initial }: { currencies: string[]; initial: string }) {
  const [cur, setCur] = useState(initial);
  const [rows, set] = useState([{ k: 0, d: "", q: "1", r: "" }]);
  const up = (k: number, p: object) => set(rows.map((x) => (x.k === k ? { ...x, ...p } : x)));
  const total = rows.reduce((a, x) => a + Math.round((Number(x.q) || 0) * Math.round((Number(x.r) || 0) * 100)), 0);
  return (
    <fieldset className="items">
      <legend>Lines</legend>
      <label>Currency<select name="currency" value={cur} onChange={(e) => setCur(e.target.value)}>{currencies.map((c) => <option key={c}>{c}</option>)}</select></label>
      {rows.map((x, i) => (
        <div className="line" key={x.k}>
          <input name="d" aria-label={`Line ${i + 1} description`} placeholder="Description" value={x.d} onChange={(e) => up(x.k, { d: e.target.value })} required maxLength={200} />
          <input name="q" aria-label={`Line ${i + 1} quantity`} type="number" min="0.01" step="0.01" value={x.q} onChange={(e) => up(x.k, { q: e.target.value })} required />
          <input name="r" aria-label={`Line ${i + 1} rate`} type="number" min="0" step="0.01" placeholder="Rate" value={x.r} onChange={(e) => up(x.k, { r: e.target.value })} required />
          <button type="button" aria-label={`Remove line ${i + 1}`} disabled={rows.length === 1} onClick={() => set(rows.filter((y) => y.k !== x.k))}>×</button>
        </div>))}
      <div className="row"><button type="button" className="btn ghost" onClick={() => set([...rows, { k: Math.max(...rows.map((r) => r.k)) + 1, d: "", q: "1", r: "" }])}>Add line</button><strong className="num">{money(total, cur)}</strong></div>
    </fieldset>);
}
