import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { bootstrapLocalDatabase } from "./local-bootstrap.js";

const { Pool } = pg;
const globalForDb = globalThis;
const migrationRoot = path.join(process.cwd(), "database", "migrations");

async function migrateEmbedded(database) {
  await database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  const files = (await readdir(migrationRoot)).filter((name) => name.endsWith(".sql")).sort();
  for (const name of files) {
    const applied = await database.query("SELECT 1 FROM schema_migrations WHERE name=$1", [name]);
    if (applied.rows.length) continue;
    const sql = await readFile(path.join(migrationRoot, name), "utf8");
    await database.transaction(async (transaction) => {
      await transaction.exec(sql);
      await transaction.query("INSERT INTO schema_migrations (name) VALUES ($1)", [name]);
    });
  }
}

async function createAdapter() {
  if (process.env.DATABASE_URL) {
    return {
      kind: "postgres",
      database: new Pool({
        connectionString: process.env.DATABASE_URL,
        max: process.env.NODE_ENV === "production" ? 10 : 5,
        connectionTimeoutMillis: 5000,
        ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: true } : undefined,
      }),
    };
  }

  if (process.env.NODE_ENV === "production") {
    throw Object.assign(new Error("DATABASE_URL is required in production."), { status: 503 });
  }

  const database = new PGlite(path.join(process.cwd(), ".zekor-data"));
  await database.waitReady;
  await migrateEmbedded(database);
  await bootstrapLocalDatabase(database);
  return { kind: "embedded", database };
}

function adapter() {
  if (!globalForDb.__zekorDatabase) globalForDb.__zekorDatabase = createAdapter();
  return globalForDb.__zekorDatabase;
}

let embeddedGate = Promise.resolve();

export const db = {
  async query(text, parameters) {
    const current = await adapter();
    if (current.kind === "postgres") return current.database.query(text, parameters);
    await embeddedGate;
    return current.database.query(text, parameters);
  },

  async connect() {
    const current = await adapter();
    if (current.kind === "postgres") return current.database.connect();

    const previous = embeddedGate;
    let unlock;
    embeddedGate = new Promise((resolve) => { unlock = resolve; });
    await previous;
    let released = false;
    return {
      query: (text, parameters) => current.database.query(text, parameters),
      release() {
        if (released) return;
        released = true;
        unlock();
      },
    };
  },

  async end() {
    const current = await adapter();
    if (current.kind === "postgres") await current.database.end();
    else await current.database.close();
    globalForDb.__zekorDatabase = null;
  },
};
