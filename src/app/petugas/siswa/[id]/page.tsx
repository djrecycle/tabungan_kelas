import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { JenisBadge } from "@/components/jenis-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, PageHeader, StatCard } from "@/components/ui/misc";
import { detailSiswa, setoranPerBulan } from "@/lib/data";
import { requirePetugas } from "@/lib/session";
import { JENIS } from "@/lib/tabungan";
import { namaBulan, namaRapi, rupiah, tanggalPendek, waktuWib } from "@/lib/utils";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Rincian saldo" };

/**
 * Rincian saldo satu siswa, hanya baca. Sengaja tanpa kode cek siswa (itu rahasia: siapa pun yang tahu bisa
 * membuka saldo siswa itu) dan tanpa formulir ubah/batalkan.
 */
export default async function RincianPetugas({ params }: Props) {
  await requirePetugas();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const d = await detailSiswa(id);
  if (!d) notFound();
  const { siswa, ringkas, riwayat } = d;
  const perBulan = setoranPerBulan(riwayat);
  const maks = Math.max(1, ...perBulan.map((b) => b.total));

  return (
    <>
      <Link href={`/petugas?kelas=${d.kelas.id}`} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Kelas {d.kelas.nama}
      </Link>
      <PageHeader
        title={namaRapi(siswa.nama)}
        description={
          <>
            Kelas {d.kelas.nama}
            {siswa.nis ? ` · NIS ${siswa.nis}` : ""} {!siswa.aktif && <Badge className="ml-1">Nonaktif</Badge>}
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Saldo" value={rupiah(ringkas.saldo)} />
        <StatCard label="Saldo awal" value={rupiah(ringkas.saldo_awal)} keterangan="Bawaan dari kelas sebelumnya" />
        <StatCard label="Total setoran" value={rupiah(ringkas.setor)} />
        <StatCard label="Ditarik & potongan" value={rupiah(ringkas.tarik + ringkas.potongan)} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Riwayat transaksi</CardTitle>
            <CardDescription>Hanya untuk dilihat. Perubahan dan pembatalan dilakukan guru.</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            {riwayat.length === 0 ? (
              <p className="px-5 text-sm text-muted-foreground">Belum ada transaksi.</p>
            ) : (
              <ul className="divide-y">
                {riwayat.map((t) => {
                  const batal = Boolean(t.dibatalkanPada);
                  return (
                    <li key={t.id} className={`flex flex-wrap items-start gap-x-3 gap-y-1 px-5 py-3 ${batal ? "opacity-60" : ""}`}>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="angka font-semibold">{tanggalPendek(t.tanggal)}</span>
                          <JenisBadge jenis={t.jenis} />
                          {batal && <Badge tone="danger">Dibatalkan</Badge>}
                        </p>
                        {t.keterangan && <p className="mt-0.5 text-sm">{t.keterangan}</p>}
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Dicatat {t.dicatatOleh ?? "-"} · {waktuWib(t.createdAt)}
                          {batal && ` · Dibatalkan ${waktuWib(t.dibatalkanPada)}: ${t.alasanBatal}`}
                        </p>
                      </div>
                      <span className={`angka font-bold ${batal ? "line-through" : JENIS[t.jenis].arah < 0 ? "text-danger" : "text-success"}`}>
                        {JENIS[t.jenis].arah < 0 ? "−" : "+"}
                        {rupiah(t.nominal)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="content-start">
          <CardHeader>
            <CardTitle>Setoran per bulan</CardTitle>
          </CardHeader>
          <CardContent>
            {perBulan.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada setoran.</p>
            ) : (
              <ul className="grid gap-2">
                {perBulan.map((b) => (
                  <li key={b.bulan} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-2 text-sm">
                    <span className="text-muted-foreground">{namaBulan(b.bulan, true)}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-muted">
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${(b.total / maks) * 100}%` }} />
                    </span>
                    <span className="angka font-semibold">{rupiah(b.total)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
