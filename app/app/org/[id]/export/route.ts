import { adminSpace, list } from "@/lib/org";
import { TYPES } from "@/lib/types";
const cell = (v: unknown) => { const t = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(t) ? "'" : "") + t.replaceAll('"', '""')}"`; };
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, t = new URL(req.url).searchParams.get("t") ?? "", { run } = await adminSpace(id);
  let rows: unknown[][];
  if (t === "money") rows = [["Date", "Kind", "Category", "Amount", "Note"], ...(await run(async (c) => (await c.query("select * from ledger where org_id=$1 order by on_date", [id])).rows)).map((r) => [r.on_date, r.kind, r.category, (r.amount / 100).toFixed(2), r.note])];
  else if (t === "stock") rows = [["Product", "Location", "Quantity"], ...(await run(async (c) => (await c.query("select i.name i, l.name l, sum(qty) n from moves m join records i on i.id=m.item_id join records l on l.id=m.location_id where m.org_id=$1 group by 1,2 order by 1,2", [id])).rows)).map((r) => [r.i, r.l, Number(r.n)])];
  else { const recs = await list(id, t), T = TYPES[t]; const names = new Map<string, string>(); for (const f of T.fields) if (f.t === "ref") for (const r of await list(id, f.ref!)) names.set(r.id, r.name);
    rows = [[T.label, ...T.fields.map((f) => f.l)], ...recs.map((r) => [r.name, ...T.fields.map((f) => { const v = r.data[f.k]; return v === undefined ? "" : f.t === "money" ? (Number(v) / 100).toFixed(2) : f.t === "ref" ? names.get(String(v)) : v; })])]; }
  return new Response("\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${/^[a-z]+$/.test(t) ? t : "export"}.csv"`, "cache-control": "no-store" } });
}
