import Form from "@/ui/Form";
import { reset } from "@/lib/actions";
export const metadata = { title: "Reset password", robots: { index: false } };
export default function P() { return <div className="narrow"><h1>Reset password</h1><p>Use the recovery code you saved when you signed up.</p><div className="slip"><Form action={reset} label="Set new password">
  <label>Email<input name="email" type="email" autoComplete="email" required /></label>
  <label>Recovery code<input name="code" autoComplete="off" required /></label>
  <label>New password<input name="password" type="password" autoComplete="new-password" minLength={10} required /></label></Form></div></div>; }
