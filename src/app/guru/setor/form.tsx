"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { setorMassal } from "@/app/actions/transaksi";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit";
import { initialState } from "@/lib/action-result";
import { bacaNominal, cn, namaRapi, rupiah } from "@/lib/utils";

type Siswa = { id: string; nama: string; saldo: number; setorBulanIni: number };

/**
 * Formulir setoran satu kelas. `aksi` bawaannya menyimpan langsung (guru); halaman petugas mengisinya dengan
 * `usulkanSetoran`, yang hanya membuat usulan untuk disetujui guru.
 */
export function SetorForm({
  kelasId,
  namaKelas,
  hariIni,
  siswa,
  aksi = setorMassal,
  labelSimpan = "Simpan setoran",
}: {
  kelasId: string;
  namaKelas: string;
  hariIni: string;
  siswa: Siswa[];
  aksi?: typeof setorMassal;
  labelSimpan?: string;
}) {
  const [state, action] = useActionState(aksi, initialState);
  const [nilai, setNilai] = useState<Record<string, string>>({});
  const [cari, setCari] = useState("");
  const [isiSemua, setIsiSemua] = useState("");
  const [putaran, setPutaran] = useState(0);

  // Setelah tersimpan: kosongkan semua kolom nominal.
  useEffect(() => {
    if (state.ok && state.message) {
      toast.success(state.message);
      setNilai({});
      setPutaran((p) => p + 1);
    }
  }, [state]);

  const ringkas = useMemo(() => {
    let jumlah = 0;
    let total = 0;
    let salah = 0;
    for (const v of Object.values(nilai)) {
      const n = bacaNominal(v);
      if (n === null) continue;
      if (Number.isNaN(n) || n <= 0) salah++;
      else {
        jumlah++;
        total += n;
      }
    }
    return { jumlah, total, salah };
  }, [nilai]);

  const terlihat = siswa.filter((s) => !cari.trim() || s.nama.toLowerCase().includes(cari.trim().toLowerCase()));
  const e = state.fieldErrors ?? {};

  return (
    <form action={action} key={putaran} className="grid gap-4">
      <input type="hidden" name="kelasId" value={kelasId} />
      <Card className="grid gap-4 p-4 sm:grid-cols-[12rem_1fr] sm:p-5">
        <Field label="Tanggal setoran" htmlFor="tanggal" error={e.tanggal}>
          <Input id="tanggal" name="tanggal" type="date" defaultValue={state.values?.tanggal ?? hariIni} max={hariIni} required />
        </Field>
        <Field label="Keterangan (opsional)" htmlFor="keterangan" hint="Berlaku untuk semua setoran di formulir ini">
          <Input id="keterangan" name="keterangan" maxLength={200} placeholder="mis. Tabungan Senin" defaultValue={state.values?.keterangan} />
        </Field>
      </Card>

      <div className="flex flex-wrap items-end gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Cari nama siswa" placeholder="Cari nama…" className="pl-9" value={cari} onChange={(ev) => setCari(ev.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <Input aria-label="Nominal untuk semua siswa" placeholder="mis. 2000" inputMode="numeric" className="w-32" value={isiSemua} onChange={(ev) => setIsiSemua(ev.target.value)} />
          <Button
            variant="secondary"
            onClick={() => {
              if (!isiSemua.trim()) return;
              setNilai((lama) => {
                const baru = { ...lama };
                for (const s of terlihat) if (!baru[s.id]?.trim()) baru[s.id] = isiSemua;
                return baru;
              });
            }}
          >
            Isi yang kosong
          </Button>
        </div>
      </div>

      <Card className="divide-y">
        {terlihat.map((s) => {
          const nama = `nominal_${s.id}`;
          const v = nilai[s.id] ?? "";
          const n = bacaNominal(v);
          const salah = Boolean(e[nama]) || (n !== null && (Number.isNaN(n) || n <= 0));
          return (
            <div key={s.id} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
              <div className="min-w-0 flex-1">
                <label htmlFor={nama} className="block truncate font-semibold">
                  {namaRapi(s.nama)}
                </label>
                <p className="angka text-xs text-muted-foreground">
                  Saldo {rupiah(s.saldo)}
                  {s.setorBulanIni > 0 && ` · bulan ini ${rupiah(s.setorBulanIni)}`}
                </p>
              </div>
              <div className="w-32 shrink-0 sm:w-40">
                <Input
                  id={nama}
                  name={nama}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0"
                  value={v}
                  aria-invalid={salah || undefined}
                  className={cn("angka text-right", salah && "border-danger")}
                  onChange={(ev) => setNilai((lama) => ({ ...lama, [s.id]: ev.target.value }))}
                />
                {n !== null && !Number.isNaN(n) && n > 0 && <p className="angka mt-0.5 text-right text-xs text-muted-foreground">{rupiah(n)}</p>}
                {e[nama] && <p className="mt-0.5 text-right text-xs font-medium text-danger">{e[nama]}</p>}
              </div>
            </div>
          );
        })}
        {/* Kolom siswa yang tersembunyi oleh pencarian tetap ikut terkirim. */}
        {siswa
          .filter((s) => !terlihat.includes(s) && nilai[s.id]?.trim())
          .map((s) => (
            <input key={s.id} type="hidden" name={`nominal_${s.id}`} value={nilai[s.id]} />
          ))}
        {terlihat.length === 0 && <p className="px-5 py-6 text-center text-sm text-muted-foreground">Tidak ada nama yang cocok.</p>}
      </Card>

      <FormMessage state={state.ok ? initialState : state} />

      <div className="sticky bottom-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card/95 p-3 shadow-lg backdrop-blur lg:bottom-4">
        <p className="text-sm">
          <span className="font-bold">{ringkas.jumlah}</span> setoran · total <span className="angka font-bold">{rupiah(ringkas.total)}</span>
          {ringkas.salah > 0 && <span className="ml-2 font-semibold text-danger">{ringkas.salah} nominal tidak valid</span>}
          <span className="block text-xs text-muted-foreground">Kelas {namaKelas}</span>
        </p>
        <SubmitButton disabled={ringkas.jumlah === 0 || ringkas.salah > 0} pendingText="Menyimpan…">
          {labelSimpan}
        </SubmitButton>
      </div>
    </form>
  );
}
