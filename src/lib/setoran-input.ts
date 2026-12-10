import { z } from "zod";
import { NOMINAL_MAKS } from "./tabungan";
import { bacaNominal, hariIni, rupiah } from "./utils";

/** Aturan isian setoran yang dipakai bersama: Input Setoran guru dan usulan petugas. */

export const tanggalSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid")
  .refine((t) => t >= "2000-01-01", "Tanggal terlalu lama")
  .refine((t) => t <= hariIni(), "Tanggal tidak boleh setelah hari ini");

export const keteranganSchema = z
  .string()
  .trim()
  .max(200, "Keterangan maksimal 200 karakter")
  .transform((s) => s || null);

/** Kolom `nominal_<siswaId>` dari formulir setoran. Kolom kosong dilewati. */
export function bacaIsianSetoran(fd: FormData) {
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
  return { isian, fieldErrors };
}
