import Act from "@/ui/Act";
import Bars from "@/ui/Bars";
import Form from "@/ui/Form";
import { money, nice, today } from "@/lib/nudge";
import { adminSpace, monthOf } from "@/lib/org";
import { addLedger, removeLedger } from "@/lib/org-actions";
import { EXPENSE, INCOME } from "@/lib/types";
export const metadata = { title: "Money" };
export default async function P({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ m?: string }> }) {
  const { id } = await params, m = monthOf((await searchParams).m), { o, run } = await adminSpace(id);
  const rows = await run(async (c) => (await c.query("select * from ledger where org_id=$1 and to_char(on_date,'YYYY-MM')=$2 order by on_date desc, created_at desc limit 2000", [id, m])).rows);
  const sum = (k: string, cat?: string) => rows.filter((r) => r.kind === k && (!cat || r.category === cat)).reduce((a, r) => a + r.amount, 0), opts = o.kind === "school" ? INCOME.filter((x) => x !== "Sales") : INCOME.filter((x) => !/fees/i.test(x));
  return (<><div className="row between"><h1>Money</h1><a className="btn ghost" href={`/app/org/${id}/export?t=money`}>Download CSV</a></div><form className="finder"><label>Month<input type="month" name="m" defaultValue={m} /></label><button className="btn ghost">Show</button></form>
    <div className="sums"><div className="slip">Income<b>{money(sum("income"), o.currency)}</b></div><div className="slip">Expenses<b>{money(sum("expense"), o.currency)}</b></div><div className={`slip ${sum("income") < sum("expense") ? "pink" : "canary"}`}>Income minus expenses<b>{money(sum("income") - sum("expense"), o.currency)}</b></div></div>
    <div className="pair"><div className="slip"><h3>Income by type</h3><Bars rows={INCOME.map((c) => [c, sum("income", c)])} cur={o.currency} /></div><div className="slip"><h3>Expenses by type</h3><Bars rows={EXPENSE.map((c) => [c, sum("expense", c)])} cur={o.currency} /></div></div>
    <h2>Add an entry</h2><div className="slip"><Form action={addLedger.bind(null, id)} label="Add entry"><div className="grid2"><label>Type<select name="category" required defaultValue=""><option value="" disabled>Choose</option><optgroup label="Income">{opts.map((c) => <option key={c} value={`income|${c}`}>{c}</option>)}</optgroup><optgroup label="Expense">{EXPENSE.map((c) => <option key={c} value={`expense|${c}`}>{c}</option>)}</optgroup></select></label><label>Amount, {o.currency}<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Date<input name="on" type="date" defaultValue={today()} required /></label><label>Note (optional)<input name="note" maxLength={200} /></label></div></Form><p className="small">Salaries and student fees you record elsewhere appear here on their own.</p></div>
    {rows.length > 0 && <><h2>Entries</h2><div className="tbl"><table><tbody>{rows.map((r) => <tr key={r.id}><td>{nice(r.on_date)}</td><td>{r.category}{r.note && `: ${r.note}`}</td><td className={`num ${r.kind === "income" ? "paid" : ""}`}>{r.kind === "income" ? "+" : "−"}{money(r.amount, o.currency)}</td><td><Act run={removeLedger.bind(null, id, r.id)} label="Delete" ask="Delete this entry? A linked salary or fee payment is reversed too." /></td></tr>)}</tbody></table></div></>}</>);
}
