import "server-only";
import { inflateRawSync } from "node:zlib";
import { q } from "./db";
import { get } from "./find";
export const TOPICS: Record<string, [string, string]> = {
  business: ["Business", "business OR economy OR economic OR stocks OR markets OR startup OR inflation OR investment OR profit OR revenue OR trade OR bank"],
  technology: ["Technology", '"artificial intelligence" OR technology OR software OR cybersecurity OR smartphone OR chip OR startup OR robot'],
  education: ["Education", "education OR university OR college OR school OR students OR scholarship OR exam OR curriculum"],
  jobs: ["Jobs", "hiring OR jobs OR employment OR layoffs OR workforce OR recruitment OR internship OR salaries"],
  health: ["Health", "health OR medical OR hospital OR vaccine OR disease OR doctors"],
  science: ["Science", "scientists OR research OR space OR NASA OR climate OR physics OR discovery"],
  sport: ["Sport", "cricket OR football OR tennis OR olympics OR championship OR tournament"],
};
/** Country codes used by GDELT (FIPS). */
export const PLACES: Record<string, string> = { "": "Worldwide", IN: "India", NP: "Nepal", US: "United States", UK: "United Kingdom", CA: "Canada", AS: "Australia", AE: "UAE", SN: "Singapore" };
const HINTS: [RegExp, string][] = [
  [/comput|software|\bit\b|bca|mca|program|data|cyber|\bai\b/i, 'software OR "artificial intelligence" OR cybersecurity OR programming OR developers'],
  [/medic|mbbs|nurs|pharma|dent|health/i, "medical OR hospital OR nursing OR doctors OR drug OR clinical"],
  [/law|llb|legal/i, "court OR lawyer OR legal OR judge OR legislation"],
  [/business|bba|mba|commerce|manage|market|financ|account|econom/i, "business OR finance OR marketing OR economy OR accounting"],
  [/civil|architect|construct/i, "construction OR infrastructure OR architecture OR bridge OR housing"],
  [/mechanic|automob|aero/i, "automotive OR aerospace OR manufacturing OR engineering OR aviation"],
  [/electr|energy/i, "electricity OR semiconductor OR electronics OR renewable OR battery"],
  [/agri|farm/i, "agriculture OR farmers OR crop OR farming"],
  [/educat|teach|b\.?ed/i, "teachers OR education OR classroom OR curriculum"],
  [/design|art|fashion|media|journal/i, "design OR fashion OR artist OR film OR journalism"],
  [/bio|chem|phys|science|environment/i, "scientists OR research OR laboratory OR climate"],
  [/hotel|hospital\b|tour|travel/i, "tourism OR hotel OR airline OR travel"],
];
const TRUST = ["reuters.com", "apnews.com", "bbc.com", "bbc.co.uk", "theguardian.com", "cnbc.com", "aljazeera.com", "npr.org", "cnn.com", "thehindu.com", "livemint.com", "economictimes.indiatimes.com", "timesofindia.indiatimes.com", "indianexpress.com", "hindustantimes.com", "business-standard.com", "ndtv.com", "moneycontrol.com", "kathmandupost.com", "myrepublica.nagariknetwork.com", "thehimalayantimes.com", "techcrunch.com", "theverge.com", "wired.com", "sciencedaily.com", "phys.org", "nature.com", "abc.net.au", "cbc.ca", "straitstimes.com", "gulfnews.com", "fortune.com", "forbes.com", "independent.co.uk", "news.sky.com"];
export type Story = { url: string; title: string; domain: string; at: Date };
/** Newest headlines for a search, known news outlets first, without copies, stock exchange notices or more than four from one site. */
export async function headlines(search: string, place = "", n = 12): Promise<Story[]> {
  return q(`select url,title,domain,at from (select *, row_number() over (partition by domain order by at desc, url) k from (select distinct on (lower(title)) url,title,domain,at, domain = any($4) t from news where tsv @@ websearch_to_tsquery('english',$1) and ($2='' or $2 = any(places)) and at > now() - interval '4 days' and title !~ '^(EQS|DGAP|PTA)-' order by lower(title), domain = any($4) desc, at desc) x) y where k <= 4 order by (at > now() - interval '36 hours') desc, t desc, at desc limit $3`, [search, place, n, TRUST]);
}
export async function forTopic(text: string, n = 8) {
  const plain = text.replace(/["\-]/g, " ").replace(/\b(or|bachelor|master|degree|of|in|the|and)\b/gi, " ").trim(), hint = HINTS.filter(([re]) => re.test(text)).map((x) => x[1]).join(" OR ");
  const first = plain ? await headlines(`"${plain}"`, "", n) : [];
  if (first.length >= n || !hint) return first.length ? first : plain ? headlines(plain, "", n) : [];
  const seen = new Set(first.map((x) => x.url));
  return [...first, ...(await headlines(hint, "", n)).filter((x) => !seen.has(x.url))].slice(0, n);
}
const entity = (s: string) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
function parse(zip: Buffer) {
  if (zip.readUInt32LE(0) !== 0x04034b50) throw new Error("not a zip");
  const text = inflateRawSync(zip.subarray(30 + zip.readUInt16LE(26) + zip.readUInt16LE(28)), { maxOutputLength: 2e8 }).toString("utf8");
  const out = new Map<string, { t: string; d: string; p: string[] }>();
  for (const line of text.split("\n")) {
    const c = line.split("\t"), raw = c[26]?.match(/<PAGE_TITLE>(.*?)<\/PAGE_TITLE>/)?.[1], url = c[4];
    if (!raw || !/^https?:\/\/\S{5,600}$/.test(url ?? "")) continue;
    let t: string; try { t = entity(raw).replace(/[\0-\x1f]/g, " ").replace(/\s+/g, " ").trim(); } catch { continue; }
    if (t.length >= 25 && t.length <= 220) out.set(url, { t, d: (c[3] ?? "").slice(0, 100), p: [...new Set((c[9] ?? "").split(";").map((x) => x.split("#")[2]).filter((x) => x && x in PLACES))] });
  }
  return out;
}
/** Loads up to `max` quarter-hour files not seen yet: the latest one, then one per hour back through the day. */
export async function refresh(max = 2) {
  const base = "https://storage.googleapis.com/data.gdeltproject.org/gdeltv2/";
  const [last] = await q("select max(at) > now() - interval '15 minutes' recent from news_runs");
  if (last.recent && max < 5) return 0;
  const stamp = (await get(base + "lastupdate.txt").then((r) => r.text())).match(/(\d{14})\.gkg\.csv/)?.[1];
  if (!stamp) throw new Error("no news file listed");
  const t0 = Date.parse(`${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}T${stamp.slice(8, 10)}:${stamp.slice(10, 12)}:00Z`);
  const want = Array.from({ length: 24 }, (_, h) => { const d = new Date(t0 - h * 36e5); if (h) d.setUTCMinutes(0); return d.toISOString().replace(/\D/g, "").slice(0, 14); });
  const seen = new Set((await q("select file from news_runs where file = any($1)", [want])).map((r) => r.file));
  let n = 0;
  for (const file of want.filter((f) => !seen.has(f)).slice(0, max)) {
    if (!(await q("insert into news_runs(file) values($1) on conflict do nothing returning 1", [file])).length) continue;
    try {
      const rows = [...parse(Buffer.from(await (await get(`${base}${file}.gkg.csv.zip`, 25000)).arrayBuffer()))], at = `${file.slice(0, 4)}-${file.slice(4, 6)}-${file.slice(6, 8)}T${file.slice(8, 10)}:${file.slice(10, 12)}:00Z`;
      await q("insert into news(url,title,domain,places,at) select x->>'u',x->>'t',x->>'d',array(select jsonb_array_elements_text(x->'p')),$2 from jsonb_array_elements($1::jsonb) x on conflict do nothing", [JSON.stringify(rows.map(([u, v]) => ({ u, ...v }))), at]);
      n += rows.length;
    } catch (e) { console.error("news file", file, e); }
  }
  await q("delete from news where at < now() - interval '5 days'");
  await q("delete from news_runs where at < now() - interval '7 days'");
  return n;
}
