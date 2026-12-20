import { me } from "@/lib/auth";
import { asUser } from "@/lib/db";
// A leading quote stops spreadsheets running client-supplied text as a formula.
const cell = (v: unknown) => { const t = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(t) ? "'" : "") + t.replaceAll('"', '""')}"`; };
export async function GET(req: Request) {
  const u = await me();
  if (!u) return new Response("Log in first", { status: 401 });
  const csv = new URL(req.url).searchParams.get("f") === "csv";
  if (csv && u.plan !== "pro") return new Response("CSV export is part of Pro", { status: 403 });
  const rows = await asUser(u.id, async (c) => (await c.query("select number,client_name,client_email,currency,items,total,issued,due,fee_pct,notes,paid_at,views,created_at from invoices where user_id=$1 order by created_at", [u.id])).rows);
  const [leads, quotes, reviews] = csv ? [] : await asUser(u.id, async (c) => [(await c.query("select name,email,company,note,source,value,stage,next_on,created_at from leads where user_id=$1", [u.id])).rows, (await c.query("select number,client_name,client_email,currency,items,total,valid_until,notes,signed_at,signed_name,declined_at,created_at from quotes where user_id=$1", [u.id])).rows, (await c.query("select client_name,client_email,rating,body,may_publish,shown,sent_at from reviews where user_id=$1", [u.id])).rows]);
  const body = csv
    ? [["number", "client", "email", "currency", "total", "issued", "due", "paid_at"], ...rows.map((r) => [r.number, r.client_name, r.client_email, r.currency, (r.total / 100).toFixed(2), r.issued, r.due, r.paid_at?.toISOString()])].map((r) => r.map(cell).join(",")).join("\r\n")
    : JSON.stringify({ account: { email: u.email, business: u.business, pay_info: u.pay_info, plan: u.plan }, invoices: rows, leads, quotes, reviews }, null, 2);
  return new Response(body, { headers: { "content-type": csv ? "text/csv; charset=utf-8" : "application/json", "content-disposition": `attachment; filename="duenudge.${csv ? "csv" : "json"}"`, "cache-control": "no-store" } });
}
