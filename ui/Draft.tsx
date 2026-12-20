"use client";
import { useState } from "react";
export default function Draft({ to, subject, body, sent, label = "Mark as sent" }: { to: string; subject: string; body: string; sent?: () => Promise<unknown>; label?: string }) {
  const [text, setText] = useState(body), [sub, setSub] = useState(subject), [note, setNote] = useState("");
  return (
    <div className="draft">
      <label>Subject<input value={sub} onChange={(e) => setSub(e.target.value)} /></label>
      <label>Message<textarea rows={11} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <div className="row">
        <a className="btn" href={`mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(text)}`}>Open in my email</a>
        <button className="btn ghost" onClick={async () => { await navigator.clipboard.writeText(`${sub}\n\n${text}`); setNote("Copied."); }}>Copy</button>
        {sent && <button className="btn ghost" onClick={async () => { await sent(); setNote("Saved."); }}>{label}</button>}
        <span role="status">{note}</span>
      </div>
    </div>);
}
