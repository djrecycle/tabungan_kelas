@AGENTS.md

# Tabungan Kelas

Aplikasi pencatatan tabungan siswa milik Pak Rangga. Guru mencatat setoran, penarikan, dan potongan; siswa melihat saldonya sendiri dengan kode cek 6 karakter (tanpa akun). Data awal dipindahkan dari Google Sheets (sheet "TABUNGAN 9B") lewat menu Impor.

## Stack

Sama dengan LMS Harmoni dan Harmoni Gitar: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, PostgreSQL 17 + Drizzle ORM, Better Auth (plugin `username` + `admin`), Docker Compose. Tambahan: `exceljs` (ekspor rekap), `qrcode` (kartu kode siswa).

Next.js versi ini punya perubahan besar dari versi lama: baca dokumen di `node_modules/next/dist/docs/` sebelum menulis kode yang memakai API Next.

## Aturan penting

- **Uang = buku kas.** Setiap uang masuk/keluar adalah satu baris `transaksi` (jenis `saldo_awal`, `setor`, `tarik`, `potongan`; `nominal` selalu positif, rupiah bulat). Saldo selalu dihitung dari transaksi; jangan menambah kolom total yang disimpan.
- **Transaksi tidak pernah dihapus.** Kesalahan dibatalkan (`dibatalkan_pada`, `alasan_batal`) dan tidak dihitung dalam saldo.
- Tarik/potongan dan pembatalan setoran tidak boleh membuat saldo minus (dicek di dalam transaksi database dengan baris siswa dikunci).
- Setiap server action memanggil `requireTeacher()` / `requireAdmin()` sendiri; `src/proxy.ts` hanya lapis pertama.
- **Petugas input** (`user.is_petugas`): akun yang hanya boleh melihat saldo (read-only, tanpa kode cek) dan mengusulkan setoran di `/petugas`. `requireTeacher()` menolak petugas (dialihkan ke `/petugas`), jadi aksi dan halaman guru otomatis tertutup; `requireStaff()` / `requirePetugas()` hanya untuk yang memang boleh dipakai petugas. Ekspor Excel juga menolak petugas.
- **Usulan setoran bukan transaksi.** Input petugas masuk tabel `usulan_setoran` (menunggu/disetujui/ditolak), jadi buku kas dan semua perhitungan saldo tidak berubah. Baru saat guru menyetujui (`putuskanUsulan`, baris usulan dikunci) dibuat satu baris `transaksi` jenis `setor`. Usulan ditolak tidak dihapus. Petugas hanya boleh setor; tarik/potongan tetap hanya guru.
- Siswa tidak punya akun. Halaman `/cek` dan `/cek/[kode]` publik, dibatasi 10 kode salah per 10 menit per IP.
- **Repo ini publik:** jangan pernah commit data siswa (CSV unduhan sheet, file Excel, dump database) atau file `.env*`.
- Teks antarmuka berbahasa Indonesia.

## Menjalankan (localhost)

- App: `npm run dev` → http://localhost:3002
- Database: `docker compose --env-file .env.docker up -d db` (PostgreSQL di port **5434**, database `tabungan_kelas`)
- Migrasi: `npm run db:generate` lalu `npm run db:migrate`
- Akun guru pertama: `npm run setup:teacher -- --name "..." --email ... --password ...`
- Tes: `npm test` (pembaca CSV/sheet, format rupiah, kode cek), `npm run typecheck`
