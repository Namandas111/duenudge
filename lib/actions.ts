"use server";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { asUser, q } from "./db";
import { endSession, hash, ip, limited, me, need, needAdmin, newCode, sha, startSession, verify } from "./auth";
import { billingOn, dodo } from "./dodo";
import { CURRENCIES, FREE_OPEN, STAGES } from "./nudge";
export type State = { error?: string; ok?: string; code?: string } | null;
const s = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const mail = (f: FormData, k = "email") => s(f, k, 254).toLowerCase();
const isMail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const isDate = (d: string) => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d));
const isId = (i: string) => /^[0-9a-f-]{36}$/i.test(i);
const pw = (f: FormData, k = "password") => String(f.get(k) ?? "");
const badPw = (p: string) => (p.length < 10 || p.length > 200 ? "Use a password with at least 10 characters." : null);
const SLOW = { error: "Too many attempts. Wait 15 minutes and try again." };

export async function signup(_: State, f: FormData): Promise<State> {
  const email = mail(f), p = pw(f), bad = badPw(p);
  if (!isMail(email)) return { error: "Enter a valid email address." };
  if (bad) return { error: bad };
  if (f.get("terms") !== "on") return { error: "Please accept the terms to create an account." };
  if (await limited("signup:" + (await ip()), 10, 3600)) return SLOW;
  const code = newCode();
  const [u] = await q("insert into users(email,pw_hash,recovery_hash) values($1,$2,$3) on conflict do nothing returning id", [email, await hash(p), sha(code)]);
  if (!u) return { error: "That email already has an account. Log in instead." };
  await startSession(u.id);
  return { code };
}
export async function login(_: State, f: FormData): Promise<State> {
  const email = mail(f), from = await ip();
  if ((await limited("login:" + from, 30, 900)) || (await limited(`login:${from}:${email}`, 8, 900)) || (await limited("login:" + email, 60, 900))) return SLOW;
  const [u] = await q("select id,pw_hash,disabled from users where email=$1", [email]);
  if (!(await verify(pw(f).slice(0, 200), u?.pw_hash)) || u.disabled) return { error: "That email and password don't match." };
  await startSession(u.id);
  redirect("/app");
}
export async function reset(_: State, f: FormData): Promise<State> {
  const p = pw(f), bad = badPw(p);
  if (bad) return { error: bad };
  if (await limited("reset:" + (await ip()), 8, 900)) return SLOW;
  const code = newCode();
  const [u] = await q("update users set pw_hash=$1, recovery_hash=$2 where email=$3 and recovery_hash=$4 and not disabled returning id", [await hash(p), sha(code), mail(f), sha(s(f, "code").toLowerCase())]);
  if (!u) return { error: "That email and recovery code don't match." };
  await q("delete from sessions where user_id=$1", [u.id]);
  await startSession(u.id);
  return { code };
}
export async function logout() { await endSession(); redirect("/"); }

