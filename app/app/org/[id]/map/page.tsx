import Upload from "@/ui/Upload";
import { space } from "@/lib/org";
import { uploadMap } from "@/lib/org-actions";
export const metadata = { title: "Maps" };
export default async function P({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { admin, run } = await space(id), rows = await run(async (c) => (await c.query("select id, name, token is not null shared, jsonb_array_length(graph->'n') n from maps where org_id=$1 order by name", [id])).rows);
  return (<><h1>Maps</h1>{rows.length ? <ul className="todo">{rows.map((m) => <li key={m.id} className="slip"><span><b>{m.name}</b>{m.shared && ", shared by link"}</span><a className="btn" href={`/app/org/${id}/map/${m.id}`}>Open</a></li>)}</ul> : <p>{admin ? "Upload a blueprint, mark the rooms and draw the paths. Anyone can then find their way." : "No maps yet."}</p>}
    {admin && <><h2>Upload a blueprint</h2><div className="slip"><Upload action={uploadMap.bind(null, id)} /></div></>}</>);
}
