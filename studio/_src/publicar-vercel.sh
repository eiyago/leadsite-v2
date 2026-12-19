#!/bin/sh
# Publica o site da Nexo em https://nexodigitalweb.vercel.app a partir de uma cópia limpa (sem _src).
set -e
cd "$(dirname "$0")/.."; node _src/build.mjs; D=$(mktemp -d)
cp -r index.html privacidade.html termos.html robots.txt sitemap.xml config.js assets es en _src/vercel.json "$D"/
cd "$D"; npx --yes vercel link --yes --scope eiyago --project nexodigitalweb >/dev/null; rm -f .env.local
npx --yes vercel deploy --prod --yes
