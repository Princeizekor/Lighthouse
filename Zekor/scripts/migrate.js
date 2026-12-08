import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Pool } = pg;
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL before running migrations.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../database/migrations");

try {
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  const files = (await readdir(root)).filter((name) => name.endsWith(".sql")).sort();
  for (const name of files) {
    const done = await pool.query(`SELECT 1 FROM schema_migrations WHERE name=$1`, [name]);
    if (done.rowCount) continue;
    const sql = await readFile(path.join(root,name),"utf8");
    const client = await pool.connect();
    try { await client.query("BEGIN"); await client.query(sql); await client.query(`INSERT INTO schema_migrations(name) VALUES($1)`,[name]); await client.query("COMMIT"); }
    catch(error){await client.query("ROLLBACK");throw error}
    finally{client.release()}
    console.log(`Applied ${name}`);
  }
} finally { await pool.end(); }
