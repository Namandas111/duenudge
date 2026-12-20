import "server-only";
import { createHash, randomBytes } from "node:crypto";
export const googleOn = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
const callback = () => `${process.env.SITE_URL}/api/google/callback`;
export function begin(link: boolean) {
  const rnd = () => randomBytes(32).toString("base64url"), state = rnd(), nonce = rnd(), verifier = rnd();
  const p = new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, response_type: "code", scope: "openid email profile", redirect_uri: callback(), state, nonce, prompt: "select_account",
    code_challenge_method: "S256", code_challenge: createHash("sha256").update(verifier).digest("base64url") });
  return { url: `https://accounts.google.com/o/oauth2/v2/auth?${p}`, cookie: [state, nonce, verifier, link ? "link" : "login"].join(".") };
}
export type Profile = { sub: string; email: string; name: string };
/** Swaps the one-time code for an ID token straight from Google over TLS, then checks its claims. */
export async function finish(code: string, nonce: string, verifier: string): Promise<Profile> {
  const r = await fetch(process.env.GOOGLE_TOKEN_URL ?? "https://oauth2.googleapis.com/token", { method: "POST", signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: callback(), grant_type: "authorization_code", code_verifier: verifier }) });
  if (!r.ok) throw new Error(`Google token ${r.status}`);
  const c = JSON.parse(Buffer.from((await r.json()).id_token.split(".")[1], "base64url").toString());
  if (!["https://accounts.google.com", "accounts.google.com"].includes(c.iss) || c.aud !== process.env.GOOGLE_CLIENT_ID || c.exp * 1000 < Date.now() || c.nonce !== nonce || c.email_verified !== true || !c.sub || !c.email) throw new Error("Google token claims rejected");
  return { sub: c.sub, email: c.email.toLowerCase(), name: String(c.name ?? "").slice(0, 120) };
}
