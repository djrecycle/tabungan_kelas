import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { ImporForm } from "./form";

export const metadata: Metadata = { title: "Impor dari sheet" };

export default function ImporPage() {
  return (
    <>
      <PageHeader title="Impor dari sheet" description="Pindahkan data tabungan dari Google Sheets ke aplikasi, sekali jalan per kelas." />
      <Card className="mb-6">
        <CardContent className="pt-5 text-sm leading-relaxed text-muted-foreground">
          <ol className="list-decimal space-y-1 pl-5">
            <li>
              Buka sheet tabungan kelas (mis. <b className="text-foreground">TABUNGAN 9B</b>) di Google Sheets, lalu pilih <b className="text-foreground">File → Download → Comma Separated Values (.csv)</b>. Yang diunduh hanya sheet yang sedang dibuka.
            </li>
            <li>Pilih file itu di bawah (atau salin seluruh tabel di Google Sheets lalu tempel ke kotak teks).</li>
            <li>Periksa pratinjaunya: setiap siswa, saldo awal, setoran per bulan, dan kecocokan dengan kolom TOTAL di sheet.</li>
            <li>Tekan Impor. Kelas, siswa (masing-masing dengan kode cek), dan transaksinya dibuat sekaligus.</li>
          </ol>
          <p className="mt-3">
            Kolom sebelum kolom bulan pertama (TOTAL 8B, Bu SHOPI, Tambahan dari kelas 7, TAMBAHAN 10, dan sejenisnya) menjadi <b className="text-foreground">saldo awal</b>. Kolom bulan (July 26, Agustus 26, …) menjadi setoran pada tanggal 1 bulan itu.
            Kolom TOTAL hanya dipakai untuk mencocokkan.
          </p>
        </CardContent>
      </Card>
      <ImporForm />
    </>
  );
}
