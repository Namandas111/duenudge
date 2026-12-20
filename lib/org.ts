import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import type { PoolClient } from "pg";
import { need } from "./auth";
import { asUser } from "./db";
import { TYPES } from "./types";
export const isId = (i: unknown): i is string => typeof i === "string" && /^[0-9a-f-]{36}$/i.test(i);
export const isDay = (d: string) => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d));
export type Rec = { id: string; name: string; data: Record<string, string | number> };
type Info = { id: string; kind: "business" | "school"; name: string; currency: string; topic: string; owner: string; plan: string; role: string };
export const space = cache(async (id: string) => {
  const u = await need();
  if (!isId(id)) notFound();
  const o: Info | null = await asUser(u.id, async (c) => (await c.query("select org_info($1) r", [id])).rows[0].r);
  if (!o) notFound();
  return { u, o, admin: o.role === "admin", run: <T,>(fn: (c: PoolClient) => Promise<T>) => asUser(u.id, fn) };
});
export async function adminSpace(id: string) { const s = await space(id); if (!s.admin) notFound(); return s; }
/** Records of one type. Staff never receive fields marked admin, such as salary or phone. */
export async function list(id: string, type: string, o: { q?: string; active?: boolean; one?: string } = {}): Promise<Rec[]> {
  const s = await space(id), T = TYPES[type];
  if (!T || !T.kinds.includes(s.o.kind) || (!s.admin && !T.staff)) notFound();
  const hide = s.admin ? [] : T.fields.filter((f) => f.admin).map((f) => f.k);
  return s.run(async (c) => (await c.query(`select id, name, data - $3::text[] as data from records where org_id=$1 and type=$2 and ($4='' or strpos(lower(name || ' ' || (data - $3::text[])::text), lower($4)) > 0) and (not $5 or coalesce(data->>'status','Active') <> all('{Left,Graduated}')) and ($6::uuid is null or id=$6) order by name limit 2000`, [id, type, hide, o.q ?? "", !!o.active, o.one ?? null])).rows);
}
export const monthOf = (m?: string) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(m ?? "") ? m! : new Date().toISOString().slice(0, 7));
