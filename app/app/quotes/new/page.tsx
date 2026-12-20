import Form from "@/ui/Form";
import Items from "@/ui/Items";
import { need } from "@/lib/auth";
import { asUser } from "@/lib/db";
import { CURRENCIES } from "@/lib/nudge";
import { createQuote } from "@/lib/sales-actions";
export default async function P({ searchParams }: { searchParams: Promise<{ lead?: string }> }) {
  const u = await need(), { lead = "" } = await searchParams;
  const l = /^[0-9a-f-]{36}$/i.test(lead) ? await asUser(u.id, async (c) => (await c.query("select id,name,email from leads where id=$1 and user_id=$2", [lead, u.id])).rows[0]) : null;
  return (<><h1>New quote</h1><div className="slip"><Form action={createQuote} label="Create quote"><input type="hidden" name="lead" value={l?.id ?? ""} />
    <div className="grid2"><label>Quote number<input name="number" required maxLength={40} /></label><label>Valid until<input name="valid_until" type="date" defaultValue={new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)} required /></label>
      <label>Client name<input name="client" defaultValue={l?.name} required maxLength={120} /></label><label>Client email<input name="client_email" type="email" defaultValue={l?.email} required /></label></div>
    <Items currencies={CURRENCIES} initial={u.currency} />
    <label>What's included, timing and terms (optional)<textarea name="notes" rows={6} maxLength={2000} /></label></Form></div></>);
}
