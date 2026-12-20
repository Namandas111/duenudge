import { createHash, timingSafeEqual } from "node:crypto";
import { refresh } from "@/lib/news";
export const maxDuration = 120;
const h = (s: string) => createHash("sha256").update(s).digest();
/** Called once a day by the Vercel schedule in vercel.json. */
export async function GET(req: Request) {
  const k = process.env.CRON_SECRET;
  if (!k || !timingSafeEqual(h(req.headers.get("authorization") ?? ""), h(`Bearer ${k}`))) return new Response("Not allowed", { status: 401 });
  return Response.json({ added: await refresh(8) });
}
