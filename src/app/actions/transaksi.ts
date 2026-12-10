"use server";

import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { zodError } from "@/lib/action-result-server";
import { fail, succeed, type ActionResult } from "@/lib/action-result";
import { requireTeacher } from "@/lib/session";
import { JENIS, NOMINAL_MAKS } from "@/lib/tabungan";
import { bacaNominal, hariIni, rupiah } from "@/lib/utils";

const { siswa, transaksi } = schema;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const segarkan = () => revalidatePath("/guru", "layout");

const tanggalSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid")
  .refine((t) => t >= "2000-01-01", "Tanggal terlalu lama")
  .refine((t) => t <= hariIni(), "Tanggal tidak boleh setelah hari ini");

const keteranganSchema = z
  .string()
  .trim()
  .max(200, "Keterangan maksimal 200 karakter")
  .transform((s) => s || null);

/** Saldo satu siswa di dalam transaksi database. Baris siswa dikunci dulu supaya dua input bersamaan tidak saling menimpa. */
async function saldoTerkunci(tx: Tx, siswaId: string): Promise<number> {
  await tx.execute(sql`select 1 from ${siswa} where ${siswa.id} = ${siswaId} for update`);
  const [r] = await tx
    .select({
      saldo: sql<number>`coalesce(sum(case when ${transaksi.jenis} in ('saldo_awal','setor') then ${transaksi.nominal} else -${transaksi.nominal} end), 0)::bigint`.mapWith(Number),
    })
    .from(transaksi)
    .where(and(eq(transaksi.siswaId, siswaId), isNull(transaksi.dibatalkanPada)));
  return r?.saldo ?? 0;
}

/* --------------------- Setoran banyak siswa sekaligus --------------------- */

/**
 * Formulir Input Setoran: satu tanggal + satu kolom nominal per siswa (`nominal_<siswaId>`).
 * Kolom kosong dilewati. Setiap isian menjadi satu transaksi "setor", jadi setoran kedua di bulan yang sama
 * otomatis ditambahkan ke setoran bulan itu.
 */
export async function setorMassal(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const guru = await requireTeacher();
  const p = z.object({ kelasId: z.uuid(), tanggal: tanggalSchema, keterangan: keteranganSchema }).safeParse({
    kelasId: fd.get("kelasId"),
    tanggal: fd.get("tanggal"),
    keterangan: fd.get("keterangan") ?? "",
  });
  if (!p.success) return zodError(p.error, fd);

  const isian: { siswaId: string; nominal: number }[] = [];
  const fieldErrors: Record<string, string> = {};
  for (const [k, v] of fd.entries()) {
    if (!k.startsWith("nominal_") || typeof v !== "string") continue;
    const siswaId = k.slice("nominal_".length);
    const n = bacaNominal(v);
    if (n === null) continue;
    if (!z.uuid().safeParse(siswaId).success) continue;
    if (Number.isNaN(n) || n <= 0) fieldErrors[k] = "Nominal tidak valid";
    else if (n > NOMINAL_MAKS) fieldErrors[k] = `Maksimal ${rupiah(NOMINAL_MAKS)}`;
    else isian.push({ siswaId, nominal: n });
  }
  if (Object.keys(fieldErrors).length) return { ok: false, error: "Ada nominal yang tidak valid. Periksa kolom yang ditandai merah.", fieldErrors, values: Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string> };
  if (!isian.length) return fail("Belum ada nominal yang diisi.", fd);

  const ids = isian.map((i) => i.siswaId);
  const milikKelas = await db
    .select({ id: siswa.id })
    .from(siswa)
    .where(and(inArray(siswa.id, ids), eq(siswa.kelasId, p.data.kelasId), eq(siswa.aktif, true)));
  if (milikKelas.length !== new Set(ids).size) return fail("Ada siswa yang tidak ada di kelas ini atau sudah nonaktif. Muat ulang halaman.", fd);

  await db.insert(transaksi).values(
    isian.map((i) => ({ siswaId: i.siswaId, tanggal: p.data.tanggal, jenis: "setor" as const, nominal: i.nominal, keterangan: p.data.keterangan, dicatatOleh: guru.id })),
  );
  segarkan();
  const total = isian.reduce((t, i) => t + i.nominal, 0);
  return succeed(`Tersimpan: ${isian.length} setoran, total ${rupiah(total)}.`);
}

