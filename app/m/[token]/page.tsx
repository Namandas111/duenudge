import { notFound } from "next/navigation";
import CampusMap from "@/ui/CampusMap";
import { q } from "@/lib/db";
export const metadata = { title: "Map", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function P({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, [m] = /^[\w-]{24}$/.test(token) ? await q("select name, org, graph from public_map($1, false)", [token]) : [];
  if (!m) notFound();
  return <div className="desk"><h1>{m.org}</h1><p className="lead">{m.name}</p><CampusMap src={`/api/map/${token}`} graph={m.graph} /></div>;
}
