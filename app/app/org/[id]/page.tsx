import { after } from "next/server";
import Stories from "@/ui/Stories";
import { TOPICS, forTopic, headlines, refresh } from "@/lib/news";
import { money, today } from "@/lib/nudge";
import { list, monthOf, space } from "@/lib/org";
export const maxDuration = 60;
export default async function P({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { o, admin, run } = await space(id), b = `/app/org/${id}`, school = o.kind === "school";
  after(() => refresh().catch((e) => console.error("news refresh", e)));
  const n = await run(async (c) => (await c.query("select (select count(*) from records where org_id=$1 and type='student' and data->>'status'='Active') students, (select count(*) from records where org_id=$1 and type='staff' and coalesce(data->>'status','Active')<>'Left') staff, (select count(*) from attendance a join records r on r.id=a.person_id where a.org_id=$1 and on_date=current_date and status='A') absent, coalesce((select sum(case kind when 'income' then amount else -amount end) from ledger where org_id=$1 and to_char(on_date,'YYYY-MM')=$2),0)::bigint net, (select count(*) from records r where org_id=$1 and type='item' and coalesce((data->>'min')::numeric,0) > coalesce((select sum(qty) from moves m where m.item_id=r.id),0)) low, coalesce((select sum(k.amount - coalesce((select sum(amount) from ledger where ref=k.id),0)) from charges k where org_id=$1 and due < current_date),0)::bigint overdue", [id, monthOf()])).rows[0]);
  const tasks = (await list(id, "task")).filter((t) => t.data.status !== "Done").sort((a, z) => String(a.data.due ?? "9").localeCompare(String(z.data.due ?? "9"))).slice(0, 6);
  const news = o.topic ? await forTopic(o.topic, 8) : await headlines(TOPICS[school ? "education" : "business"][1], "", 8);
  return (<><h1>Today</h1><div className="sums">
    {school && <a className="slip" href={`${b}/r/student`}>Active students<b>{n.students}</b></a>}<a className="slip" href={`${b}/r/staff`}>Staff<b>{n.staff}</b></a><div className="slip canary">Absent today<b>{n.absent}</b></div>
    {!school && <a className={`slip ${n.low ? "pink" : ""}`} href={`${b}/stock`}>Products to reorder<b>{n.low}</b></a>}{admin && <>{school && <a className={`slip ${n.overdue ? "pink" : ""}`} href={`${b}/fees`}>Overdue fees<b>{money(n.overdue, o.currency)}</b></a>}<a className="slip" href={`${b}/money`}>Income minus expenses this month<b>{money(n.net, o.currency)}</b></a></>}</div>
    <h2>Open tasks</h2>{tasks.length ? <ul className="todo">{tasks.map((t) => <li key={t.id} className={`slip ${t.data.due && String(t.data.due) < today() ? "pink" : ""}`}><span><b>{t.name}</b>{t.data.due && `, due ${t.data.due}`}</span><span>{t.data.status}</span></li>)}</ul> : <p>No open tasks.</p>}
    <h2>Daily news for your team</h2><Stories items={news} /><p><a href="/news">More topics and countries</a></p></>);
}
