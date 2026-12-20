import { notFound } from "next/navigation";
import Print from "@/ui/Print";
import { money, nice } from "@/lib/nudge";
import { adminSpace, isId } from "@/lib/org";
export const metadata = { title: "Payslip" };
export default async function P({ params }: { params: Promise<{ id: string; pid: string }> }) {
  const { id, pid } = await params, { o, run } = await adminSpace(id), r = isId(pid) && (await run(async (c) => (await c.query("select * from payroll where id=$1 and org_id=$2", [pid, id])).rows[0]));
  if (!r) notFound();
  return (<article className="slip doc"><h1>Payslip, {r.month}</h1><p><b>{o.name}</b><br />{r.name}<br />Paid {nice(r.paid_at.toISOString().slice(0, 10))}</p><div className="tbl"><table><tbody>{[["Salary", r.base], ["Bonus", r.bonus], ["Deductions", -r.deduct]].map(([l, n]) => <tr key={l}><td>{l}</td><td className="num">{money(n, o.currency)}</td></tr>)}</tbody></table></div><p className="tot num">{money(r.net, o.currency)}</p><Print /></article>);
}
