"use server";

import { redirect } from "next/navigation";
import { fail, type ActionResult } from "@/lib/action-result";
import { siswaDariKode } from "@/lib/data";
import { ipPengunjung } from "@/lib/ip";
import { kodeValid, rapikanKode } from "@/lib/kode";
import { rateLimit, sedangDibatasi } from "@/lib/ratelimit";

/** Siswa mengetik kodenya di /cek. Maksimal 10 kode salah per 10 menit per alamat IP (dipakai bersama halaman /cek/[kode]). */
export async function cekKode(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const kode = rapikanKode(String(fd.get("kode") ?? ""));
  const ip = await ipPengunjung();
  const kunci = `cek-salah:${ip}`;
  const batas = sedangDibatasi(kunci, 10);
  if (batas.ya) return fail(`Terlalu banyak kode salah. Coba lagi dalam ${Math.ceil(batas.secondsWait / 60)} menit.`);
  if (!kodeValid(kode) || !(await siswaDariKode(kode))) {
    rateLimit(kunci, 10, 10 * 60 * 1000);
    return fail("Kode tidak ditemukan. Periksa lagi kode dari guru.");
  }
  redirect(`/cek/${kode}`);
}
