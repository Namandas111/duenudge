"use client";
import { useMemo, useState, type MouseEvent } from "react";
import type { State } from "@/lib/actions";
import { route, type Graph } from "@/lib/types";
type Mode = "look" | "place" | "path" | "link" | "erase";
const MODES: [Mode, string][] = [["look", "View"], ["place", "Add place"], ["path", "Add corner"], ["link", "Draw path"], ["erase", "Erase"]];
const HELP: Record<Mode, string> = { look: "Pick a start and a destination to see the way.", place: "Click the map where the place is, then name it.", path: "Click where a path turns or two paths meet.", link: "Click one point, then the next, to join them with a path.", erase: "Click a point to remove it and its paths." };
export default function CampusMap({ src, graph, save }: { src: string; graph: Graph; save?: (g: Graph) => Promise<State> }) {
  const [g, setG] = useState(graph), [mode, setMode] = useState<Mode>("look"), [sel, setSel] = useState<number | null>(null), [ratio, setRatio] = useState(1), [zoom, setZoom] = useState(1);
  const [from, setFrom] = useState(0), [to, setTo] = useState(0), [find, setFind] = useState(""), [msg, setMsg] = useState<State>(null), [dirty, setDirty] = useState(false);
  const spots = g.n.filter((p) => p.name).sort((a, b) => a.name.localeCompare(b.name)), at = new Map(g.n.map((p) => [p.id, p]));
  const way = useMemo(() => (from && to && from !== to && g.n.some((p) => p.id === from) && g.n.some((p) => p.id === to) ? route(g, from, to, ratio) : undefined), [g, from, to, ratio]);
  const put = (n: Graph) => { setG(n); setDirty(true); setMsg(null); };
  const add = (e: MouseEvent<HTMLDivElement>) => {
    if (mode !== "place" && mode !== "path") return;
    const b = e.currentTarget.getBoundingClientRect(), id = Math.max(0, ...g.n.map((p) => p.id)) + 1, pc = (v: number) => Math.round(Math.min(100, Math.max(0, v)) * 100) / 100;
    put({ ...g, n: [...g.n, { id, x: pc(((e.clientX - b.left) / b.width) * 100), y: pc(((e.clientY - b.top) / b.height) * 100), name: mode === "place" ? "New place" : "", note: "" }] });
    if (mode === "place") setSel(id);
  };
  const tap = (id: number) => {
    if (mode === "erase") { put({ n: g.n.filter((p) => p.id !== id), e: g.e.filter((x) => !x.includes(id)) }); setSel(null); return; }
    if (mode === "link" && sel && sel !== id) { if (!g.e.some((x) => x.includes(id) && x.includes(sel))) put({ ...g, e: [...g.e, [sel, id]] }); setSel(id); return; }
    setSel(id);
  };
  const cur = sel ? at.get(sel) : undefined, edit = (p: object) => put({ ...g, n: g.n.map((x) => (x.id === sel ? { ...x, ...p } : x)) });
  const pick = (v: number, set: (n: number) => void, l: string) => <label>{l}<select value={v} onChange={(e) => set(Number(e.target.value))}><option value={0}>Choose</option>{spots.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>;
  return (<div className="campus">
    {save && <div className="row" role="group" aria-label="Map tools">{MODES.map(([m, l]) => <button key={m} className={`btn ${m === mode ? "" : "ghost"}`} aria-pressed={m === mode} onClick={() => { setMode(m); setSel(null); }}>{l}</button>)}<button className="btn" disabled={!dirty} onClick={async () => { const r = await save(g); setMsg(r); if (r?.ok) setDirty(false); }}>Save map</button></div>}
    {save && <p>{HELP[mode]}{dirty && <b> You have unsaved changes.</b>} {msg && <span role="status" className={msg.error ? "err" : "ok"}>{msg.error ?? msg.ok}</span>}</p>}
    <div className="side"><div className="sheet" tabIndex={0} aria-label="Map"><div className={`plan m-${mode}`} style={{ width: `${zoom * 100}%` }} onClick={add}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Floor plan" ref={(i) => { if (i?.complete && i.naturalHeight) { const r = i.naturalWidth / i.naturalHeight; if (r !== ratio) setRatio(r); } }} onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{save && g.e.map(([a, b]) => { const p = at.get(a)!, q = at.get(b)!; return <line key={`${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="walk" />; })}{way && <polyline key={way.join()} className="way" pathLength={1} points={way.map((i) => `${at.get(i)!.x},${at.get(i)!.y}`).join(" ")} />}</svg>
      {g.n.filter((p) => p.name || (save && mode !== "look")).map((p) => <button key={p.id} className={`pin ${p.name ? "" : "dot"} ${p.id === sel || p.id === to ? "on" : ""} ${p.id === from ? "start" : ""}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} aria-label={p.name || "Path corner"} onClick={(e) => { e.stopPropagation(); tap(p.id); }}>{p.name && <span>{p.name}</span>}</button>)}
    </div></div>
    <div className="slip"><div className="row"><button className="btn ghost" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom(zoom - 0.5)}>−</button><button className="btn ghost" aria-label="Zoom in" disabled={zoom >= 3} onClick={() => setZoom(zoom + 0.5)}>+</button></div>
      {cur && cur.name !== "" && save && mode !== "look" ? <><label>Place name<input value={cur.name} maxLength={80} onChange={(e) => edit({ name: e.target.value || " " })} /></label><label>What visitors should know<textarea rows={3} value={cur.note} maxLength={300} onChange={(e) => edit({ note: e.target.value })} /></label></>
        : cur?.name ? <div><h3>{cur.name}</h3>{cur.note && <p className="prewrap">{cur.note}</p>}<button className="btn ghost" onClick={() => setTo(cur.id)}>Go here</button></div> : null}
      {pick(from, setFrom, "Start")}{pick(to, setTo, "Destination")}
      {way === null && <p className="err" role="status">No path joins these two places yet.</p>}{way && <p className="ok" role="status">Follow the line{way.some((i) => i !== from && i !== to && at.get(i)!.name) && `, passing ${way.filter((i) => i !== from && i !== to && at.get(i)!.name).map((i) => at.get(i)!.name).join(", ")}`}.</p>}
      <label>Find a place<input value={find} onChange={(e) => setFind(e.target.value)} /></label><ul className="dir">{spots.filter((p) => p.name.toLowerCase().includes(find.toLowerCase())).map((p) => <li key={p.id}><button onClick={() => { setSel(p.id); setTo(p.id); }}>{p.name}</button></li>)}</ul></div></div></div>);
}
