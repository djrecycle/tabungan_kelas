import Link from "next/link";
import { PiggyBank } from "lucide-react";
import { cn } from "@/lib/utils";

export const NAMA_APLIKASI = "Tabungan Kelas";

/** Logo + nama aplikasi. `kecil` hanya logo. */
export function Brand({ href = "/", className, kecil }: { href?: string; className?: string; kecil?: boolean }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5 font-extrabold tracking-tight", className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-sm transition-transform group-hover:-rotate-6">
        <PiggyBank className="size-5" />
      </span>
      {!kecil && (
        <span className="leading-tight">
          Tabungan
          <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.18em] opacity-70">Kelas</span>
        </span>
      )}
    </Link>
  );
}
