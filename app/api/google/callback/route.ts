import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { me, startSession } from "@/lib/auth";
import { q } from "@/lib/db";
import { finish, googleOn, type Profile } from "@/lib/google";
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams, jar = await cookies();
  const [state, nonce, verifier, mode] = (jar.get("__Host-g")?.value ?? "").split(".");
  jar.set("__Host-g", "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
  if (!googleOn() || !state || p.get("state") !== state || !p.get("code")) redirect("/login?e=google");
  let g: Profile;
  try { g = await finish(p.get("code")!, nonce, verifier); } catch (e) { console.error(e); redirect("/login?e=google"); }
  const [known] = await q("select id,disabled from users where google_sub=$1", [g.sub]);
  if (mode === "link") {
    const u = await me();
    if (!u) redirect("/login");
    if (known && known.id !== u.id) redirect("/app/settings?e=taken");
    await q("update users set google_sub=$2, name=case when name='' then $3 else name end where id=$1", [u.id, g.sub, g.name]);
    redirect("/app/settings");
  }
  if (known?.disabled) redirect("/login?e=google");
  let id = known?.id;
  if (!id) {
    // Never merge into a password account by email: that email was not verified, so someone else may have made it.
    [{ id } = { id: undefined }] = await q("insert into users(email,google_sub,name,business) values($1,$2,$3,$3) on conflict do nothing returning id", [g.email, g.sub, g.name]);
    if (!id) redirect("/login?e=exists");
  }
  await startSession(id, "Google");
  redirect("/app");
}
