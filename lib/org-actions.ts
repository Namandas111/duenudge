"use server";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { PoolClient } from "pg";
import { limited, need, sha } from "./auth";
import { asUser, q } from "./db";
import { adminSpace, isDay, isId, monthOf, space } from "./org";
import { CURRENCIES } from "./nudge";
import { EXPENSE, FREE_RECORDS, INCOME, MARKS, SPEND, TYPES, parseCsv, type Graph, type Type } from "./types";
import type { State } from "./actions";
const s = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const cents = (v: string) => Math.round(Number(v || 0) * 100);
const okSum = (n: number) => n > 0 && n <= 1e13;
const fresh = () => revalidatePath("/app/org", "layout");
const FULL = { error: `The free plan holds ${FREE_RECORDS} of each. The workspace owner can upgrade for more.` };

export async function createOrg(_: State, f: FormData): Promise<State> {
  const u = await need(), kind = s(f, "kind"), name = s(f, "name", 120), cur = s(f, "currency");
  if (!name || !["business", "school"].includes(kind) || !CURRENCIES.includes(cur)) return { error: "Add a name, type and currency." };
  const id = await asUser(u.id, async (c) => (await c.query("select create_org($1,$2,$3,$4) id", [kind, name, cur, s(f, "topic", 80)])).rows[0].id);
  if (!id) return { error: "The free plan covers one workspace. Upgrade to add another." };
  redirect(`/app/org/${id}`);
}
export async function saveOrg(id: string, _: State, f: FormData): Promise<State> {
  const { run } = await adminSpace(id), name = s(f, "name", 120);
  if (!name) return { error: "Add a name." };
  await run((c) => c.query("update orgs set name=$2, topic=$3 where id=$1", [id, name, s(f, "topic", 80)]));
  fresh(); return { ok: "Saved." };
}
export async function removeOrg(id: string, _: State, f: FormData): Promise<State> {
  const { run, o, u } = await adminSpace(id);
  if (o.owner !== u.id) return { error: "Only the owner can delete this workspace." };
  if (s(f, "name", 120) !== o.name) return { error: "That doesn't match the name." };
  await run((c) => c.query("delete from orgs where id=$1", [id]));
  redirect("/app/org");
}
export async function invite(id: string, _: State, f: FormData): Promise<State> {
  const { run } = await adminSpace(id), role = s(f, "role") === "admin" ? "admin" : "staff", t = randomBytes(24).toString("base64url");
  await run((c) => c.query("insert into invites values($1,$2,$3, now() + interval '7 days')", [sha(t), id, role]));
  return { ok: `Send this link to one person. It works once, for 7 days: ${process.env.SITE_URL}/join/${t}` };
}
export async function join(t: string): Promise<State> {
  const u = await need();
  if (await limited("join:" + u.id, 20, 3600)) return { error: "Too many attempts. Try again later." };
  const id = await asUser(u.id, async (c) => (await c.query("select join_org($1) id", [sha(t)])).rows[0].id);
  if (!id) return { error: "This invite was used or has expired. Ask for a new one." };
  redirect(`/app/org/${id}`);
}
export async function dropMember(id: string, uid: string) {
  const { run, o, u } = await space(id);
  if (!isId(uid) || uid === o.owner) return;
  await run((c) => c.query("delete from members where org_id=$1 and user_id=$2", [id, uid]));
  if (uid === u.id) redirect("/app/org");
  fresh();
}

