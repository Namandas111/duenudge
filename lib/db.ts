import "server-only";
import { Pool, types, type PoolClient } from "pg";
import { attachDatabasePool } from "@vercel/functions";
types.setTypeParser(1082, (v) => v);
types.setTypeParser(20, Number);
const g = globalThis as unknown as { pool?: Pool };
function pool() {
  if (!g.pool) {
    g.pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    attachDatabasePool(g.pool);
  }
  return g.pool;
}
export const q = async (sql: string, p: unknown[] = []) => (await pool().query(sql, p)).rows;
/** Runs queries with row-level security scoped to one user. */
export async function asUser<T>(uid: string, fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try {
    await c.query("begin");
    await c.query("select set_config('app.uid', $1, true)", [uid]);
    const r = await fn(c);
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally { c.release(); }
}
