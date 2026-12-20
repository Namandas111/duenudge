"use client";
import { useEffect, useState } from "react";
export default function Cookies() {
  const [show, set] = useState(false);
  useEffect(() => set(!document.cookie.includes("dn_note=1")), []);
  if (!show) return null;
  return (
    <aside className="cookies" aria-label="Cookie notice">
      <p>Login cookies only. No tracking. <a href="/privacy#cookies">Details</a></p>
      <button className="btn" onClick={() => { document.cookie = "dn_note=1; path=/; max-age=31536000; samesite=lax; secure"; set(false); }}>Got it</button>
    </aside>);
}
