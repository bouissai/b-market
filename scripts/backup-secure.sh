#!/usr/bin/env bash
# Sauvegarde chiffrée côté VPS avec une clé publique uniquement.
set -euo pipefail
umask 077
cd "$HOME/bmarket"
tools="$HOME/.local/bmarket-sec"
root="$HOME/backups/encrypted"
mkdir -p -m 700 "$root"
exec 8>"$root/.backup.lock"
flock -w 60 8
run=$(mktemp -d "$root/.partial-XXXXXXXX")
trap 'rm -rf -- "$run"' EXIT
encrypt() { "$tools/bin/age" -R "$tools/recipient" -o "$run/$1.age"; }
docker compose exec -T postgres sh -ec 'exec pg_dump --lock-wait-timeout=8s -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' | encrypt database.dump
docker compose exec -T postgres sh -ec 'exec pg_dumpall -U "$POSTGRES_USER" --globals-only' | encrypt roles.sql
files=(.env docker-compose.yml)
for name in .env.runtime .env.migrate .env.mistral; do
    if [[ -s "$name" ]]; then files+=("$name"); fi
done
tar -czf - "${files[@]}" | encrypt config.tar.gz
docker inspect -f '{{.Image}}' "$(docker compose ps -q bmarket)" "$(docker compose ps -q postgres)" > "$run/images.txt"
(cd "$run"; test "$(stat -c %s database.dump.age)" -gt 1024; sha256sum *.age images.txt > SHA256SUMS; sha256sum -c SHA256SUMS >/dev/null)
name="$(date -u +%Y%m%dT%H%M%SZ)-${run##*-}"
mv "$run" "$root/$name"
trap - EXIT
ln -s "$name" "$root/.new-$name"
mv -Tf "$root/.new-$name" "$root/latest"
echo "Sauvegarde chiffrée $name"
