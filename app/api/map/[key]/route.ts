import { me } from "@/lib/auth";
import { asUser, q } from "@/lib/db";
export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  let img: Buffer | undefined;
  if (/^[\w-]{24}$/.test(key)) img = (await q("select image from public_map($1, true)", [key]))[0]?.image;
  else if (/^[0-9a-f-]{36}$/i.test(key)) { const u = await me(); if (u) img = await asUser(u.id, async (c) => (await c.query("select image from maps where id=$1", [key])).rows[0]?.image); }
  return img ? new Response(new Uint8Array(img), { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=300", "content-security-policy": "default-src 'none'" } }) : new Response("Not found", { status: 404 });
}
