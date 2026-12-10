import Link from "next/link";

export default function KodeTidakAda() {
  return (
    <>
      <h1 className="text-xl font-extrabold">Kode tidak ditemukan</h1>
      <p className="mt-2 text-sm text-muted-foreground">Periksa lagi kode dari kartu tabunganmu, atau tunggu beberapa menit bila sudah terlalu sering mencoba.</p>
      <Link href="/cek" className="mt-4 inline-block font-semibold text-primary">
        Coba lagi
      </Link>
    </>
  );
}
