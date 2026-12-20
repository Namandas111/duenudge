import Form from "@/ui/Form";
import { need } from "@/lib/auth";
import { asUser } from "@/lib/db";
import { CURRENCIES } from "@/lib/nudge";
import { createOrg } from "@/lib/org-actions";
export const metadata = { title: "Workspaces" };
export default async function P({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const u = await need(), { kind } = await searchParams, rows = await asUser(u.id, async (c) => (await c.query("select id,name,kind,org_role(id) role from orgs order by name")).rows);
  return (<><h1>Workspaces</h1>{rows.length > 0 && <ul className="todo">{rows.map((r) => <li key={r.id} className={`slip ${r.kind === "school" ? "canary" : ""}`}><span><b>{r.name}</b>, {r.kind === "school" ? "school or college" : "business"}{r.role === "staff" && ", staff access"}</span><a className="btn" href={`/app/org/${r.id}`}>Open</a></li>)}</ul>}
    <h2>Create a workspace</h2><div className="slip"><Form action={createOrg} label="Create workspace"><div className="grid2"><label>Name<input name="name" maxLength={120} required /></label><label>Type<select name="kind" defaultValue={kind === "school" ? "school" : "business"}><option value="business">Business</option><option value="school">School, college or university</option></select></label><label>Currency<select name="currency" defaultValue={u.currency}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></label><label>News topic for your team (optional)<input name="topic" maxLength={80} placeholder="Retail, engineering education" /></label></div></Form></div></>);
}
