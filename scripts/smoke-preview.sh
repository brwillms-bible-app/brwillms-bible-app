#!/usr/bin/env bash
# Smoke-check a (protected) Vercel deployment: every deep link must return 200
# and render its real page heading, not the app's "Scene not found" page.
# Uses `vercel curl`, which handles Deployment Protection with your own Vercel
# login, so no bypass secret is needed. Never pass secrets on the command line.
#
# Usage: scripts/smoke-preview.sh https://<deployment>.vercel.app [path ...]
set -uo pipefail
DEPLOY="${1:?deployment URL required}"; shift
PATHS=("$@")
if [ ${#PATHS[@]} -eq 0 ]; then
  PATHS=(/ /book/genesis /scene/creation-light /scene/creation-people /scene/the-fall
         "/scene/creation-people?demo=reveal" "/scene/creation-light?demo=reveal"
         "/scene/creation-people?demo=reflect" "/collection?demo=reveal" "/collection?demo=unlock-some")
fi
fail=0
tmp="$(mktemp)"
for p in "${PATHS[@]}"; do
  code="$(vercel curl "$p" --deployment "$DEPLOY" --yes -- -s -o "$tmp" -w '%{http_code}' 2>/dev/null)"
  h1="$(grep -o '<h1[^>]*>[^<]*' "$tmp" | head -1 | sed 's/<h1[^>]*>//')"
  if [ "$code" != "200" ] || printf '%s' "$h1" | grep -qi 'not found'; then
    echo "FAIL $code $p  h1=\"$h1\""; fail=1
  else
    echo "ok   $code $p  h1=\"$h1\""
  fi
done
rm -f "$tmp"
exit $fail
