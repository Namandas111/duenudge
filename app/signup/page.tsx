import Form from "@/ui/Form";
import Google from "@/ui/Google";
import { signup } from "@/lib/actions";
export const metadata = { title: "Start free" };
export default function P() { return <div className="narrow"><h1>Start free</h1><div className="slip"><Google label="Sign up with Google" /><Form action={signup} label="Create account">
  <label>Email<input name="email" type="email" autoComplete="email" required /></label>
  <label>Password (10 characters or more)<input name="password" type="password" autoComplete="new-password" minLength={10} required /></label>
  <label className="check"><input name="terms" type="checkbox" required /><span>I agree to the <a href="/terms">terms</a> and <a href="/privacy">privacy policy</a>.</span></label></Form></div><p>Have an account? <a href="/login">Log in</a></p></div>; }
