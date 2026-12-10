import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ringkasRiwayat, riwayatUntukSiswa, setoranPerBulan, siswaDariKode } from "@/lib/data";
import { ipPengunjung } from "@/lib/ip";
import { kodeValid, rapikanKode } from "@/lib/kode";
import { rateLimit, sedangDibatasi } from "@/lib/ratelimit";
import { JENIS } from "@/lib/tabungan";
import { namaBulan, namaRapi, rupiah, tanggalPendek } from "@/lib/utils";

// Kode ada di alamat halaman: jangan diteruskan ke situs lain lewat Referer, dan jangan diindeks.
export const metadata: Metadata = { title: "Saldo tabungan", referrer: "no-referrer", robots: { index: false, follow: false } };

export default async function SaldoSiswa({ params }: { params: Promise<{ kode: string }> }) {
  const kode = rapikanKode(decodeURIComponent((await params).kode));
  const ip = await ipPengunjung();
  // Batas tebakan sama dengan formulir /cek: 10 kode salah per 10 menit per alamat IP. Kode benar tidak dihitung.
  const kunci = `cek-salah:${ip}`;
  if (sedangDibatasi(kunci, 10).ya) notFound();
  const s = kodeValid(kode) ? await siswaDariKode(kode) : null;
  if (!s) {
    rateLimit(kunci, 10, 10 * 60 * 1000);
    notFound();
  }

  const riwayat = await riwayatUntukSiswa(s.id);
  const r = ringkasRiwayat(riwayat);
  const perBulan = setoranPerBulan(riwayat);
  return (
    <>
      <Link href="/cek" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Kode lain
      </Link>
      <p className="text-sm font-semibold text-muted-foreground">Kelas {s.kelas}</p>
      <h1 className="text-xl font-extrabold tracking-tight">{namaRapi(s.nama)}</h1>
      <div className="mt-4 rounded-xl bg-primary p-5 text-primary-foreground">
        <p className="text-sm font-semibold opacity-80">Saldo tabungan</p>
        <p className="angka text-4xl font-extrabold">{rupiah(r.saldo)}</p>
      </div>
      <dl className="angka mt-4 grid gap-1.5 text-sm">
        {r.saldo_awal > 0 && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Saldo awal</dt>
            <dd className="font-semibold">{rupiah(r.saldo_awal)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Total setoran</dt>
          <dd className="font-semibold">{rupiah(r.setor)}</dd>
        </div>
        {r.tarik + r.potongan > 0 && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Diambil / potongan</dt>
            <dd className="font-semibold text-danger">−{rupiah(r.tarik + r.potongan)}</dd>
          </div>
        )}
      </dl>

      {perBulan.length > 0 && (
        <>
          <h2 className="mt-6 mb-2 font-bold">Setoran per bulan</h2>
          <ul className="angka grid gap-1 text-sm">
            {perBulan.map((b) => (
              <li key={b.bulan} className="flex justify-between border-b border-dashed py-1 last:border-0">
                <span>{namaBulan(b.bulan)}</span>
                <span className="font-semibold">{rupiah(b.total)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="mt-6 mb-2 font-bold">Riwayat</h2>
      {riwayat.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada catatan.</p>
      ) : (
        <ul className="angka grid gap-1 text-sm">
          {riwayat.slice(0, 30).map((t, i) => (
            <li key={i} className="flex items-start justify-between gap-3 border-b border-dashed py-1.5 last:border-0">
              <span className="min-w-0">
                <span className="font-semibold">{tanggalPendek(t.tanggal)}</span> · {JENIS[t.jenis].label}
                {t.keterangan && <span className="block truncate text-xs text-muted-foreground">{t.keterangan}</span>}
              </span>
              <span className={`shrink-0 font-semibold ${JENIS[t.jenis].arah < 0 ? "text-danger" : "text-success"}`}>
                {JENIS[t.jenis].arah < 0 ? "−" : "+"}
                {rupiah(t.nominal)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-center text-xs text-muted-foreground">Ada yang tidak sesuai? Tanyakan ke gurumu.</p>
    </>
  );
}
