import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, FileUp, HandCoins, Plus, Users, Wallet } from "lucide-react";
import { JenisBadge } from "@/components/jenis-badge";
import { KelasPicker } from "@/components/kelas-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, PageHeader, StatCard } from "@/components/ui/misc";
import { siswaKelas, transaksiTerbaru } from "@/lib/data";
import { pilihKelas } from "@/lib/kelas-pilihan";
import { JENIS } from "@/lib/tabungan";
import { bulanIni, namaBulan, namaRapi, rupiah, tanggalPendek } from "@/lib/utils";

export const metadata: Metadata = { title: "Beranda guru" };

export default async function BerandaGuru({ searchParams }: { searchParams: Promise<{ kelas?: string }> }) {
  const { kelas, daftar } = await pilihKelas((await searchParams).kelas);
  if (!kelas)
    return (
      <>
        <PageHeader title="Selamat datang" description="Belum ada kelas. Mulai dengan mengimpor sheet tabungan, atau buat kelas baru." />
        <EmptyState
          icon={<Wallet />}
          title="Belum ada kelas"
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link href="/guru/impor">
                  <FileUp /> Impor dari sheet
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/guru/kelas">
                  <Plus /> Buat kelas
                </Link>
              </Button>
            </div>
          }
        >
          Data dari sheet (mis. TABUNGAN 9B) bisa dipindahkan sekali jalan lewat menu Impor dari Sheet.
        </EmptyState>
      </>
    );

  const [siswa, terbaru] = await Promise.all([siswaKelas(kelas.id), transaksiTerbaru(kelas.id)]);
  const bulan = bulanIni();
  const totalSaldo = siswa.reduce((t, s) => t + s.saldo, 0);
  const setorBulanIni = siswa.reduce((t, s) => t + s.setorBulanIni, 0);
  const belum = siswa.filter((s) => s.setorBulanIni === 0);

  return (
    <>
      <PageHeader
        title={`Kelas ${kelas.nama}`}
        description={kelas.tahunAjaran ? `Tahun ajaran ${kelas.tahunAjaran}` : undefined}
        action={
          <>
            <KelasPicker daftar={daftar} terpilih={kelas.id} />
            <Button asChild>
              <Link href={`/guru/setor?kelas=${kelas.id}`}>
                <HandCoins /> Input setoran
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total saldo kelas" value={rupiah(totalSaldo)} icon={<Wallet />} />
        <StatCard label={`Setoran ${namaBulan(bulan)}`} value={rupiah(setorBulanIni)} icon={<HandCoins />} keterangan={`${siswa.length - belum.length} dari ${siswa.length} siswa`} />
        <StatCard label="Siswa aktif" value={siswa.length} icon={<Users />} />
        <StatCard label="Rata-rata saldo" value={rupiah(siswa.length ? Math.round(totalSaldo / siswa.length) : 0)} icon={<CalendarCheck />} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Saldo siswa</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            {siswa.length === 0 ? (
              <p className="px-5 pb-4 text-sm text-muted-foreground">
                Belum ada siswa. <Link className="font-semibold text-primary" href={`/guru/kelas/${kelas.id}`}>Tambah siswa</Link>
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="angka w-full text-sm">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr className="border-b">
                      <th className="px-5 py-2 font-semibold">Nama</th>
                      <th className="px-3 py-2 text-right font-semibold">Bulan ini</th>
                      <th className="px-5 py-2 text-right font-semibold">Saldo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {siswa.map((s) => (
                      <tr key={s.id} className="border-b last:border-0 hover:bg-muted/60">
                        <td className="px-5 py-2.5">
                          <Link href={`/guru/siswa/${s.id}`} className="font-semibold hover:text-primary">
                            {namaRapi(s.nama)}
                          </Link>
                        </td>
                        <td className={`px-3 py-2.5 text-right ${s.setorBulanIni ? "" : "text-muted-foreground"}`}>{s.setorBulanIni ? rupiah(s.setorBulanIni) : "–"}</td>
                        <td className="px-5 py-2.5 text-right font-bold">{rupiah(s.saldo)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Belum menabung {namaBulan(bulan)}</CardTitle>
            </CardHeader>
            <CardContent>
              {belum.length === 0 ? (
                <p className="text-sm text-muted-foreground">Semua siswa sudah menabung bulan ini.</p>
              ) : (
                <ul className="flex flex-wrap gap-1.5">
                  {belum.map((s) => (
                    <li key={s.id}>
                      <Link href={`/guru/siswa/${s.id}`} className="inline-block rounded-full bg-warning-soft px-3 py-1 text-sm font-semibold hover:brightness-95">
                        {namaRapi(s.nama)}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Catatan terbaru</CardTitle>
            </CardHeader>
            <CardContent>
              {terbaru.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada transaksi.</p>
              ) : (
                <ul className="grid gap-2.5">
                  {terbaru.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <Link href={`/guru/siswa/${t.siswaId}`} className="block truncate font-semibold hover:text-primary">
                          {namaRapi(t.nama)}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {tanggalPendek(t.tanggal)} · <JenisBadge jenis={t.jenis} />
                        </p>
                      </div>
                      <span className={`angka shrink-0 font-bold ${JENIS[t.jenis].arah < 0 ? "text-danger" : "text-success"}`}>
                        {JENIS[t.jenis].arah < 0 ? "−" : "+"}
                        {rupiah(t.nominal)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
