import Form from "@/ui/Form";
import Account from "@/ui/Account";
import { changePw, removeAccount, saveProfile } from "@/lib/actions";
import { removeGoogleAccount } from "@/lib/account";
import { need } from "@/lib/auth";
import { CURRENCIES } from "@/lib/nudge";
export default async function P() {
  const u = await need();
  return (<><h1>Settings</h1>
    <div className="slip"><Form action={saveProfile} label="Save">
      <label>Your name or business<input name="business" defaultValue={u.business} maxLength={120} /></label>
      <label>How clients pay you (shown on every invoice link)<textarea name="pay_info" rows={4} maxLength={1000} defaultValue={u.pay_info} placeholder="Payment link, UPI ID or bank transfer details" /></label>
      <label>Default currency<select name="currency" defaultValue={u.currency}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></label></Form></div>
    <Account u={u} />
    {u.has_pw && <><h2>Password</h2><div className="slip"><Form action={changePw} label="Change password">
      <label>Current password<input name="password" type="password" autoComplete="current-password" required /></label>
      <label>New password<input name="next" type="password" autoComplete="new-password" minLength={10} required /></label></Form></div></>}
    <h2>Your data</h2><p><a href="/app/export">Download everything (JSON)</a></p>
    <div className="slip pink"><p>Deleting your account removes every lead, quote, invoice and workspace you own, and breaks all client links. It can't be undone.</p>{u.has_pw ? <Form action={removeAccount} label="Delete my account"><label>Password<input name="password" type="password" autoComplete="current-password" required /></label></Form> : <Form action={removeGoogleAccount} label="Delete my account"><label>Type {u.email} to confirm<input name="email" autoComplete="off" required /></label></Form>}</div></>);
}
