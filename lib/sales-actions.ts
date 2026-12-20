"use server";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { asUser, q } from "./db";
import { ip, limited, need } from "./auth";
import { CURRENCIES, FREE_OPEN } from "./nudge";
import { LEAD_STAGES, WAIT, type Stage } from "./sales";
import type { State } from "./actions";
const s = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const isMail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const isId = (i: string) => /^[0-9a-f-]{36}$/i.test(i);
const isToken = (t: string) => /^[\w-]{24}$/.test(t);
const token = () => randomBytes(18).toString("base64url");
const fresh = () => revalidatePath("/app", "layout");

export async function addLead(_: State, f: FormData): Promise<State> {
  const u = await need(), name = s(f, "name", 120), email = s(f, "email", 254).toLowerCase(), value = Math.round(Number(s(f, "value") || 0) * 100);
  if (!name || !isMail(email)) return { error: "Add a name and a valid email." };
  if (!(value >= 0 && value <= 1e12)) return { error: "Enter the value as a number." };
  const id = await asUser(u.id, async (c) => (await c.query("insert into leads(user_id,name,email,company,note,source,value,next_on) values($1,$2,$3,$4,$5,$6,$7,current_date) returning id", [u.id, name, email, s(f, "company", 120), s(f, "note", 2000), s(f, "source", 60), value])).rows[0].id);
  redirect(`/app/leads/${id}`);
}
export async function setStage(id: string, stage: Stage) {
  const u = await need();
  if (!isId(id) || !LEAD_STAGES.includes(stage)) return;
  await asUser(u.id, (c) => c.query("update leads set stage=$3, next_on=current_date + $4::int where id=$1 and user_id=$2", [id, u.id, stage, WAIT[stage]]));
  fresh();
}
/** Records a sent message and schedules the next one. A new lead becomes contacted. */
export async function leadSent(id: string) {
  const u = await need();
  if (!isId(id)) return;
  await asUser(u.id, async (c) => {
    const st = (await c.query("select stage from leads where id=$1 and user_id=$2", [id, u.id])).rows[0]?.stage as Stage | undefined;
    if (!st) return;
    const next: Stage = st === "new" ? "contacted" : st;
    await c.query("update leads set stage=$3, next_on=current_date + $4::int where id=$1 and user_id=$2", [id, u.id, next, next === "contacted" && st === "contacted" ? 10 : WAIT[next]]);
  });
  fresh();
}
export async function saveLead(id: string, _: State, f: FormData): Promise<State> {
  const u = await need(), next = s(f, "next_on"), value = Math.round(Number(s(f, "value") || 0) * 100);
  if (!isId(id) || (next && (!/^\d{4}-\d\d-\d\d$/.test(next) || isNaN(Date.parse(next)))) || !(value >= 0 && value <= 1e12)) return { error: "Check the date and value." };
  await asUser(u.id, (c) => c.query("update leads set note=$3, value=$4, next_on=$5 where id=$1 and user_id=$2", [id, u.id, s(f, "note", 2000), value, next || null]));
  fresh();
  return { ok: "Saved." };
}
export async function removeLead(id: string) {
  const u = await need();
  if (isId(id)) await asUser(u.id, (c) => c.query("delete from leads where id=$1 and user_id=$2", [id, u.id]));
  redirect("/app/leads");
}
export async function createQuote(_: State, f: FormData): Promise<State> {
  const u = await need(), number = s(f, "number", 40), client = s(f, "client", 120), email = s(f, "client_email", 254).toLowerCase(), cur = s(f, "currency"), until = s(f, "valid_until"), lead = s(f, "lead");
  if (!number || !client || !isMail(email)) return { error: "Add a quote number, client name and valid email." };
  if (!CURRENCIES.includes(cur) || !/^\d{4}-\d\d-\d\d$/.test(until) || isNaN(Date.parse(until)) || until < new Date().toISOString().slice(0, 10)) return { error: "Pick a currency and a future end date." };
  const qs = f.getAll("q"), rs = f.getAll("r");
  const items = f.getAll("d").slice(0, 50).map((d, i) => ({ d: String(d).trim().slice(0, 200), q: Number(qs[i]), r: Math.round(Number(rs[i]) * 100) }));
  if (!items.length || items.some((x) => !x.d || !(x.q > 0 && x.q <= 1e5) || !(x.r >= 0 && x.r <= 1e10))) return { error: "Each line needs a description, quantity and rate." };
  const total = items.reduce((a, x) => a + Math.round(x.q * x.r), 0);
  if (!(total > 0 && total <= 1e12)) return { error: "The total must be more than zero." };
  const r = await asUser(u.id, async (c) => {
    const { plan } = (await c.query("select plan from users where id=$1 for update", [u.id])).rows[0];
    if (plan === "free" && (await c.query("select count(*) n from quotes where user_id=$1 and signed_at is null and declined_at is null and valid_until >= current_date", [u.id])).rows[0].n >= FREE_OPEN) return "limit";
    const own = isId(lead) ? (await c.query("select id from leads where id=$1 and user_id=$2", [lead, u.id])).rows[0]?.id : null;
    const id = (await c.query("insert into quotes(user_id,lead_id,number,client_name,client_email,currency,items,total,valid_until,notes,token) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict do nothing returning id", [u.id, own ?? null, number, client, email, cur, JSON.stringify(items), total, until, s(f, "notes", 2000), token()])).rows[0]?.id as string | undefined;
    if (id && own) await c.query("update leads set stage='quoted', next_on=null, value=case when value=0 then $3 else value end where id=$1 and user_id=$2", [own, u.id, total]);
    return id;
  });
  if (r === "limit") return { error: `The free plan covers ${FREE_OPEN} open quotes at a time.` };
  if (!r) return { error: `You already have a quote numbered ${number}.` };
  redirect(`/app/quotes/${r}`);
}
export async function quoteSent(id: string) {
  const u = await need();
  if (isId(id)) await asUser(u.id, (c) => c.query("update quotes set touched_at=now() where id=$1 and user_id=$2", [id, u.id]));
  fresh();
}
export async function removeQuote(id: string) {
  const u = await need();
  if (isId(id)) await asUser(u.id, (c) => c.query("delete from quotes where id=$1 and user_id=$2", [id, u.id]));
  redirect("/app/quotes");
}
export async function invoiceQuote(id: string): Promise<State> {
  const u = await need();
  if (!isId(id)) return { error: "Quote not found." };
  const r = await asUser(u.id, async (c) => {
    const { plan } = (await c.query("select plan from users where id=$1 for update", [u.id])).rows[0];
    const k = (await c.query("select * from quotes where id=$1 and user_id=$2 and signed_at is not null and invoice_id is null", [id, u.id])).rows[0];
    if (!k) return { error: "Only a signed quote can become an invoice, and only once." };
    if (plan === "free" && (await c.query("select count(*) n from invoices where user_id=$1 and paid_at is null", [u.id])).rows[0].n >= FREE_OPEN) return { error: `The free plan covers ${FREE_OPEN} unpaid invoices at a time. Mark one paid or upgrade.` };
    const inv = (await c.query("insert into invoices(user_id,number,client_name,client_email,currency,items,total,issued,due,notes,token) values($1,$2,$3,$4,$5,$6,$7,current_date,current_date+14,$8,$9) on conflict do nothing returning id", [u.id, k.number, k.client_name, k.client_email, k.currency, JSON.stringify(k.items), k.total, `For signed quote ${k.number}.`, token()])).rows[0];
    if (!inv) return { error: `You already have an invoice numbered ${k.number}.` };
    await c.query("update quotes set invoice_id=$3 where id=$1 and user_id=$2", [id, u.id, inv.id]);
    return { id: inv.id as string };
  });
  if ("error" in r) return { error: r.error };
  redirect(`/app/inv/${r.id}`);
}
export async function savePage(_: State, f: FormData): Promise<State> {
  const u = await need(), slug = s(f, "slug", 40).toLowerCase(), on = f.get("page_on") === "on", business = s(f, "business", 120);
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return { error: "Use 3 to 40 letters, numbers or hyphens for the address." };
  if (on && !business) return { error: "Add your name or business before you publish." };
  const r = await q("update users set slug=$2, headline=$3, page_on=$4, business=$5 where id=$1 and not exists(select 1 from users where slug=$2 and id<>$1) returning id", [u.id, slug, s(f, "headline", 300), on, business]);
  if (!r.length) return { error: "That address is taken. Try another." };
  fresh();
  return { ok: on ? "Saved. Your page is live." : "Saved. Your page is off." };
}
export async function askReview(_: State, f: FormData): Promise<State> {
  const u = await need(), name = s(f, "client", 120), email = s(f, "client_email", 254).toLowerCase();
  if (!name || !isMail(email)) return { error: "Add the client's name and a valid email." };
  await asUser(u.id, (c) => c.query("insert into reviews(user_id,client_name,client_email,token) values($1,$2,$3,$4)", [u.id, name, email, token()]));
  fresh();
  return { ok: "Link ready below." };
}
export async function showReview(id: string, on: boolean) {
  const u = await need();
  if (isId(id)) await asUser(u.id, (c) => c.query("update reviews set shown=$3 where id=$1 and user_id=$2 and may_publish", [id, u.id, on]));
  fresh();
}
export async function removeReview(id: string) {
  const u = await need();
  if (isId(id)) await asUser(u.id, (c) => c.query("delete from reviews where id=$1 and user_id=$2", [id, u.id]));
  fresh();
}

