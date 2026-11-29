import path from "node:path";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePGlite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __naadeLocalPGlite?: PGlite;
};

function createDatabase() {
  if (process.env.LOCAL_PGLITE === "1" || !process.env.DATABASE_URL) {
    let dataDirectory = process.env.PGLITE_DATA_DIR;
    if (!dataDirectory) {
      if (process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.VERCEL) {
        dataDirectory = "/tmp/postgres";
        const seedSource = path.resolve(process.cwd(), ".data/postgres");
        if (!fs.existsSync(dataDirectory) && fs.existsSync(seedSource)) {
          try {
            fs.cpSync(seedSource, dataDirectory, { recursive: true });
          } catch (e) {
            console.error("Failed to copy seed postgres data to /tmp:", e);
          }
        }
      } else {
        dataDirectory = path.resolve(process.cwd(), ".data/postgres");
      }
    }
    const client = globalForDb.__naadeLocalPGlite ?? new PGlite(dataDirectory);

    if (process.env.NODE_ENV !== "production") {
      globalForDb.__naadeLocalPGlite = client;
    }

    return drizzlePGlite({ client });
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required when LOCAL_PGLITE is disabled");
  }

  const pool =
    globalForDb.__arenaNextJsPostgresqlPool ??
    new Pool({
      connectionString: databaseUrl,
      ssl:
        databaseUrl.includes("supabase") ||
        databaseUrl.includes("neon") ||
        databaseUrl.includes("sslmode")
          ? { rejectUnauthorized: false }
          : undefined,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.__arenaNextJsPostgresqlPool = pool;
  }

  return drizzlePostgres(pool);
}

let _dbInstance: any = null;

function getDb() {
  if (!_dbInstance) {
    _dbInstance = createDatabase();
  }
  return _dbInstance;
}

export const db: ReturnType<typeof createDatabase> = new Proxy({} as any, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

