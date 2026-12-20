import QuoteMail from "@/ui/QuoteMail";
export const metadata = { title: "Quote follow-up email generator", description: "Write a polite follow-up to a quote that hasn't been answered. Free, no account needed.", alternates: { canonical: "/tools/quote-follow-up-email" } };
export default function P() { return <div className="wrap"><h1>Quote follow-up email generator</h1><p className="lead">Fill in what you know, then copy the message. Nothing you type here leaves your browser.</p><QuoteMail />
  <h2>When should you follow up?</h2><p>Two or three days after you send the quote is a good start. Ask one clear question, and offer to change the scope before you offer a discount.</p><p><a className="btn" href="/signup">Send quotes clients can sign</a></p></div>; }
