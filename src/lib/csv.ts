/**
 * Pembaca CSV/TSV kecil untuk file unduhan Google Sheets (File > Download > CSV) atau teks yang ditempel
 * dari spreadsheet (dipisah tab). Mendukung tanda kutip, "" di dalam kutipan, dan baris baru di dalam sel.
 * Pemisah dipilih otomatis dari baris pertama yang berisi: tab, titik koma, atau koma.
 */
export function bacaCsv(teks: string): string[][] {
  const isi = teks.replace(/^﻿/, "");
  const contoh = isi.split(/\r?\n/).find((l) => l.trim()) ?? "";
  const hitung = (c: string) => contoh.split(c).length - 1;
  const pemisah = hitung("\t") > 0 ? "\t" : hitung(";") > hitung(",") ? ";" : ",";

  const baris: string[][] = [];
  let sel = "";
  let row: string[] = [];
  let kutip = false;
  for (let i = 0; i < isi.length; i++) {
    const c = isi[i];
    if (kutip) {
      if (c === '"') {
        if (isi[i + 1] === '"') {
          sel += '"';
          i++;
        } else kutip = false;
      } else sel += c;
      continue;
    }
    if (c === '"' && sel === "") kutip = true;
    else if (c === pemisah) {
      row.push(sel);
      sel = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && isi[i + 1] === "\n") i++;
      row.push(sel);
      baris.push(row);
      row = [];
      sel = "";
    } else sel += c;
  }
  if (sel !== "" || row.length) {
    row.push(sel);
    baris.push(row);
  }
  return baris;
}
