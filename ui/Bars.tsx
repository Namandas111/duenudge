import { money } from "@/lib/nudge";
export default function Bars({ rows, cur }: { rows: [string, number][]; cur: string }) {
  const xs = rows.filter((r) => r[1] > 0).sort((a, b) => b[1] - a[1]), top = xs[0]?.[1] ?? 1;
  return xs.length ? <dl className="bars">{xs.map(([l, n]) => <div key={l}><dt>{l}</dt><dd><i style={{ width: `${(n / top) * 100}%` }} /><span>{money(n, cur)}</span></dd></div>)}</dl> : <p>Nothing recorded this month.</p>;
}
