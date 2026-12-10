import { cookies } from "next/headers";
import { daftarKelas } from "./data";

export const COOKIE_KELAS = "kelas_terakhir";

/**
 * Kelas yang sedang dilihat guru: dari ?kelas=, lalu kelas terakhir yang dipilih (cookie), lalu kelas aktif pertama.
 * Kelas arsip hanya bisa dibuka lewat ?kelas= (mis. dari halaman Kelas & Siswa).
 */
export async function pilihKelas(param: string | string[] | undefined) {
  const semua = await daftarKelas({ termasukArsip: true });
  const aktif = semua.filter((k) => k.aktif);
  const diminta = typeof param === "string" ? param : undefined;
  const terakhir = (await cookies()).get(COOKIE_KELAS)?.value;
  const kelas = semua.find((k) => k.id === diminta) ?? aktif.find((k) => k.id === terakhir) ?? aktif[0] ?? null;
  return { kelas, daftar: kelas && !kelas.aktif ? [...aktif, kelas] : aktif };
}
