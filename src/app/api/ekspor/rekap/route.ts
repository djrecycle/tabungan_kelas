import ExcelJS from "exceljs";
import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { ambilKelas, rekapKelas } from "@/lib/data";
import { getCurrentUser } from "@/lib/session";
import { JENIS } from "@/lib/tabungan";
import { hariIni, namaBulan } from "@/lib/utils";

export const runtime = "nodejs";

/** Rekap kelas dalam file Excel: lembar "Rekap" (seperti sheet lama) dan lembar "Transaksi" (semua catatan). */
export async function GET(req: Request) {
  const pengguna = await getCurrentUser();
  if (!pengguna) return new NextResponse("Silakan masuk dulu.", { status: 401 });
  if (pengguna.petugas) return new NextResponse("Akun petugas tidak bisa mengunduh rekap.", { status: 403 });
  const kelasId = new URL(req.url).searchParams.get("kelas") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(kelasId)) return new NextResponse("Kelas tidak valid.", { status: 400 });
  const kelas = await ambilKelas(kelasId);
  if (!kelas) return new NextResponse("Kelas tidak ditemukan.", { status: 404 });

  const r = await rekapKelas(kelasId);
  const wb = new ExcelJS.Workbook();
  wb.creator = "Tabungan Kelas";
  wb.created = new Date();
  const rp = '#,##0;[Red]-#,##0';

  const ws = wb.addWorksheet("Rekap", { views: [{ state: "frozen", xSplit: 2, ySplit: 3 }] });
  ws.addRow([`Rekap tabungan kelas ${kelas.nama}`]).font = { bold: true, size: 14 };
  ws.addRow([`Diunduh ${hariIni()}`]);
  const judul = ws.addRow(["No", "Nama", "Saldo awal", ...r.bulan.map((b) => namaBulan(b)), "Tarik/potongan", "Saldo"]);
  judul.font = { bold: true };
  judul.eachCell((c) => {
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE6F4EC" } };
    c.border = { bottom: { style: "thin" } };
  });
  r.baris.forEach((b, i) => ws.addRow([i + 1, b.nama, b.saldoAwal, ...r.bulan.map((bl) => b.perBulan[bl] ?? 0), b.keluar, b.saldo]));
  const tot = ws.addRow(["", "TOTAL", r.total.saldoAwal, ...r.bulan.map((b) => r.totalPerBulan[b]), r.total.keluar, r.total.saldo]);
  tot.font = { bold: true };
  tot.eachCell((c) => (c.border = { top: { style: "thin" } }));
  ws.getColumn(1).width = 5;
  ws.getColumn(2).width = 36;
  for (let c = 3; c <= 5 + r.bulan.length; c++) {
    ws.getColumn(c).width = 14;
    ws.getColumn(c).numFmt = rp;
  }

  const tr = wb.addWorksheet("Transaksi", { views: [{ state: "frozen", ySplit: 1 }] });
  tr.columns = [
    { header: "Tanggal", key: "tanggal", width: 12 },
    { header: "Nama", key: "nama", width: 34 },
    { header: "Jenis", key: "jenis", width: 12 },
    { header: "Masuk", key: "masuk", width: 12, style: { numFmt: rp } },
    { header: "Keluar", key: "keluar", width: 12, style: { numFmt: rp } },
    { header: "Keterangan", key: "keterangan", width: 34 },
    { header: "Dicatat oleh", key: "oleh", width: 18 },
    { header: "Status", key: "status", width: 40 },
  ];
  tr.getRow(1).font = { bold: true };
  const rows = await db
    .select({
      tanggal: schema.transaksi.tanggal,
      nama: schema.siswa.nama,
      jenis: schema.transaksi.jenis,
      nominal: schema.transaksi.nominal,
      keterangan: schema.transaksi.keterangan,
      oleh: schema.user.name,
      batal: schema.transaksi.dibatalkanPada,
      alasan: schema.transaksi.alasanBatal,
    })
    .from(schema.transaksi)
    .innerJoin(schema.siswa, eq(schema.siswa.id, schema.transaksi.siswaId))
    .leftJoin(schema.user, eq(schema.user.id, schema.transaksi.dicatatOleh))
    .where(and(eq(schema.siswa.kelasId, kelasId)))
    .orderBy(desc(schema.transaksi.tanggal), schema.siswa.nama);
  for (const t of rows) {
    const masuk = JENIS[t.jenis].arah > 0;
    const row = tr.addRow({
      tanggal: t.tanggal,
      nama: t.nama,
      jenis: JENIS[t.jenis].label,
      masuk: masuk ? t.nominal : null,
      keluar: masuk ? null : t.nominal,
      keterangan: t.keterangan ?? "",
      oleh: t.oleh ?? "",
      status: t.batal ? `DIBATALKAN: ${t.alasan ?? ""}` : "",
    });
    if (t.batal) row.font = { strike: true, color: { argb: "FF999999" } };
  }

  const buf = await wb.xlsx.writeBuffer();
  const nama = `rekap-tabungan-${kelas.nama.replace(/[^\w-]+/g, "_")}-${hariIni()}.xlsx`;
  return new NextResponse(Buffer.from(buf as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nama}"`,
      "Cache-Control": "no-store",
    },
  });
}
