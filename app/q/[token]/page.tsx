import { notFound } from "next/navigation";
import Form from "@/ui/Form";
import Lines from "@/ui/Lines";
import { me } from "@/lib/auth";
import { q } from "@/lib/db";
import { money, nice, today } from "@/lib/nudge";
import { answerQuote } from "@/lib/sales-actions";
export const metadata = { title: "Quote", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function P({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[\w-]{24}$/.test(token)) notFound();
  const [{ r }] = await q("select public_quote($1,$2) r", [token, !(await me())]);
  if (!r) notFound();
  const open = !r.signed_at && !r.declined_at && r.valid_until >= today(), act = answerQuote.bind(null, token);
  return (<article className="slip doc">
    <h1>Quote {r.number}</h1><p>From <b>{r.business || r.email}</b> ({r.email})<br />For <b>{r.client_name}</b><br />Valid until {nice(r.valid_until)}</p>
    <Lines items={r.items} cur={r.currency} /><p className="tot num">{money(r.total, r.currency)}</p>
    {r.notes && <><h2>What's included</h2><p className="prewrap">{r.notes}</p></>}
    {r.signed_at ? <p className="ok">Accepted by {r.signed_name} on {nice(r.signed_at.slice(0, 10))}.</p> : r.declined_at ? <p>This quote was declined.</p> : !open ? <p>This quote has expired. Contact {r.email} for a new one.</p>
      : <div className="noprint"><h2>Accept this quote</h2><Form action={act} label="Accept quote"><label>Your full name<input name="signed" autoComplete="name" maxLength={120} required /></label><label className="check"><input name="agree" type="checkbox" required /><span>I accept this quote and am allowed to do so.</span></label></Form>
        <details><summary>Not going ahead?</summary><Form action={act} label="Decline quote"><input type="hidden" name="answer" value="no" /></Form></details></div>}
    {r.plan === "free" && <p><a href="/">Sent with Duenudge</a></p>}</article>);
}
