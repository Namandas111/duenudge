import Act from "./Act";
import Form from "./Form";
import { addPassword, endLogin } from "@/lib/account";
import { sessionHash, type User } from "@/lib/auth";
import { q } from "@/lib/db";
import { googleOn } from "@/lib/google";
const when = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ") + " UTC";
export default async function Account({ u }: { u: User }) {
  const [on, log] = await Promise.all([
    q("select id, device, country, created_at, token_hash=$2 here from sessions where user_id=$1 and expires_at>now() order by created_at desc limit 20", [u.id, await sessionHash()]),
    q("select method, device, country, at from logins where user_id=$1 order by at desc limit 10", [u.id])]);
  return (<>
    <h2>How you log in</h2><div className="slip"><p>Your account email is <b>{u.email}</b>. Log in with it on any phone or computer and all your work is there.</p>
      <p>Google: <b>{u.google_sub ? "connected" : "not connected"}</b>. Password: <b>{u.has_pw ? "set" : "not set"}</b>.</p>
      {!u.google_sub && googleOn() && <a className="btn ghost" href="/api/google?link=1">Connect Google</a>}
      {!u.has_pw && <Form action={addPassword} label="Add a password"><label>Password (optional backup)<input name="password" type="password" autoComplete="new-password" minLength={10} required /></label></Form>}</div>
    <h2>Logged in now</h2><div className="tbl"><table><tbody>{on.map((s) => <tr key={s.id}><td>{s.device}{s.country && `, ${s.country}`}</td><td>{when(s.created_at)}</td><td>{s.here ? "This device" : <Act run={endLogin.bind(null, s.id)} label="Log out" />}</td></tr>)}</tbody></table></div>
    {on.length > 1 && <p style={{ marginTop: "1rem" }}><Act run={endLogin.bind(null, null)} label="Log out all other devices" /></p>}
    <h2>Recent logins</h2><div className="tbl"><table><thead><tr><th>When</th><th>Method</th><th>Device</th></tr></thead><tbody>{log.map((l, i) => <tr key={i}><td>{when(l.at)}</td><td>{l.method}</td><td>{l.device}{l.country && `, ${l.country}`}</td></tr>)}</tbody></table></div>
  </>);
}
