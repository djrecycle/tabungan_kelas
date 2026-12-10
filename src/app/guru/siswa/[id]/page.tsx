import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, KeyRound } from "lucide-react";
import { gantiKodeCek } from "@/app/actions/kelas";
import { JenisBadge } from "@/components/jenis-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, PageHeader, StatCard } from "@/components/ui/misc";
import { daftarKelas, detailSiswa, setoranPerBulan } from "@/lib/data";
import { JENIS } from "@/lib/tabungan";
import { hariIni, namaBulan, namaRapi, rupiah, tanggalPendek, waktuWib } from "@/lib/utils";
import { UbahSiswaForm } from "../../kelas/forms";
import { BatalButton, TransaksiForm } from "./forms";

type Props = { params: Promise<{ id: string }> };

const idValid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const d = idValid(id) ? await detailSiswa(id) : null;
  return { title: d ? namaRapi(d.siswa.nama) : "Siswa" };
}

export default async function DetailSiswa({ params }: Props) {
  const { id } = await params;
  if (!idValid(id)) notFound();
  const [d, kelas] = await Promise.all([detailSiswa(id), daftarKelas({ termasukArsip: true })]);
  if (!d) notFound();
  const { siswa, ringkas, riwayat } = d;
  const perBulan = setoranPerBulan(riwayat);
  const maks = Math.max(1, ...perBulan.map((b) => b.total));

  return (
    <>
      <Link href={`/guru/kelas/${d.kelas.id}`} className="no-print mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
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
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Catat transaksi</CardTitle>
              <CardDescription>Setor, tarik, potongan, atau saldo awal untuk siswa ini.</CardDescription>
            </CardHeader>
            <CardContent>
              <TransaksiForm siswaId={siswa.id} hariIni={hariIni()} saldo={ringkas.saldo} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Riwayat transaksi</CardTitle>
              <CardDescription>Transaksi yang salah tidak dihapus, tetapi dibatalkan dengan alasan.</CardDescription>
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
                        <div className="flex items-center gap-2">
                          <span className={`angka font-bold ${batal ? "line-through" : JENIS[t.jenis].arah < 0 ? "text-danger" : "text-success"}`}>
                            {JENIS[t.jenis].arah < 0 ? "−" : "+"}
                            {rupiah(t.nominal)}
                          </span>
                          {!batal && <BatalButton id={t.id} ringkasan={`${JENIS[t.jenis].label} ${rupiah(t.nominal)} tanggal ${tanggalPendek(t.tanggal)}`} />}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card>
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

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="size-4" /> Kode cek saldo
              </CardTitle>
              <CardDescription>Siswa membuka halaman Cek Saldo dan mengetik kode ini.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <p className="font-mono text-3xl font-extrabold tracking-[0.3em]">{siswa.kodeCek}</p>
              <form action={gantiKodeCek}>
                <input type="hidden" name="id" value={siswa.id} />
                <Button type="submit" variant="outline" size="sm">
                  Ganti kode (kode lama tidak berlaku)
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data siswa</CardTitle>
            </CardHeader>
            <CardContent>
              <UbahSiswaForm siswa={siswa} kelas={kelas} />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
