#!/usr/bin/env bash
# Déploiement d'une version précise sur le VPS existant. Ne pas initialiser de base.
set -euo pipefail
umask 077
cd /home/deploy/bmarket
release=${1:?Version Git requise}
[[ $release =~ ^[0-9a-f]{40}$ ]]
staged="compose-${release}.yml"
test -s "$staged"
test -s .env
exec 9>.delivery.lock
flock -n 9
docker compose -f "$staged" config --quiet
db=$(docker compose ps -q postgres)
previous=$(docker compose ps -q bmarket)
test -n "$previous"
test "$(docker inspect -f '{{.State.Health.Status}}' "$db")" = healthy
backup="$HOME/backups/bmarket-$(date -u +%Y%m%dT%H%M%SZ)-${release:0:8}"
mkdir -p -m 700 "$backup"
install -m 600 docker-compose.yml "$backup/docker-compose.yml"
install -m 600 .env "$backup/.env"
old_image=$(docker inspect -f '{{.Image}}' "$previous")
docker tag "$old_image" "bmarket-rollback:${release}"
printf '%s\n' "$old_image" >"$backup/image.id"
docker compose exec -T postgres sh -ec 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' >"$backup/database.dump"
docker compose exec -T postgres pg_restore -l <"$backup/database.dump" >/dev/null
(cd "$backup" && sha256sum .env docker-compose.yml database.dump image.id >SHA256SUMS)
candidate() { docker compose -f "$staged" "$@"; }
test "$(candidate config --images | grep -Fx "bmarket-production:$release")" = "bmarket-production:$release"
docker image inspect "bmarket-production:$release" >/dev/null
candidate run -T --rm --no-deps bmarket ./node_modules/.bin/prisma migrate deploy
echo "Vérification de la nouvelle version sans port publié"
probe=$(candidate run -d --rm --no-deps bmarket)
cleanup() { docker stop -t 5 "$probe" >/dev/null 2>&1 || true; }
trap cleanup EXIT
for i in {1..30}; do
    if docker exec "$probe" node -e "fetch('http://127.0.0.1:3000/',{method:'HEAD'}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"; then break; fi
    sleep 2
done
docker exec -i "$probe" node - <<'NODE'
const assert = require('node:assert/strict');
const origin = 'http://127.0.0.1:3000';
async function verify() {
  assert.ok(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET);
  for (const path of ['/', '/products', '/recipes', '/rotisserie', '/rotisserie/affichage', '/contact', '/sitemap.xml', '/auth', '/cgv', '/mentions-legales']) {
    const response = await fetch(origin+path, {redirect:'manual',signal:AbortSignal.timeout(15000)});
    assert.equal(response.status, 200, path);
    const body = await response.text();
    if (path === '/sitemap.xml') assert.ok(body.includes('<urlset') && body.includes('/products'), path);
    else assert.ok(response.headers.get('content-security-policy')?.includes('nonce-'), path);
    if (path === '/') assert.ok(body.includes('Boucherie Bouissa') && body.includes('/images/comptoir-bouissa.webp'));
    if (path === '/auth') assert.ok(response.headers.get('x-robots-tag')?.includes('noindex'));
  }
  for(const path of ['/favicon.ico','/icon.png','/images/b-market.svg','/images/rayon-boeuf.webp']){
    const response=await fetch(origin+path,{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(10000)});
    assert.equal(response.status,200,path);
    assert.ok(response.headers.get('content-type')?.startsWith('image/'),path);
  }
  for (const path of ['/api/admin/orders', '/api/admin/rotisserie']) {
    const admin=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(10000)});
    assert.equal(admin.status,401);
  }
  const screen=await fetch(origin+'/api/rotisserie?vitrine=1',{redirect:'manual',signal:AbortSignal.timeout(10000)});
  assert.equal(screen.status,200);
  assert.deepEqual((await screen.json()).rows,[]);
}
verify().catch(()=>{console.error('Vérification de la version échouée');process.exitCode=1;});
NODE
cleanup
trap - EXIT
echo "Remplacement du seul conteneur web"
mv "$staged" docker-compose.yml
if ! docker compose up -d --no-deps --wait --wait-timeout 120 bmarket ||
   ! curl --max-time 20 -fsS -H 'Host: bmarket.fr' http://127.0.0.1:3000/sitemap.xml -o /dev/null ||
   ! curl --max-time 20 -fsS https://bmarket.fr/ -o /dev/null; then
    echo "Échec de la bascule, restauration du précédent conteneur"
    sed -E "s#^([[:space:]]*image: )(ghcr.io/bouissai/bmarket|bmarket-production|bmarket-rollback):.*#\\1bmarket-rollback:$release#" "$backup/docker-compose.yml" > docker-compose.yml
    docker compose up -d --no-deps --pull never --wait --wait-timeout 120 bmarket
    exit 1
fi
test "$(docker compose ps -q postgres)" = "$db"
echo "Production vérifiée"
