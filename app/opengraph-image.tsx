import { ImageResponse } from "next/og";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Duenudge: get overdue invoices paid";
export default function Og() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f8e27e", color: "#1d2f7a", padding: 80 }}><div style={{ fontSize: 44 }}>Duenudge</div><div style={{ fontSize: 118, lineHeight: 1, letterSpacing: -4 }}>Get overdue invoices paid.</div></div>, size);
}
