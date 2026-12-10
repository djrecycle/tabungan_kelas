import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, PageHeader } from "@/components/ui/misc";
import { daftarKelas } from "@/lib/data";
import { rupiah } from "@/lib/utils";
import { BuatKelasForm } from "./forms";

export const metadata: Metadata = { title: "Kelas & siswa" };

export default async function KelasPage() {
  const kelas = await daftarKelas({ termasukArsip: true });
  return (
    <>
      <PageHeader title="Kelas & siswa" description="Kelola kelas dan daftar siswanya. Kelas yang sudah lulus bisa diarsipkan tanpa menghapus data." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Daftar kelas</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            {kelas.length === 0 ? (
              <p className="px-5 text-sm text-muted-foreground">Belum ada kelas.</p>
            ) : (
              <ul className="divide-y">
                {kelas.map((k) => (
                  <li key={k.id}>
                    <Link href={`/guru/kelas/${k.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/60">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">
                          Kelas {k.nama} {!k.aktif && <Badge className="ml-1">Arsip</Badge>}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {k.jumlahSiswa} siswa aktif{k.tahunAjaran ? ` · ${k.tahunAjaran}` : ""}
                        </p>
                      </div>
                      <span className="angka font-bold">{rupiah(k.saldo)}</span>
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Buat kelas baru</CardTitle>
          </CardHeader>
          <CardContent>
            <BuatKelasForm />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
