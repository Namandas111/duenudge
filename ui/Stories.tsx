import type { Story } from "@/lib/news";
const ago = (d: Date) => { const h = Math.max(0, Math.round((Date.now() - d.getTime()) / 36e5)); return h < 1 ? "This hour" : h < 24 ? `${h} hour${h > 1 ? "s" : ""} ago` : `${Math.round(h / 24)} day${h >= 36 ? "s" : ""} ago`; };
export default function Stories({ items }: { items: Story[] }) {
  if (!items.length) return <p>No headlines matched right now. Try a broader topic, or check back in an hour.</p>;
  return (<><ul className="stories">{items.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.title}</a><span>{s.domain}, {ago(s.at)}</span></li>)}</ul>
    <p className="small">Headlines found by <a href="https://www.gdeltproject.org/" rel="noopener">The GDELT Project</a>. Each link opens the publisher&apos;s own site.</p></>);
}
