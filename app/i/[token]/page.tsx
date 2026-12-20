import { notFound } from "next/navigation";
import { me } from "@/lib/auth";
import { q } from "@/lib/db";
import { daysLate, lateFee, money, nice } from "@/lib/nudge";
export const metadata = { title: "Invoice", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function P({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[\w-]{24}$/.test(token)) notFound();
  // Logged-in visitors are usually the sender checking the link, so they don't count as opens.
  const [{ r }] = await q("select public_invoice($1,$2) r", [token, !(await me())]);
  if (!r) notFound();
  const late = daysLate(r.due), fee = r.paid_at ? 0 : lateFee(r.total, Number(r.fee_pct), late);
  return (<article className="slip doc">
    <div className="row between"><h1>Invoice {r.number}</h1><strong className={r.paid_at ? "paid" : late > 0 ? "late" : ""}>{r.paid_at ? "Paid" : late > 0 ? `${late} days overdue` : `Due ${nice(r.due)}`}</strong></div>
    <p>From <b>{r.business || r.email}</b> ({r.email})<br />To <b>{r.client_name}</b><br />Issued {nice(r.issued)}, due {nice(r.due)}</p>
    <div className="tbl"><table><thead><tr><th>Description</th><th className="num">Qty</th><th className="num">Rate</th><th className="num">Amount</th></tr></thead><tbody>
      {r.items.map((x: { d: string; q: number; r: number }, i: number) => <tr key={i}><td>{x.d}</td><td className="num">{x.q}</td><td className="num">{money(x.r, r.currency)}</td><td className="num">{money(Math.round(x.q * x.r), r.currency)}</td></tr>)}
      {fee > 0 && <tr><td>Late fee ({Number(r.fee_pct)}% a month, {late} days)</td><td /><td /><td className="num">{money(fee, r.currency)}</td></tr>}</tbody></table></div>
    <p className="tot num">{money(r.total + fee, r.currency)}</p>
    {r.notes && <p className="prewrap">{r.notes}</p>}
    {!r.paid_at && r.pay_info && <><h2>How to pay</h2><p className="prewrap">{r.pay_info}</p><p>Check that these details match what you already have for this sender before you pay.</p></>}
    {r.plan === "free" && <p><a href="/">Sent with Duenudge</a></p>}
  </article>);
}
