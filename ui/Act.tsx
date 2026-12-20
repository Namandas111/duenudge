"use client";
import { useState, useTransition } from "react";
import type { State } from "@/lib/actions";
export default function Act({ run, label, ask, cls = "btn ghost" }: { run: () => Promise<State | void>; label: string; ask?: string; cls?: string }) {
  const [busy, go] = useTransition();
  const [err, setErr] = useState("");
  return <><button className={cls} disabled={busy} onClick={() => { if (!ask || confirm(ask)) go(async () => { const r = await run(); setErr(r?.error ?? ""); }); }}>{busy ? "Working…" : label}</button>{err && <p className="err" role="alert">{err}</p>}</>;
}
