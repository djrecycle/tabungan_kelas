import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { KelasPicker } from "@/components/kelas-picker";
import { PrintButton } from "@/components/print-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { rekapKelas } from "@/lib/data";
import { pilihKelas } from "@/lib/kelas-pilihan";
import { angka, namaBulan, namaRapi, tanggalPanjang, hariIni } from "@/lib/utils";

export const metadata: Metadata = { title: "Rekap bulanan" };

export default async function RekapPage({ searchParams }: { searchParams: Promise<{ kelas?: string }> }) {
  const { kelas, daftar } = await pilihKelas((await searchParams).kelas);
  if (!kelas) return <EmptyState title="Belum ada kelas" />;
  const r = await rekapKelas(kelas.id);
  const sel = "px-3 py-2 text-right whitespace-nowrap";
  return (
    <>
      <PageHeader
        title={`Rekap tabungan kelas ${kelas.nama}`}
        description={<span className="hidden print:inline">Dicetak {tanggalPanjang(hariIni())}. </span>}
        action={
          <div className="no-print flex flex-wrap items-center gap-2">
            <KelasPicker daftar={daftar} terpilih={kelas.id} />
            <Button asChild variant="outline" size="sm">
              <Link href={`/api/ekspor/rekap?kelas=${kelas.id}`} prefetch={false}>
                <Download /> Unduh Excel
              </Link>
            </Button>
            <PrintButton />
          </div>
        }
      />
      <p className="no-print mb-3 text-sm text-muted-foreground">
        Kolom bulan berisi jumlah setoran di bulan itu. Saldo = saldo awal + semua setoran − penarikan dan potongan. Angka dalam rupiah.
      </p>
      {r.baris.length === 0 ? (
        <EmptyState title="Belum ada siswa di kelas ini" />
      ) : (
        <Card className="overflow-x-auto print:overflow-visible print:border-0 print:shadow-none">
          <table className="angka w-full text-sm print:text-[10px]">
            <thead className="bg-muted/60 text-xs">
              <tr className="border-b">
                <th className="px-3 py-2 text-left">No</th>
                <th className="sticky left-0 bg-muted px-3 py-2 text-left print:static">Nama</th>
                <th className={sel}>Saldo awal</th>
                {r.bulan.map((b) => (
                  <th key={b} className={sel}>
                    {namaBulan(b, true)}
                  </th>
                ))}
                <th className={sel}>Tarik/potongan</th>
                <th className={sel}>Saldo</th>
              </tr>
            </thead>
            <tbody>
              {r.baris.map((b, i) => (
                <tr key={b.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                  <td className="sticky left-0 bg-card px-3 py-2 font-semibold whitespace-nowrap print:static">
                    <Link href={`/guru/siswa/${b.id}`} className="hover:text-primary">
                      {namaRapi(b.nama)}
                    </Link>
                    {!b.aktif && <span className="ml-1 text-xs font-normal text-muted-foreground">(nonaktif)</span>}
                  </td>
                  <td className={sel}>{angka(b.saldoAwal)}</td>
                  {r.bulan.map((bl) => (
                    <td key={bl} className={`${sel} ${b.perBulan[bl] ? "" : "text-muted-foreground"}`}>
                      {b.perBulan[bl] ? angka(b.perBulan[bl]) : "–"}
                    </td>
                  ))}
                  <td className={`${sel} ${b.keluar ? "text-danger" : "text-muted-foreground"}`}>{b.keluar ? angka(b.keluar) : "–"}</td>
                  <td className={`${sel} font-bold`}>{angka(b.saldo)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 bg-muted/60 font-bold">
              <tr>
                <td />
                <td className="sticky left-0 bg-muted px-3 py-2 print:static">Total</td>
                <td className={sel}>{angka(r.total.saldoAwal)}</td>
                {r.bulan.map((b) => (
                  <td key={b} className={sel}>
                    {angka(r.totalPerBulan[b])}
                  </td>
                ))}
                <td className={sel}>{angka(r.total.keluar)}</td>
                <td className={sel}>{angka(r.total.saldo)}</td>
              </tr>
            </tfoot>
          </table>
        </Card>
      )}
    </>
  );
}
