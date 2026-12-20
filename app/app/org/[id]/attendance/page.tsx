import Form from "@/ui/Form";
import { today } from "@/lib/nudge";
import { isDay, list, space } from "@/lib/org";
import { saveAttendance } from "@/lib/org-actions";
import { MARKS } from "@/lib/types";
export const metadata = { title: "Attendance" };
export default async function P({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ who?: string; on?: string; c?: string }> }) {
  const { id } = await params, p = await searchParams, { o, admin, run } = await space(id), who = o.kind === "school" && !(admin && p.who === "staff") ? "student" : "staff", on = p.on && isDay(p.on) ? p.on : today();
  if (who === "staff" && !admin) return <p>Ask an admin to mark staff attendance.</p>;
  const all = await list(id, who, { active: true }), classes = [...new Set(all.map((r) => String(r.data.class ?? "")).filter(Boolean))].sort(), rows = who === "student" && p.c ? all.filter((r) => r.data.class === p.c) : all;
  const marks = new Map<string, string>(await run(async (c) => (await c.query("select person_id, status from attendance where org_id=$1 and on_date=$2", [id, on])).rows.map((r) => [r.person_id, r.status] as [string, string])));
  return (<><h1>Attendance</h1><form className="finder">{o.kind === "school" && admin && <label>Who<select name="who" defaultValue={who}><option value="student">Students</option><option value="staff">Staff</option></select></label>}{who === "student" && <label>Class<select name="c" defaultValue={p.c ?? ""}><option value="">All classes</option>{classes.map((c) => <option key={c}>{c}</option>)}</select></label>}<label>Date<input type="date" name="on" defaultValue={on} /></label><button className="btn ghost">Show</button></form>
    {rows.length ? <Form key={`${who}${on}${p.c}${rows.map((r) => marks.get(r.id) ?? "-").join("")}`} action={saveAttendance.bind(null, id, who, on)} label="Save attendance"><div className="tbl"><table><tbody>{rows.map((r) => <tr key={r.id}><td>{r.name}{r.data.class && <span className="small"> {r.data.class} {r.data.section}</span>}</td><td><div className="marks" role="radiogroup" aria-label={r.name}>{Object.entries(MARKS).map(([k, l]) => <label key={k}><input type="radio" name={r.id} value={k} defaultChecked={(marks.get(r.id) ?? "P") === k} /><span>{l}</span></label>)}</div></td></tr>)}</tbody></table></div><p>{marks.size ? "Saved marks are shown." : "Everyone starts as present. Change the exceptions, then save."}</p></Form> : <p>Add {who === "student" ? "students" : "staff"} first.</p>}</>);
}
