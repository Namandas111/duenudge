import { Suspense } from "react";
import { after } from "next/server";
import Act from "@/ui/Act";
import Bars from "@/ui/Bars";
import Form from "@/ui/Form";
import Stories from "@/ui/Stories";
import { PlaceFinds, StudyFinds } from "@/ui/Finds";
import { need } from "@/lib/auth";
import { asUser, q } from "@/lib/db";
import { forTopic, refresh } from "@/lib/news";
import { money, nice, today } from "@/lib/nudge";
import { monthOf } from "@/lib/org";
import { addSpend, removeSpend, saveStudent } from "@/lib/org-actions";
import { SPEND } from "@/lib/types";
export const metadata = { title: "Student" };
export const maxDuration = 60;
export default async function P({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const u = await need(), m = monthOf((await searchParams).m), [p] = await q("select course, career, city, budget from users where id=$1", [u.id]);
  after(() => refresh().catch((e) => console.error("news refresh", e)));
  const rows = await asUser(u.id, async (c) => (await c.query("select * from spend where user_id=$1 and to_char(on_date,'YYYY-MM')=$2 order by on_date desc, id desc", [u.id, m])).rows);
  const total = rows.reduce((a, r) => a + r.amount, 0), by = SPEND.map((s) => [s, rows.filter((r) => r.category === s).reduce((a, r) => a + r.amount, 0)] as [string, number]), study = p.course || p.career;
  const news = study ? await forTopic([p.career, p.course].filter(Boolean)[0], 5) : [], more = p.career && p.course ? (await forTopic(p.course, 8)).filter((x) => !news.some((y) => y.url === x.url)).slice(0, 5) : [];
  return (<><h1>Student</h1>
    <details className="slip" open={!study}><summary>Your course and goals</summary><Form key={JSON.stringify(p)} action={saveStudent} label="Save"><div className="grid2"><label>Course<input name="course" defaultValue={p.course} maxLength={80} placeholder="Computer science" /></label><label>Career you want<input name="career" defaultValue={p.career} maxLength={80} placeholder="Software engineer" /></label><label>City<input name="city" defaultValue={p.city} maxLength={80} /></label><label>Monthly budget, {u.currency}<input name="budget" type="number" min="0" step="0.01" defaultValue={p.budget / 100 || ""} /></label></div></Form></details>
    <h2>Spending</h2><form className="finder"><label>Month<input type="month" name="m" defaultValue={m} /></label><button className="btn ghost">Show</button></form>
    <div className="sums"><div className="slip">Spent<b>{money(total, u.currency)}</b></div><div className={`slip ${p.budget && total > p.budget ? "pink" : "canary"}`}>{p.budget && total > p.budget ? "Over budget by" : "Left to spend"}<b>{p.budget ? money(Math.abs(p.budget - total), u.currency) : "Set a budget"}</b></div></div>
    <div className="pair"><div className="slip"><h3>Add spending</h3><Form action={addSpend} label="Add"><label>Amount, {u.currency}<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Category<select name="category">{SPEND.map((s) => <option key={s}>{s}</option>)}</select></label><label>Date<input name="on" type="date" defaultValue={today()} required /></label><label>Note (optional)<input name="note" maxLength={200} /></label></Form></div>
      <div className="slip"><h3>Where it went</h3><Bars rows={by} cur={u.currency} /></div></div>
    {rows.length > 0 && <div className="tbl"><table><tbody>{rows.map((r) => <tr key={r.id}><td>{nice(r.on_date)}</td><td>{r.category}{r.note && `: ${r.note}`}</td><td className="num">{money(r.amount, u.currency)}</td><td><Act run={removeSpend.bind(null, r.id)} label="Delete" /></td></tr>)}</tbody></table></div>}
    {study ? <><h2>News for {p.career || p.course}</h2><Stories items={news} />{more.length > 0 && <><h2>News for {p.course}</h2><Stories items={more} /></>}
      <h2>Free study material for {study}</h2><Suspense fallback={<p role="status">Searching free libraries…</p>}><StudyFinds subject={p.course || p.career} /></Suspense><p><a href="/study">Search another topic</a></p></> : <p>Add your course above to see matching news and study material.</p>}
    {p.city && <><h2>Places to visit in {p.city}</h2><Suspense fallback={<p role="status">Looking around…</p>}><PlaceFinds city={p.city} n={8} /></Suspense><p><a href="/places">See more places</a></p></>}</>);
}
