import type { Metadata } from "next";
import Link from "next/link";
import { HandCoins, Users, Wallet } from "lucide-react";
import { GantiSandiForm } from "@/app/guru/pengaturan/forms";
import { KelasPicker } from "@/components/kelas-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, EmptyState, PageHeader, StatCard } from "@/components/ui/misc";
import { siswaKelas } from "@/lib/data";
import { pilihKelas } from "@/lib/kelas-pilihan";
import { requirePetugas } from "@/lib/session";
import { menungguPerSiswa, usulanSaya } from "@/lib/usulan";
import { bulanIni, namaBulan, namaRapi, rupiah, tanggalPendek } from "@/lib/utils";

export const metadata: Metadata = { title: "Saldo kelas" };

const STATUS = { menunggu: { label: "Menunggu", tone: "warning" }, disetujui: { label: "Disetujui", tone: "success" }, ditolak: { label: "Ditolak", tone: "danger" } } as const;

export default async function BerandaPetugas({ searchParams }: { searchParams: Promise<{ kelas?: string }> }) {
  const petugas = await requirePetugas();
  const { kelas, daftar } = await pilihKelas((await searchParams).kelas);
  const saya = await usulanSaya(petugas.id);
  if (!kelas) return <EmptyState title="Belum ada kelas">Minta guru membuat kelas atau mengimpor data dulu.</EmptyState>;

  const [siswa, menunggu] = await Promise.all([siswaKelas(kelas.id), menungguPerSiswa(kelas.id)]);
  const totalSaldo = siswa.reduce((t, s) => t + s.saldo, 0);
  const setorBulanIni = siswa.reduce((t, s) => t + s.setorBulanIni, 0);

  return (
    <>
      <PageHeader
        title={`Kelas ${kelas.nama}`}
        description="Saldo yang tampil hanya setoran yang sudah disetujui guru. Setoran yang Anda kirim masuk setelah disetujui."
        action={
          <>
            <KelasPicker daftar={daftar} terpilih={kelas.id} />
            <Button asChild>
              <Link href={`/petugas/setor?kelas=${kelas.id}`}>
                <HandCoins /> Input setoran
              </Link>
            </Button>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Total saldo kelas" value={rupiah(totalSaldo)} icon={<Wallet />} />
        <StatCard label={`Setoran ${namaBulan(bulanIni())}`} value={rupiah(setorBulanIni)} icon={<HandCoins />} />
        <StatCard label="Siswa aktif" value={siswa.length} icon={<Users />} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Saldo siswa</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            {siswa.length === 0 ? (
              <p className="px-5 pb-4 text-sm text-muted-foreground">Belum ada siswa di kelas ini.</p>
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
                          <Link href={`/petugas/siswa/${s.id}`} className="font-semibold hover:text-primary">
                            {namaRapi(s.nama)}
                          </Link>
                          {menunggu.has(s.id) && <Badge tone="warning" className="ml-2">+{rupiah(menunggu.get(s.id))} menunggu</Badge>}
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
              <CardTitle>Setoran yang saya kirim</CardTitle>
            </CardHeader>
            <CardContent>
              {saya.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada.</p>
              ) : (
                <ul className="grid gap-3">
                  {saya.map((u) => (
                    <li key={u.id} className="text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate font-semibold">{namaRapi(u.nama)}</span>
                        <span className="angka shrink-0 font-bold">{rupiah(u.nominal)}</span>
                      </div>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        <Badge tone={STATUS[u.status].tone}>{STATUS[u.status].label}</Badge>
                        Kelas {u.kelas} · {tanggalPendek(u.tanggal)}
                      </p>
                      {u.status === "ditolak" && u.alasanTolak && <p className="mt-0.5 text-xs text-danger">Alasan: {u.alasanTolak}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Ganti kata sandi</CardTitle>
            </CardHeader>
            <CardContent>
              <GantiSandiForm />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
