import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";

const { usulanSetoran, siswa, kelas, user } = schema;

/** Jumlah usulan yang menunggu keputusan guru (untuk lencana menu). */
export async function jumlahMenunggu(): Promise<number> {
  const [r] = await db.select({ n: sql<number>`count(*)::int`.mapWith(Number) }).from(usulanSetoran).where(eq(usulanSetoran.status, "menunggu"));
  return r?.n ?? 0;
}

export type BarisMenunggu = {
  id: string;
  paketId: string;
  siswaId: string;
  nama: string;
  kelas: string;
  tanggal: string;
  nominal: number;
  keterangan: string | null;
  petugas: string | null;
  dibuat: Date;
  siswaAktif: boolean;
};

/** Semua usulan yang menunggu, yang lama di atas. Dikelompokkan per paket di halaman. */
export async function daftarMenunggu(): Promise<BarisMenunggu[]> {
  return db
    .select({
      id: usulanSetoran.id,
      paketId: usulanSetoran.paketId,
      siswaId: siswa.id,
      nama: siswa.nama,
      kelas: kelas.nama,
      tanggal: usulanSetoran.tanggal,
      nominal: usulanSetoran.nominal,
      keterangan: usulanSetoran.keterangan,
      petugas: user.name,
      dibuat: usulanSetoran.createdAt,
      siswaAktif: siswa.aktif,
    })
    .from(usulanSetoran)
    .innerJoin(siswa, eq(siswa.id, usulanSetoran.siswaId))
    .innerJoin(kelas, eq(kelas.id, siswa.kelasId))
    .leftJoin(user, eq(user.id, usulanSetoran.diinputOleh))
    .where(eq(usulanSetoran.status, "menunggu"))
    .orderBy(asc(usulanSetoran.createdAt), asc(siswa.nama));
}

/** Usulan yang dikirim satu petugas (semua status), terbaru di atas. */
export async function usulanSaya(userId: string, batas = 40) {
  return db
    .select({
      id: usulanSetoran.id,
      nama: siswa.nama,
      kelas: kelas.nama,
      tanggal: usulanSetoran.tanggal,
      nominal: usulanSetoran.nominal,
      keterangan: usulanSetoran.keterangan,
      status: usulanSetoran.status,
      alasanTolak: usulanSetoran.alasanTolak,
      dibuat: usulanSetoran.createdAt,
      diputuskanPada: usulanSetoran.diputuskanPada,
    })
    .from(usulanSetoran)
    .innerJoin(siswa, eq(siswa.id, usulanSetoran.siswaId))
    .innerJoin(kelas, eq(kelas.id, siswa.kelasId))
    .where(eq(usulanSetoran.diinputOleh, userId))
    .orderBy(desc(usulanSetoran.createdAt), asc(siswa.nama))
    .limit(batas);
}

/** Siswa yang punya usulan menunggu (untuk penanda di daftar saldo petugas). */
export async function menungguPerSiswa(kelasId: string): Promise<Map<string, number>> {
  const rows = await db
    .select({ siswaId: usulanSetoran.siswaId, total: sql<number>`sum(${usulanSetoran.nominal})::bigint`.mapWith(Number) })
    .from(usulanSetoran)
    .innerJoin(siswa, eq(siswa.id, usulanSetoran.siswaId))
    .where(and(eq(usulanSetoran.status, "menunggu"), eq(siswa.kelasId, kelasId)))
    .groupBy(usulanSetoran.siswaId);
  return new Map(rows.map((r) => [r.siswaId, r.total]));
}
