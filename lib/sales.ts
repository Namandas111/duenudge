export const LEAD_STAGES = ["new", "contacted", "quoted", "won", "lost"] as const;
export type Stage = (typeof LEAD_STAGES)[number];
export const LABEL: Record<Stage, string> = { new: "New", contacted: "Contacted", quoted: "Quoted", won: "Won", lost: "Lost" };
/** Days until the next message is due once a lead is in this stage. */
export const WAIT: Record<Stage, number | null> = { new: 0, contacted: 4, quoted: 3, won: 90, lost: null };
export const QUOTE_WAIT = 3;
const sign = (body: string, to: string, from: string) => `Hi ${to},\n\n${body}\n\nThanks,\n${from}`;
export function leadDraft(stage: Stage, to: string, from: string) {
  const [subject, body] = ({
    new: ["Thanks for getting in touch", "Thanks for your message. I'd like to understand the project before I suggest anything.\n\nCould you tell me what you need, when you need it by, and the budget you have in mind? If a call is easier, send me two times that suit you."],
    contacted: ["Following up on your project", "I wanted to check whether you're still planning this project. If the timing has changed, that's fine. Tell me when to get back in touch and I will."],
    quoted: ["Any questions about the quote?", "I wanted to check whether you have any questions about the quote I sent. If the scope or budget isn't right, tell me what to change and I'll update it."],
    won: ["How is it going?", "It's been a few months since we worked together, so I wanted to ask how things are going. Is there anything you'd like improved, or a new project coming up that I could help with?"],
    lost: ["Keeping in touch", "Thanks again for considering me. If your plans change or a new project comes up, I'd be glad to hear from you."],
  } as const)[stage];
  return { subject, body: sign(body, to, from) };
}
export function quoteDraft(k: { to: string; from: string; number: string; amount: string; until: string; link?: string; opened: boolean; first: boolean }) {
  const link = k.link ? `\n\nSee it here: ${k.link}` : "";
  if (k.first) return { subject: `Quote ${k.number}`, body: sign(`Here is the quote we discussed. It comes to ${k.amount} and is valid until ${k.until}. You can accept it online by typing your name.${link}\n\nIf you'd like anything changed, reply and I'll update it.`, k.to, k.from) };
  return { subject: `Following up on quote ${k.number}`, body: sign(`${k.opened ? "I hope you've had a chance to look through the quote" : "I wanted to make sure the quote reached you"}. It comes to ${k.amount} and is valid until ${k.until}.${link}\n\nIs there anything you'd like me to explain or change before you decide?`, k.to, k.from) };
}
export const reviewDraft = (to: string, from: string, link: string) => ({ subject: "Would you leave a short review?", body: sign(`I enjoyed working with you. Would you write a few honest lines about how it went? It takes about two minutes and helps new clients decide.\n\n${link}`, to, from) });
