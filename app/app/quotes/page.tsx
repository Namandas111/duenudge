import { need } from "@/lib/auth";
import { asUser } from "@/lib/db";
import { money, nice, today } from "@/lib/nudge";
export const metadata = { title: "Quotes" };
export default async function P() {
  const u = await need(), rows = await asUser(u.id, async (c) => (await c.query("select id,number,client_name,total,currency,valid_until,views,signed_at,declined_at from quotes where user_id=$1 order by created_at desc limit 500", [u.id])).rows);
  return (<><div className="row between"><h1>Quotes</h1><a className="btn" href="/app/quotes/new">New quote</a></div>
    {rows.length ? <div className="tbl"><table><thead><tr><th>Number</th><th>Client</th><th>Valid until</th><th>Status</th><th className="num">Total</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td><a href={`/app/quotes/${r.id}`}>{r.number}</a></td><td>{r.client_name}</td><td>{nice(r.valid_until)}</td><td className={r.signed_at ? "paid" : r.declined_at ? "late" : ""}>{r.signed_at ? "Signed" : r.declined_at ? "Declined" : r.valid_until < today() ? "Expired" : r.views ? "Opened" : "Not opened"}</td><td className="num">{money(r.total, r.currency)}</td></tr>)}</tbody></table></div>
      : <div className="slip"><h2>No quotes yet</h2><p>Create one and send the link. Your client can accept it by typing their name.</p><a className="btn" href="/app/quotes/new">Create your first quote</a></div>}</>);
}
