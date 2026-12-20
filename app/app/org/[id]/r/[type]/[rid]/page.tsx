import { notFound } from "next/navigation";
import Act from "@/ui/Act";
import Fields from "@/ui/Fields";
import Form from "@/ui/Form";
import { money, nice } from "@/lib/nudge";
import { isId, list, space, type Rec } from "@/lib/org";
import { removeRecord, saveRecord } from "@/lib/org-actions";
import { MARKS, TYPES } from "@/lib/types";
export default async function P({ params }: { params: Promise<{ id: string; type: string; rid: string }> }) {
  const { id, type, rid } = await params;
  if (!isId(rid)) notFound();
  const [r] = await list(id, type, { one: rid }), { o, admin, run } = await space(id), T = TYPES[type];
  if (!r) notFound();
  const refs: Record<string, Rec[]> = {}; if (admin) for (const x of new Set(T.fields.filter((f) => f.t === "ref").map((f) => f.ref!))) refs[x] = await list(id, x);
  const person = type === "student" || type === "staff", linked = admin && type === "staff" ? { task: (await list(id, "task")).filter((x) => x.data.staff === rid), leave: (await list(id, "leave")).filter((x) => x.data.staff === rid) } : null;
  const [marks, pay, fees, stock] = await run(async (c) => [person ? (await c.query("select status, count(*) n from attendance where person_id=$1 and on_date > current_date - 90 group by 1", [rid])).rows : [],
    admin && type === "staff" ? (await c.query("select id, month, net from payroll where staff_id=$1 order by month desc limit 12", [rid])).rows : [],
    admin && type === "student" ? (await c.query("select k.*, coalesce((select sum(amount) from ledger where ref=k.id),0)::bigint paid from charges k where student_id=$1 order by due desc", [rid])).rows : [],
    type === "item" ? (await c.query("select l.name, sum(m.qty) n from moves m join records l on l.id=m.location_id where item_id=$1 group by 1 having sum(m.qty)<>0 order by 1", [rid])).rows : []]);
  const days = marks.reduce((a, x) => a + x.n, 0), here = marks.filter((x) => x.status === "P" || x.status === "L").reduce((a, x) => a + x.n, 0);
  return (<><div className="row between"><h1>{r.name}</h1>{admin && <Act run={removeRecord.bind(null, id, type, rid)} label="Delete" ask={`Delete ${r.name} and everything linked to it? This can't be undone.`} />}</div>
    {person && <div className="sums"><div className="slip">Attendance, last 90 days<b>{days ? `${Math.round((here / days) * 100)}%` : "No records"}</b></div>{marks.map((x) => <div key={x.status} className="slip">{MARKS[x.status as keyof typeof MARKS]}<b>{x.n} day{x.n > 1 ? "s" : ""}</b></div>)}</div>}
    {admin ? <div className="slip"><Form key={JSON.stringify(r)} action={saveRecord.bind(null, id, type, rid)} label="Save"><Fields label={T.label} fields={T.fields} refs={refs} rec={r} cur={o.currency} /></Form></div> : <dl className="facts">{T.fields.filter((f) => !f.admin && f.t !== "ref" && r.data[f.k] !== undefined).map((f) => <div key={f.k}><dt>{f.l}</dt><dd>{r.data[f.k]}</dd></div>)}</dl>}
    {linked && <><h2>Tasks</h2>{linked.task.length ? <ul>{linked.task.map((x) => <li key={x.id}><a href={`/app/org/${id}/r/task/${x.id}`}>{x.name}</a>: {x.data.status}</li>)}</ul> : <p>No tasks assigned.</p>}<h2>Leave</h2>{linked.leave.length ? <ul>{linked.leave.map((x) => <li key={x.id}><a href={`/app/org/${id}/r/leave/${x.id}`}>{nice(String(x.data.from))} to {nice(String(x.data.to))}</a>: {x.data.status}</li>)}</ul> : <p>No leave recorded.</p>}</>}
    {pay.length > 0 && <><h2>Salary paid</h2><ul>{pay.map((x) => <li key={x.id}><a href={`/app/org/${id}/payroll/${x.id}`}>{x.month}</a>: {money(x.net, o.currency)}</li>)}</ul></>}
    {fees.length > 0 && <><h2>Fees</h2><div className="tbl"><table><tbody>{fees.map((x) => <tr key={x.id}><td>{x.title}</td><td>Due {nice(x.due)}</td><td className={x.paid >= x.amount ? "paid" : ""}>{x.paid >= x.amount ? "Paid" : `${money(x.amount - x.paid, o.currency)} to pay`}</td></tr>)}</tbody></table></div></>}
    {type === "item" && <><h2>Where it is</h2>{stock.length ? <ul>{stock.map((x) => <li key={x.name}>{x.name}: <b className="mono">{Number(x.n)}</b></li>)}</ul> : <p>None in stock.</p>}</>}</>);
}
