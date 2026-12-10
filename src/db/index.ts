import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Db = ReturnType<typeof create>["db"];

type Global = typeof globalThis & { __tabunganKelas?: ReturnType<typeof create> };

/** Satu pool koneksi per proses (aman saat hot reload Next.js). Hanya PostgreSQL: lihat DATABASE_URL di .env.example. */
function create() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("DATABASE_URL belum diisi. Salin .env.example ke .env.local lalu isi.");
  const pool = new Pool({ connectionString: url, max: Number(process.env.DB_POOL_MAX ?? 10) });
  return { db: drizzle(pool, { schema }), close: () => pool.end() };
}

const g = globalThis as Global;
g.__tabunganKelas ??= create();

export const db = g.__tabunganKelas.db;
export const closeDb = () => g.__tabunganKelas!.close();
export { schema };
