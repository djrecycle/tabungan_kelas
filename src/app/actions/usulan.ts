"use server";

import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { zodError } from "@/lib/action-result-server";
import { fail, formValues, succeed, type ActionResult } from "@/lib/action-result";
import { requirePetugas, requireTeacher } from "@/lib/session";
import { bacaIsianSetoran, keteranganSchema, tanggalSchema } from "@/lib/setoran-input";
import { rupiah } from "@/lib/utils";

const { siswa, transaksi, usulanSetoran } = schema;

const segarkan = () => {
  revalidatePath("/guru", "layout");
  revalidatePath("/petugas", "layout");
};

/**
 * Petugas input mengirim setoran satu kelas. Hanya membuat usulan: belum ada baris di buku kas
 * dan saldo siswa belum berubah sampai guru menyetujuinya.
 */
export async function usulkanSetoran(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const petugas = await requirePetugas();
  const p = z.object({ kelasId: z.uuid(), tanggal: tanggalSchema, keterangan: keteranganSchema }).safeParse({
    kelasId: fd.get("kelasId"),
    tanggal: fd.get("tanggal"),
    keterangan: fd.get("keterangan") ?? "",
  });
  if (!p.success) return zodError(p.error, fd);

  const { isian, fieldErrors } = bacaIsianSetoran(fd);
  if (Object.keys(fieldErrors).length) return { ok: false, error: "Ada nominal yang tidak valid. Periksa kolom yang ditandai merah.", fieldErrors, values: formValues(fd) };
  if (!isian.length) return fail("Belum ada nominal yang diisi.", fd);

  const ids = isian.map((i) => i.siswaId);
  const milikKelas = await db
    .select({ id: siswa.id })
    .from(siswa)
    .where(and(inArray(siswa.id, ids), eq(siswa.kelasId, p.data.kelasId), eq(siswa.aktif, true)));
  if (milikKelas.length !== new Set(ids).size) return fail("Ada siswa yang tidak ada di kelas ini atau sudah nonaktif. Muat ulang halaman.", fd);

  const paketId = randomUUID();
  await db.insert(usulanSetoran).values(
    isian.map((i) => ({ paketId, siswaId: i.siswaId, tanggal: p.data.tanggal, nominal: i.nominal, keterangan: p.data.keterangan, diinputOleh: petugas.id })),
  );
  segarkan();
  const total = isian.reduce((t, i) => t + i.nominal, 0);
  return succeed(`Terkirim: ${isian.length} setoran, total ${rupiah(total)}. Menunggu persetujuan guru.`);
}

/**
 * Guru menyetujui atau menolak usulan. Disetujui -> satu baris `transaksi` (setor) dibuat dan dicatat atas nama petugas.
 * Ditolak -> usulan tetap tersimpan dengan alasannya (tidak dihapus). Hanya usulan berstatus "menunggu" yang diproses,
 * dan barisnya dikunci supaya dua guru yang menekan bersamaan tidak membuat setoran ganda.
 */
export async function putuskanUsulan(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const guru = await requireTeacher();
  const ids = fd.getAll("id").filter((v): v is string => typeof v === "string");
  const p = z
    .object({
      ids: z.array(z.uuid()).min(1, "Centang minimal satu setoran.").max(500),
      keputusan: z.enum(["setuju", "tolak"]),
      alasan: z.string().trim().max(200, "Alasan maksimal 200 karakter"),
    })
    .safeParse({ ids, keputusan: fd.get("keputusan"), alasan: fd.get("alasan") ?? "" });
  if (!p.success) return zodError(p.error);
  const { keputusan, alasan } = p.data;
  if (keputusan === "tolak" && alasan.length < 3) return { ok: false, error: "Tulis alasan penolakan (min. 3 karakter).", fieldErrors: { alasan: "Wajib untuk penolakan" } };

  const hasil = await db.transaction(async (tx) => {
    const baris = await tx
      .select({ u: usulanSetoran, aktif: siswa.aktif })
      .from(usulanSetoran)
      .innerJoin(siswa, eq(siswa.id, usulanSetoran.siswaId))
      .where(and(inArray(usulanSetoran.id, p.data.ids), eq(usulanSetoran.status, "menunggu")))
      .for("update", { of: usulanSetoran });
    let diproses = 0;
    let total = 0;
    let dilewati = 0;
    const sekarang = new Date();
    for (const { u, aktif } of baris) {
      if (keputusan === "tolak") {
        await tx.update(usulanSetoran).set({ status: "ditolak", alasanTolak: alasan, diputuskanOleh: guru.id, diputuskanPada: sekarang }).where(eq(usulanSetoran.id, u.id));
      } else {
        if (!aktif) {
          dilewati++;
          continue;
        }
        const [t] = await tx
          .insert(transaksi)
          .values({ siswaId: u.siswaId, tanggal: u.tanggal, jenis: "setor", nominal: u.nominal, keterangan: u.keterangan, dicatatOleh: u.diinputOleh })
          .returning({ id: transaksi.id });
        await tx.update(usulanSetoran).set({ status: "disetujui", diputuskanOleh: guru.id, diputuskanPada: sekarang, transaksiId: t.id }).where(eq(usulanSetoran.id, u.id));
      }
      diproses++;
      total += u.nominal;
    }
    return { diproses, total, dilewati, diminta: p.data.ids.length };
  });

  segarkan();
  if (hasil.diproses === 0 && hasil.dilewati === 0) return fail("Usulan itu sudah diputuskan (mungkin oleh guru lain). Halaman dimuat ulang.");
  const kata = keputusan === "setuju" ? "disetujui" : "ditolak";
  let pesan = `${hasil.diproses} setoran ${kata}, total ${rupiah(hasil.total)}.`;
  if (hasil.dilewati) pesan += ` ${hasil.dilewati} dilewati karena siswanya sudah nonaktif (tolak saja).`;
  return succeed(pesan);
}
