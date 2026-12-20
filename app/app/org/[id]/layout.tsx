import type { ReactNode } from "react";
import { space } from "@/lib/org";
import { TYPES } from "@/lib/types";
export default async function L({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params, { o, admin } = await space(id), b = `/app/org/${id}`;
  const order = o.kind === "school" ? ["student", "staff", "task", "leave"] : ["staff", "task", "leave", "item", "location", "supplier"];
  return (<><p className="crumb"><b>{o.name}</b></p><nav className="chips" aria-label="Workspace"><a href={b}>Overview</a>{order.filter((t) => admin || TYPES[t].staff).map((t) => <a key={t} href={`${b}/r/${t}`}>{TYPES[t].many}</a>)}{(admin || o.kind === "school") && <a href={`${b}/attendance`}>Attendance</a>}{o.kind === "business" && <a href={`${b}/stock`}>Stock</a>}{admin && <>{o.kind === "school" && <a href={`${b}/fees`}>Fees</a>}<a href={`${b}/payroll`}>Salaries</a><a href={`${b}/money`}>Money</a></>}<a href={`${b}/map`}>Maps</a><a href={`${b}/team`}>Access</a></nav>{children}</>);
}
