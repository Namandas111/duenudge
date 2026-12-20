"use client";
import { useState } from "react";
import Draft from "./Draft";
import { quoteDraft } from "@/lib/sales";
export default function QuoteMail() {
  const [v, set] = useState({ to: "", from: "", number: "", amount: "", until: "" }), [opened, setOpened] = useState(false);
  const f = (k: keyof typeof v) => ({ value: v[k], onChange: (e: { target: { value: string } }) => set({ ...v, [k]: e.target.value }) });
  const m = quoteDraft({ to: v.to || "[client]", from: v.from || "[your name]", number: v.number || "[number]", amount: v.amount || "[amount]", until: v.until || "[date]", opened, first: false });
  return (<div className="tool"><div className="fields">
    <label>Client name<input {...f("to")} /></label><label>Your name<input {...f("from")} /></label><label>Quote number<input {...f("number")} /></label><label>Amount<input {...f("amount")} placeholder="$1,200" /></label><label>Valid until<input {...f("until")} placeholder="31 January" /></label>
    <label className="check"><input type="checkbox" checked={opened} onChange={(e) => setOpened(e.target.checked)} /><span>They have opened it</span></label></div>
    <div className="slip"><Draft key={m.body} to="" {...m} /></div></div>);
}
