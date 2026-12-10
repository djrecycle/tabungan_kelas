import type { JenisTransaksi } from "@/db/schema";
import { Badge } from "@/components/ui/misc";
import { JENIS } from "@/lib/tabungan";

const NADA: Record<JenisTransaksi, "success" | "danger" | "warning" | "primary"> = { setor: "success", saldo_awal: "primary", tarik: "danger", potongan: "warning" };

export function JenisBadge({ jenis }: { jenis: JenisTransaksi }) {
  return <Badge tone={NADA[jenis]}>{JENIS[jenis].label}</Badge>;
}
