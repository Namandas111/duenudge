import { money } from "@/lib/nudge";
export default function Lines({ items, cur }: { items: { d: string; q: number; r: number }[]; cur: string }) {
  return <div className="tbl"><table><thead><tr><th>Description</th><th className="num">Qty</th><th className="num">Rate</th><th className="num">Amount</th></tr></thead><tbody>{items.map((x, i) => <tr key={i}><td>{x.d}</td><td className="num">{x.q}</td><td className="num">{money(x.r, cur)}</td><td className="num">{money(Math.round(x.q * x.r), cur)}</td></tr>)}</tbody></table></div>;
}
