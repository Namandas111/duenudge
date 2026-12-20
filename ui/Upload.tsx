"use client";
import { useActionState, useState, startTransition } from "react";
import type { State } from "@/lib/actions";
export default function Upload({ action }: { action: (p: State, f: FormData) => Promise<State> }) {
  const [st, run, busy] = useActionState(action, null), [err, setErr] = useState("");
  return (<form onSubmit={async (e) => {
    e.preventDefault(); setErr("");
    const f = new FormData(e.currentTarget), file = f.get("image") as File;
    try {
      const pic = await createImageBitmap(file), k = Math.min(1, 2600 / Math.max(pic.width, pic.height)), c = document.createElement("canvas");
      c.width = Math.round(pic.width * k); c.height = Math.round(pic.height * k);
      const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(pic, 0, 0, c.width, c.height);
      f.set("image", await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no()), "image/jpeg", 0.85)), "map.jpg");
    } catch { setErr("That file couldn't be read. Use a PNG, JPG or WebP image."); return; }
    startTransition(() => run(f));
  }}>
    <label>Map name<input name="name" maxLength={80} placeholder="Main building, ground floor" required /></label>
    <label>Blueprint or floor plan (PNG, JPG or WebP)<input name="image" type="file" accept="image/png,image/jpeg,image/webp" required /></label>
    <p className="small">If your plan is a PDF, export the page as an image first.</p>
    {(err || st?.error) && <p className="err" role="alert">{err || st?.error}</p>}<button className="btn" disabled={busy}>{busy ? "Uploading…" : "Upload map"}</button></form>);
}
