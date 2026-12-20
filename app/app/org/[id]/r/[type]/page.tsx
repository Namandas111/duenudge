import Fields from "@/ui/Fields";
import Form from "@/ui/Form";
import { money } from "@/lib/nudge";
import { list, space, type Rec } from "@/lib/org";
import { importCsv, saveRecord } from "@/lib/org-actions";
import { TYPES } from "@/lib/types";
export default async function P({ params, searchParams }: { params: Promise<{ id: string; type: string }>; searchParams: Promise<{ q?: string }> }) {
  const { id, type } = await params, { q = "" } = await searchParams, rows = await list(id, type, { q: q.slice(0, 100) }), { o, admin } = await space(id), T = TYPES[type], cols = T.fields.filter((f) => f.list && (admin || !f.admin));
  const refs: Record<string, Rec[]> = {}; for (const r of new Set(T.fields.filter((f) => f.t === "ref" && (admin || !f.admin)).map((f) => f.ref!))) refs[r] = await list(id, r);
  return (<><div className="row between"><h1>{T.many}</h1>{admin && <a className="btn ghost" href={`/app/org/${id}/export?t=${type}`}>Download CSV</a>}</div>
    <form className="finder"><label>Search<input name="q" defaultValue={q} /></label><button className="btn ghost">Search</button></form>
    {rows.length ? <div className="tbl"><table><thead><tr><th>{T.label}</th>{cols.map((f) => <th key={f.k}>{f.l}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td><a href={`/app/org/${id}/r/${type}/${r.id}`}>{r.name}</a></td>{cols.map((f) => { const v = r.data[f.k]; return <td key={f.k}>{v === undefined ? "" : f.t === "ref" ? refs[f.ref!].find((x) => x.id === v)?.name ?? "" : f.t === "money" ? money(Number(v), o.currency) : v}</td>; })}</tr>)}</tbody></table></div> : <p>{q ? "Nothing matched." : `No ${T.many.toLowerCase()} yet.`}</p>}
    {admin && <><h2>Add a {T.one.toLowerCase()}</h2><div className="slip"><Form action={saveRecord.bind(null, id, type, null)} label={`Add ${T.one.toLowerCase()}`}><Fields label={T.label} fields={T.fields} refs={refs} cur={o.currency} /></Form></div>
      {!T.fields.some((f) => f.t === "ref" && f.req) && <details className="slip" style={{ marginTop: "1rem" }}><summary>Import from a spreadsheet</summary><p>Save your sheet as CSV with these headings: {[T.label, ...T.fields.filter((f) => f.t !== "ref").map((f) => f.l)].join(", ")}. Only &quot;{T.label}&quot;{T.fields.filter((f) => f.req).map((f) => ` and "${f.l}"`)} must be filled.</p><Form action={importCsv.bind(null, id, type)} label="Import"><label>CSV file<input name="file" type="file" accept=".csv,text/csv" required /></label></Form></details>}</>}</>);
}
