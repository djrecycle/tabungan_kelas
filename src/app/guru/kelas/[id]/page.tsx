import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, HandCoins, QrCode, Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, PageHeader } from "@/components/ui/misc";
import { ambilKelas, siswaKelas } from "@/lib/data";
import { namaRapi, rupiah } from "@/lib/utils";
import { TambahSiswaForm, UbahKelasForm } from "../forms";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const k = await ambilKelas((await params).id).catch(() => null);
  return { title: k ? `Kelas ${k.nama}` : "Kelas" };
}

export default async function DetailKelas({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const kelas = await ambilKelas(id);
  if (!kelas) notFound();
  const siswa = await siswaKelas(id, { termasukNonaktif: true });
  return (
    <>
      <Link href="/guru/kelas" className="no-print mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Semua kelas
      </Link>
      <PageHeader
        title={`Kelas ${kelas.nama}`}
        description={`${siswa.filter((s) => s.aktif).length} siswa aktif · saldo ${rupiah(siswa.reduce((t, s) => t + s.saldo, 0))}`}
        action={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href={`/guru/rekap?kelas=${kelas.id}`}>
                <Table2 /> Rekap
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`/guru/kartu?kelas=${kelas.id}`}>
                <QrCode /> Kartu kode
              </Link>
            </Button>
            {kelas.aktif && (
              <Button asChild size="sm">
                <Link href={`/guru/setor?kelas=${kelas.id}`}>
                  <HandCoins /> Input setoran
                </Link>
              </Button>
            )}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Siswa</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            {siswa.length === 0 ? (
              <p className="px-5 text-sm text-muted-foreground">Belum ada siswa. Tambahkan di sebelah.</p>
            ) : (
              <ul className="divide-y">
                {siswa.map((s) => (
                  <li key={s.id}>
                    <Link href={`/guru/siswa/${s.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-muted/60">
                      <div className="min-w-0 flex-1">
                        <p className={`truncate font-semibold ${s.aktif ? "" : "text-muted-foreground line-through"}`}>{namaRapi(s.nama)}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.nis ? `NIS ${s.nis} · ` : ""}kode <span className="font-mono">{s.kodeCek}</span>
                        </p>
                      </div>
                      {!s.aktif && <Badge>Nonaktif</Badge>}
                      <span className="angka font-bold">{rupiah(s.saldo)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Tambah siswa</CardTitle>
            </CardHeader>
            <CardContent>
              <TambahSiswaForm kelasId={kelas.id} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Data kelas</CardTitle>
            </CardHeader>
            <CardContent>
              <UbahKelasForm kelas={kelas} />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
