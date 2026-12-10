"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { putuskanUsulan } from "@/app/actions/usulan";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/misc";
import { Input } from "@/components/ui/input";
import { initialState } from "@/lib/action-result";
import { namaRapi, rupiah, tanggalPendek, waktuWib } from "@/lib/utils";

export type PaketUsulan = {
  paketId: string;
  petugas: string | null;
  dibuat: string; // ISO
  tanggal: string;
  keterangan: string | null;
  kelas: string;
  baris: { id: string; nama: string; nominal: number; siswaAktif: boolean }[];
};

/** Satu kiriman petugas. Semua baris tercentang; guru bisa melepas centang lalu menyetujui atau menolak yang tercentang. */
export function PaketForm({ paket }: { paket: PaketUsulan }) {
  const [state, action, pending] = useActionState(putuskanUsulan, initialState);
  const [pilih, setPilih] = useState<Set<string>>(() => new Set(paket.baris.filter((b) => b.siswaAktif).map((b) => b.id)));
  useEffect(() => {
    if (state.ok && state.message) toast.success(state.message);
  }, [state]);

  const total = useMemo(() => paket.baris.filter((b) => pilih.has(b.id)).reduce((t, b) => t + b.nominal, 0), [paket.baris, pilih]);
  const ubah = (id: string) =>
    setPilih((lama) => {
      const baru = new Set(lama);
      if (baru.has(id)) baru.delete(id);
      else baru.add(id);
      return baru;
    });
  const semua = pilih.size === paket.baris.length;

  return (
    <Card className="overflow-hidden">
      <form action={action}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/50 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <p className="font-bold">
              Kelas {paket.kelas} · setoran {tanggalPendek(paket.tanggal)}
            </p>
            <p className="text-xs text-muted-foreground">
              Dari {paket.petugas ?? "petugas"} · dikirim {waktuWib(paket.dibuat)}
              {paket.keterangan ? ` · ${paket.keterangan}` : ""}
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              className="size-4"
              checked={semua}
              onChange={() => setPilih(semua ? new Set() : new Set(paket.baris.map((b) => b.id)))}
            />
            Pilih semua
          </label>
        </div>
        <ul className="divide-y">
          {paket.baris.map((b) => (
            <li key={b.id} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
              <input id={`u-${b.id}`} type="checkbox" className="size-4" name="id" value={b.id} checked={pilih.has(b.id)} onChange={() => ubah(b.id)} />
              <label htmlFor={`u-${b.id}`} className="min-w-0 flex-1 truncate font-semibold">
                {namaRapi(b.nama)} {!b.siswaAktif && <Badge className="ml-1">Nonaktif</Badge>}
              </label>
              <span className="angka font-bold">{rupiah(b.nominal)}</span>
            </li>
          ))}
        </ul>
        <div className="grid gap-3 border-t bg-card px-4 py-3 sm:px-5">
          <FormMessage state={state} />
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm">
              <span className="font-bold">{pilih.size}</span> dipilih · <span className="angka font-bold">{rupiah(total)}</span>
            </p>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Input name="alasan" maxLength={200} placeholder="Alasan (wajib bila menolak)" aria-label="Alasan penolakan" className="h-9 w-56" aria-invalid={state.fieldErrors?.alasan ? true : undefined} />
              <Button type="submit" name="keputusan" value="tolak" variant="danger-soft" size="sm" disabled={pending || pilih.size === 0}>
                Tolak
              </Button>
              <Button type="submit" name="keputusan" value="setuju" size="sm" disabled={pending || pilih.size === 0}>
                Setujui
              </Button>
            </div>
          </div>
        </div>
      </form>
    </Card>
  );
}
