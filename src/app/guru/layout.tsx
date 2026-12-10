import { AppShell } from "@/components/app-shell";
import { requireTeacher } from "@/lib/session";
import { jumlahMenunggu } from "@/lib/usulan";

export default async function GuruLayout({ children }: { children: React.ReactNode }) {
  const user = await requireTeacher();
  return (
    <AppShell user={user} menunggu={await jumlahMenunggu()}>
      {children}
    </AppShell>
  );
}
