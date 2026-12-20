import { notFound } from "next/navigation";
import Act from "@/ui/Act";
import CampusMap from "@/ui/CampusMap";
import { isId, space } from "@/lib/org";
import { removeMap, saveGraph, shareMap } from "@/lib/org-actions";
export default async function P({ params }: { params: Promise<{ id: string; mid: string }> }) {
  const { id, mid } = await params, { admin, run } = await space(id), m = isId(mid) && (await run(async (c) => (await c.query("select name, graph, token from maps where id=$1 and org_id=$2", [mid, id])).rows[0]));
  if (!m) notFound();
  const link = `${process.env.SITE_URL}/m/${m.token}`;
  return (<><div className="row between"><h1>{m.name}</h1>{admin && <div className="row"><Act run={shareMap.bind(null, id, mid, !m.token)} label={m.token ? "Stop sharing" : "Share with visitors"} ask={m.token ? undefined : "Anyone with the link will see this plan. Leave out security details. Share it?"} /><Act run={removeMap.bind(null, id, mid)} label="Delete" ask="Delete this map? This can't be undone." /></div>}</div>{admin && m.token && <p>Visitor link: <a className="prewrap" href={link}>{link}</a></p>}<CampusMap src={`/api/map/${mid}`} graph={m.graph} save={admin ? saveGraph.bind(null, id, mid) : undefined} /></>);
}
