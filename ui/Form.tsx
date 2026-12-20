"use client";
import { useActionState, type ReactNode } from "react";
import type { State } from "@/lib/actions";
export default function Form({ action, label, children, cls = "" }: { action: (p: State, f: FormData) => Promise<State>; label: string; children?: ReactNode; cls?: string }) {
  const [st, run, busy] = useActionState(action, null);
  if (st?.code) return (
    <div className="codebox" role="status">
      <h2>Save your recovery code</h2>
      <p>This is the only way back in if you forget your password. We can't show it again.</p>
      <output>{st.code}</output>
      <button type="button" className="btn ghost" onClick={() => navigator.clipboard.writeText(st.code!)}>Copy code</button>{" "}
      <a className="btn" href="/app">I saved it, continue</a>
    </div>);
  return (
    <form action={run} className={cls}>
      {children}
      {st?.error && <p className="err" role="alert">{st.error}</p>}
      {st?.ok && <p className="ok" role="status">{st.ok}</p>}
      <button className="btn" disabled={busy}>{busy ? "Working…" : label}</button>
    </form>);
}
