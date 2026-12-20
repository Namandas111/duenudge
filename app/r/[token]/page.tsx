import { notFound } from "next/navigation";
import Form from "@/ui/Form";
import { q } from "@/lib/db";
import { sendReview } from "@/lib/sales-actions";
export const metadata = { title: "Leave a review", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function P({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[\w-]{24}$/.test(token)) notFound();
  const [{ r }] = await q("select review_ask($1) r", [token]);
  if (!r) notFound();
  return (<div className="narrow"><h1>Review {r.business}</h1>{r.done ? <p>This review was sent. Thank you.</p> : <div className="slip"><Form action={sendReview.bind(null, token)} label="Send review">
    <label>Your name<input name="name" defaultValue={r.name} maxLength={120} required /></label>
    <label>Rating<select name="rating" defaultValue="" required><option value="" disabled>Choose</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} out of 5</option>)}</select></label>
    <label>How did it go? Be honest.<textarea name="body" rows={6} minLength={10} maxLength={1000} required /></label>
    <label className="check"><input name="publish" type="checkbox" /><span>{r.business} may show this review and my name in public.</span></label></Form></div>}</div>);
}