/** Checks one record against its type. Money is stored in cents. */
async function clean(c: PoolClient, org: string, T: Type, get: (k: string) => string): Promise<{ name: string; data: Record<string, string | number> } | { error: string }> {
  const name = get("name").slice(0, 200), data: Record<string, string | number> = {};
  if (!name) return { error: `${T.label} is missing.` };
  for (const x of T.fields) {
    const v = get(x.k).slice(0, x.t === "area" ? 2000 : 200);
    if (!v) { if (x.req) return { error: `${x.l} is missing.` }; if (x.t === "select") data[x.k] = x.opts![0]; continue; }
    if (x.t === "money" || x.t === "number") { const n = x.t === "money" ? cents(v) : Number(v); if (!(n >= 0 && n <= 1e12)) return { error: `${x.l} must be a number.` }; data[x.k] = n; }
    else if (x.t === "date") { if (!isDay(v)) return { error: `${x.l} must be a date like 2026-12-31.` }; data[x.k] = v; }
    else if (x.t === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return { error: `${x.l} isn't a valid email.` };
    else if (x.t === "select") { const o = x.opts!.find((y) => y.toLowerCase() === v.toLowerCase()); if (!o) return { error: `${x.l} must be one of: ${x.opts!.join(", ")}.` }; data[x.k] = o; }
    else if (x.t === "ref") { if (!isId(v) || !(await c.query("select 1 from records where id=$1 and org_id=$2 and type=$3", [v, org, x.ref])).rowCount) return { error: `Pick a ${x.l.toLowerCase()} from the list.` }; data[x.k] = v; }
    else data[x.k] = v;
  }
  if (data.from && data.to && data.to < data.from) return { error: "The end date is before the start date." };
  return { name, data };
}
async function room(c: PoolClient, org: string, type: string, plan: string, add: number) {
  if (plan === "pro" || !TYPES[type].limited) return true;
  await c.query("select pg_advisory_xact_lock(hashtext($1))", [org + type]);
  return (await c.query("select count(*) n from records where org_id=$1 and type=$2", [org, type])).rows[0].n + add <= FREE_RECORDS;
}
const pick = (type: string, kind: "business" | "school") => { const T = TYPES[type]; return T?.kinds.includes(kind) ? T : null; };
export async function saveRecord(id: string, type: string, rid: string | null, _: State, f: FormData): Promise<State> {
  const { run, o } = await adminSpace(id), T = pick(type, o.kind);
  if (!T || (rid && !isId(rid))) return { error: "Not found." };
  const r = await run(async (c): Promise<State> => {
    const x = await clean(c, id, T, (k) => s(f, k, 2000));
    if ("error" in x) return x;
    if (rid) await c.query("update records set name=$4, data=$5 where id=$1 and org_id=$2 and type=$3", [rid, id, type, x.name, x.data]);
    else { if (!(await room(c, id, type, o.plan, 1))) return FULL; await c.query("insert into records(org_id,type,name,data) values($1,$2,$3,$4)", [id, type, x.name, x.data]); }
    return { ok: rid ? "Saved." : `${x.name} added.` };
  });
  fresh(); return r;
}
export async function importCsv(id: string, type: string, _: State, f: FormData): Promise<State> {
  const { run, o } = await adminSpace(id), T = pick(type, o.kind), file = f.get("file");
  if (!T || !(file instanceof File) || !file.size || file.size > 1e6) return { error: "Choose a CSV file under 1 MB." };
  const [head, ...rows] = parseCsv(await file.text()), norm = (x: string) => x.toLowerCase().replace(/[^a-z]/g, "");
  if (!head || !rows.length || rows.length > 2000) return { error: "The file needs a heading row and up to 2,000 rows." };
  const cols = new Map<string, number>(), usable = T.fields.filter((x) => x.t !== "ref");
  for (const [k, l] of [["name", T.label], ...usable.map((x) => [x.k, x.l])]) { const i = head.findIndex((h) => norm(h) === norm(k) || norm(h) === norm(l)); if (i >= 0) cols.set(k, i); }
  if (!cols.has("name")) return { error: `Add a column called "${T.label}".` };
  const r = await run(async (c): Promise<State> => {
    const out = [];
    for (const [i, row] of rows.entries()) { const x = await clean(c, id, { ...T, fields: usable }, (k) => row[cols.get(k) ?? -1] ?? ""); if ("error" in x) return { error: `Row ${i + 2}: ${x.error} Nothing was imported.` }; out.push(x); }
    if (!(await room(c, id, type, o.plan, out.length))) return FULL;
    await c.query("insert into records(org_id,type,name,data) select $1,$2,x->>'name',x->'data' from jsonb_array_elements($3::jsonb) x", [id, type, JSON.stringify(out)]);
    return { ok: `${out.length} added.` };
  });
  fresh(); return r;
}
export async function removeRecord(id: string, type: string, rid: string): Promise<State> {
  const { run } = await adminSpace(id);
  if (!isId(rid)) return { error: "Not found." };
  try { await run((c) => c.query("delete from records where id=$1 and org_id=$2 and type=$3", [rid, id, type])); }
  catch { return { error: "This location has stock history, so it can't be deleted." }; }
  redirect(`/app/org/${id}/r/${type}`);
}

export async function saveAttendance(id: string, type: string, day: string, _: State, f: FormData): Promise<State> {
  const { run, admin } = await space(id);
  if (!["student", "staff"].includes(type) || (type === "staff" && !admin) || !isDay(day) || day > new Date(Date.now() + 864e5).toISOString().slice(0, 10)) return { error: "Check the date." };
  const rows = [...f.entries()].filter(([k, v]) => isId(k) && String(v) in MARKS).slice(0, 2000);
  if (!rows.length) return { error: "Mark at least one person." };
  await run((c) => c.query("insert into attendance(org_id,person_id,on_date,status) select $1, r.id, $2::date, x.s from unnest($3::uuid[], $4::text[]) x(i,s) join records r on r.id=x.i and r.org_id=$1 and r.type=$5 on conflict (person_id,on_date) do update set status=excluded.status", [id, day, rows.map((x) => x[0]), rows.map((x) => String(x[1])), type]));
  fresh(); return { ok: `Saved ${rows.length} for ${day}.` };
}
export async function addLedger(id: string, _: State, f: FormData): Promise<State> {
  const { run } = await adminSpace(id), [kind, cat] = s(f, "category").split("|"), n = cents(s(f, "amount")), day = s(f, "on");
  if (!(kind === "income" ? INCOME : kind === "expense" ? EXPENSE : []).includes(cat)) return { error: "Pick a category." };
  if (!okSum(n) || !isDay(day)) return { error: "Enter an amount and date." };
  await run((c) => c.query("insert into ledger(org_id,kind,category,amount,on_date,note) values($1,$2,$3,$4,$5,$6)", [id, kind, cat, n, day, s(f, "note")]));
  fresh(); return { ok: "Added." };
}
/** Deleting an entry also reverses the fee payment or salary it came from. */
export async function removeLedger(id: string, lid: string) {
  const { run } = await adminSpace(id);
  if (isId(lid)) await run((c) => c.query("delete from ledger where id=$1 and org_id=$2", [lid, id]));
  fresh();
}
export async function paySalary(id: string, sid: string, m: string, _: State, f: FormData): Promise<State> {
  const { run } = await adminSpace(id), bonus = cents(s(f, "bonus")), deduct = cents(s(f, "deduct")), month = monthOf(m);
  if (!isId(sid) || !(bonus >= 0) || !(deduct >= 0)) return { error: "Check the amounts." };
  const r = await run(async (c): Promise<State> => {
    const p = (await c.query("select name, coalesce((data->>'salary')::bigint,0) base from records where id=$1 and org_id=$2 and type='staff' for update", [sid, id])).rows[0];
    if (!p) return { error: "Staff member not found." };
    const net = p.base + bonus - deduct;
    if (!okSum(net)) return { error: "Pay must be more than zero. Set a salary on the staff record." };
    if ((await c.query("select 1 from payroll where org_id=$1 and staff_id=$2 and month=$3", [id, sid, month])).rowCount) return { error: "Already paid for this month." };
    const l = (await c.query("insert into ledger(org_id,kind,category,amount,on_date,note) values($1,'expense','Salaries',$2,current_date,$3) returning id", [id, net, `${p.name}, ${month}`])).rows[0].id;
    await c.query("insert into payroll(org_id,staff_id,name,month,base,bonus,deduct,net,ledger_id) values($1,$2,$3,$4,$5,$6,$7,$8,$9)", [id, sid, p.name, month, p.base, bonus, deduct, net, l]);
    return { ok: "Recorded." };
  });
  fresh(); return r;
}
export async function addCharges(id: string, _: State, f: FormData): Promise<State> {
  const { run } = await adminSpace(id), who = s(f, "who"), title = s(f, "title", 120), n = cents(s(f, "amount")), due = s(f, "due");
  if (!title || !okSum(n) || !isDay(due)) return { error: "Add a fee name, amount and due date." };
  const one = isId(who) ? who : null, cls = who.startsWith("class:") ? who.slice(6) : null;
  if (!one && cls === null && who !== "all") return { error: "Choose who pays this fee." };
  const k = await run(async (c) => (await c.query("insert into charges(org_id,student_id,title,amount,due) select $1,id,$2,$3,$4 from records where org_id=$1 and type='student' and data->>'status'='Active' and ($5::uuid is null or id=$5) and ($6::text is null or data->>'class'=$6)", [id, title, n, due, one, cls])).rowCount);
  fresh(); return k ? { ok: `Fee added for ${k} student${k > 1 ? "s" : ""}.` } : { error: "No active students matched." };
}
export async function payCharge(id: string, cid: string, _: State, f: FormData): Promise<State> {
  const { run } = await adminSpace(id), n = cents(s(f, "amount"));
  if (!isId(cid) || !okSum(n)) return { error: "Enter an amount." };
  const r = await run(async (c): Promise<State> => {
    const x = (await c.query("select k.title, k.amount, r.name from charges k join records r on r.id=k.student_id where k.id=$1 and k.org_id=$2 for update of k", [cid, id])).rows[0];
    if (!x) return { error: "Fee not found." };
    const paid = Number((await c.query("select coalesce(sum(amount),0) p from ledger where ref=$1", [cid])).rows[0].p);
    if (n > x.amount - paid) return { error: "That's more than the balance." };
    await c.query("insert into ledger(org_id,kind,category,amount,on_date,note,ref) values($1,'income','Tuition fees',$2,current_date,$3,$4)", [id, n, `${x.name}: ${x.title}`, cid]);
    return { ok: "Payment recorded." };
  });
  fresh(); return r;
}
export async function removeCharge(id: string, cid: string): Promise<State> {
  const { run } = await adminSpace(id);
  if (!isId(cid)) return null;
  const paid = await run(async (c) => { if ((await c.query("select 1 from ledger where ref=$1", [cid])).rowCount) return true; await c.query("delete from charges where id=$1 and org_id=$2", [cid, id]); });
  fresh(); return paid ? { error: "Delete its payments under Money first." } : null;
}
export async function moveStock(id: string, _: State, f: FormData): Promise<State> {
  const { run, u, o } = await space(id), act = s(f, "act"), item = s(f, "item"), loc = s(f, "loc"), to = s(f, "to"), n = Math.round(Number(s(f, "qty")) * 100) / 100, note = s(f, "note");
  if (o.kind !== "business" || !["Receive", "Dispatch", "Transfer", "Count"].includes(act) || !isId(item) || !isId(loc)) return { error: "Choose an action, product and location." };
  if (!(act === "Count" ? n >= 0 : n > 0) || n > 1e9) return { error: "Enter a quantity." };
  if (act === "Transfer" && (!isId(to) || to === loc)) return { error: "Choose a different location to move to." };
  const r = await run(async (c): Promise<State> => {
    const ids = [item, loc, ...(act === "Transfer" ? [to] : [])];
    if ((await c.query("select count(*) n from records where org_id=$1 and ((id=$2 and type='item') or (id=any($3::uuid[]) and type='location'))", [id, item, ids.slice(1)])).rows[0].n !== ids.length) return { error: "Product or location not found." };
    // One change at a time per product, so two people cannot take the same last unit.
    await c.query("select pg_advisory_xact_lock(hashtext($1))", [item]);
    const have = Number((await c.query("select coalesce(sum(qty),0) n from moves where org_id=$1 and item_id=$2 and location_id=$3", [id, item, loc])).rows[0].n);
    if ((act === "Dispatch" || act === "Transfer") && n > have) return { error: `Only ${have} in that location.` };
    const put = (l: string, d: number) => c.query("insert into moves(org_id,item_id,location_id,qty,reason,note,by_id) values($1,$2,$3,$4,$5,$6,$7)", [id, item, l, d, act, note, u.id]);
    if (act === "Count") { if (n === have) return { ok: "Count matches. Nothing changed." }; await put(loc, n - have); }
    else { await put(loc, act === "Receive" ? n : -n); if (act === "Transfer") await put(to, n); }
    return { ok: "Stock updated." };
  });
  fresh(); return r;
}

export async function uploadMap(id: string, _: State, f: FormData): Promise<State> {
  const { run } = await adminSpace(id), name = s(f, "name", 80), file = f.get("image");
  if (!name || !(file instanceof Blob) || file.size > 3.5e6) return { error: "Add a name and an image." };
  const b = Buffer.from(await file.arrayBuffer());
  if (b.readUIntBE(0, 3) !== 0xffd8ff) return { error: "That file isn't a usable image." };
  const mid = await run(async (c) => (await c.query("select count(*) n from maps where org_id=$1", [id])).rows[0].n >= 20 ? null : (await c.query("insert into maps(org_id,name,image) values($1,$2,$3) returning id", [id, name, b])).rows[0].id);
  if (!mid) return { error: "A workspace can hold 20 maps." };
  redirect(`/app/org/${id}/map/${mid}`);
}
export async function saveGraph(id: string, mid: string, g: Graph): Promise<State> {
  const { run } = await adminSpace(id);
  if (!isId(mid) || !Array.isArray(g?.n) || !Array.isArray(g?.e) || g.n.length > 400 || g.e.length > 1200) return { error: "This map has too many points." };
  const pct = (v: unknown) => typeof v === "number" && v >= 0 && v <= 100;
  if (!g.n.every((p) => Number.isInteger(p.id) && pct(p.x) && pct(p.y))) return { error: "The map couldn't be read." };
  const ids = new Set(g.n.map((p) => p.id)), n = g.n.map((p) => ({ id: p.id, x: p.x, y: p.y, name: String(p.name ?? "").slice(0, 80), note: String(p.note ?? "").slice(0, 300) }));
  const e = g.e.filter((x) => Array.isArray(x) && ids.has(x[0]) && ids.has(x[1]) && x[0] !== x[1]).map((x) => [x[0], x[1]]);
  await run((c) => c.query("update maps set graph=$3 where id=$1 and org_id=$2", [mid, id, JSON.stringify({ n, e })]));
  fresh(); return { ok: "Map saved." };
}
export async function shareMap(id: string, mid: string, on: boolean) {
  const { run } = await adminSpace(id);
  if (isId(mid)) await run((c) => c.query("update maps set token=$3 where id=$1 and org_id=$2", [mid, id, on ? randomBytes(18).toString("base64url") : null]));
  fresh();
}
export async function removeMap(id: string, mid: string) {
  const { run } = await adminSpace(id);
  if (isId(mid)) await run((c) => c.query("delete from maps where id=$1 and org_id=$2", [mid, id]));
  redirect(`/app/org/${id}/map`);
}

export async function saveStudent(_: State, f: FormData): Promise<State> {
  const u = await need(), b = cents(s(f, "budget"));
  if (!(b >= 0 && b <= 1e12)) return { error: "Enter your budget as a number." };
  await q("update users set course=$2, career=$3, city=$4, budget=$5 where id=$1", [u.id, s(f, "course", 80), s(f, "career", 80), s(f, "city", 80), b]);
  revalidatePath("/app/student"); return { ok: "Saved." };
}
export async function addSpend(_: State, f: FormData): Promise<State> {
  const u = await need(), n = cents(s(f, "amount")), cat = s(f, "category"), day = s(f, "on");
  if (!okSum(n) || !SPEND.includes(cat) || !isDay(day)) return { error: "Enter an amount, category and date." };
  await asUser(u.id, (c) => c.query("insert into spend(user_id,amount,category,note,on_date) values($1,$2,$3,$4,$5)", [u.id, n, cat, s(f, "note"), day]));
  revalidatePath("/app/student"); return { ok: "Added." };
}
export async function removeSpend(sid: number) {
  const u = await need();
  if (Number.isInteger(sid)) await asUser(u.id, (c) => c.query("delete from spend where id=$1 and user_id=$2", [sid, u.id]));
  revalidatePath("/app/student");
}
