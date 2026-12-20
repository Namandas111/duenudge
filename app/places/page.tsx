import { Suspense } from "react";
import { PlaceFinds } from "@/ui/Finds";
import { ip, limited, me } from "@/lib/auth";
import { tidy } from "@/lib/find";
export const maxDuration = 30;
export const metadata = { title: "Top places to visit near you", description: "Find well-known museums, parks, temples and landmarks around any city, with distance and a map link. Free.", alternates: { canonical: "/places" } };
export default async function P({ searchParams }: { searchParams: Promise<{ city?: string }> }) {
  const s = tidy((await searchParams).city ?? (await me())?.city ?? ""), slow = !!s && (await limited("find:" + (await ip()), 40, 600));
  return (<div className="wrap"><h1>Top places to visit</h1><p className="lead">Enter a city to see its best-known sights within 20 km.</p>
    <form className="finder"><label>City<input name="city" defaultValue={s} maxLength={80} required /></label><button className="btn">Find places</button></form>
    {slow ? <p className="err">Too many searches. Wait ten minutes and try again.</p> : s && <Suspense key={s} fallback={<p role="status">Looking around {s}…</p>}><PlaceFinds city={s} /></Suspense>}</div>);
}
