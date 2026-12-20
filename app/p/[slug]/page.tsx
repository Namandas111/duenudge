import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import Form from "@/ui/Form";
import { q } from "@/lib/db";
import { enquire } from "@/lib/sales-actions";
type Props = { params: Promise<{ slug: string }> };
const load = cache(async (slug: string) => (/^[a-z0-9-]{3,40}$/.test(slug) ? (await q("select public_page($1) r", [slug]))[0].r : null));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params, r = await load(slug);
  return r ? { title: r.business, description: r.headline || undefined, alternates: { canonical: `/p/${slug}` }, robots: { index: r.plan === "pro" } } : {};
}
export default async function P({ params }: Props) {
  const { slug } = await params, r = await load(slug);
  if (!r) notFound();
  return (<div className="wrap two profile"><div><h1>{r.business}</h1>{r.headline && <p className="lead prewrap">{r.headline}</p>}
    {r.reviews.length > 0 && <><h2>What clients say</h2>{r.reviews.map((x: { n: string; s: number; b: string }, i: number) => <blockquote key={i}><p className="prewrap">{x.b}</p><footer>{x.n}, {x.s} out of 5</footer></blockquote>)}</>}</div>
    <div><div className="slip"><h2>Tell me about your project</h2><Form action={enquire.bind(null, slug)} label="Send enquiry">
      <label>Your name<input name="name" autoComplete="name" maxLength={120} required /></label><label>Email<input name="email" type="email" autoComplete="email" required /></label><label>Company (optional)<input name="company" autoComplete="organization" maxLength={120} /></label>
      <label>What do you need?<textarea name="note" rows={6} minLength={10} maxLength={2000} required /></label>
      <label className="trap" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label><p className="small">Your details go only to {r.business}. Never send passwords or card numbers here.</p></Form></div>
      {r.plan === "free" && <p style={{ marginTop: "1rem" }}><a href="/">Page by Duenudge</a></p>}</div></div>);
}
