import { after } from "next/server";
import Stories from "@/ui/Stories";
import { ip, limited, me } from "@/lib/auth";
import { q } from "@/lib/db";
import { tidy } from "@/lib/find";
import { PLACES, TOPICS, forTopic, headlines, refresh } from "@/lib/news";
export const maxDuration = 60;
export const metadata = { title: "Today's business, career and education news", description: "Fresh headlines on business, technology, jobs, education and your own topics, by country. Free.", alternates: { canonical: "/news" } };
export default async function P({ searchParams }: { searchParams: Promise<{ topic?: string; in?: string; q?: string }> }) {
  const p = await searchParams, topic = Object.hasOwn(TOPICS, p.topic ?? "") ? p.topic! : "business", place = p.in && Object.hasOwn(PLACES, p.in) ? p.in : "", find = tidy(p.q ?? ""), u = await me();
  const load = () => refresh().catch((e) => console.error("news refresh", e));
  if ((await q("select 1 from news limit 1")).length) after(load); else await load();
  const slow = !!find && (await limited("news:" + (await ip()), 60, 600));
  const items = slow ? [] : find ? (place ? await headlines(find, place, 24) : await forTopic(find, 24)) : await headlines(TOPICS[topic][1], place, 24), link = (t: string, c: string) => `/news?topic=${t}${c && `&in=${c}`}`;
  return (<div className="wrap"><h1>Today&apos;s news</h1>
    <nav className="chips" aria-label="Topics">{Object.entries(TOPICS).map(([k, [l]]) => <a key={k} href={link(k, place)} aria-current={!find && k === topic ? "page" : undefined}>{l}</a>)}{u?.course && <a href={`/news?q=${encodeURIComponent(u.course)}`}>{u.course}</a>}{u?.career && <a href={`/news?q=${encodeURIComponent(u.career)}`}>{u.career}</a>}</nav>
    <form className="finder"><label>Your own topic<input name="q" defaultValue={find} maxLength={80} placeholder="Nursing, solar power, retail" /></label><label>About<select name="in" defaultValue={place}>{Object.entries(PLACES).map(([c, l]) => <option key={c} value={c}>{l}</option>)}</select></label><input type="hidden" name="topic" value={topic} /><button className="btn">Show news</button></form>
    <h2>{find || TOPICS[topic][0]}{place && `, ${PLACES[place]}`}</h2>{slow ? <p className="err">Too many searches. Wait ten minutes and try again.</p> : <Stories items={items} />}</div>);
}
