import Act from "@/ui/Act";
import { adminDisable, adminDropMessage, adminPlan } from "@/lib/actions";
import { needAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { PRICE } from "@/lib/nudge";
export const metadata = { title: "Admin", robots: { index: false } };
export default async function P() {
  await needAdmin();
  const [[s], [{ c }], users, msgs] = await Promise.all([
    q("select count(*) total, count(*) filter (where created_at > now()-interval '30 days') fresh, count(*) filter (where plan='pro' and sub_id is not null) paying from users"),
    q("select admin_counts() c"), q("select id,email,role,plan,sub_id,disabled,created_at,last_login,google_sub is not null google from users order by created_at desc limit 200"), q("select * from messages order by at desc limit 100")]);
  return (<div className="desk"><h1>Admin</h1>
    <div className="sums"><div className="slip">Accounts<b>{s.total}</b></div><div className="slip">New in 30 days<b>{s.fresh}</b></div><div className="slip canary">Paying<b>{s.paying}</b></div><div className="slip canary">Monthly revenue before fees<b>${s.paying * PRICE}</b></div><div className="slip">Invoices<b>{c.invoices}</b></div><div className="slip">Marked paid<b>{c.paid}</b></div></div>
    <h2>Accounts (latest 200)</h2><div className="tbl"><table><thead><tr><th>Email</th><th>Joined</th><th>Last login</th><th>Plan</th><th>Actions</th></tr></thead><tbody>{users.map((u) => <tr key={u.id}><td>{u.email}{u.disabled && " (disabled)"}</td><td>{u.created_at.toISOString().slice(0, 10)}</td><td>{u.last_login?.toISOString().slice(0, 10) ?? "Never"}{u.google && " (Google linked)"}</td><td>{u.plan}{u.sub_id ? " (subscription)" : ""}</td><td><div className="row">{!u.sub_id && <Act run={adminPlan.bind(null, u.id, u.plan === "free")} label={u.plan === "free" ? "Give Pro" : "Remove Pro"} />}{u.role !== "admin" && <Act run={adminDisable.bind(null, u.id, !u.disabled)} label={u.disabled ? "Enable" : "Disable"} />}</div></td></tr>)}</tbody></table></div>
    <h2>Messages</h2>{msgs.length ? <ul className="todo">{msgs.map((m) => <li key={m.id} className="slip"><div><b>{m.email}</b><p className="prewrap">{m.body}</p></div><Act run={adminDropMessage.bind(null, m.id)} label="Delete" ask="Delete this message?" /></li>)}</ul> : <p>No messages.</p>}
  </div>);
}
