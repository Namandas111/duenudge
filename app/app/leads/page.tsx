import Form from "@/ui/Form";
import { need } from "@/lib/auth";
import { asUser } from "@/lib/db";
import { money, nice, today } from "@/lib/nudge";
import { LABEL, LEAD_STAGES } from "@/lib/sales";
import { addLead } from "@/lib/sales-actions";
export const metadata = { title: "Leads" };
export default async function P() {
  const u = await need(), rows = await asUser(u.id, async (c) => (await c.query("select id,name,company,value,stage,next_on from leads where user_id=$1 order by next_on nulls last, created_at desc limit 500", [u.id])).rows);
  const won = rows.filter((r) => r.stage === "won").length, closed = won + rows.filter((r) => r.stage === "lost").length;
  return (<><h1>Leads</h1>
    <div className="sums"><div className="slip">Open leads<b>{rows.length - closed}</b></div><div className="slip canary">Possible value<b>{money(rows.filter((r) => !["won", "lost"].includes(r.stage)).reduce((a, r) => a + r.value, 0), u.currency)}</b></div><div className="slip">Win rate<b>{closed ? `${Math.round((won / closed) * 100)}%` : "No results yet"}</b></div></div>
    <div className="board">{LEAD_STAGES.map((s) => { const xs = rows.filter((r) => r.stage === s); return <section key={s}><h2>{LABEL[s]} <small>{xs.length}</small></h2>{xs.map((r) => <a key={r.id} className="card" href={`/app/leads/${r.id}`}><b>{r.name}</b>{r.company && <span>{r.company}</span>}{r.value > 0 && <span className="mono">{money(r.value, u.currency)}</span>}{r.next_on && <span className={r.next_on <= today() ? "late" : ""}>{r.next_on <= today() ? "Message due" : `Next: ${nice(r.next_on)}`}</span>}</a>)}</section>; })}</div>
    <h2>Add a lead</h2><div className="slip"><Form action={addLead} label="Add lead"><div className="grid2">
      <label>Name<input name="name" required maxLength={120} /></label><label>Email<input name="email" type="email" required /></label>
      <label>Company (optional)<input name="company" maxLength={120} /></label><label>Possible value, {u.currency} (optional)<input name="value" type="number" min="0" step="0.01" /></label>
      <label>Where they found you (optional)<input name="source" maxLength={60} placeholder="Referral, LinkedIn, website" /></label></div>
      <label>Notes (optional)<textarea name="note" rows={3} maxLength={2000} /></label></Form></div>
    {!u.page_on && <p style={{ marginTop: "1.5rem" }}>Want leads to arrive here on their own? <a href="/app/page">Publish your page</a> with an enquiry form.</p>}</>);
}
