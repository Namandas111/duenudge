import "server-only";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { q } from "./db";
export type User = { id: string; email: string; role: string; plan: string; sub_id: string | null; customer_id: string | null; google_sub: string | null; has_pw: boolean; name: string; slug: string | null; headline: string; page_on: boolean; business: string; pay_info: string; currency: string; course: string; career: string; city: string };
const COOKIE = "__Host-dn";
const DAYS = 30;
export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const derive = (pw: string, salt: Buffer) => new Promise<Buffer>((ok, no) =>
  scrypt(pw, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));
export async function hash(pw: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(pw, salt)).toString("hex")}`;
}
const DUMMY = `${"0".repeat(32)}:${"0".repeat(128)}`;
export async function verify(pw: string, stored?: string) {
  const [s, h] = (stored ?? DUMMY).split(":");
  return timingSafeEqual(await derive(pw, Buffer.from(s, "hex")), Buffer.from(h, "hex")) && !!stored;
}
export const newCode = () => randomBytes(15).toString("hex").match(/.{6}/g)!.join("-");
/** A readable label such as "Chrome on macOS". The raw browser string is not stored. */
function deviceName(ua: string) {
  const b = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "Browser";
  const o = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "unknown device";
  return `${b} on ${o}`;
}
export async function startSession(uid: string, method = "Password") {
  const h = await headers(), device = deviceName(h.get("user-agent") ?? ""), country = (h.get("x-vercel-ip-country") ?? "").slice(0, 2);
  const t = randomBytes(32).toString("base64url");
  await q("delete from sessions where expires_at < now()");
  await q("insert into sessions(token_hash,user_id,expires_at,device,country) values($1,$2, now() + make_interval(days => $3),$4,$5)", [sha(t), uid, DAYS, device, country]);
  await q("insert into logins(user_id,method,device,country) values($1,$2,$3,$4)", [uid, method, device, country]);
  await q("delete from logins where user_id=$1 and at < now() - interval '1 year'", [uid]);
  await q("update users set last_login=now() where id=$1", [uid]);
  (await cookies()).set(COOKIE, t, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: DAYS * 86400 });
}
export async function sessionHash() { return sha((await cookies()).get(COOKIE)?.value ?? ""); }
export async function endSession() {
  const c = await cookies();
  const t = c.get(COOKIE)?.value;
  if (t) await q("delete from sessions where token_hash=$1", [sha(t)]);
  c.set(COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
}
export const me = cache(async (): Promise<User | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const [u] = await q("select u.id,u.email,u.role,u.plan,u.sub_id,u.customer_id,u.google_sub,u.pw_hash is not null has_pw,u.name,u.slug,u.headline,u.page_on,u.business,u.pay_info,u.currency,u.course,u.career,u.city from sessions s join users u on u.id=s.user_id where s.token_hash=$1 and s.expires_at>now() and not u.disabled", [sha(t)]);
  return u ?? null;
});
export async function need() { return (await me()) ?? redirect("/login"); }
export async function needAdmin() {
  const u = await me();
  if (u?.role !== "admin") notFound();
  return u;
}
/** True when the caller is over the limit. */
export async function limited(key: string, max: number, secs: number) {
  const [r] = await q("select hit($1,$2) n", [sha(key), secs]);
  return r.n > max;
}
export async function ip() { return (await headers()).get("x-real-ip") ?? "local"; }
