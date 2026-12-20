import "server-only";
import { q } from "./db";
const UA = { "user-agent": `Duenudge/1.0 (${process.env.SITE_URL}/contact)` };
/** SOURCE_BASE is only set in tests, to replace the outside world. */
export const get = (url: string, ms = 8000) => fetch(process.env.SOURCE_BASE ? `${process.env.SOURCE_BASE}?u=${encodeURIComponent(url)}` : url, { headers: UA, signal: AbortSignal.timeout(ms), cache: "no-store" }).then((r) => { if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`); return r; });
async function cached<T>(key: string, days: number, fn: () => Promise<T | null>): Promise<T | null> {
  const [hit] = await q("select body, at > now() - make_interval(days => $2) fresh from cache where key=$1", [key, days]);
  if (hit?.fresh) return hit.body;
  try {
    const v = await fn();
    if (v) { await q("insert into cache(key,body) values($1,$2) on conflict (key) do update set body=excluded.body, at=now()", [key, JSON.stringify(v)]); return v; }
  } catch (e) { console.error("source failed", key, e); }
  return hit?.body ?? null;
}
export const tidy = (s: string) => s.trim().replace(/\s+/g, " ").slice(0, 80);
const wiki = (host: string, p: Record<string, string>) => get(`https://${host}/w/api.php?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...p })}`).then((r) => r.json());
export type Hit = { title: string; url: string; from: string; about: string };
export const study = (subject: string) => cached<Hit[]>("study:" + subject.toLowerCase(), 14, async () => {
  const site = async (host: string, from: string) => ((await wiki(host, { list: "search", srsearch: subject, srlimit: "8", srprop: "size" })).query?.search ?? []).filter((x: { size: number }) => x.size > 1500).slice(0, 6).map((x: { title: string }) => ({ title: x.title, url: `https://${host}/wiki/${encodeURIComponent(x.title.replaceAll(" ", "_"))}`, from, about: "" }));
  const papers = async () => ((await get(`https://doaj.org/api/search/articles/${encodeURIComponent(`bibjson.title:(${subject.replace(/[^\p{L}\p{N} ]/gu, " ")}) AND bibjson.journal.language:EN`)}?pageSize=8`).then((r) => r.json())).results ?? []).flatMap((x: { bibjson: { title: string; year?: string; journal?: { title?: string }; link?: { url: string }[] } }) => {
    const url = x.bibjson.link?.find((l) => /^https?:\/\//.test(l.url))?.url;
    return url ? [{ title: x.bibjson.title, url, from: "Open access papers", about: [x.bibjson.journal?.title, x.bibjson.year].filter(Boolean).join(", ") }] : [];
  });
  const all = await Promise.allSettled([site("en.wikibooks.org", "Free textbooks"), site("en.wikiversity.org", "Free lessons"), papers()]);
  all.forEach((r) => r.status === "rejected" && console.error("study source", r.reason));
  const hits = all.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  return hits.length ? hits : null;
});
export type Place = { title: string; about: string; url: string; km: number; lat: number; lon: number };
const SIGHT = /temple|museum|park\b|palace|fort\b|fortress|castle|monument|memorial|garden|lake|beach|zoo|aquarium|cathedral|church|mosque|stupa|shrine|monastery|tower|square|bridge|market|bazaar|gallery|theat|heritage|waterfall|hill|mountain|island|stadium|arena|planetarium|observatory|landmark|tourist|attraction|tomb|mausoleum|basilica|abbey|library|opera|amphitheat|ruins|archaeolog|statue|promenade|pier|reserve/i;
const NOT = /station|school|neighbou?rhood|district|company|electoral|constituency|\b(19|20)\d\d\b.*(attack|crash|fire)|bombing|ward of/i;
export const places = (city: string) => cached<{ name: string; about: string; list: Place[] }>("places:" + city.toLowerCase(), 30, async () => {
  type P = { title: string; index: number; description?: string; coordinates?: { lat: number; lon: number }[]; ns: number };
  const find = async (p: Record<string, string>) => (((await wiki("en.wikipedia.org", { generator: "search", prop: "coordinates|description", colimit: "max", ...p })).query?.pages ?? []) as P[]).filter((x) => x.coordinates?.[0]).sort((a, b) => a.index - b.index);
  const hits = await find({ gsrsearch: city, gsrlimit: "10" }), c = hits.find((x) => x.title.toLowerCase() === city.toLowerCase()) ?? hits.find((x) => /city|town|capital|municipality|village/i.test(x.description ?? "")) ?? hits[0];
  if (!c) return null;
  const { lat, lon } = c.coordinates![0], rad = Math.PI / 180;
  const near = await find({ gsrsearch: `nearcoord:20km,${lat},${lon}`, gsrlimit: "200", gsrqiprofile: "popular_inclinks_pv" });
  const list = near.filter((x) => x.title !== c.title && SIGHT.test(`${x.description} ${x.title}`) && !NOT.test(x.description ?? "")).slice(0, 20).map((x) => {
    const p = x.coordinates![0], a = Math.sin(((p.lat - lat) * rad) / 2) ** 2 + Math.cos(lat * rad) * Math.cos(p.lat * rad) * Math.sin(((p.lon - lon) * rad) / 2) ** 2;
    return { title: x.title, about: x.description ?? "", url: `https://en.wikipedia.org/wiki/${encodeURIComponent(x.title.replaceAll(" ", "_"))}`, km: Math.round(127420 * Math.asin(Math.sqrt(a))) / 10, lat: p.lat, lon: p.lon };
  });
  return { name: c.title, about: c.description ?? "", list };
});
