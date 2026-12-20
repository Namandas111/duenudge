import type { ReactNode } from "react";
import { need } from "@/lib/auth";
import { logout } from "@/lib/actions";
export const metadata = { title: "My account", robots: { index: false } };
export default async function L({ children }: { children: ReactNode }) {
  const u = await need();
  return <div className="desk"><nav className="row" aria-label="Account"><a href="/app">Today</a><a href="/app/leads">Leads</a><a href="/app/quotes">Quotes</a><a href="/app/page">Page and reviews</a><a href="/app/org">Workspaces</a><a href="/app/student">Student</a><a href="/news">News</a><a href="/app/settings">Settings</a><a href="/app/upgrade">{u.plan === "pro" ? "Pro plan" : "Upgrade"}</a>{u.role === "admin" && <a href="/admin">Admin</a>}<form action={logout}><button className="btn ghost">Log out</button></form></nav>{children}</div>;
}
