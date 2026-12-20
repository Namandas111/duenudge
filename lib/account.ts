"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { endSession, hash, need, newCode, sessionHash, sha } from "./auth";
import { q } from "./db";
import type { State } from "./actions";
export async function addPassword(_: State, f: FormData): Promise<State> {
  const u = await need(), p = String(f.get("password") ?? "");
  if (u.has_pw) return { error: "This account already has a password." };
  if (p.length < 10 || p.length > 200) return { error: "Use a password with at least 10 characters." };
  const code = newCode();
  await q("update users set pw_hash=$2, recovery_hash=$3 where id=$1 and pw_hash is null", [u.id, await hash(p), sha(code)]);
  return { code };
}
export async function removeGoogleAccount(_: State, f: FormData): Promise<State> {
  const u = await need();
  if (u.has_pw) return { error: "Use your password to delete this account." };
  if (u.plan === "pro" && u.sub_id) return { error: "Cancel your Pro subscription first, so you aren't billed again." };
  if (String(f.get("email") ?? "").trim().toLowerCase() !== u.email) return { error: "That doesn't match your email." };
  await endSession();
  await q("delete from users where id=$1", [u.id]);
  redirect("/");
}
/** Ends one login, or every login except this one when no id is given. */
export async function endLogin(id: number | null) {
  const u = await need();
  await q("delete from sessions where user_id=$1 and token_hash<>$2 and ($3::bigint is null or id=$3)", [u.id, await sessionHash(), id]);
  revalidatePath("/app/settings");
}