// The actions below are used by clients who have no account.
export async function answerQuote(t: string, _: State, f: FormData): Promise<State> {
  const no = f.get("answer") === "no", who = s(f, "signed", 120);
  if (!isToken(t)) return { error: "Quote not found." };
  if (!no && (who.length < 2 || f.get("agree") !== "on")) return { error: "Type your full name and tick the box to accept." };
  if (await limited("quote:" + (await ip()), 20, 3600)) return { error: "Too many attempts. Try again later." };
  const [r] = await q("select answer_quote($1,$2) ok", [t, no ? "" : who]);
  if (!r.ok) return { error: "This quote is closed or has expired." };
  revalidatePath(`/q/${t}`);
  return { ok: no ? "Your answer was recorded." : "Accepted. Thank you." };
}
export async function enquire(slug: string, _: State, f: FormData): Promise<State> {
  const name = s(f, "name", 120), email = s(f, "email", 254).toLowerCase(), note = s(f, "note", 2000);
  if (s(f, "website")) return { ok: "Message sent." }; // Hidden field that only bots fill in.
  if (!name || !isMail(email) || note.length < 10) return { error: "Add your name, email and a few words about the project." };
  if ((await limited("enq:" + (await ip()), 5, 3600)) || (await limited("enq:" + slug, 100, 86400))) return { error: "Too many messages. Try again later." };
  const [r] = await q("select add_enquiry($1,$2,$3,$4,$5) ok", [slug, name, email, s(f, "company", 120), note]);
  return r.ok ? { ok: "Message sent. Replies go to the email you gave." } : { error: "This page is no longer available." };
}
export async function sendReview(t: string, _: State, f: FormData): Promise<State> {
  const name = s(f, "name", 120), body = s(f, "body", 1000), stars = Number(f.get("rating"));
  if (!isToken(t)) return { error: "Link not found." };
  if (!name || body.length < 10 || !(Number.isInteger(stars) && stars >= 1 && stars <= 5)) return { error: "Add your name, a rating and at least 10 characters." };
  if (await limited("review:" + (await ip()), 10, 3600)) return { error: "Too many attempts. Try again later." };
  const [r] = await q("select send_review($1,$2,$3,$4,$5) ok", [t, name, stars, body, f.get("publish") === "on"]);
  return r.ok ? { ok: "Thank you. Your review was sent." } : { error: "This review was already sent." };
}
