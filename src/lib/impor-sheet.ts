/**
 * Membaca tabel tabungan bergaya sheet "TABUNGAN 9B" (satu baris per siswa, satu kolom per bagian/bulan)
 * dan mengubahnya menjadi rencana transaksi. Fungsi murni: tidak menyentuh database, jadi bisa diuji dan
 * dipakai untuk pratinjau sebelum guru menekan "Impor".
 *
 * Kolom yang dikenali (huruf besar/kecil bebas):
 *  - NAMA                                  nama siswa
 *  - kolom sebelum kolom bulan pertama     bagian saldo awal (mis. TOTAL 8B, Bu SHOPI(kelas 8A), TAMBAHAN 10)
 *  - TOTAL KESELURUHAN <apa pun>           subtotal saldo awal (mis. "TOTAL KESELURUHAN 7 dan 8"), hanya untuk dicocokkan
 *  - nama bulan + tahun                    setoran bulanan (mis. "July 26", "Agustus 26", "Sep 26", "November 2026")
 *  - TOTAL ... setelah kolom bulan         jumlah setoran kelas ini (mis. "TOTAL 9B"), hanya untuk dicocokkan
 *  - TOTAL KESELURUHAN                     total saldo, hanya untuk dicocokkan
 * Baris tanpa nama dan baris yang namanya diawali "TOTAL" dilewati.
 */

export type KolomSheet =
  | { jenis: "saldo_awal"; indeks: number; judul: string }
  | { jenis: "bulan"; indeks: number; judul: string; bulan: string }
  | { jenis: "subtotal_awal" | "total_kelas" | "total"; indeks: number; judul: string }
  | { jenis: "abaikan"; indeks: number; judul: string };

export type SiswaImpor = {
  nama: string;
  saldoAwal: { kolom: string; nominal: number }[];
  setoran: { kolom: string; bulan: string; nominal: number }[];
  /** Angka kolom total di sheet (null bila kolomnya tidak ada atau kosong). */
  totalSheet: { subtotalAwal: number | null; totalKelas: number | null; total: number | null };
  hitung: { saldoAwal: number; setoran: number; total: number };
  /** Perbedaan antara hitungan transaksi dan kolom total sheet. Kosong = cocok semua. */
  selisih: string[];
};

export type RencanaImpor = {
  kolom: KolomSheet[];
  siswa: SiswaImpor[];
  /** Masalah yang menghentikan impor. */
  galat: string[];
  /** Catatan yang perlu dibaca guru, tetapi tidak menghentikan impor. */
  catatan: string[];
};

const BULAN: Record<string, number> = {
  jan: 1, januari: 1, january: 1,
  feb: 2, febr: 2, februari: 2, february: 2, pebruari: 2,
  mar: 3, maret: 3, march: 3,
  apr: 4, april: 4,
  mei: 5, may: 5,
  jun: 6, juni: 6, june: 6,
  jul: 7, juli: 7, july: 7,
  agu: 8, agt: 8, ags: 8, agus: 8, agustus: 8, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  okt: 10, oktober: 10, oct: 10, october: 10,
  nov: 11, nop: 11, november: 11, nopember: 11,
  des: 12, desember: 12, dec: 12, december: 12,
};

