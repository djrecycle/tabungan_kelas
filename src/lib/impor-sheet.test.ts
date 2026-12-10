import { test } from "node:test";
import assert from "node:assert/strict";
import { bacaCsv } from "./csv";
import { bacaAngkaSel, bacaBulan, bulanPertama, rencanakanImpor } from "./impor-sheet";

// Tata letak sama dengan sheet TABUNGAN 9B (nama siswa contoh, bukan data asli).
const CSV = [
  ",,,,,,,,,,,,,,,",
  ',NAMA,TOTAL 8B,Bu SHOPI(kelas 8A),Tambahan dari kelas 7,TAMBAHAN 10,TOTAL KESELURUHAN  7 dan 8,July 26,Agustus 26,Sep 26,Oktober 26,,,,TOTAL 9B,TOTAL KESELURUHAN',
  ',SISWA SATU,0,188000,100000,10000,298000,20000,20000,34000,20000,,,,94000,"Rp392,000.00"',
  ',SISWA DUA,9000,,76000,10000,95000,18000,20000,30000,14000,,,,82000,"Rp177,000.00"',
  ',SISWA TIGA,5000,,40000,10000,55000,2000,0,4500,10000,,,,16500,"Rp71,500.00"',
  ',SISWA EMPAT,12000,,48000,10000,70000,0,0,0,0,,,,0,"Rp70,000.00"',
  ',TOTAL KESELURUHAN,26000,188000,264000,40000,518000,40000,40000,68500,44000,,,,,"Rp710,500.00"',
  ",,,,20000,,,,,,,,,,,",
].join("\r\n");

test("bacaBulan mengenali bulan Indonesia dan Inggris", () => {
  assert.equal(bacaBulan("July 26"), "2026-07");
  assert.equal(bacaBulan("Agustus 26"), "2026-08");
  assert.equal(bacaBulan("Sep 26"), "2026-09");
  assert.equal(bacaBulan("Oktober 26"), "2026-10");
  assert.equal(bacaBulan("Desember 2026"), "2026-12");
  assert.equal(bacaBulan("TOTAL 9B"), null);
  assert.equal(bacaBulan("TAMBAHAN 10"), null);
});

test("bacaAngkaSel membaca format sheet", () => {
  assert.equal(bacaAngkaSel("Rp392,000.00"), 392000);
  assert.equal(bacaAngkaSel("4500"), 4500);
  assert.equal(bacaAngkaSel("4.500"), 4500);
  assert.equal(bacaAngkaSel("1,266,000"), 1266000);
  assert.equal(bacaAngkaSel(""), 0);
  assert.equal(bacaAngkaSel("lunas"), null);
});

test("rencanakanImpor memisahkan saldo awal, setoran bulanan, dan total", () => {
  const r = rencanakanImpor(bacaCsv(CSV));
  assert.deepEqual(r.galat, []);
  assert.deepEqual(
    r.kolom.map((k) => `${k.jenis}:${k.judul}`),
    [
      "saldo_awal:TOTAL 8B",
      "saldo_awal:Bu SHOPI(kelas 8A)",
      "saldo_awal:Tambahan dari kelas 7",
      "saldo_awal:TAMBAHAN 10",
      "subtotal_awal:TOTAL KESELURUHAN 7 dan 8",
      "bulan:July 26",
      "bulan:Agustus 26",
      "bulan:Sep 26",
      "bulan:Oktober 26",
      "total_kelas:TOTAL 9B",
      "total:TOTAL KESELURUHAN",
    ],
  );
  assert.equal(r.siswa.length, 4);
  const [satu, dua, tiga, empat] = r.siswa;
  assert.equal(satu.hitung.total, 392000);
  assert.deepEqual(satu.selisih, []);
  assert.deepEqual(satu.saldoAwal.map((s) => s.nominal), [188000, 100000, 10000]); // TOTAL 8B = 0 dilewati
  assert.equal(dua.hitung.total, 177000);
  assert.equal(tiga.hitung.setoran, 16500);
  assert.deepEqual(tiga.setoran.map((s) => s.bulan), ["2026-07", "2026-09", "2026-10"]); // Agustus = 0 dilewati
  assert.equal(empat.setoran.length, 0);
  assert.equal(r.siswa.reduce((t, s) => t + s.hitung.total, 0), 710500);
  assert.equal(bulanPertama(r), "2026-07");
});

test("rencanakanImpor melaporkan total yang tidak cocok", () => {
  const salah = CSV.replace('"Rp177,000.00"', '"Rp178,000.00"');
  const r = rencanakanImpor(bacaCsv(salah));
  assert.equal(r.siswa[1].selisih.length, 1);
  assert.match(r.siswa[1].selisih[0], /178000/);
});

test("rencanakanImpor menolak nama ganda dan sel bukan angka", () => {
  const ganda = CSV.replace("SISWA DUA", "SISWA SATU");
  assert.match(rencanakanImpor(bacaCsv(ganda)).galat.join(" "), /lebih dari sekali/);
  const teks = CSV.replace(",18000,", ",lunas,");
  assert.match(rencanakanImpor(bacaCsv(teks)).galat.join(" "), /bukan angka/);
});

test("teks tempelan dari spreadsheet (dipisah tab) juga terbaca", () => {
  const tab = ["NAMA\tTAMBAHAN 10\tJuly 26\tTOTAL 9B\tTOTAL KESELURUHAN", "SISWA SATU\t10000\t20000\t20000\t30000"].join("\n");
  const r = rencanakanImpor(bacaCsv(tab));
  assert.deepEqual(r.galat, []);
  assert.equal(r.siswa[0].hitung.total, 30000);
  assert.deepEqual(r.siswa[0].selisih, []);
});
