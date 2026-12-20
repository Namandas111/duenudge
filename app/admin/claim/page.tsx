import { notFound } from "next/navigation";
import Form from "@/ui/Form";
import { claimAdmin } from "@/lib/actions";
import { me } from "@/lib/auth";
import { q } from "@/lib/db";
export const metadata = { title: "Claim admin", robots: { index: false } };
export default async function P() {
  if (!(await me()) || !process.env.ADMIN_CLAIM_TOKEN || (await q("select 1 from users where role='admin'")).length) notFound();
  return <div className="narrow"><h1>Claim admin</h1><div className="slip"><Form action={claimAdmin} label="Make me the admin"><label>Claim token<input name="token" type="password" autoComplete="off" required /></label></Form></div></div>;
}
