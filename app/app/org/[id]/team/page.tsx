import Act from "@/ui/Act";
import Form from "@/ui/Form";
import { space } from "@/lib/org";
import { dropMember, invite, removeOrg, saveOrg } from "@/lib/org-actions";
export const metadata = { title: "Access" };
export default async function P({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { u, o, admin, run } = await space(id);
  if (!admin) return <><h1>Access</h1><p>You have staff access to {o.name}.</p><Act run={dropMember.bind(null, id, u.id)} label="Leave this workspace" ask={`Leave ${o.name}?`} /></>;
  const rows = await run(async (c) => (await c.query("select m.user_id, m.role, x.email, x.name from members m join users x on x.id=m.user_id where org_id=$1 order by m.role, x.email", [id])).rows);
  return (<><h1>Access</h1><div className="tbl"><table><tbody>{rows.map((r) => <tr key={r.user_id}><td>{r.email}</td><td>{r.user_id === o.owner ? "Owner" : r.role === "admin" ? "Admin" : "Staff"}</td><td>{r.user_id !== o.owner && <Act run={dropMember.bind(null, id, r.user_id)} label="Remove" ask={`Remove ${r.email}?`} />}</td></tr>)}</tbody></table></div>
    <h2>Invite someone</h2><div className="slip"><Form action={invite.bind(null, id)} label="Create invite link"><label>Access<select name="role"><option value="staff">Staff: attendance, stock, tasks, maps and news</option><option value="admin">Admin: everything, including salaries and fees</option></select></label></Form></div>
    <h2>Workspace</h2><div className="slip"><Form key={o.name + o.topic} action={saveOrg.bind(null, id)} label="Save"><div className="grid2"><label>Name<input name="name" defaultValue={o.name} maxLength={120} required /></label><label>News topic for your team<input name="topic" defaultValue={o.topic} maxLength={80} /></label></div></Form></div>
    {o.owner === u.id && <div className="slip pink" style={{ marginTop: "2rem" }}><p>Deleting {o.name} removes all its records, accounts and maps. It can&apos;t be undone.</p><Form action={removeOrg.bind(null, id)} label="Delete workspace"><label>Type {o.name} to confirm<input name="name" autoComplete="off" required /></label></Form></div>}</>);
}
