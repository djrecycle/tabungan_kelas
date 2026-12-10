"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { zodError } from "@/lib/action-result-server";
import { fail, succeed, type ActionResult } from "@/lib/action-result";
import { bacaCsv } from "@/lib/csv";
import { bulanPertama, rencanakanImpor, type RencanaImpor } from "@/lib/impor-sheet";
import { kodeCekBaru } from "@/lib/kode-db";
import { requireTeacher } from "@/lib/session";
import { tambahHari } from "@/lib/utils";

export type Pratinjau = {
  kolom: RencanaImpor["kolom"];
  siswa: { nama: string; saldoAwal: number; setoran: number; total: number; jumlahTransaksi: number; selisih: string[] }[];
  galat: string[];
  catatan: string[];
  total: number;
  jumlahTransaksi: number;
  tanggalSaldoAwal: string | null;
};

const BATAS_TEKS = 1_000_000;

function bacaRencana(teks: string) {
  return rencanakanImpor(bacaCsv(teks));
}

/** Langkah 1: baca teks CSV/tempelan dan tunjukkan apa yang akan diimpor. Tidak menyimpan apa pun. */
export async function pratinjauImpor(_: ActionResult<Pratinjau>, fd: FormData): Promise<ActionResult<Pratinjau>> {
  await requireTeacher();
  const teks = String(fd.get("teks") ?? "");
  if (!teks.trim()) return fail("Pilih file CSV atau tempel isi sheet dulu.");
  if (teks.length > BATAS_TEKS) return fail("File terlalu besar (maks. 1 MB).");
  const r = bacaRencana(teks);
  const bp = bulanPertama(r);
  return succeed(undefined, {
    kolom: r.kolom,
    siswa: r.siswa.map((s) => ({
      nama: s.nama,
      saldoAwal: s.hitung.saldoAwal,
      setoran: s.hitung.setoran,
      total: s.hitung.total,
      jumlahTransaksi: s.saldoAwal.length + s.setoran.length,
      selisih: s.selisih,
    })),
    galat: r.galat,
    catatan: r.catatan,
    total: r.siswa.reduce((t, s) => t + s.hitung.total, 0),
    jumlahTransaksi: r.siswa.reduce((t, s) => t + s.saldoAwal.length + s.setoran.length, 0),
    tanggalSaldoAwal: bp ? tambahHari(`${bp}-01`, -1) : null,
  });
}

const imporSchema = z.object({
  teks: z.string().min(1).max(BATAS_TEKS),
  namaKelas: z.string().trim().min(1, "Isi nama kelas").max(30),
  tahunAjaran: z
    .string()
    .trim()
    .max(20)
    .transform((s) => s || null),
  tanggalSaldoAwal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Isi tanggal saldo awal"),
  setujuSelisih: z.string().optional(),
});

/**
 * Langkah 2: buat kelas, siswa (masing-masing dengan kode cek), dan transaksinya dalam satu transaksi database.
 * Teks dibaca ulang di server, jadi yang disimpan selalu hasil pembacaan server, bukan data dari browser.
 * Hanya ke kelas baru atau kelas yang belum punya siswa, supaya impor tidak pernah tercatat dua kali.
 */
export async function jalankanImpor(_: ActionResult<{ kelasId: string }>, fd: FormData): Promise<ActionResult<{ kelasId: string }>> {
  const guru = await requireTeacher();
  const p = imporSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return zodError(p.error);
  const v = p.data;
  const r = bacaRencana(v.teks);
  if (r.galat.length) return fail(r.galat[0]);
  if (r.siswa.some((s) => s.selisih.length) && v.setujuSelisih !== "1") return fail("Ada total yang tidak cocok dengan sheet. Periksa daftarnya, lalu centang persetujuan untuk tetap mengimpor.");

  const sumber = `impor:${v.namaKelas}`;
  const hasil = await db.transaction(async (tx) => {
    const [ada] = await tx.select({ id: schema.kelas.id }).from(schema.kelas).where(eq(schema.kelas.nama, v.namaKelas)).limit(1);
    let kelasId = ada?.id;
    if (kelasId) {
      const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(schema.siswa).where(eq(schema.siswa.kelasId, kelasId));
      if (n > 0) return { galat: `Kelas ${v.namaKelas} sudah berisi ${n} siswa. Impor hanya bisa ke kelas baru atau kelas yang masih kosong.` };
    } else {
      [{ id: kelasId }] = await tx.insert(schema.kelas).values({ nama: v.namaKelas, tahunAjaran: v.tahunAjaran }).returning({ id: schema.kelas.id });
    }
    const kodeDipakai = new Set<string>();
    for (const s of r.siswa) {
      let kodeCek = await kodeCekBaru();
      while (kodeDipakai.has(kodeCek)) kodeCek = await kodeCekBaru();
      kodeDipakai.add(kodeCek);
      const [baru] = await tx.insert(schema.siswa).values({ kelasId, nama: s.nama, kodeCek }).returning({ id: schema.siswa.id });
      const transaksi = [
        ...s.saldoAwal.map((a) => ({
          siswaId: baru.id,
          tanggal: v.tanggalSaldoAwal,
          jenis: a.nominal >= 0 ? ("saldo_awal" as const) : ("potongan" as const),
          nominal: Math.abs(a.nominal),
          keterangan: a.kolom,
          sumber,
          dicatatOleh: guru.id,
        })),
        ...s.setoran.map((b) => ({
          siswaId: baru.id,
          tanggal: `${b.bulan}-01`,
          jenis: "setor" as const,
          nominal: b.nominal,
          keterangan: `Setoran ${b.kolom}`,
          sumber,
          dicatatOleh: guru.id,
        })),
      ];
      if (transaksi.length) await tx.insert(schema.transaksi).values(transaksi);
    }
    return { kelasId };
  });
  if ("galat" in hasil) return fail(hasil.galat ?? "Impor gagal.");
  revalidatePath("/guru", "layout");
  return succeed(`Impor selesai: ${r.siswa.length} siswa masuk ke kelas ${v.namaKelas}.`, { kelasId: hasil.kelasId! });
}
