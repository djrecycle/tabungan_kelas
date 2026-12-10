#!/usr/bin/env bash
# Backup harian database tabungan (dijalankan DI VPS, di folder proyek).
# Menyimpan $KEEP backup terbaru di $BACKUP_DIR (bawaan ./backups, tidak masuk git dan tidak dihapus deploy.sh).
#
#   ./scripts/backup.sh
#
# Jadwal harian dengan cron (crontab -e), mis. setiap pukul 21.00 WIB:
#   DOCKER="sudo docker"   (baris sebelum jadwal, bila perlu sudo)
#   0 21 * * * /opt/tabungan-kelas/scripts/backup.sh >> /opt/tabungan-kelas/backups/backup.log 2>&1
#
# Memulihkan (HATI-HATI: menimpa isi database sekarang):
#   gunzip -c backups/tabungan-kelas-db-TANGGAL.sql.gz | docker compose --env-file .env.docker exec -T db psql -U tabungan -d tabungan_kelas
# (pulihkan ke database kosong: hentikan app, hapus lalu buat ulang database, baru jalankan perintah di atas)
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

BACKUP_DIR="${BACKUP_DIR:-$PWD/backups}"
KEEP="${KEEP:-30}"
TGL="$(date +%F-%H%M)"
DUMP="$BACKUP_DIR/tabungan-kelas-db-$TGL.sql.gz"
# DOCKER="sudo docker" bila user di VPS bukan anggota grup docker.
read -r -a DOCKER_CMD <<< "${DOCKER:-docker}"
COMPOSE=("${DOCKER_CMD[@]}" compose --env-file .env.docker)

mkdir -p "$BACKUP_DIR"

echo "==> Dump database: $DUMP"
"${COMPOSE[@]}" exec -T db pg_dump -U tabungan tabungan_kelas < /dev/null | gzip > "$DUMP"
# Dump kosong tetap ~20 byte setelah gzip; di bawah 1 KB berarti pg_dump gagal.
SIZE=$(stat -c %s "$DUMP")
if [ "$SIZE" -lt 1024 ]; then
  echo "!! Dump hanya $SIZE byte, ada yang salah. Dump dihapus." >&2
  rm -f "$DUMP"
  exit 1
fi
ls -lh "$DUMP"

echo "==> Menyimpan $KEEP backup terbaru"
{ ls -1t "$BACKUP_DIR"/tabungan-kelas-db-*.sql.gz 2>/dev/null || true; } | tail -n +$((KEEP + 1)) | xargs -r rm -f

echo "==> Backup selesai: $TGL"
