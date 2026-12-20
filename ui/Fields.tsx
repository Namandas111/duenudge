import type { Field } from "@/lib/types";
import type { Rec } from "@/lib/org";
export default function Fields({ label, fields, refs, rec, cur }: { label: string; fields: Field[]; refs: Record<string, Rec[]>; rec?: Rec; cur: string }) {
  const v = (f: Field) => { const x = rec?.data[f.k]; return x === undefined ? "" : f.t === "money" ? Number(x) / 100 : x; };
  return (<div className="grid2"><label>{label}<input name="name" defaultValue={rec?.name} maxLength={200} required /></label>
    {fields.map((f) => <label key={f.k} className={f.t === "area" ? "wide" : ""}>{f.l}{f.t === "money" && `, ${cur}`}
      {f.t === "area" ? <textarea name={f.k} rows={3} maxLength={2000} defaultValue={v(f)} />
        : f.t === "select" ? <select name={f.k} defaultValue={v(f) || f.opts![0]}>{f.opts!.map((o) => <option key={o}>{o}</option>)}</select>
        : f.t === "ref" ? <select name={f.k} defaultValue={v(f)} required={f.req}><option value="">Nobody or none</option>{refs[f.ref!]?.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
        : <input name={f.k} type={f.t === "money" || f.t === "number" ? "number" : f.t ?? "text"} min={f.t === "money" || f.t === "number" ? 0 : undefined} step={f.t === "money" || f.t === "number" ? "0.01" : undefined} defaultValue={v(f)} maxLength={200} required={f.req} />}</label>)}</div>);
}
