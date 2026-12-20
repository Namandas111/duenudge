import { notFound } from "next/navigation";
import Act from "@/ui/Act";
import Nudge from "@/ui/Nudge";
import { removeInvoice, setPaid } from "@/lib/actions";
import { need } from "@/lib/auth";
import { asUser } from "@/lib/db";
import { STAGES, daysLate, draft, lateFee, money, nice, stageFor } from "@/lib/nudge";
export default async function P({ params }: { params: Promise<{ id: string }> }) {
  const u = await need(), { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [r, sent] = await asUser(u.id, async (c) => [(await c.query("select * from invoices where id=$1 and user_id=$2", [id, u.id])).rows[0], (await c.query("select stage, sent_at from nudges where invoice_id=$1 and user_id=$2 order by stage", [id, u.id])).rows]);
  if (!r) notFound();
  const late = daysLate(r.due), stage = stageFor(late), fee = lateFee(r.total, Number(r.fee_pct), late), link = `${process.env.SITE_URL}/i/${r.token}`;
  const done = sent.some((s: { stage: number }) => s.stage === stage), next = STAGES[stage + 1];
  const d = stage >= 0 ? draft({ stage, client: r.client_name, number: r.number, amount: money(r.total, r.currency), due: nice(r.due), late, fee: fee ? money(fee, r.currency) : undefined, total: money(r.total + fee, r.currency), link, from: u.business || u.email }) : null;
  return (<>
    <div className="row between"><h1>{r.number}</h1><div className="row"><Act run={setPaid.bind(null, id, !r.paid_at)} label={r.paid_at ? "Mark unpaid" : "Mark paid"} cls="btn" /><Act run={removeInvoice.bind(null, id)} label="Delete" ask={`Delete invoice ${r.number}? This can't be undone.`} /></div></div>
    <div className="sums"><div className="slip">{r.client_name}<b>{money(r.total, r.currency)}</b></div><div className="slip canary">Due {nice(r.due)}<b>{r.paid_at ? "Paid" : late > 0 ? `${late} days late` : "Open"}</b></div><div className="slip">Opened by client<b>{r.views ? `${r.views} time${r.views > 1 ? "s" : ""}` : "Not yet"}</b></div></div>
    <p>Client link: <a className="prewrap" href={link}>{link}</a></p>
    {!u.pay_info && <p className="err">Add your payment details in <a href="/app/settings">settings</a> so clients know how to pay.</p>}
    {!r.paid_at && (d && !done ? <section className={`slip ${STAGES[stage].copy}`}><h2 style={{ marginTop: 0 }}>{STAGES[stage].name}</h2><p>To {r.client_email}. After you send it, mark it as sent.</p><Nudge key={stage} id={id} stage={stage} to={r.client_email} {...d} /></section>
      : next ? <p>Next message: {next.name.toLowerCase()}, {nice(new Date(Date.parse(r.due) + next.day * 864e5).toISOString().slice(0, 10))}.</p> : <p>All five messages have been sent.</p>)}
    {sent.length > 0 && <><h2>Sent</h2><ul>{sent.map((s: { stage: number; sent_at: Date }) => <li key={s.stage}>{STAGES[s.stage].name}, {nice(s.sent_at.toISOString().slice(0, 10))}</li>)}</ul></>}
  </>);
}
