"use client";

import { useActionState } from "react";
import { cekKode } from "@/app/actions/cek";
import { FormMessage } from "@/components/form-message";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit";
import { initialState } from "@/lib/action-result";

export function CekForm() {
  const [state, action] = useActionState(cekKode, initialState);
  return (
    <form action={action} className="grid gap-4">
      <label htmlFor="kode" className="sr-only">
        Kode
      </label>
      <Input
        id="kode"
        name="kode"
        placeholder="mis. K7M2QX"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={12}
        required
        className="h-14 text-center font-mono text-2xl font-bold tracking-[0.3em] uppercase"
      />
      <FormMessage state={state} />
      <SubmitButton size="lg" pendingText="Mencari…">
        Lihat saldo
      </SubmitButton>
    </form>
  );
}
