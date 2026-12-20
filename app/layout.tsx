import "@fontsource-variable/bricolage-grotesque/index.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./globals.css";
import "./sales.css";
import "./org.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { me } from "@/lib/auth";
import Cookies from "@/ui/Cookies";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: "Duenudge: win clients and get paid", template: "%s | Duenudge" },
  description: "Invoices, leads, staff, stock and school records in one place, with daily news and free study tools.",
  openGraph: { type: "website", siteName: "Duenudge" },
};
export default async function Root({ children }: { children: ReactNode }) {
  const u = await me();
  return (
    <html lang="en"><body>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top"><a className="logo" href="/">Duenudge</a>
        <nav aria-label="Main"><a href="/for/business">Business</a><a href="/for/schools">Schools</a><a href="/for/students">Students</a><a href="/news">News</a><a href="/#pricing">Pricing</a>{u ? <a className="btn" href="/app">My account</a> : <><a href="/login">Log in</a><a className="btn" href="/signup">Start free</a></>}</nav>
      </header>
      <main id="main">{children}</main>
      <footer className="foot"><span>Duenudge</span><a href="/for/business">Business</a><a href="/for/schools">Schools</a><a href="/for/students">Students</a><a href="/news">News</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></footer>
      <Cookies />
    </body></html>);
}
