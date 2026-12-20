import Act from "@/ui/Act";
import { me } from "@/lib/auth";
import { join } from "@/lib/org-actions";
export const metadata = { title: "Join a workspace", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function P({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, u = await me();
  return <div className="narrow"><h1>Join a workspace</h1>{u ? <><p>You&apos;ll join as <b>{u.email}</b>. Workspace admins will see this email.</p><Act run={join.bind(null, token)} label="Join workspace" cls="btn" /></> : <><p>Log in or create an account, then open this link again.</p><div className="row"><a className="btn" href="/login">Log in</a><a className="btn ghost" href="/signup">Create an account</a></div></>}</div>;
}
