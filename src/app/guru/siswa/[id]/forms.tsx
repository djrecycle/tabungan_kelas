"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { batalkanTransaksi, tambahTransaksi } from "@/app/actions/transaksi";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit";
import { initialState } from "@/lib/action-result";
import { DAFTAR_JENIS, JENIS } from "@/lib/tabungan";
import { bacaNominal, rupiah } from "@/lib/utils";

export function TransaksiForm({ siswaId, hariIni, saldo }: { siswaId: string; hariIni: string; saldo: number }) {
  const [state, action] = useActionState(tambahTransaksi, initialState);
  const [jenis, setJenis] = useState<(typeof DAFTAR_JENIS)[number]>("setor");
  const [nominal, setNominal] = useState("");
  const ref = useRef<HTMLFormElement>(null);
  const sebelum = useRef(state);
  useEffect(() => {
    if (state !== sebelum.current && state.ok && state.message) {
      toast.success(state.message);
      ref.current?.reset();
      setNominal("");
      setJenis("setor");
    }
    sebelum.current = state;
  }, [state]);
  const n = bacaNominal(nominal);
  const keluar = JENIS[jenis].arah < 0;
  const e = state.fieldErrors ?? {};
  return (
    <form ref={ref} action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="siswaId" value={siswaId} />
      <Field label="Jenis" htmlFor="jenis" hint={JENIS[jenis].keterangan}>
        <Select id="jenis" name="jenis" value={jenis} onChange={(ev) => setJenis(ev.target.value as typeof jenis)}>
          {DAFTAR_JENIS.map((j) => (
            <option key={j} value={j}>
              {JENIS[j].label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Tanggal" htmlFor="tanggal" error={e.tanggal}>
        <Input id="tanggal" name="tanggal" type="date" defaultValue={hariIni} max={hariIni} required />
      </Field>
      <Field
        label="Nominal"
        htmlFor="nominal"
        error={e.nominal}
        hint={n !== null && !Number.isNaN(n) && n > 0 ? `${rupiah(n)}${keluar ? ` · saldo menjadi ${rupiah(saldo - n)}` : ""}` : keluar ? `Saldo sekarang ${rupiah(saldo)}` : "mis. 5000 atau 5rb"}
      >
        <Input id="nominal" name="nominal" inputMode="numeric" autoComplete="off" value={nominal} onChange={(ev) => setNominal(ev.target.value)} required />
      </Field>
      <Field label={keluar ? "Keterangan (wajib)" : "Keterangan (opsional)"} htmlFor="keterangan" error={e.keterangan}>
        <Input id="keterangan" name="keterangan" maxLength={200} placeholder={keluar ? "mis. Untuk biaya study tour" : ""} required={keluar} />
      </Field>
      <div className="sm:col-span-2">
        <FormMessage state={state.ok ? initialState : state} />
      </div>
      <SubmitButton className="sm:col-span-2" variant={keluar ? "danger" : "default"} pendingText="Menyimpan…">
        Simpan {JENIS[jenis].label.toLowerCase()}
      </SubmitButton>
    </form>
  );
}

/** Tombol "Batalkan" pada satu transaksi: meminta alasan sebelum mengirim. */
export function BatalButton({ id, ringkasan }: { id: string; ringkasan: string }) {
  const [buka, setBuka] = useState(false);
  // Toast dipanggil langsung setelah aksi selesai: begitu dibatalkan, baris ini tidak lagi punya tombol Batalkan
  // (komponen ini hilang dari halaman), jadi efek setelah render tidak akan sempat berjalan.
  const [state, action] = useActionState(async (prev: typeof initialState, fd: FormData) => {
    const hasil = await batalkanTransaksi(prev, fd);
    if (hasil.ok && hasil.message) toast.success(hasil.message);
    return hasil;
  }, initialState);
  if (!buka)
    return (
      <Button size="sm" variant="ghost" className="h-8 px-2 text-xs text-muted-foreground" onClick={() => setBuka(true)}>
        Batalkan
      </Button>
    );
  return (
    <form action={action} className="mt-2 grid w-full gap-2 rounded-lg bg-danger-soft p-3 basis-full">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm font-semibold">Batalkan {ringkasan}?</p>
      <Input name="alasan" placeholder="Alasan, mis. salah input nominal" maxLength={200} required autoFocus />
      <FormMessage state={state.ok ? initialState : state} />
      <div className="flex gap-2">
        <SubmitButton size="sm" variant="danger" pendingText="Membatalkan…">
          Ya, batalkan
        </SubmitButton>
        <Button size="sm" variant="ghost" onClick={() => setBuka(false)}>
          Tidak jadi
        </Button>
      </div>
    </form>
  );
}
