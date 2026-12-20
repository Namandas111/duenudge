import Triplicate from "@/ui/Triplicate";
import { billingOn } from "@/lib/dodo";
import { FREE_OPEN, PRICE, STAGES } from "@/lib/nudge";
export const metadata = { alternates: { canonical: "/" } };
export default function Home() {
  return (<>
    <section className="story">
      <Triplicate />
      <div className="panels">
        <div className="panel"><h1>Get overdue invoices paid.</h1><p>Duenudge keeps track of every lead, quote and invoice, and writes the next message. You send it from your own inbox.</p><a className="btn big" href="/signup">Start free</a></div>
        <div className="panel"><h2>Send an invoice clients can open</h2><p>Every invoice gets a private link with your payment details. You can see when it has been opened.</p></div>
        <div className="panel"><h2>Follow up without the dread</h2><p>When an invoice runs late, a polite message is ready to go. It gets firmer the longer you wait.</p></div>
        <div className="panel"><h2>Mark it paid and move on</h2><p>The reminders stop and the money comes off your overdue total.</p></div>
      </div>
    </section>
    <section className="band"><p className="stat"><b>59%</b> of small businesses have invoices more than 30 days overdue.</p><p>Source: <a href="https://quickbooks.intuit.com/r/small-business-data/small-business-late-payments-report-2026/" rel="noopener">QuickBooks, 2026 Small Business Late Payments Report</a></p></section>
    <section className="wrap"><h2>From first hello to repeat work</h2><p className="lead">Finding clients is the top challenge for 62% of freelancers (<a href="https://www.freelancermap.com/blog/major-challenges-survey/" rel="noopener">freelancermap, 2026</a>). These tools help you win the ones who get in touch.</p>
      <div className="path">
        <article><h3>Catch the lead</h3><p>Share one page with your pitch, your reviews and an enquiry form. Each enquiry lands in your lead list.</p></article>
        <article><h3>Send a quote they can sign</h3><p>Clients accept by typing their name. You see when they open it and when to follow up.</p></article>
        <article><h3>Turn it into an invoice</h3><p>One click copies a signed quote into an invoice.</p></article>
        <article><h3>Ask for a review</h3><p>Send a link when the job is done, then choose which reviews to show.</p></article>
      </div></section>
    <section className="wrap"><h2>More than invoices</h2>
      <div className="doors"><a className="slip" href="/for/business"><h3>Run your business</h3><p>Staff, payroll, tasks, stock and spending.</p></a><a className="slip canary" href="/for/schools"><h3>Run your school or college</h3><p>Students, staff, fees, accounts and campus maps.</p></a><a className="slip pink" href="/for/students"><h3>Get through your studies</h3><p>Spending, free study material, places to visit and career news.</p></a></div></section>
    <section className="wrap"><h2>Five messages, timed for you</h2><p className="lead">Edit any of them before you send.</p>
      <ol className="stages">{STAGES.map((s) => <li key={s.name} className={`slip ${s.copy}`}><b>{s.day < 0 ? `${-s.day} days before` : `Day ${s.day}`}</b><span>{s.name}</span></li>)}</ol></section>
    <section className="wrap two"><div><h2>Why your own inbox?</h2></div><div><p>Clients know your address, so your reminder sits in the same thread as the work. They reply to you, not to a robot.</p><p>Late fees are worked out for you and added to the message when your terms include them.</p></div></section>
    <section className="wrap" id="pricing"><h2>Pricing</h2>
      <div className="plans">
        <article className="slip white"><h3>Free</h3><p className="price">$0</p><ul><li>{FREE_OPEN} unpaid invoices and {FREE_OPEN} open quotes</li><li>One workspace for a business or school</li><li>50 each of staff, students and products</li><li>All student tools and daily news</li><li>Unlimited leads and reviews</li><li>Your own page with an enquiry form</li><li>All reminder and follow-up messages</li><li>Client links with a small Duenudge credit</li></ul><a className="btn" href="/signup">Start free</a></article>
        <article className="slip canary"><h3>Pro</h3><p className="price">${PRICE}<small> a month</small></p><ul><li>Unlimited invoices and quotes</li><li>Up to 20 workspaces, unlimited people and products</li><li>Everything in Free</li><li>Your page can appear in Google</li><li>No Duenudge credit on client links</li><li>CSV export</li></ul>{billingOn() ? <a className="btn" href="/app/upgrade">Go Pro</a> : <p><b>Opening soon.</b> Start free and upgrade later.</p>}</article>
      </div></section>
    <section className="wrap two"><div><h2>Free tools, no account</h2></div><ul className="links"><li><a href="/tools/late-fee-calculator">Work out a late fee</a></li><li><a href="/tools/overdue-invoice-email">Write an overdue invoice email</a></li><li><a href="/study">Find free study material</a></li><li><a href="/places">Find places to visit</a></li><li><a href="/tools/quote-follow-up-email">Follow up on a quote</a></li></ul></section>
  </>);
}
