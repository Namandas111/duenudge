export const CURRENCIES = ["USD", "EUR", "GBP", "INR", "NPR", "AUD", "CAD", "SGD", "AED"];
export const PRICE = 12;
export const FREE_OPEN = 3;
export const STAGES = [
  { day: -3, name: "Heads-up", copy: "white" },
  { day: 1, name: "Friendly", copy: "white" },
  { day: 7, name: "Direct", copy: "canary" },
  { day: 14, name: "Firm", copy: "canary" },
  { day: 30, name: "Final notice", copy: "pink" },
] as const;
export const money = (cents: number, cur: string) => new Intl.NumberFormat("en-US", { style: "currency", currency: cur }).format(cents / 100);
export const today = () => new Date().toISOString().slice(0, 10);
export const daysLate = (due: string, on = today()) => Math.round((Date.parse(on) - Date.parse(due)) / 864e5);
export const nice = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
/** Simple interest, monthly rate charged pro rata per day on a 30-day month. */
export const lateFee = (cents: number, pct: number, days: number) => (days > 0 ? Math.round((cents * (pct / 100) * days) / 30) : 0);
/** Latest stage already reached, or -1. */
export const stageFor = (late: number) => STAGES.findLastIndex((s) => late >= s.day);
export type Draft = { stage: number; client: string; number: string; amount: string; due: string; late: number; fee?: string; total?: string; link?: string; from: string };
export function draft(d: Draft) {
  const n = `invoice ${d.number}`, hi = `Hi ${d.client},`, link = d.link ? `\n\nView it here: ${d.link}` : "";
  const ago = `${d.late} day${d.late === 1 ? "" : "s"}`;
  const fee = d.fee ? `\n\nOur terms include a late fee, which is ${d.fee} so far. That brings the balance to ${d.total}.` : "";
  const t = [
    [`Invoice ${d.number} is due ${d.due}`, `A quick heads-up that ${n} for ${d.amount} is due on ${d.due}. If anything is missing for your side to process it, let me know now and I'll sort it out.`],
    [`Invoice ${d.number} was due ${d.due}`, `Just checking that ${n} for ${d.amount} reached you. It was due on ${d.due}, so it may have slipped through. If payment is already on its way, please ignore this.`],
    [`Overdue: invoice ${d.number} (${d.amount})`, `${n[0].toUpperCase() + n.slice(1)} for ${d.amount} is now ${ago} past due. Could you tell me which date it will be paid? If something is holding it up, reply and we can fix it.${fee}`],
    [`Second notice: invoice ${d.number}, ${ago} overdue`, `I haven't had a payment or a date for ${n}. The ${d.amount} was due on ${d.due} and is ${ago} late. Please pay it this week, or reply with a confirmed payment date.${fee}`],
    [`Final notice: invoice ${d.number}`, `${n[0].toUpperCase() + n.slice(1)} for ${d.amount} is ${ago} overdue and earlier reminders have gone unanswered. Please pay within 7 days. After that I will pause any open work and look at formal recovery options.${fee}`],
  ][d.stage];
  return { subject: t[0], body: `${hi}\n\n${t[1]}${link}\n\nThanks,\n${d.from}` };
}
