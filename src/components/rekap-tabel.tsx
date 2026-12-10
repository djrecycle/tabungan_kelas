import Link from "next/link";
import { Card } from "@/components/ui/card";
import type { Rekap } from "@/lib/data";
import { angka, namaBulan, namaRapi } from "@/lib/utils";

const sel = "px-3 py-2 text-right whitespace-nowrap";

/** Tabel rekap bergaya sheet lama: saldo awal, setoran tiap bulan, tarik/potongan, saldo. Dipakai halaman guru dan petugas. */
export function RekapTabel({ r, hrefSiswa }: { r: Rekap; hrefSiswa: (siswaId: string) => string }) {
  return (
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
                <Link href={hrefSiswa(b.id)} className="hover:text-primary">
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
  );
}
