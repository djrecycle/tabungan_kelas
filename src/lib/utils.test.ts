import { test } from "node:test";
import assert from "node:assert/strict";
import { bacaNominal, namaBulan, namaRapi, rupiah, tambahHari } from "./utils";
import { buatKodeCek, kodeValid, rapikanKode } from "./kode";

test("bacaNominal", () => {
  assert.equal(bacaNominal("10000"), 10000);
  assert.equal(bacaNominal("10.000"), 10000);
  assert.equal(bacaNominal("Rp 10.000"), 10000);
  assert.equal(bacaNominal("10,000"), 10000);
  assert.equal(bacaNominal("5rb"), 5000);
  assert.equal(bacaNominal("2,5 rb"), 2500);
  assert.equal(bacaNominal("1,5jt"), 1500000);
  assert.equal(bacaNominal("10.000,00"), 10000);
  assert.equal(bacaNominal(""), null);
  assert.ok(Number.isNaN(bacaNominal("sepuluh")));
  assert.ok(Number.isNaN(bacaNominal("-5000")));
});

test("format", () => {
  assert.equal(rupiah(392000).replace(/\s/g, " "), "Rp 392.000");
  assert.equal(namaBulan("2026-07"), "Juli 2026");
  assert.equal(namaBulan("2026-09", true), "Sep 26");
  assert.equal(tambahHari("2026-07-01", -1), "2026-06-30");
  assert.equal(namaRapi("M JOHAN KARISMA PUTRA"), "M Johan Karisma Putra");
  assert.equal(namaRapi("Siti Aminah"), "Siti Aminah");
});

test("kode cek", () => {
  for (let i = 0; i < 200; i++) assert.ok(kodeValid(buatKodeCek()));
  assert.equal(rapikanKode(" k7m-2qx "), "K7M2QX");
  assert.ok(!kodeValid("K7M2Q0")); // 0 tidak dipakai
});

test("rentangBulan mengisi bulan yang kosong", async () => {
  const { rentangBulan } = await import("./utils");
  assert.deepEqual(rentangBulan(["2026-10", "2026-12", "2027-01"]), ["2026-10", "2026-11", "2026-12", "2027-01"]);
  assert.deepEqual(rentangBulan([]), []);
});
