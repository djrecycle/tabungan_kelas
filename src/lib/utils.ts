import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const fmtRupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0, maximumFractionDigits: 0 });
const fmtAngka = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** 392000 -> "Rp 392.000" */
export const rupiah = (n: number | null | undefined) => fmtRupiah.format(Number(n ?? 0));
/** 392000 -> "392.000" */
export const angka = (n: number | null | undefined) => fmtAngka.format(Number(n ?? 0));

const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const NAMA_BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2026-07-15" -> "15 Juli 2026" */
export function tanggalPanjang(tgl: string | null | undefined): string {
  if (!tgl) return "-";
  const [y, m, d] = tgl.slice(0, 10).split("-").map(Number);
  return `${d} ${NAMA_BULAN[m - 1]} ${y}`;
}

/** "2026-07-15" -> "15/07/2026" */
export function tanggalPendek(tgl: string | null | undefined): string {
  if (!tgl) return "-";
  const [y, m, d] = tgl.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

/** "2026-07" -> "Juli 2026" (atau "Jul 26" bila pendek) */
export function namaBulan(bulan: string, pendek = false): string {
  const [y, m] = bulan.split("-").map(Number);
  return pendek ? `${NAMA_BULAN_PENDEK[m - 1]} ${String(y).slice(2)}` : `${NAMA_BULAN[m - 1]} ${y}`;
}

/** Tanggal hari ini (YYYY-MM-DD) di zona WIB. */
export function hariIni(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
}

/** Bulan ini (YYYY-MM) di zona WIB. */
export const bulanIni = () => hariIni().slice(0, 7);

/** Tanggal + n hari (YYYY-MM-DD). */
export function tambahHari(tgl: string, n: number): string {
  const d = new Date(`${tgl}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Waktu (Date) dalam WIB, mis. "10/12/2026 08.46". */
export function waktuWib(d: Date | string | null | undefined): string {
  if (!d) return "-";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(d));
}

/**
 * Nominal yang diketik guru -> rupiah bulat. Titik/koma/spasi sebagai pemisah ribuan diabaikan,
 * "rb"/"ribu" dan "jt"/"juta" dikenali: "10.000" -> 10000, "5rb" -> 5000, "1,5 jt" -> 1500000.
 * Kosong -> null, tidak valid -> NaN.
 */
export function bacaNominal(input: string | null | undefined): number | null {
  const s = String(input ?? "").trim().toLowerCase().replace(/^rp\.?\s*/, "");
  if (!s) return null;
  const m = s.match(/^([\d.,\s]+)\s*(rb|ribu|k|jt|juta)?$/);
  if (!m) return NaN;
  let angkaTeks = m[1].replace(/\s/g, "");
  const kali = m[2] === "rb" || m[2] === "ribu" || m[2] === "k" ? 1000 : m[2] === "jt" || m[2] === "juta" ? 1_000_000 : 1;
  if (kali > 1) {
    // "1,5" / "1.5" dengan satuan: desimal
    angkaTeks = angkaTeks.replace(",", ".");
    const n = Number(angkaTeks);
    return Number.isFinite(n) ? Math.round(n * kali) : NaN;
  }
  // Tanpa satuan: titik/koma adalah pemisah ribuan ("10.000", "10,000"), kecuali ",00"/".00" di akhir.
  angkaTeks = angkaTeks.replace(/[.,]00$/, "").replace(/[.,]/g, "");
  if (!/^\d+$/.test(angkaTeks)) return NaN;
  return Number(angkaTeks);
}

/** Nama dalam huruf kapital semua -> huruf awal kapital: "M JOHAN KARISMA" -> "M Johan Karisma". */
export function namaRapi(nama: string): string {
  if (/[a-z]/.test(nama)) return nama;
  return nama.toLowerCase().replace(/(^|[\s\-'(.])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
}

/** Semua bulan dari yang paling awal sampai paling akhir, termasuk bulan tanpa setoran (terlihat sebagai kolom kosong). */
export function rentangBulan(bulan: string[]): string[] {
  if (!bulan.length) return [];
  const hasil: string[] = [];
  let [y, m] = bulan[0].split("-").map(Number);
  const akhir = bulan[bulan.length - 1];
  while (hasil.length < 240) {
    const b = `${y}-${String(m).padStart(2, "0")}`;
    hasil.push(b);
    if (b >= akhir) break;
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return hasil;
}
