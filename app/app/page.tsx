import Today from "@/ui/Today";
import { need } from "@/lib/auth";
import { asUser } from "@/lib/db";
import { STAGES, daysLate, lateFee, money, nice, stageFor } from "@/lib/nudge";
export default async function P() {
  const u = await need();
  const rows = await asUser(u.id, async (c) => (await c.query("select i.*, (select max(stage) from nudges n where n.invoice_id=i.id) last from invoices i where user_id=$1 order by paid_at is not null, due limit 500", [u.id])).rows);
  const open = rows.filter((r) => !r.paid_at).map((r) => ({ ...r, late: daysLate(r.due), stage: stageFor(daysLate(r.due)) }));
  const todo = open.filter((r) => r.stage > (r.last ?? -1));
  const sum = (xs: typeof open, f: (r: (typeof open)[number]) => number) => {
    const m = new Map<string, number>(); xs.forEach((r) => m.set(r.currency, (m.get(r.currency) ?? 0) + f(r)));
    return [...m].map(([c, n]) => money(n, c)).join(" + ") || money(0, u.currency);
  };
  const late = open.filter((r) => r.late > 0);
  return (<>
    <div className="row between"><h1>Invoices</h1><a className="btn" href="/app/new">New invoice</a></div>
    <div className="sums"><div className="slip">Waiting for<b>{sum(open, (r) => r.total)}</b></div><div className="slip canary">Overdue<b>{sum(late, (r) => r.total)}</b></div><div className="slip pink">Late fees so far<b>{sum(late, (r) => lateFee(r.total, Number(r.fee_pct), r.late))}</b></div></div>
    <Today uid={u.id} />
    {todo.length > 0 && <><h2>Reminders to send</h2><ul className="todo">{todo.map((r) => <li key={r.id} className={`slip ${STAGES[r.stage].copy}`}><span><b>{r.client_name}</b>, {r.number}: {STAGES[r.stage].name.toLowerCase()}</span><a className="btn" href={`/app/inv/${r.id}`}>Review message</a></li>)}</ul></>}
    {rows.length ? <><h2>All invoices</h2><div className="tbl"><table><thead><tr><th>Number</th><th>Client</th><th>Due</th><th>Status</th><th className="num">Total</th></tr></thead><tbody>
      {rows.map((r) => { const l = daysLate(r.due); return <tr key={r.id}><td><a href={`/app/inv/${r.id}`}>{r.number}</a></td><td>{r.client_name}</td><td>{nice(r.due)}</td><td className={r.paid_at ? "paid" : l > 0 ? "late" : ""}>{r.paid_at ? "Paid" : l > 0 ? `${l} day${l > 1 ? "s" : ""} late` : "Open"}</td><td className="num">{money(r.total, r.currency)}</td></tr>; })}
    </tbody></table></div>{u.plan === "pro" && <p><a href="/app/export?f=csv">Download CSV</a></p>}</> : <div className="slip"><h2>No invoices yet</h2><p>Add one you're waiting on. If it's already late, the right reminder will be ready straight away.</p><a className="btn" href="/app/new">Add your first invoice</a></div>}
  </>);
}
