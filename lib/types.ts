export type Field = { k: string; l: string; t?: "text" | "email" | "tel" | "date" | "number" | "money" | "area" | "select" | "ref"; opts?: string[]; ref?: string; list?: boolean; admin?: boolean; req?: boolean };
export type Type = { one: string; many: string; label: string; kinds: ("business" | "school")[]; staff?: boolean; limited?: boolean; fields: Field[] };
const note: Field = { k: "note", l: "Notes", t: "area", admin: true }, both: Type["kinds"] = ["business", "school"];
const phone: Field = { k: "phone", l: "Phone", t: "tel", admin: true }, email: Field = { k: "email", l: "Email", t: "email", admin: true };
export const FREE_RECORDS = 50;
export const TYPES: Record<string, Type> = {
  student: { one: "Student", many: "Students", label: "Full name", kinds: ["school"], staff: true, limited: true, fields: [
    { k: "roll", l: "Admission number", list: true }, { k: "class", l: "Class or course", list: true, req: true }, { k: "section", l: "Section or year", list: true }, { k: "status", l: "Status", t: "select", opts: ["Active", "Graduated", "Left"], list: true },
    { k: "joined", l: "Joined", t: "date" }, { k: "guardian", l: "Guardian name", admin: true }, phone, email, note] },
  staff: { one: "Staff member", many: "Staff", label: "Full name", kinds: both, staff: true, limited: true, fields: [
    { k: "role", l: "Job title", list: true }, { k: "dept", l: "Department", list: true }, { k: "status", l: "Status", t: "select", opts: ["Active", "On leave", "Left"], list: true },
    { k: "salary", l: "Monthly salary", t: "money", admin: true }, { k: "joined", l: "Joined", t: "date" }, phone, email, note] },
  task: { one: "Task", many: "Tasks", label: "Task", kinds: both, staff: true, fields: [{ k: "staff", l: "Assigned to", t: "ref", ref: "staff", list: true }, { k: "due", l: "Due", t: "date", list: true }, { k: "priority", l: "Priority", t: "select", opts: ["Normal", "High", "Low"], list: true }, { k: "status", l: "Status", t: "select", opts: ["To do", "Doing", "Done"], list: true }, { k: "note", l: "Details", t: "area" }] },
  leave: { one: "Leave request", many: "Leave", label: "Reason", kinds: both, fields: [{ k: "staff", l: "Staff member", t: "ref", ref: "staff", list: true, req: true }, { k: "from", l: "From", t: "date", list: true, req: true }, { k: "to", l: "To", t: "date", list: true, req: true }, { k: "paid", l: "Type", t: "select", opts: ["Paid", "Unpaid"], list: true }, { k: "status", l: "Status", t: "select", opts: ["Requested", "Approved", "Declined"], list: true }] },
  item: { one: "Product", many: "Products", label: "Product name", kinds: ["business"], staff: true, limited: true, fields: [{ k: "sku", l: "SKU or barcode", list: true }, { k: "unit", l: "Unit", t: "select", opts: ["Piece", "Box", "Pack", "Kg", "Litre", "Metre"], list: true }, { k: "min", l: "Reorder when below", t: "number", list: true }, { k: "cost", l: "Cost price", t: "money", admin: true }, { k: "price", l: "Selling price", t: "money", admin: true }, { k: "supplier", l: "Supplier", t: "ref", ref: "supplier", admin: true }, note] },
  location: { one: "Location", many: "Locations", label: "Warehouse, aisle or shelf", kinds: ["business"], staff: true, fields: [{ k: "address", l: "Address or description", list: true }] },
  supplier: { one: "Supplier", many: "Suppliers", label: "Company", kinds: ["business"], fields: [{ k: "contact", l: "Contact person", list: true }, { ...phone, list: true }, { ...email, list: true }, note] },
};
export const INCOME = ["Tuition fees", "Sales", "Admission fees", "Grants and donations", "Transport fees", "Hostel fees", "Rent", "Other income"];
export const EXPENSE = ["Salaries", "Rent", "Utilities", "Supplies", "Stock purchases", "Maintenance", "Transport", "Marketing", "Events", "Equipment", "Taxes and fees", "Other expense"];
export const SPEND = ["Food", "Rent or hostel", "Travel", "Books and supplies", "Tuition", "Phone and internet", "Health", "Fun", "Other"];
export const MARKS = { P: "Present", A: "Absent", L: "Late", E: "Excused" } as const;
export type Graph = { n: { id: number; x: number; y: number; name: string; note: string }[]; e: [number, number][] };
/** Shortest walk between two places. Distances use the picture's real shape. */
export function route(g: Graph, from: number, to: number, ratio: number) {
  const at = new Map(g.n.map((p) => [p.id, p])), dist = new Map([[from, 0]]), prev = new Map<number, number>(), open = new Set([from]), done = new Set<number>();
  while (open.size) {
    const u = [...open].reduce((a, b) => (dist.get(a)! <= dist.get(b)! ? a : b));
    open.delete(u); done.add(u);
    if (u === to) { const path = [to]; while (path[0] !== from) path.unshift(prev.get(path[0])!); return path; }
    for (const [a, b] of g.e) {
      const v = a === u ? b : b === u ? a : null;
      if (v === null || done.has(v)) continue;
      const p = at.get(u)!, q = at.get(v)!, d = dist.get(u)! + Math.hypot((p.x - q.x) * ratio, p.y - q.y);
      if (d < (dist.get(v) ?? Infinity)) { dist.set(v, d); prev.set(v, u); open.add(v); }
    }
  }
  return null;
}
export function parseCsv(text: string) {
  const rows: string[][] = [[]]; let cell = "", quoted = false;
  const t = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === "," || c === "\n") { rows.at(-1)!.push(cell.trim()); cell = ""; if (c === "\n") rows.push([]); }
    else if (c !== "\r") cell += c;
  }
  rows.at(-1)!.push(cell.trim());
  return rows.filter((r) => r.some(Boolean));
}
