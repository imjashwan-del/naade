require("dotenv").config({ path: ".env.local" });
const fs = require("node:fs");
const path = require("node:path");
const { Client } = require("pg");

async function initDb() {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  console.log("Connected to Neon PostgreSQL!");

  const files = fs
    .readdirSync("drizzle")
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const f of files) {
    const raw = fs.readFileSync(path.join("drizzle", f), "utf8");
    const stmts = raw
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const stmt of stmts) {
      try {
        await client.query(stmt);
      } catch (e) {
        if (!/already exists/i.test(e.message)) {
          console.warn(f, "warning:", e.message);
        }
      }
    }
    console.log("Applied", f);
  }

  await client.query(
    'ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "whatsapp_notified_at" timestamp;',
  );
  await client.query(
    'ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "whatsapp_phone" text;',
  );
  await client.query(`
    CREATE TABLE IF NOT EXISTS "whatsapp_webhook_events" (
      "id" serial PRIMARY KEY NOT NULL,
      "meta_message_id" text NOT NULL UNIQUE,
      "sender_phone" text NOT NULL,
      "order_number" text,
      "event_type" text DEFAULT 'message' NOT NULL,
      "payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
      "processed_at" timestamp DEFAULT now() NOT NULL
    );
  `);

  const tables = await client.query(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
  );
  console.log(
    "Tables in Neon:",
    tables.rows.map((r) => r.tablename),
  );
  await client.end();
}

initDb().catch((e) => {
  console.error(e);
  process.exit(1);
});
