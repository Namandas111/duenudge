import { Suspense } from "react";
import { StudyFinds } from "@/ui/Finds";
import { ip, limited, me } from "@/lib/auth";
import { tidy } from "@/lib/find";
export const maxDuration = 30;
export const metadata = { title: "Find free study material", description: "Search free textbooks, lessons and open research papers for your course. No account needed.", alternates: { canonical: "/study" } };
export default async function P({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const s = tidy((await searchParams).q ?? (await me())?.course ?? ""), slow = !!s && (await limited("find:" + (await ip()), 40, 600));
  return (<div className="wrap"><h1>Find free study material</h1><p className="lead">Type a course or one topic. Narrow topics work best, such as &quot;organic chemistry&quot;.</p>
    <form className="finder"><label>Course or topic<input name="q" defaultValue={s} maxLength={80} required /></label><button className="btn">Search</button></form>
    {slow ? <p className="err">Too many searches. Wait ten minutes and try again.</p> : s && <Suspense key={s} fallback={<p role="status">Searching free libraries…</p>}><StudyFinds subject={s} /></Suspense>}</div>);
}