/** "July 26" -> "2026-07", "Sep 2026" -> "2026-09", "Agustus '26" -> "2026-08". Bukan bulan -> null. */
export function bacaBulan(judul: string): string | null {
  const m = judul.trim().toLowerCase().replace(/[’'.]/g, " ").match(/^([a-z]+)\s*(\d{2}|\d{4})$/);
  if (!m) return null;
  const bln = BULAN[m[1]];
  if (!bln) return null;
  const th = m[2].length === 2 ? 2000 + Number(m[2]) : Number(m[2]);
  return `${th}-${String(bln).padStart(2, "0")}`;
}

/** Sel angka sheet -> rupiah: "Rp392,000.00" -> 392000, "4.500" -> 4500, "" -> 0, teks lain -> null. */
export function bacaAngkaSel(raw: string | null | undefined): number | null {
  let s = String(raw ?? "").trim();
  if (!s || s === "-") return 0;
  const negatif = /^-|^\(.*\)$/.test(s);
  s = s.replace(/[^0-9.,]/g, "");
  if (!s) return null;
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
  else if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d+,\d+$/.test(s)) s = s.replace(",", ".");
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return Math.round(negatif ? -n : n);
}

const rapi = (s: string) => s.replace(/\s+/g, " ").trim();

export function rencanakanImpor(baris: string[][]): RencanaImpor {
  const galat: string[] = [];
  const catatan: string[] = [];
  const tabel = baris.map((r) => r.map((c) => rapi(String(c ?? ""))));

  const hi = tabel.findIndex((r) => r.some((c) => /^nama:?$/i.test(c)));
  if (hi < 0) return { kolom: [], siswa: [], galat: ['Baris judul dengan kolom "NAMA" tidak ditemukan.'], catatan };
  const judul = tabel[hi];
  const iNama = judul.findIndex((c) => /^nama:?$/i.test(c));

  // Kolom bulan pertama menjadi batas: kolom biasa sebelumnya = saldo awal, kolom "TOTAL ..." sesudahnya = total kelas.
  const iBulanPertama = judul.findIndex((c, j) => j > iNama && bacaBulan(c) !== null);
  const kolom: KolomSheet[] = [];
  judul.forEach((j, indeks) => {
    if (indeks <= iNama || !j) return;
    const bulan = bacaBulan(j);
    if (/^total keseluruhan$/i.test(j)) kolom.push({ jenis: "total", indeks, judul: j });
    else if (/^total keseluruhan\b./i.test(j)) kolom.push({ jenis: "subtotal_awal", indeks, judul: j });
    else if (bulan) kolom.push({ jenis: "bulan", indeks, judul: j, bulan });
    else if (iBulanPertama >= 0 && indeks > iBulanPertama && /^total\b/i.test(j)) kolom.push({ jenis: "total_kelas", indeks, judul: j });
    else if (iBulanPertama < 0 || indeks < iBulanPertama) kolom.push({ jenis: "saldo_awal", indeks, judul: j });
    else kolom.push({ jenis: "abaikan", indeks, judul: j });
  });

  const bulanGanda = kolom.filter((k) => k.jenis === "bulan").map((k) => (k as { bulan: string }).bulan);
  const ganda = bulanGanda.filter((b, i) => bulanGanda.indexOf(b) !== i);
  if (ganda.length) galat.push(`Ada dua kolom untuk bulan yang sama (${[...new Set(ganda)].join(", ")}). Gabungkan dulu di sheet.`);
  for (const k of kolom) if (k.jenis === "abaikan") catatan.push(`Kolom "${k.judul}" tidak dikenali dan tidak diimpor.`);
  if (!kolom.some((k) => k.jenis === "bulan")) catatan.push("Tidak ada kolom bulan (mis. \"July 26\"). Hanya saldo awal yang diimpor.");

  const siswa: SiswaImpor[] = [];
  const namaDipakai = new Set<string>();
  for (const [n, r] of tabel.slice(hi + 1).entries()) {
    const nama = r[iNama] ?? "";
    if (!nama || /^total\b/i.test(nama)) continue;
    const nomorBaris = hi + n + 2;
    const kunci = nama.toUpperCase();
    if (namaDipakai.has(kunci)) {
      galat.push(`Nama "${nama}" muncul lebih dari sekali (baris ${nomorBaris}).`);
      continue;
    }
    namaDipakai.add(kunci);

    const s: SiswaImpor = {
      nama,
      saldoAwal: [],
      setoran: [],
      totalSheet: { subtotalAwal: null, totalKelas: null, total: null },
      hitung: { saldoAwal: 0, setoran: 0, total: 0 },
      selisih: [],
    };
    for (const k of kolom) {
      if (k.jenis === "abaikan") continue;
      const nilai = bacaAngkaSel(r[k.indeks]);
      if (nilai === null) {
        galat.push(`Isi kolom "${k.judul}" untuk ${nama} bukan angka: "${r[k.indeks]}".`);
        continue;
      }
      const kosong = !String(r[k.indeks] ?? "").trim();
      if (k.jenis === "saldo_awal") {
        if (nilai !== 0) s.saldoAwal.push({ kolom: k.judul, nominal: nilai });
        s.hitung.saldoAwal += nilai;
      } else if (k.jenis === "bulan") {
        if (nilai < 0) galat.push(`Setoran ${k.judul} untuk ${nama} bernilai negatif (${nilai}).`);
        else if (nilai > 0) s.setoran.push({ kolom: k.judul, bulan: k.bulan, nominal: nilai });
        s.hitung.setoran += nilai;
      } else if (!kosong) {
        if (k.jenis === "subtotal_awal") s.totalSheet.subtotalAwal = nilai;
        if (k.jenis === "total_kelas") s.totalSheet.totalKelas = nilai;
        if (k.jenis === "total") s.totalSheet.total = nilai;
      }
    }
    s.hitung.total = s.hitung.saldoAwal + s.hitung.setoran;
    const t = s.totalSheet;
    const judulKolom = (j: KolomSheet["jenis"]) => kolom.find((k) => k.jenis === j)?.judul ?? j;
    if (t.subtotalAwal !== null && t.subtotalAwal !== s.hitung.saldoAwal)
      s.selisih.push(`${judulKolom("subtotal_awal")} di sheet ${t.subtotalAwal}, hasil jumlah ${s.hitung.saldoAwal}`);
    if (t.totalKelas !== null && t.totalKelas !== s.hitung.setoran)
      s.selisih.push(`${judulKolom("total_kelas")} di sheet ${t.totalKelas}, hasil jumlah ${s.hitung.setoran}`);
    if (t.total !== null && t.total !== s.hitung.total) s.selisih.push(`${judulKolom("total")} di sheet ${t.total}, hasil jumlah ${s.hitung.total}`);
    siswa.push(s);
  }
  if (!siswa.length) galat.push("Tidak ada baris siswa di bawah judul NAMA.");
  return { kolom, siswa, galat, catatan };
}

/** Bulan paling awal di antara kolom bulan (YYYY-MM), untuk tanggal saldo awal bawaan. */
export function bulanPertama(r: RencanaImpor): string | null {
  const b = r.kolom.flatMap((k) => (k.jenis === "bulan" ? [k.bulan] : [])).sort();
  return b[0] ?? null;
}
