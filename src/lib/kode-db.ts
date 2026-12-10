import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { buatKodeCek } from "./kode";

/** Kode cek yang belum dipakai siswa lain (diulang bila kebetulan sama, sangat jarang). */
export async function kodeCekBaru(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const kode = buatKodeCek();
    const [ada] = await db.select({ id: schema.siswa.id }).from(schema.siswa).where(eq(schema.siswa.kodeCek, kode)).limit(1);
    if (!ada) return kode;
  }
  throw new Error("Gagal membuat kode cek unik");
}
