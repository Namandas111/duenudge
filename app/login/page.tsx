import { redirect } from "next/navigation";
import Form from "@/ui/Form";
import Google from "@/ui/Google";
import { login } from "@/lib/actions";
import { me } from "@/lib/auth";
export const metadata = { title: "Log in" };
const ERR: Record<string, string> = {
  google: "Google sign-in didn't finish. Try again.",
  exists: "That email already has a password account. Log in with your password, then connect Google in settings.",
};
export default async function P({ searchParams }: { searchParams: Promise<{ e?: string }> }) { const { e } = await searchParams; if (await me()) redirect("/app"); return <div className="narrow"><h1>Log in</h1><div className="slip">{e && <p className="err" role="alert">{ERR[e] ?? ERR.google}</p>}<Google label="Continue with Google" /><Form action={login} label="Log in">
  <label>Email<input name="email" type="email" autoComplete="email" required /></label>
  <label>Password<input name="password" type="password" autoComplete="current-password" required /></label></Form></div><p><a href="/reset">Forgot your password?</a> or <a href="/signup">create an account</a></p></div>; }
