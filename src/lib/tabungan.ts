import type { JenisTransaksi } from "@/db/schema";

export const JENIS: Record<JenisTransaksi, { label: string; arah: 1 | -1; keterangan: string }> = {
  setor: { label: "Setor", arah: 1, keterangan: "Uang yang ditabung siswa" },
  tarik: { label: "Tarik", arah: -1, keterangan: "Uang yang diambil siswa" },
  potongan: { label: "Potongan", arah: -1, keterangan: "Pengurangan saldo, mis. untuk biaya kegiatan" },
  saldo_awal: { label: "Saldo awal", arah: 1, keterangan: "Saldo bawaan dari kelas atau catatan sebelumnya" },
};

export const DAFTAR_JENIS = Object.keys(JENIS) as JenisTransaksi[];

/** Nominal bertanda: masuk positif, keluar negatif. */
export const bertanda = (jenis: JenisTransaksi, nominal: number) => JENIS[jenis].arah * nominal;

/** Batas satu transaksi, untuk menangkap salah ketik (mis. nol kebanyakan). */
export const NOMINAL_MAKS = 10_000_000;
