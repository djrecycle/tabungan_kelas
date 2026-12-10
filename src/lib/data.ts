import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { JenisTransaksi } from "@/db/schema";
import { bulanIni, rentangBulan } from "./utils";

const { kelas, siswa, transaksi } = schema;

/** Transaksi yang dihitung (tidak dibatalkan). */
const sah = isNull(transaksi.dibatalkanPada);

/** Jumlah bertanda: saldo_awal/setor masuk, tarik/potongan keluar. Hanya transaksi sah. */
const saldoSql = sql<number>`coalesce(sum(case when ${transaksi.jenis} in ('saldo_awal','setor') then ${transaksi.nominal} else -${transaksi.nominal} end) filter (where ${transaksi.dibatalkanPada} is null), 0)::bigint`.mapWith(
  Number,
);
const jumlahJenis = (jenis: JenisTransaksi, syarat?: ReturnType<typeof sql>) =>
  sql<number>`coalesce(sum(${transaksi.nominal}) filter (where ${transaksi.dibatalkanPada} is null and ${transaksi.jenis} = ${jenis}${syarat ? sql` and ${syarat}` : sql``}), 0)::bigint`.mapWith(Number);

/* ------------------------------------------------------------------ */

export type KelasRingkas = { id: string; nama: string; tahunAjaran: string | null; aktif: boolean; jumlahSiswa: number; saldo: number };

export async function daftarKelas(opsi: { termasukArsip?: boolean } = {}): Promise<KelasRingkas[]> {
  const saldoPerKelas = db
    .select({ kelasId: siswa.kelasId, saldo: saldoSql.as("saldo") })
    .from(transaksi)
    .innerJoin(siswa, eq(siswa.id, transaksi.siswaId))
    .groupBy(siswa.kelasId)
    .as("sk");
  const rows = await db
    .select({
      id: kelas.id,
      nama: kelas.nama,
      tahunAjaran: kelas.tahunAjaran,
      aktif: kelas.aktif,
      jumlahSiswa: sql<number>`(select count(*) from ${siswa} where ${siswa.kelasId} = ${kelas.id} and ${siswa.aktif})::int`.mapWith(Number),
      saldo: sql<number>`coalesce(${saldoPerKelas.saldo}, 0)`.mapWith(Number),
    })
    .from(kelas)
    .leftJoin(saldoPerKelas, eq(saldoPerKelas.kelasId, kelas.id))
    .where(opsi.termasukArsip ? undefined : eq(kelas.aktif, true))
    .orderBy(desc(kelas.aktif), asc(kelas.nama));
  return rows;
}

export async function ambilKelas(id: string) {
  const [k] = await db.select().from(kelas).where(eq(kelas.id, id)).limit(1);
  return k ?? null;
}

/* ------------------------------------------------------------------ */

export type SiswaSaldo = {
  id: string;
  nama: string;
  nis: string | null;
  aktif: boolean;
  kodeCek: string;
  saldo: number;
  saldoAwal: number;
  setor: number;
  keluar: number;
  setorBulanIni: number;
  terakhirSetor: string | null;
};

/** Semua siswa satu kelas beserta saldonya, urut nama. */
export async function siswaKelas(kelasId: string, opsi: { termasukNonaktif?: boolean } = {}): Promise<SiswaSaldo[]> {
  const bulan = bulanIni();
  const rows = await db
    .select({
      id: siswa.id,
      nama: siswa.nama,
      nis: siswa.nis,
      aktif: siswa.aktif,
      kodeCek: siswa.kodeCek,
      saldo: saldoSql,
      saldoAwal: jumlahJenis("saldo_awal"),
      setor: jumlahJenis("setor"),
      keluar: sql<number>`coalesce(sum(${transaksi.nominal}) filter (where ${transaksi.dibatalkanPada} is null and ${transaksi.jenis} in ('tarik','potongan')), 0)::bigint`.mapWith(Number),
      setorBulanIni: jumlahJenis("setor", sql`to_char(${transaksi.tanggal}, 'YYYY-MM') = ${bulan}`),
      terakhirSetor: sql<string | null>`max(${transaksi.tanggal}) filter (where ${transaksi.dibatalkanPada} is null and ${transaksi.jenis} = 'setor')`,
    })
    .from(siswa)
    .leftJoin(transaksi, eq(transaksi.siswaId, siswa.id))
    .where(opsi.termasukNonaktif ? eq(siswa.kelasId, kelasId) : and(eq(siswa.kelasId, kelasId), eq(siswa.aktif, true)))
    .groupBy(siswa.id)
    .orderBy(asc(siswa.nama));
  return rows;
}

/* ------------------------------------------------------------------ */

export type BarisTransaksi = {
  id: string;
  tanggal: string;
  jenis: JenisTransaksi;
  nominal: number;
  keterangan: string | null;
  sumber: string | null;
  dicatatOleh: string | null;
  createdAt: Date;
  dibatalkanPada: Date | null;
  alasanBatal: string | null;
};

export async function detailSiswa(id: string) {
  const [s] = await db
    .select({ siswa, kelas: { id: kelas.id, nama: kelas.nama, aktif: kelas.aktif } })
    .from(siswa)
    .innerJoin(kelas, eq(kelas.id, siswa.kelasId))
    .where(eq(siswa.id, id))
    .limit(1);
  if (!s) return null;
  const riwayat: BarisTransaksi[] = await db
    .select({
      id: transaksi.id,
      tanggal: transaksi.tanggal,
      jenis: transaksi.jenis,
      nominal: transaksi.nominal,
      keterangan: transaksi.keterangan,
      sumber: transaksi.sumber,
      dicatatOleh: schema.user.name,
      createdAt: transaksi.createdAt,
      dibatalkanPada: transaksi.dibatalkanPada,
      alasanBatal: transaksi.alasanBatal,
    })
    .from(transaksi)
    .leftJoin(schema.user, eq(schema.user.id, transaksi.dicatatOleh))
    .where(eq(transaksi.siswaId, id))
    .orderBy(desc(transaksi.tanggal), desc(transaksi.createdAt));
  return { ...s, riwayat, ringkas: ringkasRiwayat(riwayat) };
}

