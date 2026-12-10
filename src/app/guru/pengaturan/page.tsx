import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { aturAktifGuru } from "@/app/actions/guru";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, PageHeader } from "@/components/ui/misc";
import { db, schema } from "@/db";
import { requireTeacher } from "@/lib/session";
import { GantiSandiForm, TambahGuruForm } from "./forms";

export const metadata: Metadata = { title: "Pengaturan" };

export default async function PengaturanPage() {
  const saya = await requireTeacher();
  const guru = saya.isAdmin
    ? await db
        .select({ id: schema.user.id, name: schema.user.name, email: schema.user.email, username: schema.user.username, isAdmin: schema.user.isAdmin, isPetugas: schema.user.isPetugas, banned: schema.user.banned })
        .from(schema.user)
        .where(eq(schema.user.role, "teacher"))
        .orderBy(asc(schema.user.createdAt))
    : [];
  return (
    <>
      <PageHeader title="Pengaturan" description={`Masuk sebagai ${saya.name} (${saya.email}${saya.username ? `, username ${saya.username}` : ""}).`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Ganti kata sandi</CardTitle>
          </CardHeader>
          <CardContent>
            <GantiSandiForm />
          </CardContent>
        </Card>
        {saya.isAdmin && (
          <div className="grid content-start gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Akun guru dan petugas</CardTitle>
                <CardDescription>Guru boleh mengelola semuanya. Petugas hanya mengusulkan setoran dan melihat saldo; usulannya masuk setelah disetujui guru. Hanya admin yang melihat bagian ini.</CardDescription>
              </CardHeader>
              <CardContent className="px-0">
                <ul className="divide-y">
                  {guru.map((g) => (
                    <li key={g.id} className="flex items-center gap-3 px-5 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">
                          {g.name} {g.isAdmin && <Badge tone="primary">Admin</Badge>} {g.isPetugas && <Badge tone="warning">Petugas input</Badge>} {g.banned && <Badge tone="danger">Nonaktif</Badge>}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {g.email}
                          {g.username ? ` · ${g.username}` : ""}
                        </p>
                      </div>
                      {g.id !== saya.id && (
                        <form action={aturAktifGuru}>
                          <input type="hidden" name="id" value={g.id} />
                          <input type="hidden" name="aktif" value={g.banned ? "1" : "0"} />
                          <Button type="submit" size="sm" variant={g.banned ? "secondary" : "ghost"}>
                            {g.banned ? "Aktifkan" : "Nonaktifkan"}
                          </Button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Tambah akun</CardTitle>
              </CardHeader>
              <CardContent>
                <TambahGuruForm />
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </>
  );
}
