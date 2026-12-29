#!/usr/bin/env bash
# Ships the app to a Sprite, builds it there and (re)starts the service.
set -euo pipefail
SPRITE="${SPRITE:-hearsay}"
ORG="${ORG:-personal}"
F=(fly sprites)
T=(-o "$ORG" -s "$SPRITE")

tar czf /tmp/hearsay.tgz --exclude=node_modules --exclude=.next --exclude=data --exclude=.git --exclude=HACKMAS.md --exclude=docs --exclude='*.tsbuildinfo' .
"${F[@]}" exec "${T[@]}" --no-stdin --file /tmp/hearsay.tgz:/tmp/hearsay.tgz --timeout 10m -- bash -lc '
  set -e
  command -v ffmpeg >/dev/null || (sudo apt-get update -qq && sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends ffmpeg)
  mkdir -p ~/app ~/hearsay-data
  cd ~/app && rm -rf src public fixtures && tar xzf /tmp/hearsay.tgz
  npm ci --no-audit --no-fund --loglevel=error
  NEXT_TELEMETRY_DISABLED=1 npm run build
'
"${F[@]}" services register "${T[@]}" http --port 8080 --cwd /home/sprite/app \
  -e DATA_DIR=/home/sprite/hearsay-data -e NODE_ENV=production \
  --cmd "bash -lc 'exec ./node_modules/.bin/next start -p 8080'"
"${F[@]}" services restart "${T[@]}" http || true
"${F[@]}" exec "${T[@]}" --no-stdin -- bash -lc 'sprite-env automation get cleanup >/dev/null 2>&1 || sprite-env automation create cleanup --cron "0 */6 * * *" --exec --timeout 120 --after sleep_if_woken -- /usr/bin/env DATA_DIR=/home/sprite/hearsay-data "$(command -v node)" /home/sprite/app/scripts/cleanup.mjs'
