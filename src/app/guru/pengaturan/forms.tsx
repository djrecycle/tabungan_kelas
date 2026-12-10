"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { gantiSandi } from "@/app/actions/auth";
import { tambahGuru } from "@/app/actions/guru";
import { FormMessage } from "@/components/form-message";
import { Field, Input, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit";
import { initialState } from "@/lib/action-result";

function useSukses(state: typeof initialState, ref: React.RefObject<HTMLFormElement | null>) {
  const sebelum = useRef(state);
  useEffect(() => {
    if (state !== sebelum.current && state.ok && state.message) {
      toast.success(state.message);
      ref.current?.reset();
    }
    sebelum.current = state;
  }, [state, ref]);
}

export function GantiSandiForm() {
  const [state, action] = useActionState(gantiSandi, initialState);
  const ref = useRef<HTMLFormElement>(null);
  useSukses(state, ref);
  const e = state.fieldErrors ?? {};
  return (
    <form ref={ref} action={action} className="grid gap-4">
      <Field label="Kata sandi sekarang" htmlFor="current" error={e.current}>
        <Input id="current" name="current" type="password" autoComplete="current-password" required />
      </Field>
      <Field label="Kata sandi baru" htmlFor="fresh" hint="Minimal 8 karakter" error={e.fresh}>
        <Input id="fresh" name="fresh" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <Field label="Ulangi kata sandi baru" htmlFor="confirmText" error={e.confirmText}>
        <Input id="confirmText" name="confirmText" type="password" autoComplete="new-password" required />
      </Field>
      <FormMessage state={state.ok ? initialState : state} />
      <SubmitButton pendingText="Menyimpan…">Simpan kata sandi baru</SubmitButton>
    </form>
  );
}

export function TambahGuruForm() {
  const [state, action] = useActionState(tambahGuru, initialState);
  const ref = useRef<HTMLFormElement>(null);
  useSukses(state, ref);
  const e = state.fieldErrors ?? {};
  const v = state.ok ? {} : (state.values ?? {});
  return (
    <form ref={ref} action={action} className="grid gap-4 sm:grid-cols-2">
      <Field label="Nama" htmlFor="name" error={e.name}>
        <Input id="name" name="name" defaultValue={v.name} required />
      </Field>
      <Field label="Email" htmlFor="email" error={e.email}>
        <Input id="email" name="email" type="email" defaultValue={v.email} required />
      </Field>
      <Field label="Peran" htmlFor="peran" hint="Petugas hanya bisa mengusulkan setoran dan melihat saldo." error={e.peran} className="sm:col-span-2">
        <Select id="peran" name="peran" defaultValue={v.peran ?? "guru"}>
          <option value="guru">Guru (mengelola semuanya)</option>
          <option value="petugas">Petugas input (setoran perlu persetujuan)</option>
        </Select>
      </Field>
      <Field label="Username (opsional)" htmlFor="username" error={e.username}>
        <Input id="username" name="username" autoCapitalize="none" defaultValue={v.username} />
      </Field>
      <Field label="Kata sandi awal" htmlFor="password" hint="Minimal 8 karakter. Minta guru itu menggantinya." error={e.password}>
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <div className="sm:col-span-2">
        <FormMessage state={state.ok ? initialState : state} />
      </div>
      <SubmitButton className="sm:col-span-2" pendingText="Membuat…">
        Tambah akun
      </SubmitButton>
    </form>
  );
}
