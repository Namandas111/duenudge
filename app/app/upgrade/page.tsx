import Act from "@/ui/Act";
import { checkout, portal } from "@/lib/actions";
import { need } from "@/lib/auth";
import { billingOn } from "@/lib/dodo";
import { FREE_OPEN, PRICE } from "@/lib/nudge";
export default async function P({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const u = await need(), { done } = await searchParams;
  if (u.plan === "pro") return <><h1>You're on Pro</h1><p>Unlimited invoices and quotes, CSV export and no Duenudge credit on client links.</p>{u.customer_id && <Act run={portal} label="Manage billing" />}</>;
  return (<><h1>Go Pro</h1>{done && <p role="status">If you finished paying, Pro switches on within a minute. Refresh this page to check.</p>}
    <div className="slip canary" style={{ maxWidth: "28rem" }}><p className="price">${PRICE}<small> a month</small></p><p>The free plan covers {FREE_OPEN} unpaid invoices and {FREE_OPEN} open quotes, plus one workspace with 50 of each record. Pro has no limit, adds CSV export and removes the Duenudge credit. Cancel any time.</p>{billingOn() ? <Act run={checkout} label="Continue to payment" cls="btn" /> : <p><b>Paid plans aren't open yet.</b> Nothing to do for now.</p>}</div></>);
}
