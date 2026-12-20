import Form from "@/ui/Form";
import Items from "@/ui/Items";
import { createInvoice } from "@/lib/actions";
import { need } from "@/lib/auth";
import { CURRENCIES, today } from "@/lib/nudge";
export default async function P() {
  const u = await need(), due = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  return (<><h1>New invoice</h1><div className="slip"><Form action={createInvoice} label="Create invoice">
    <div className="grid2">
      <label>Invoice number<input name="number" required maxLength={40} /></label>
      <label>Client name<input name="client" required maxLength={120} /></label>
      <label>Client email<input name="client_email" type="email" required /></label>
      <label>Late fee, % per month (0 for none)<input name="fee" type="number" min="0" max="10" step="0.1" defaultValue="0" /></label>
      <label>Issued<input name="issued" type="date" defaultValue={today()} required /></label>
      <label>Due<input name="due" type="date" defaultValue={due} required /></label>
    </div>
    <Items currencies={CURRENCIES} initial={u.currency} />
    <label>Notes for the client (optional)<textarea name="notes" rows={3} maxLength={1000} /></label>
    <p>Only charge a late fee your client agreed to. Legal limits differ by country.</p></Form></div></>);
}
