import { notFound } from "next/navigation";
import Act from "@/ui/Act";
import Draft from "@/ui/Draft";
import Lines from "@/ui/Lines";
import { need } from "@/lib/auth";
import { asUser } from "@/lib/db";
import { money, nice, today } from "@/lib/nudge";
import { quoteDraft } from "@/lib/sales";
import { invoiceQuote, quoteSent, removeQuote } from "@/lib/sales-actions";
export default async function P({ params }: { params: Promise<{ id: string }> }) {
  const u = await need(), { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = await asUser(u.id, async (c) => (await c.query("select * from quotes where id=$1 and user_id=$2", [id, u.id])).rows[0]);
  if (!r) notFound();
  const link = `${process.env.SITE_URL}/q/${r.token}`, open = !r.signed_at && !r.declined_at && r.valid_until >= today(), first = r.touched_at.getTime() === r.created_at.getTime();
  const status = r.signed_at ? `Signed by ${r.signed_name}` : r.declined_at ? "Declined" : open ? `Open until ${nice(r.valid_until)}` : "Expired";
  return (<>
    <div className="row between"><h1>Quote {r.number}</h1><div className="row">{r.signed_at && !r.invoice_id && <Act run={invoiceQuote.bind(null, id)} label="Turn into invoice" cls="btn" />}{r.invoice_id && <a className="btn" href={`/app/inv/${r.invoice_id}`}>View invoice</a>}<Act run={removeQuote.bind(null, id)} label="Delete" ask={`Delete quote ${r.number}? This can't be undone.`} /></div></div>
    <div className="sums"><div className="slip">{r.client_name}<b>{money(r.total, r.currency)}</b></div><div className="slip canary">Status<b>{status}</b></div><div className="slip">Opened by client<b>{r.views ? `${r.views} time${r.views > 1 ? "s" : ""}` : "Not yet"}</b></div></div>
    <p>Client link: <a className="prewrap" href={link}>{link}</a></p>
    {open && <section className="slip"><h2 style={{ marginTop: 0 }}>{first ? "Send it" : "Follow up"}</h2><Draft key={String(first)} to={r.client_email} {...quoteDraft({ to: r.client_name, from: u.business || u.name || u.email, number: r.number, amount: money(r.total, r.currency), until: nice(r.valid_until), link, opened: r.views > 0, first })} sent={quoteSent.bind(null, id)} /></section>}
    <h2>Lines</h2><Lines items={r.items} cur={r.currency} />{r.notes && <p className="prewrap" style={{ marginTop: "1rem" }}>{r.notes}</p>}</>);
}
