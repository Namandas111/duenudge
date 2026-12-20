import Act from "@/ui/Act";
import Draft from "@/ui/Draft";
import Form from "@/ui/Form";
import { need } from "@/lib/auth";
import { asUser } from "@/lib/db";
import { reviewDraft } from "@/lib/sales";
import { askReview, removeReview, savePage, showReview } from "@/lib/sales-actions";
export const metadata = { title: "Page and reviews" };
export default async function P() {
  const u = await need(), from = u.business || u.name || u.email, link = `${process.env.SITE_URL}/p/${u.slug}`;
  const rows = await asUser(u.id, async (c) => (await c.query("select * from reviews where user_id=$1 order by created_at desc limit 200", [u.id])).rows);
  return (<><h1>Page and reviews</h1>
    {u.page_on && <p>Your page: <a href={link}>{link}</a></p>}
    <div className="slip"><Form action={savePage} label="Save page">
      <label>Your name or business<input name="business" defaultValue={u.business} maxLength={120} /></label>
      <label>Page address, after /p/<input name="slug" defaultValue={u.slug ?? ""} minLength={3} maxLength={40} pattern="[A-Za-z0-9\-]+" required /></label>
      <label>What you do and who you help<textarea name="headline" rows={3} maxLength={300} defaultValue={u.headline} /></label>
      <label className="check"><input name="page_on" type="checkbox" defaultChecked={u.page_on} /><span>Publish my page with an enquiry form</span></label></Form></div>
    <h2>Ask for a review</h2><div className="slip"><Form action={askReview} label="Create review link"><div className="grid2"><label>Client name<input name="client" required maxLength={120} /></label><label>Client email<input name="client_email" type="email" required /></label></div></Form></div>
    {rows.length > 0 && <><h2>Reviews</h2><div className="todo">{rows.map((r) => <div key={r.id} className={`slip ${r.sent_at ? "" : "canary"}`}>
      {r.sent_at ? <><p><b>{r.client_name}</b>, {r.rating} out of 5</p><p className="prewrap">{r.body}</p>{!r.may_publish && <p>This client asked to keep it private.</p>}<div className="row">{r.may_publish && <Act run={showReview.bind(null, r.id, !r.shown)} label={r.shown ? "Hide from my page" : "Show on my page"} />}<Act run={removeReview.bind(null, r.id)} label="Delete" ask="Delete this review?" /></div></>
        : <details><summary>Waiting for {r.client_name}</summary><Draft to={r.client_email} {...reviewDraft(r.client_name, from, `${process.env.SITE_URL}/r/${r.token}`)} /><p style={{ marginTop: "1rem" }}><Act run={removeReview.bind(null, r.id)} label="Cancel request" /></p></details>}</div>)}</div></>}</>);
}
