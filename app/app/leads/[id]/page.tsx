import { notFound } from "next/navigation";
import Act from "@/ui/Act";
import Draft from "@/ui/Draft";
import Form from "@/ui/Form";
import { need } from "@/lib/auth";
import { asUser } from "@/lib/db";
import { LABEL, LEAD_STAGES, leadDraft, type Stage } from "@/lib/sales";
import { leadSent, removeLead, saveLead, setStage } from "@/lib/sales-actions";
export default async function P({ params }: { params: Promise<{ id: string }> }) {
  const u = await need(), { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = await asUser(u.id, async (c) => (await c.query("select * from leads where id=$1 and user_id=$2", [id, u.id])).rows[0]);
  if (!r) notFound();
  const stage = r.stage as Stage;
  return (<>
    <div className="row between"><h1>{r.name}</h1><div className="row"><a className="btn" href={`/app/quotes/new?lead=${id}`}>Create quote</a><Act run={removeLead.bind(null, id)} label="Delete" ask={`Delete ${r.name}? This can't be undone.`} /></div></div>
    <p>{[r.email, r.company, r.source && `from ${r.source}`].filter(Boolean).join(", ")}</p>
    <div className="row" role="group" aria-label="Stage">{LEAD_STAGES.map((s) => s === stage ? <strong key={s} className="btn" aria-current="true">{LABEL[s]}</strong> : <Act key={s} run={setStage.bind(null, id, s)} label={LABEL[s]} />)}</div>
    <section className="slip" style={{ marginTop: "1.5rem" }}><h2 style={{ marginTop: 0 }}>Next message</h2><Draft key={stage} to={r.email} {...leadDraft(stage, r.name.split(" ")[0], u.business || u.name || u.email)} sent={leadSent.bind(null, id)} label="Mark sent and schedule the next" /></section>
    <h2>Details</h2><div className="slip"><Form key={`${r.next_on}`} action={saveLead.bind(null, id)} label="Save"><div className="grid2"><label>Next message on<input name="next_on" type="date" defaultValue={r.next_on ?? ""} /></label><label>Possible value, {u.currency}<input name="value" type="number" min="0" step="0.01" defaultValue={r.value / 100} /></label></div><label>Notes<textarea name="note" rows={5} maxLength={2000} defaultValue={r.note} /></label></Form></div></>);
}