export async function createInvoice(_: State, f: FormData): Promise<State> {
  const u = await need();
  const number = s(f, "number", 40), client = s(f, "client", 120), email = mail(f, "client_email");
  const cur = s(f, "currency"), issued = s(f, "issued"), due = s(f, "due"), fee = Number(s(f, "fee") || 0);
  if (!number || !client) return { error: "Add an invoice number and a client name." };
  if (!isMail(email)) return { error: "Enter a valid client email." };
  if (!CURRENCIES.includes(cur) || !isDate(issued) || !isDate(due)) return { error: "Check the dates and currency." };
  if (due < issued) return { error: "The due date is before the issue date." };
  if (!(fee >= 0 && fee <= 10)) return { error: "Late fee must be between 0 and 10% a month." };
  const ds = f.getAll("d"), qs = f.getAll("q"), rs = f.getAll("r");
  const items = ds.slice(0, 50).map((d, i) => ({ d: String(d).trim().slice(0, 200), q: Number(qs[i]), r: Math.round(Number(rs[i]) * 100) })).filter((x) => x.d || x.r);
  if (!items.length || items.some((x) => !x.d || !(x.q > 0 && x.q <= 1e5) || !(x.r >= 0 && x.r <= 1e10))) return { error: "Each line needs a description, quantity and rate." };
  const total = items.reduce((a, x) => a + Math.round(x.q * x.r), 0);
  if (!(total > 0 && total <= 1e12)) return { error: "The total must be more than zero." };
  const r = await asUser(u.id, async (c) => {
    // Lock the user row so parallel requests cannot slip past the free limit.
    const { plan } = (await c.query("select plan from users where id=$1 for update", [u.id])).rows[0];
    if (plan === "free" && (await c.query("select count(*) n from invoices where user_id=$1 and paid_at is null", [u.id])).rows[0].n >= FREE_OPEN) return "limit";
    return (await c.query("insert into invoices(user_id,number,client_name,client_email,currency,items,total,issued,due,fee_pct,notes,token) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) on conflict do nothing returning id",
      [u.id, number, client, email, cur, JSON.stringify(items), total, issued, due, fee, s(f, "notes", 1000), randomBytes(18).toString("base64url")])).rows[0]?.id as string | undefined;
  });
  if (r === "limit") return { error: `The free plan covers ${FREE_OPEN} unpaid invoices at a time. Mark one paid or upgrade.` };
  if (!r) return { error: `You already have an invoice numbered ${number}.` };
  redirect(`/app/inv/${r}`);
}
export async function setPaid(id: string, paid: boolean): Promise<State> {
  const u = await need();
  if (!isId(id)) return { error: "Invoice not found." };
  const blocked = await asUser(u.id, async (c) => {
    const { plan } = (await c.query("select plan from users where id=$1 for update", [u.id])).rows[0];
    if (!paid && plan === "free" && (await c.query("select count(*) n from invoices where user_id=$1 and paid_at is null", [u.id])).rows[0].n >= FREE_OPEN) return true;
    await c.query("update invoices set paid_at = case when $3 then now() end where id=$1 and user_id=$2", [id, u.id, paid]);
  });
  if (blocked) return { error: `The free plan covers ${FREE_OPEN} unpaid invoices at a time.` };
  revalidatePath("/app", "layout");
  return null;
}
export async function removeInvoice(id: string) {
  const u = await need();
  if (isId(id)) await asUser(u.id, (c) => c.query("delete from invoices where id=$1 and user_id=$2", [id, u.id]));
  redirect("/app");
}
export async function logNudge(id: string, stage: number) {
  const u = await need();
  if (!isId(id) || !Number.isInteger(stage) || !STAGES[stage]) return;
  await asUser(u.id, (c) => c.query("insert into nudges(invoice_id,user_id,stage) select id,user_id,$3 from invoices where id=$1 and user_id=$2 on conflict do nothing", [id, u.id, stage]));
  revalidatePath("/app", "layout");
}
export async function saveProfile(_: State, f: FormData): Promise<State> {
  const u = await need(), cur = s(f, "currency");
  if (!CURRENCIES.includes(cur)) return { error: "Pick a currency." };
  await q("update users set business=$2, pay_info=$3, currency=$4 where id=$1", [u.id, s(f, "business", 120), s(f, "pay_info", 1000), cur]);
  revalidatePath("/app", "layout");
  return { ok: "Saved." };
}
export async function changePw(_: State, f: FormData): Promise<State> {
  const u = await need(), bad = badPw(pw(f, "next"));
  if (bad) return { error: bad };
  if (await limited("pw:" + u.id, 8, 900)) return SLOW;
  const [r] = await q("select pw_hash from users where id=$1", [u.id]);
  if (!(await verify(pw(f).slice(0, 200), r.pw_hash))) return { error: "Your current password is wrong." };
  await q("update users set pw_hash=$2 where id=$1", [u.id, await hash(pw(f, "next"))]);
  await q("delete from sessions where user_id=$1", [u.id]);
  await startSession(u.id);
  return { ok: "Password changed. Other devices were logged out." };
}
export async function removeAccount(_: State, f: FormData): Promise<State> {
  const u = await need();
  if (await limited("pw:" + u.id, 8, 900)) return SLOW;
  if (u.plan === "pro" && u.sub_id) return { error: "Cancel your Pro subscription first, so you aren't billed again." };
  const [r] = await q("select pw_hash from users where id=$1", [u.id]);
  if (!(await verify(pw(f).slice(0, 200), r.pw_hash))) return { error: "That password is wrong." };
  await endSession();
  await q("delete from users where id=$1", [u.id]);
  redirect("/");
}
export async function checkout(): Promise<State> {
  const u = await need();
  if (!billingOn()) return { error: "Paid plans aren't open yet." };
  if (u.plan === "pro") return { error: "You're already on Pro." };
  let url: string;
  try {
    url = (await dodo("/checkouts", { product_cart: [{ product_id: process.env.DODO_PRODUCT_ID, quantity: 1 }], customer: { email: u.email, name: u.business || u.email }, metadata: { user_id: u.id }, return_url: `${process.env.SITE_URL}/app/upgrade?done=1` })).checkout_url;
    if (!url) throw new Error("no checkout url");
  } catch (e) { console.error(e); return { error: "The payment page didn't open. Try again in a minute." }; }
  redirect(url);
}
export async function portal(): Promise<State> {
  const u = await need();
  if (!u.customer_id) return { error: "No subscription found on this account." };
  let url: string;
  try { url = (await dodo(`/customers/${encodeURIComponent(u.customer_id)}/customer-portal/session`)).link; }
  catch (e) { console.error(e); return { error: "The billing page didn't open. Try again in a minute." }; }
  redirect(url);
}
export async function contact(_: State, f: FormData): Promise<State> {
  const email = mail(f), body = s(f, "body", 3000);
  if (!isMail(email) || body.length < 10) return { error: "Add your email and a message of at least 10 characters." };
  if (await limited("contact:" + (await ip()), 5, 3600)) return SLOW;
  await q("insert into messages(email,body) values($1,$2)", [email, body]);
  return { ok: "Message received. Replies go to the email you gave." };
}
export async function claimAdmin(_: State, f: FormData): Promise<State> {
  const u = await me(), want = process.env.ADMIN_CLAIM_TOKEN;
  if (!u || !want) return { error: "Not available." };
  if (await limited("claim:" + (await ip()), 5, 3600)) return SLOW;
  if (sha(s(f, "token")) !== sha(want)) return { error: "That token is wrong." };
  const r = await q("update users set role='admin' where id=$1 and not exists(select 1 from users where role='admin') returning id", [u.id]);
  if (!r.length) return { error: "Not available." };
  redirect("/admin");
}
export async function adminPlan(id: string, pro: boolean) {
  await needAdmin();
  if (isId(id)) await q("update users set plan=$2, plan_source='admin' where id=$1 and sub_id is null", [id, pro ? "pro" : "free"]);
  revalidatePath("/admin");
}
export async function adminDisable(id: string, off: boolean) {
  await needAdmin();
  if (isId(id)) {
    await q("update users set disabled=$2 where id=$1 and role<>'admin'", [id, off]);
    if (off) await q("delete from sessions s using users u where u.id=s.user_id and u.id=$1 and u.disabled", [id]);
  }
  revalidatePath("/admin");
}
export async function adminDropMessage(id: number) {
  await needAdmin();
  if (Number.isInteger(id)) await q("delete from messages where id=$1", [id]);
  revalidatePath("/admin");
}
