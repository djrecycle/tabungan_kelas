"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { jalankanImpor, pratinjauImpor, type Pratinjau } from "@/app/actions/impor";
import { FormMessage } from "@/components/form-message";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit";
import type { ActionResult } from "@/lib/action-result";
import { namaRapi, rupiah, tanggalPanjang } from "@/lib/utils";

const kosong = { ok: false } as ActionResult<Pratinjau>;
const kosongImpor = { ok: false } as ActionResult<{ kelasId: string }>;

const LABEL_KOLOM: Record<string, string> = {
  saldo_awal: "Saldo awal",
  bulan: "Setoran bulan",
  subtotal_awal: "Pencocokan saldo awal",
  total_kelas: "Pencocokan setoran",
  total: "Pencocokan total",
  abaikan: "Diabaikan",
};

export function ImporForm() {
  const router = useRouter();
  const [teks, setTeks] = useState("");
  const [namaFile, setNamaFile] = useState("");
  const [lihat, aksiLihat] = useActionState(pratinjauImpor, kosong);
  const [hasil, aksiImpor] = useActionState(jalankanImpor, kosongImpor);
  const sebelum = useRef(hasil);

  useEffect(() => {
    if (hasil !== sebelum.current && hasil.ok && hasil.data) {
      toast.success(hasil.message ?? "Impor selesai.");
      router.push(`/guru?kelas=${hasil.data.kelasId}`);
    }
    sebelum.current = hasil;
  }, [hasil, router]);

  const p = lihat.ok ? lihat.data : undefined;
  const adaSelisih = Boolean(p?.siswa.some((s) => s.selisih.length));

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>1. Pilih data</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={aksiLihat} className="grid gap-4">
            <Field label="File CSV dari Google Sheets" htmlFor="file">
              <Input
                id="file"
                type="file"
                accept=".csv,.tsv,.txt,text/csv,text/plain"
                className="h-auto py-2"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  if (f.size > 1_000_000) {
                    toast.error("File terlalu besar (maks. 1 MB).");
                    return;
                  }
                  setNamaFile(f.name);
                  setTeks(await f.text());
                }}
              />
            </Field>
            <Field label="atau tempel isi sheet di sini" htmlFor="teks" hint={namaFile ? `Isi file ${namaFile} dimuat. Bisa disunting sebelum pratinjau.` : "Pilih seluruh tabel di Google Sheets (Ctrl+A), salin, lalu tempel."}>
              <Textarea id="teks" name="teks" rows={6} className="font-mono text-xs" value={teks} onChange={(e) => setTeks(e.target.value)} />
            </Field>
            <FormMessage state={lihat.ok ? { ok: false } : lihat} />
            <SubmitButton variant="secondary" disabled={!teks.trim()} pendingText="Membaca…">
              Lihat pratinjau
            </SubmitButton>
          </form>
        </CardContent>
      </Card>

      {p && (
        <Card>
          <CardHeader>
            <CardTitle>2. Periksa pratinjau</CardTitle>
            <CardDescription>
              {p.siswa.length} siswa · {p.jumlahTransaksi} transaksi · total saldo {rupiah(p.total)}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {p.galat.map((g) => (
              <Alert key={g} kind="error">
                {g}
              </Alert>
            ))}
            {p.catatan.map((c) => (
              <Alert key={c} kind="warning">
                {c}
              </Alert>
            ))}
            <div className="flex flex-wrap gap-1.5 text-xs">
              {p.kolom.map((k) => (
                <span key={k.indeks} className={`rounded-full px-2.5 py-1 font-semibold ${k.jenis === "abaikan" ? "bg-muted text-muted-foreground" : k.jenis === "bulan" ? "bg-success-soft" : k.jenis === "saldo_awal" ? "bg-primary-soft" : "bg-warning-soft"}`}>
                  {k.judul} <span className="font-normal opacity-70">· {LABEL_KOLOM[k.jenis]}</span>
                </span>
              ))}
            </div>
            <div className="overflow-x-auto rounded-lg border">
              <table className="angka w-full text-sm">
                <thead className="bg-muted/60 text-xs">
                  <tr>
                    <th className="px-3 py-2 text-left">Nama</th>
                    <th className="px-3 py-2 text-right">Saldo awal</th>
                    <th className="px-3 py-2 text-right">Setoran</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    <th className="px-3 py-2 text-left">Cocok dengan sheet</th>
                  </tr>
                </thead>
                <tbody>
                  {p.siswa.map((s) => (
                    <tr key={s.nama} className="border-t">
                      <td className="px-3 py-2 font-semibold whitespace-nowrap">{namaRapi(s.nama)}</td>
                      <td className="px-3 py-2 text-right">{rupiah(s.saldoAwal)}</td>
                      <td className="px-3 py-2 text-right">{rupiah(s.setoran)}</td>
                      <td className="px-3 py-2 text-right font-bold">{rupiah(s.total)}</td>
                      <td className="px-3 py-2">
                        {s.selisih.length === 0 ? (
                          <span className="inline-flex items-center gap-1 text-success">
                            <CircleCheck className="size-4" /> Cocok
                          </span>
                        ) : (
                          <span className="inline-flex items-start gap-1 text-danger">
                            <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {s.selisih.join("; ")}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {p && p.galat.length === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>3. Impor</CardTitle>
            <CardDescription>Hanya ke kelas baru atau kelas yang belum punya siswa, supaya data tidak tercatat dua kali.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={aksiImpor} className="grid gap-4 sm:grid-cols-2">
              <input type="hidden" name="teks" value={teks} />
              <Field label="Nama kelas" htmlFor="namaKelas" hint="mis. 9B">
                <Input id="namaKelas" name="namaKelas" maxLength={30} required />
              </Field>
              <Field label="Tahun ajaran (opsional)" htmlFor="tahunAjaran" hint="mis. 2026/2027">
                <Input id="tahunAjaran" name="tahunAjaran" maxLength={20} />
              </Field>
              <Field
                label="Tanggal saldo awal"
                htmlFor="tanggalSaldoAwal"
                className="sm:col-span-2"
                hint={p.tanggalSaldoAwal ? `Bawaan: sehari sebelum bulan pertama (${tanggalPanjang(p.tanggalSaldoAwal)}).` : "Tanggal pencatatan saldo bawaan."}
              >
                <Input id="tanggalSaldoAwal" name="tanggalSaldoAwal" type="date" defaultValue={p.tanggalSaldoAwal ?? ""} required />
              </Field>
              {adaSelisih && (
                <label className="flex items-start gap-2 rounded-lg bg-danger-soft p-3 text-sm sm:col-span-2">
                  <input type="checkbox" name="setujuSelisih" value="1" required className="mt-1" />
                  <span>Ada total yang tidak cocok dengan sheet. Saya sudah memeriksanya dan tetap ingin mengimpor (saldo dihitung dari kolom bagian dan bulan, bukan dari kolom TOTAL).</span>
                </label>
              )}
              <div className="sm:col-span-2">
                <FormMessage state={hasil.ok ? { ok: false } : hasil} />
              </div>
              <SubmitButton className="sm:col-span-2" size="lg" pendingText="Mengimpor…">
                Impor {p.siswa.length} siswa
              </SubmitButton>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
