import { q } from "@/lib/db";
import { validSig } from "@/lib/dodo";
const UUID = /^[0-9a-f-]{36}$/i;
export async function POST(req: Request) {
  const key = process.env.DODO_WEBHOOK_KEY;
  if (!key) return new Response("off", { status: 503 });
  const raw = await req.text();
  const h = (n: string) => req.headers.get(n) ?? "";
  const id = h("webhook-id");
  if (!validSig(raw, id, h("webhook-timestamp"), h("webhook-signature"), key)) return new Response("bad signature", { status: 401 });
  const e = JSON.parse(raw), d = e.data;
  if (!String(e.type).startsWith("subscription.") || d?.product_id !== process.env.DODO_PRODUCT_ID) return new Response("ignored");
  if ((await q("select 1 from events where id=$1", [id])).length) return new Response("seen");
  const uid = UUID.test(d.metadata?.user_id ?? "") ? d.metadata.user_id : null;
  // Newest event wins, so late or repeated deliveries cannot undo a newer state.
  await q(`update users set plan=$1, plan_source='dodo', sub_id=$2, customer_id=$3, plan_ts=$4
    where (sub_id=$2 or id=$5::uuid) and (plan_ts is null or plan_ts <= $4) and ($1='pro' or sub_id=$2)`,
    [d.status === "active" ? "pro" : "free", d.subscription_id, d.customer?.customer_id ?? null, e.timestamp, uid]);
  await q("insert into events(id) values($1) on conflict do nothing", [id]);
  return new Response("ok");
}
