#!/usr/bin/env bash
# Fail when the retired product name comes back into a brand surface.
#
# The OPENCODE mark must not appear in the product name, subtitle, keywords, asset
# names, repository links, or the setup skill's name. Descriptive references to the
# third-party CLI are allowed and are not matched by this check.
#
# Historical planning artifacts and archived changes are exempt: they record what the
# product used to be called.
#
# Usage:
#   ./scripts/check-brand.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ALLOWLIST=(
  # Planning artifacts record historical names; they are not shipped brand surfaces.
  "openspec/"
  # The app keeps the legacy advertisement name for one release so old helpers pair.
  "app/src/bleRendezvous.ts"
  "app/test/bleRendezvous.test.ts"
  "scripts/check-brand.sh"
)

fail=0

echo "==> Scanning tracked files for the retired product name"
while IFS= read -r hit; do
  # Bundle identifiers and the immutable App Store SKU keep the legacy string on
  # purpose; they are not brand surfaces.
  if [[ "$hit" == *"ru.opencode.informer"* || "$hit" == *"SKU"* || "$hit" == *"\"slug\""* ]]; then continue; fi
  file="${hit%%:*}"
  allowed=0
  for prefix in "${ALLOWLIST[@]}"; do
    case "$file" in "$prefix"*) allowed=1 ;; esac
  done
  if [[ $allowed -eq 0 ]]; then
    echo "  brand: $hit" >&2
    fail=1
  fi
done < <(git grep -n -i -E 'opencode[ -]?informer|agent[ -]?deck' -- . || true)

echo "==> Checking the app identity"
if ! node - <<'NODE'
const app = require("./app/app.json").expo
const bad = ["name", "scheme"].filter((k) => /opencode/i.test(String(app[k] ?? "")))
if (bad.length) {
  console.error(`  app/app.json: ${bad.map((k) => `${k}=${app[k]}`).join(", ")}`)
  process.exit(1)
}
NODE
then
  fail=1
fi

echo "==> Checking the store listing name, subtitle, and keywords"
if grep -n -i -E '^\s*-\s*\*\*(App name|Subtitle|Keywords)' docs/app-store-metadata.md | grep -i 'opencode'; then
  fail=1
fi

echo "==> Checking the setup skill name"
for skill in skills/*/SKILL.md; do
  [[ -f "$skill" ]] || continue
  name="$(awk '/^name:/ {print $2; exit}' "$skill")"
  if [[ -z "$name" || "$name" == *opencode* ]]; then
    echo "  skill: $skill has name '${name:-<missing>}'" >&2
    fail=1
  fi
done

if [[ $fail -ne 0 ]]; then
  echo "error: retired brand name found in a brand surface" >&2
  exit 1
fi

echo "Brand check passed."
