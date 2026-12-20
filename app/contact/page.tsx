import Form from "@/ui/Form";
import { contact } from "@/lib/actions";
export const metadata = { title: "Contact" };
export default function P() { return <div className="narrow"><h1>Contact</h1><div className="slip"><Form action={contact} label="Send message">
  <label>Your email<input name="email" type="email" autoComplete="email" required /></label>
  <label>Message<textarea name="body" rows={6} minLength={10} maxLength={3000} required /></label></Form></div></div>; }
