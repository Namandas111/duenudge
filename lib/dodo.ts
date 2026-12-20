import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
const base = () => (process.env.DODO_ENV === "live" ? "https://live.dodopayments.com" : "https://test.dodopayments.com");
export const billingOn = () => !!(process.env.DODO_API_KEY && process.env.DODO_PRODUCT_ID && process.env.DODO_WEBHOOK_KEY);
export async function dodo(path: string, body?: unknown) {
  const r = await fetch(base() + path, { method: "POST", headers: { authorization: `Bearer ${process.env.DODO_API_KEY}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`Dodo ${path} ${r.status}`);
  return r.json();
}
/** Standard Webhooks signature check. */
export function validSig(raw: string, id: string, ts: string, sig: string, secret: string) {
  if (!id || !/^\d+$/.test(ts) || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const want = createHmac("sha256", Buffer.from(secret.replace(/^whsec_/, ""), "base64")).update(`${id}.${ts}.${raw}`).digest();
  return sig.split(" ").some((s) => {
    const got = Buffer.from(s.replace(/^v1,/, ""), "base64");
    return s.startsWith("v1,") && got.length === want.length && timingSafeEqual(got, want);
  });
}
