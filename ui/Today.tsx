import { asUser } from "@/lib/db";
import { QUOTE_WAIT } from "@/lib/sales";
export default async function Today({ uid }: { uid: string }) {
  const [leads, quotes] = await asUser(uid, async (c) => [
    (await c.query("select id,name,stage from leads where user_id=$1 and next_on<=current_date order by next_on limit 20", [uid])).rows,
    (await c.query("select id,number,client_name,signed_at from quotes where user_id=$1 and invoice_id is null and (signed_at is not null or (declined_at is null and valid_until>=current_date and touched_at < now() - make_interval(days => $2))) order by signed_at nulls last limit 20", [uid, QUOTE_WAIT])).rows]);
  if (!leads.length && !quotes.length) return null;
  return (<><h2>Sales to follow up</h2><ul className="todo">
    {quotes.map((k) => <li key={k.id} className={`slip ${k.signed_at ? "canary" : ""}`}><span><b>{k.client_name}</b>: {k.signed_at ? `signed quote ${k.number}` : `quote ${k.number} is waiting for an answer`}</span><a className="btn" href={`/app/quotes/${k.id}`}>{k.signed_at ? "Create invoice" : "Follow up"}</a></li>)}
    {leads.map((l) => <li key={l.id} className="slip"><span><b>{l.name}</b>: {l.stage === "new" ? "new lead, reply today" : l.stage === "won" ? "past client, check in" : "follow up due"}</span><a className="btn" href={`/app/leads/${l.id}`}>Review message</a></li>)}
  </ul></>);
}