/* --------------------------- Satu transaksi --------------------------- */

const transaksiSchema = z.object({
  siswaId: z.uuid(),
  jenis: z.enum(["setor", "tarik", "potongan", "saldo_awal"]),
  tanggal: tanggalSchema,
  nominal: z.string(),
  keterangan: keteranganSchema,
});

export async function tambahTransaksi(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const guru = await requireTeacher();
  const p = transaksiSchema.safeParse({ ...Object.fromEntries(fd), keterangan: fd.get("keterangan") ?? "" });
  if (!p.success) return zodError(p.error, fd);
  const n = bacaNominal(p.data.nominal);
  if (n === null || Number.isNaN(n) || n <= 0) return { ok: false, error: "Isi nominal dengan angka lebih dari 0.", fieldErrors: { nominal: "Nominal tidak valid" }, values: Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string> };
  if (n > NOMINAL_MAKS) return fail(`Nominal maksimal ${rupiah(NOMINAL_MAKS)} per transaksi.`, fd);
  if ((p.data.jenis === "tarik" || p.data.jenis === "potongan") && !p.data.keterangan) return { ok: false, error: "Tulis keterangan untuk uang keluar (mis. untuk apa).", fieldErrors: { keterangan: "Wajib untuk tarik/potongan" } };

  const [s] = await db.select({ aktif: siswa.aktif }).from(siswa).where(eq(siswa.id, p.data.siswaId)).limit(1);
  if (!s) return fail("Siswa tidak ditemukan.");

  const hasil = await db.transaction(async (tx) => {
    if (JENIS[p.data.jenis].arah < 0) {
      const saldo = await saldoTerkunci(tx, p.data.siswaId);
      if (n > saldo) return `Saldo tidak cukup. Saldo sekarang ${rupiah(saldo)}.`;
    }
    await tx.insert(transaksi).values({ siswaId: p.data.siswaId, tanggal: p.data.tanggal, jenis: p.data.jenis, nominal: n, keterangan: p.data.keterangan, dicatatOleh: guru.id });
    return null;
  });
  if (hasil) return fail(hasil, fd);
  segarkan();
  return succeed(`${JENIS[p.data.jenis].label} ${rupiah(n)} tersimpan.`);
}

/* ----------------------------- Pembatalan ----------------------------- */

/** Transaksi tidak dihapus: ditandai batal dengan alasan, lalu tidak dihitung dalam saldo. */
export async function batalkanTransaksi(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const guru = await requireTeacher();
  const p = z
    .object({ id: z.uuid(), alasan: z.string().trim().min(3, "Tulis alasan pembatalan (min. 3 karakter)").max(200) })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) return zodError(p.error);
  const hasil = await db.transaction(async (tx) => {
    const [t] = await tx.select().from(transaksi).where(eq(transaksi.id, p.data.id)).limit(1);
    if (!t) return "Transaksi tidak ditemukan.";
    if (t.dibatalkanPada) return "Transaksi ini sudah dibatalkan.";
    if (JENIS[t.jenis].arah > 0) {
      const saldo = await saldoTerkunci(tx, t.siswaId);
      if (saldo - t.nominal < 0) return `Tidak bisa dibatalkan: saldo akan menjadi minus (${rupiah(saldo - t.nominal)}). Batalkan dulu penarikan/potongan setelahnya.`;
    }
    await tx.update(transaksi).set({ dibatalkanPada: new Date(), dibatalkanOleh: guru.id, alasanBatal: p.data.alasan }).where(eq(transaksi.id, t.id));
    return null;
  });
  if (hasil) return fail(hasil);
  segarkan();
  return succeed("Transaksi dibatalkan.");
}
