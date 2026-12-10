"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { zodError } from "@/lib/action-result-server";
import { fail, succeed, type ActionResult } from "@/lib/action-result";
import { kodeCekBaru } from "@/lib/kode-db";
import { requireTeacher } from "@/lib/session";

const { kelas, siswa } = schema;

const segarkan = () => revalidatePath("/guru", "layout");

const namaKelas = z.string().trim().min(1, "Isi nama kelas").max(30, "Nama kelas terlalu panjang");
const tahunAjaran = z
  .string()
  .trim()
  .max(20)
  .transform((s) => s || null);

/* ----------------------------- Kelas ------------------------------- */

export async function buatKelas(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireTeacher();
  const p = z.object({ nama: namaKelas, tahunAjaran }).safeParse(Object.fromEntries(fd));
  if (!p.success) return zodError(p.error, fd);
  const [ada] = await db.select({ id: kelas.id }).from(kelas).where(eq(kelas.nama, p.data.nama)).limit(1);
  if (ada) return fail(`Kelas ${p.data.nama} sudah ada.`, fd);
  const [k] = await db.insert(kelas).values(p.data).returning({ id: kelas.id });
  segarkan();
  redirect(`/guru/kelas/${k.id}`);
}

export async function ubahKelas(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireTeacher();
  const p = z
    .object({ id: z.uuid(), nama: namaKelas, tahunAjaran, aktif: z.enum(["1", "0"]) })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) return zodError(p.error, fd);
  const { id, aktif, ...v } = p.data;
  const [bentrok] = await db.select({ id: kelas.id }).from(kelas).where(and(eq(kelas.nama, v.nama), ne(kelas.id, id))).limit(1);
  if (bentrok) return fail(`Nama kelas ${v.nama} sudah dipakai kelas lain.`, fd);
  await db.update(kelas).set({ ...v, aktif: aktif === "1" }).where(eq(kelas.id, id));
  segarkan();
  return succeed("Data kelas disimpan.");
}

/* ----------------------------- Siswa ------------------------------- */

/**
 * Tambah banyak siswa sekaligus: satu nama per baris. NIS boleh ditulis setelah tab, titik koma, atau koma
 * ("SITI AMINAH;12345"), jadi daftar bisa ditempel langsung dari spreadsheet.
 */
export async function tambahSiswa(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireTeacher();
  const p = z.object({ kelasId: z.uuid(), daftar: z.string().max(20000) }).safeParse(Object.fromEntries(fd));
  if (!p.success) return zodError(p.error, fd);
  const baris = p.data.daftar
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [nama, nis] = l.split(/\t|;|,/).map((s) => s.replace(/\s+/g, " ").trim());
      return { nama, nis: nis || null };
    })
    .filter((b) => b.nama);
  if (!baris.length) return fail("Tulis minimal satu nama siswa.", fd);
  if (baris.some((b) => b.nama.length > 100)) return fail("Ada nama yang terlalu panjang (maks. 100 karakter).", fd);

  const sudah = new Set((await db.select({ nama: siswa.nama }).from(siswa).where(eq(siswa.kelasId, p.data.kelasId))).map((s) => s.nama.toUpperCase()));
  const baru: typeof baris = [];
  const dilewati: string[] = [];
  for (const b of baris) {
    const k = b.nama.toUpperCase();
    if (sudah.has(k)) dilewati.push(b.nama);
    else {
      sudah.add(k);
      baru.push(b);
    }
  }
  if (baru.length) {
    const nilai = [];
    for (const b of baru) nilai.push({ kelasId: p.data.kelasId, nama: b.nama, nis: b.nis, kodeCek: await kodeCekBaru() });
    await db.insert(siswa).values(nilai);
  }
  segarkan();
  const pesan = `${baru.length} siswa ditambahkan.` + (dilewati.length ? ` Sudah ada (dilewati): ${dilewati.join(", ")}.` : "");
  return succeed(pesan);
}

export async function ubahSiswa(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireTeacher();
  const p = z
    .object({
      id: z.uuid(),
      nama: z.string().trim().min(1, "Isi nama siswa").max(100),
      nis: z
        .string()
        .trim()
        .max(30)
        .transform((s) => s || null),
      kelasId: z.uuid(),
      aktif: z.enum(["1", "0"]),
    })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) return zodError(p.error, fd);
  const { id, aktif, ...v } = p.data;
  const [bentrok] = await db
    .select({ id: siswa.id })
    .from(siswa)
    .where(and(eq(siswa.kelasId, v.kelasId), eq(siswa.nama, v.nama), ne(siswa.id, id)))
    .limit(1);
  if (bentrok) return fail(`Sudah ada siswa bernama ${v.nama} di kelas itu.`, fd);
  await db.update(siswa).set({ ...v, aktif: aktif === "1" }).where(eq(siswa.id, id));
  segarkan();
  return succeed("Data siswa disimpan.");
}

/** Kode lama langsung tidak berlaku (mis. bila kode siswa diketahui orang lain). */
export async function gantiKodeCek(fd: FormData): Promise<void> {
  await requireTeacher();
  const id = z.uuid().parse(fd.get("id"));
  await db.update(siswa).set({ kodeCek: await kodeCekBaru() }).where(eq(siswa.id, id));
  segarkan();
}
