import Form from "@/ui/Form";
import { money } from "@/lib/nudge";
import { adminSpace, list, monthOf } from "@/lib/org";
import { paySalary } from "@/lib/org-actions";
export const metadata = { title: "Salaries" };
export default async function P({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ m?: string }> }) {
  const { id } = await params, m = monthOf((await searchParams).m), { o, run } = await adminSpace(id), staff = await list(id, "staff", { active: true }), paid = await run(async (c) => (await c.query("select id, staff_id, name, net from payroll where org_id=$1 and month=$2", [id, m])).rows), leave = (await list(id, "leave")).filter((l) => l.data.status === "Approved" && l.data.paid === "Unpaid");
  const last = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)), 0)).toISOString().slice(0, 10), first = `${m}-01`;
  const off = (sid: string) => leave.filter((l) => l.data.staff === sid).reduce((a, l) => { const f = String(l.data.from) > first ? String(l.data.from) : first, t = String(l.data.to) < last ? String(l.data.to) : last; return t >= f ? a + (Date.parse(t) - Date.parse(f)) / 864e5 + 1 : a; }, 0);
  const due = staff.filter((s) => !paid.some((p) => p.staff_id === s.id));
  return (<><h1>Salaries</h1><form className="finder"><label>Month<input type="month" name="m" defaultValue={m} /></label><button className="btn ghost">Show</button></form>
    <div className="sums"><div className="slip">Paid for {m}<b>{money(paid.reduce((a, p) => a + p.net, 0), o.currency)}</b></div><div className="slip canary">Still to pay, before changes<b>{money(due.reduce((a, s) => a + Number(s.data.salary ?? 0), 0), o.currency)}</b></div></div>
    <p>This records salaries you paid by bank or cash. It doesn&apos;t send money or work out tax.</p>
    {due.length > 0 && <><h2>To pay</h2><ul className="todo">{due.map((s) => { const base = Number(s.data.salary ?? 0), d = Math.min(off(s.id), 30), cut = Math.round((base / 30) * d) / 100; return <li key={s.id} className="slip"><div><b>{s.name}</b><br /><span className="mono">{base ? money(base, o.currency) : "No salary set"}</span>{d > 0 && <><br /><span>{d} unpaid leave day{d > 1 ? "s" : ""}, at 1/30 of salary a day</span></>}</div>{base ? <Form key={`${cut}${base}`} cls="inline" action={paySalary.bind(null, id, s.id, m)} label="Mark paid"><label>Bonus<input name="bonus" type="number" min="0" step="0.01" defaultValue="0" /></label><label>Deductions<input name="deduct" type="number" min="0" step="0.01" defaultValue={cut} /></label></Form> : <a className="btn ghost" href={`/app/org/${id}/r/staff/${s.id}`}>Set salary</a>}</li>; })}</ul></>}
    {paid.length > 0 && <><h2>Paid</h2><div className="tbl"><table><tbody>{paid.map((p) => <tr key={p.id}><td>{p.name}</td><td className="num">{money(p.net, o.currency)}</td><td><a href={`/app/org/${id}/payroll/${p.id}`}>Payslip</a></td></tr>)}</tbody></table></div></>}{!staff.length && <p>Add staff first.</p>}</>);
}
