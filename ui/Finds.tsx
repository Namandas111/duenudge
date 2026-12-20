import { places, study, tidy } from "@/lib/find";
const MORE: [string, (q: string) => string, string][] = [
  ["MIT OpenCourseWare", (q) => `https://ocw.mit.edu/search/?q=${q}`, "Full university courses"], ["Open Textbook Library", (q) => `https://open.umn.edu/opentextbooks/textbooks?term=${q}`, "Peer-reviewed textbooks"],
  ["Khan Academy", (q) => `https://www.khanacademy.org/search?page_search_query=${q}`, "Video lessons and practice"], ["OpenStax", () => "https://openstax.org/subjects", "Free textbooks by subject"],
  ["NPTEL", () => "https://nptel.ac.in/courses", "Courses from India's IITs"], ["Internet Archive", (q) => `https://archive.org/search?query=${q}&and%5B%5D=mediatype%3A%22texts%22`, "Books to read or borrow"]];
export async function StudyFinds({ subject }: { subject: string }) {
  const s = tidy(subject), hits = await study(s), groups = [...new Set(hits?.map((h) => h.from))], enc = encodeURIComponent(s);
  return (<>{groups.length ? groups.map((g) => <section key={g}><h3>{g}</h3><ul className="finds">{hits!.filter((h) => h.from === g).map((h) => <li key={h.url}><a href={h.url} target="_blank" rel="noopener noreferrer">{h.title}</a>{h.about && <span>{h.about}</span>}</li>)}</ul></section>) : <p>Nothing matched that exact subject. Try a broader word, or search the free libraries below.</p>}
    <h3>Search these free libraries</h3><ul className="finds">{MORE.map(([n, u, a]) => <li key={n}><a href={u(enc)} target="_blank" rel="noopener noreferrer">{n}</a><span>{a}</span></li>)}</ul>
    <p className="small">Results from Wikibooks, Wikiversity and the Directory of Open Access Journals. Check with your teacher that a source fits your syllabus.</p></>);
}
export async function PlaceFinds({ city, n = 20 }: { city: string; n?: number }) {
  const r = await places(tidy(city));
  if (!r?.list.length) return <p>No places found for {tidy(city)}. Check the spelling, or add the country, such as &quot;Pokhara Nepal&quot;.</p>;
  return (<><p>Around <b>{r.name}</b>{r.about && ` (${r.about})`}, most-read places first.</p><ol className="places">{r.list.slice(0, n).map((p) => <li key={p.url}><a href={p.url} target="_blank" rel="noopener noreferrer">{p.title}</a><span>{p.about}</span><span className="mono">{p.km} km from the centre, <a href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=16/${p.lat}/${p.lon}`} target="_blank" rel="noopener noreferrer">open map</a></span></li>)}</ol>
    <p className="small">From Wikipedia contributors (<a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener">CC BY-SA</a>). Check opening hours before you go. <a href={`https://en.wikivoyage.org/w/index.php?search=${encodeURIComponent(r.name)}`} target="_blank" rel="noopener noreferrer">Travel guide for {r.name}</a></p></>);
}
