# Tabungan Kelas

Aplikasi web untuk mencatat tabungan siswa. Guru mencatat setoran, penarikan, dan potongan. Siswa melihat saldonya sendiri dengan **kode cek** 6 karakter, tanpa akun. Data lama dari Google Sheets (mis. sheet `TABUNGAN 9B`) dipindahkan sekali jalan lewat menu **Impor dari Sheet**.

Teknologinya sama dengan [LMS Harmoni](https://github.com/djrecycle/LMS_Harmoni) dan [Harmoni Gitar](https://github.com/djrecycle/harmoni-gitar): Next.js 16, PostgreSQL 17 + Drizzle ORM, Better Auth, Tailwind CSS 4, Docker Compose.

## Fitur

**Guru** (masuk di `/masuk`)
- **Beranda**: total saldo kelas, setoran bulan ini, siswa yang belum menabung bulan ini, catatan terbaru.
- **Input Setoran**: satu layar untuk satu kelas, satu kolom nominal per siswa. Kolom kosong dilewati. Ada tombol "Isi yang kosong" untuk nominal yang sama (mis. Rp 2.000). Setoran kedua di bulan yang sama otomatis dijumlahkan. Nominal boleh ditulis `2000`, `2.000`, atau `2rb`.
- **Detail siswa**: catat setor, tarik, potongan, atau saldo awal; riwayat lengkap; setoran per bulan; batalkan transaksi yang salah (dengan alasan); ganti kode cek.
- **Kelas & Siswa**: buat kelas, tempel daftar nama (satu per baris, NIS boleh setelah titik koma), pindah kelas, nonaktifkan siswa, arsipkan kelas yang sudah lulus.
- **Rekap Bulanan**: tabel seperti sheet lama (saldo awal, setoran tiap bulan, tarik/potongan, saldo), bisa dicetak atau diunduh sebagai **Excel** (lembar Rekap + lembar Transaksi).
- **Kartu Kode Siswa**: kartu siap cetak berisi nama, kode, dan QR ke halaman saldo siswa.
- **Impor dari Sheet**: CSV dari Google Sheets → pratinjau → impor. Setiap siswa dicocokkan dengan kolom TOTAL di sheet sebelum disimpan.
- **Persetujuan**: setoran dari petugas input menunggu di sini (lencana jumlah di menu). Guru memilih lalu menyetujui atau menolak (dengan alasan). Saldo baru bertambah setelah disetujui.
- **Pengaturan**: ganti kata sandi; admin bisa menambah atau menonaktifkan akun guru lain, dan membuat akun **petugas input**.

**Petugas input** (mis. admin kelas, masuk di `/masuk` juga)
- Melihat saldo, rincian siswa, dan **Rekap Bulanan** kelas (hanya baca dan cetak, tanpa kode cek; tanpa unduh Excel).
- Mengisi setoran satu kelas. Setoran itu menjadi usulan dan belum menambah saldo sampai guru menyetujuinya. Status usulan (menunggu/disetujui/ditolak beserta alasan) terlihat di berandanya.
- Tidak bisa tarik, potongan, batalkan, mengubah siswa, impor, kartu kode, atau unduh Excel.

**Siswa** (tanpa akun)
- Buka `/cek`, ketik kode dari kartu (atau pindai QR-nya), lalu lihat saldo, setoran per bulan, dan riwayat.
- Maksimal 10 kode salah per 10 menit per alamat IP, supaya kode tidak bisa ditebak.

## Cara data disimpan

Tabungan dicatat sebagai **buku kas**: setiap uang masuk/keluar adalah satu baris `transaksi`.

| Tabel | Isi |
|---|---|
| `kelas` | nama (mis. 9B), tahun ajaran, aktif/arsip |
| `siswa` | nama, NIS, kelas, kode cek, aktif/nonaktif |
| `transaksi` | siswa, tanggal, jenis (`saldo_awal` / `setor` / `tarik` / `potongan`), nominal, keterangan, dicatat oleh, status batal |
| `usulan_setoran` | setoran dari petugas input yang menunggu keputusan guru (menunggu / disetujui / ditolak). Bukan bagian buku kas; baris `transaksi` baru dibuat saat disetujui |
| `user`, `session`, `account`, `verification` | akun guru (Better Auth) |

- **Saldo** = saldo awal + setor − tarik − potongan, dari transaksi yang tidak dibatalkan. Tidak ada kolom total yang disimpan, jadi tidak ada angka yang bisa lupa diperbarui.
- **Transaksi tidak pernah dihapus.** Transaksi yang salah dibatalkan dengan alasan. Barisnya tetap ada (bisa ditelusuri di riwayat dan Excel), tetapi tidak dihitung dalam saldo.
- Penarikan, potongan, dan pembatalan setoran tidak bisa membuat saldo minus.

Saat impor dari sheet `TABUNGAN 9B`:
- Kolom `TOTAL 8B`, `Bu SHOPI(kelas 8A)`, `Tambahan dari kelas 7`, `TAMBAHAN 10` → transaksi **saldo awal** (keterangan = judul kolom), bertanggal sehari sebelum bulan pertama.
- Kolom `July 26`, `Agustus 26`, `Sep 26`, `Oktober 26` → **setoran** pada tanggal 1 bulan itu.
- Kolom `TOTAL KESELURUHAN 7 dan 8`, `TOTAL 9B`, `TOTAL KESELURUHAN` hanya dipakai untuk **mencocokkan**. Bila ada yang tidak cocok, pratinjau menunjukkannya dan impor meminta persetujuan dulu.

## Menjalankan di komputer (pengembangan)

```bash
npm install
cp .env.docker.example .env.docker      # isi POSTGRES_PASSWORD dan BETTER_AUTH_SECRET
docker compose --env-file .env.docker up -d db      # PostgreSQL di port 5434
cp .env.example .env.local               # isi DATABASE_URL (kata sandi = POSTGRES_PASSWORD) dan BETTER_AUTH_SECRET
npm run db:migrate
npm run setup:teacher -- --name "Pak Rangga" --email guru@contoh.com --password "kata-sandi-kuat" --username rangga
npm run dev                              # http://localhost:3002
```

## Pasang di VPS

Polanya sama dengan Harmoni Gitar: aplikasi dan database berjalan di Docker di `/opt/tabungan-kelas`, sedangkan HTTPS ditangani **Caddy milik LMS Harmoni** yang sudah berjalan di VPS.

Port dan nama sengaja berbeda supaya bisa berjalan berdampingan: aplikasi **3002**, PostgreSQL **5434**, database `tabungan_kelas`.

### 1. Domain

Buat DNS **A record** `tabungan.musicclass.tech` → IP VPS (di pengelola DNS domain musicclass.tech). Nama subdomain bebas; sesuaikan di langkah berikut.

### 2. Kode dan konfigurasi di VPS

```bash
git clone https://github.com/djrecycle/tabungan_kelas.git /opt/tabungan-kelas
cd /opt/tabungan-kelas
cp .env.docker.example .env.docker
nano .env.docker
```

Isi `.env.docker`:
- `POSTGRES_PASSWORD`: kata sandi baru yang kuat
- `BETTER_AUTH_SECRET`: hasil `openssl rand -base64 32`
- `BETTER_AUTH_URL=https://tabungan.musicclass.tech` (juga dipakai untuk QR di kartu siswa)
- `PROXY_BIND_IP`: alamat `docker0` di VPS, cek dengan `ip -4 addr show docker0` (di VPS LMS Harmoni: `172.16.0.1`)

### 3. Jalankan

```bash
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.vps.yml up -d --build
docker compose --env-file .env.docker ps          # app dan db harus "healthy"
```

Migrasi database berjalan otomatis saat aplikasi start.

### 4. Akun guru pertama (admin)

```bash
docker compose --env-file .env.docker --profile tools run --rm tools npm run setup:teacher -- \
  --name "Pak Rangga" --email email@anda.com --password "kata-sandi-kuat" --username rangga
```

Guru lain ditambahkan admin di menu **Pengaturan**.

### 5. HTTPS lewat Caddy LMS Harmoni

Tambahkan blok ini ke `Caddyfile` LMS Harmoni (`/opt/harmoni/Caddyfile`), di bawah blok Harmoni Gitar:

```caddy
# Tabungan Kelas (repo terpisah, /opt/tabungan-kelas). App membuka port 3002 di 172.16.0.1 (docker0).
tabungan.musicclass.tech {
	encode zstd gzip
	reverse_proxy 172.16.0.1:3002
}
```

Lalu muat ulang Caddy:

```bash
cd /opt/harmoni
docker compose --env-file .env.docker --profile proxy exec caddy caddy reload --config /etc/caddy/Caddyfile
```

Bila perubahan belum terbaca (beberapa editor menyimpan file sebagai file baru, sehingga container masih melihat isi lama), jalankan `docker compose --env-file .env.docker --profile proxy restart caddy`.

Caddy mengambil sertifikat HTTPS otomatis begitu DNS sudah mengarah ke VPS. Buka `https://tabungan.musicclass.tech/masuk`.

> Catatan: `deploy.sh` LMS Harmoni menyalin ulang folder `/opt/harmoni` dari laptop. Simpan juga perubahan `Caddyfile` ini di repo LMS Harmoni supaya tidak tertimpa saat deploy berikutnya.

### 6. Backup harian

```bash
crontab -e
# tambahkan:
0 21 * * * /opt/tabungan-kelas/scripts/backup.sh >> /opt/tabungan-kelas/backups/backup.log 2>&1
```

Dump database disimpan di `/opt/tabungan-kelas/backups` (30 terbaru). Sebaiknya salin juga sesekali ke laptop atau Google Drive, karena ini catatan uang siswa. Cara memulihkan ada di komentar `scripts/backup.sh`.

### Memperbarui aplikasi

Di VPS:

```bash
cd /opt/tabungan-kelas && git pull
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.vps.yml up -d --build
```

Atau dari laptop dengan `./deploy.sh` (salin `.deploy.env.example` ke `.deploy.env` dulu), sama seperti Harmoni Gitar.

## Memindahkan data dari Google Sheets

1. Buka sheet `TABUNGAN 9B` di Google Sheets → **File → Download → Comma Separated Values (.csv)**. Yang diunduh hanya sheet yang sedang dibuka.
2. Di aplikasi: **Impor dari Sheet** → pilih file CSV → **Lihat pratinjau**.
3. Periksa jumlah siswa, total saldo, dan kolom "Cocok dengan sheet" (semua baris harus "Cocok").
4. Isi nama kelas `9B` → **Impor**.
5. Buka **Kartu Kode Siswa**, cetak, dan bagikan ke siswa.

Impor hanya bisa ke kelas baru atau kelas yang belum punya siswa, jadi data tidak akan tercatat dua kali. Setelah impor, catat setoran baru **di aplikasi saja**. Sheet lama dijadikan arsip, dan rekap Excel bisa diunduh kapan saja dari menu Rekap.

## Keamanan dan privasi

- **Repo ini publik.** Jangan commit `.env.docker`, `.env.local`, CSV unduhan sheet, file Excel, atau dump database. `.gitignore` sudah menolak `*.csv`, `*.xlsx`, `data/`, dan `backups/`, tetapi tetap periksa sebelum commit.
- Tidak ada pendaftaran publik. Akun guru hanya dibuat lewat `setup:teacher` (guru pertama) atau oleh admin.
- Kode cek siswa bersifat pribadi: siapa pun yang tahu kodenya bisa melihat saldo siswa itu (tidak bisa mengubah apa pun). Bila kode bocor, ganti di halaman detail siswa; kode lama langsung tidak berlaku.
- Halaman saldo siswa tidak diindeks mesin pencari dan tidak meneruskan alamatnya ke situs lain.

## Perintah

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Server pengembangan di port 3002 |
| `npm test` | Tes pembaca CSV/sheet, format rupiah, kode cek |
| `npm run typecheck` | Cek tipe TypeScript |
| `npm run db:generate` | Buat file migrasi baru setelah mengubah `src/db/schema.ts` |
| `npm run db:migrate` | Jalankan migrasi di folder `drizzle/` |
| `npm run setup:teacher -- …` | Buat akun guru pertama (admin) |
| `./scripts/backup.sh` | Dump database ke `./backups` |
| `./deploy.sh` | Kirim kode ke VPS dan bangun ulang container |