/** Saldo dan jumlah per jenis dari daftar transaksi (yang dibatalkan tidak dihitung). */
export function ringkasRiwayat(riwayat: Pick<BarisTransaksi, "jenis" | "nominal" | "dibatalkanPada">[]) {
  const per: Record<JenisTransaksi, number> = { saldo_awal: 0, setor: 0, tarik: 0, potongan: 0 };
  for (const t of riwayat) if (!t.dibatalkanPada) per[t.jenis] += t.nominal;
  return { ...per, saldo: per.saldo_awal + per.setor - per.tarik - per.potongan };
}

/** Setoran per bulan satu siswa (YYYY-MM -> jumlah), urut bulan. */
export function setoranPerBulan(riwayat: Pick<BarisTransaksi, "jenis" | "nominal" | "dibatalkanPada" | "tanggal">[]) {
  const m = new Map<string, number>();
  for (const t of riwayat) if (!t.dibatalkanPada && t.jenis === "setor") m.set(t.tanggal.slice(0, 7), (m.get(t.tanggal.slice(0, 7)) ?? 0) + t.nominal);
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([bulan, total]) => ({ bulan, total }));
}

/* ------------------------------------------------------------------ */

export type Rekap = {
  bulan: string[];
  baris: { id: string; nama: string; aktif: boolean; saldoAwal: number; perBulan: Record<string, number>; keluar: number; saldo: number }[];
  totalPerBulan: Record<string, number>;
  total: { saldoAwal: number; keluar: number; saldo: number };
};

/**
 * Rekap bergaya sheet: per siswa saldo awal, setoran tiap bulan, uang keluar (tarik + potongan), saldo.
 * `dari`/`sampai` (YYYY-MM) membatasi kolom bulan; saldo tetap saldo keseluruhan.
 */
export async function rekapKelas(kelasId: string): Promise<Rekap> {
  const daftar = await siswaKelas(kelasId, { termasukNonaktif: true });
  const ids = daftar.map((s) => s.id);
  const perBulan = ids.length
    ? await db
        .select({
          siswaId: transaksi.siswaId,
          bulan: sql<string>`to_char(${transaksi.tanggal}, 'YYYY-MM')`,
          total: sql<number>`sum(${transaksi.nominal})::bigint`.mapWith(Number),
        })
        .from(transaksi)
        .where(and(inArray(transaksi.siswaId, ids), sah, eq(transaksi.jenis, "setor")))
        .groupBy(transaksi.siswaId, sql`to_char(${transaksi.tanggal}, 'YYYY-MM')`)
    : [];
  const bulan = rentangBulan([...new Set(perBulan.map((r) => r.bulan))].sort());
  const totalPerBulan: Record<string, number> = Object.fromEntries(bulan.map((b) => [b, 0]));
  const baris = daftar
    .filter((s) => s.aktif || s.saldo !== 0)
    .map((s) => {
      const pb: Record<string, number> = {};
      for (const r of perBulan) if (r.siswaId === s.id) pb[r.bulan] = r.total;
      for (const b of bulan) totalPerBulan[b] += pb[b] ?? 0;
      return { id: s.id, nama: s.nama, aktif: s.aktif, saldoAwal: s.saldoAwal, perBulan: pb, keluar: s.keluar, saldo: s.saldo };
    });
  const total = baris.reduce((t, b) => ({ saldoAwal: t.saldoAwal + b.saldoAwal, keluar: t.keluar + b.keluar, saldo: t.saldo + b.saldo }), { saldoAwal: 0, keluar: 0, saldo: 0 });
  return { bulan, baris, totalPerBulan, total };
}

/** Transaksi terbaru satu kelas (untuk dasbor). */
export async function transaksiTerbaru(kelasId: string, batas = 8) {
  return db
    .select({
      id: transaksi.id,
      siswaId: siswa.id,
      nama: siswa.nama,
      tanggal: transaksi.tanggal,
      jenis: transaksi.jenis,
      nominal: transaksi.nominal,
      keterangan: transaksi.keterangan,
      createdAt: transaksi.createdAt,
    })
    .from(transaksi)
    .innerJoin(siswa, eq(siswa.id, transaksi.siswaId))
    .where(and(eq(siswa.kelasId, kelasId), sah))
    .orderBy(desc(transaksi.createdAt))
    .limit(batas);
}

/* ------------------------------------------------------------------ */

/** Untuk halaman cek saldo siswa (/cek/[kode]). Hanya siswa aktif di kelas aktif. */
export async function siswaDariKode(kode: string) {
  const [s] = await db
    .select({ id: siswa.id, nama: siswa.nama, kelas: kelas.nama })
    .from(siswa)
    .innerJoin(kelas, eq(kelas.id, siswa.kelasId))
    .where(and(eq(siswa.kodeCek, kode), eq(siswa.aktif, true)))
    .limit(1);
  return s ?? null;
}

export async function riwayatUntukSiswa(siswaId: string) {
  const riwayat = await db
    .select({ tanggal: transaksi.tanggal, jenis: transaksi.jenis, nominal: transaksi.nominal, keterangan: transaksi.keterangan, dibatalkanPada: transaksi.dibatalkanPada })
    .from(transaksi)
    .where(and(eq(transaksi.siswaId, siswaId), sah))
    .orderBy(desc(transaksi.tanggal), desc(transaksi.createdAt));
  return riwayat;
}
