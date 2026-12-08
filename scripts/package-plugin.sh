#!/bin/zsh
# Package the OpenCode plugin as a release asset: the entry, its module graph, the
# shared wire contract, and the package metadata. Tests and node_modules are excluded.
#
# The archive must be installable on its own: after building, it is unpacked into a
# temporary directory and its resolver is exercised without access to this repository.
#
# Usage:
#   ./scripts/package-plugin.sh
#
# Output:
#   dist/plugin/open-island-mobile-plugin-<version>.zip
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

VERSION="$(node -p "require('./plugin/package.json').version")"
OUT="$ROOT/dist/plugin"
ZIP="$OUT/open-island-mobile-plugin-$VERSION.zip"
CONTRACT="contract/contract.json"

for file in open-island-mobile.js package.json README.md; do
  if [[ ! -f "plugin/$file" ]]; then
    echo "error: plugin/$file is missing" >&2
    exit 1
  fi
done
if [[ ! -d plugin/src ]]; then
  echo "error: plugin/src is missing" >&2
  exit 1
fi
if [[ ! -f "$CONTRACT" ]]; then
  echo "error: $CONTRACT is missing" >&2
  exit 1
fi

EXPECTED_PORT="$(node -p "require('./contract/contract.json').bridge.defaultPort")"
EXPECTED_VERSION="$(node -p "require('./contract/contract.json').version")"

mkdir -p "$OUT"
rm -f "$ZIP"
STAGE="$(mktemp -d)"
VERIFY="$(mktemp -d)"
trap 'rm -rf "$STAGE" "$VERIFY"' EXIT

cp plugin/open-island-mobile.js plugin/package.json plugin/README.md "$STAGE/"
cp -R plugin/src "$STAGE/src"
mkdir -p "$STAGE/contract"
cp "$CONTRACT" "$STAGE/contract/contract.json"
if ! cmp -s "$CONTRACT" "$STAGE/contract/contract.json"; then
  echo "error: staged contract does not match $CONTRACT" >&2
  exit 1
fi
find "$STAGE" -name '.DS_Store' -delete

(cd "$STAGE" && zip -q -r -X "$ZIP" .)

# The archive must contain the files the plugin needs to start.
ENTRIES="$(unzip -Z1 "$ZIP")"
for file in open-island-mobile.js src/contract.js contract/contract.json; do
  if ! grep -qx "$file" <<<"$ENTRIES"; then
    echo "error: $ZIP is missing $file" >&2
    exit 1
  fi
done

# Prove the archive is self-contained: unpack it outside the repository and resolve
# configuration with an isolated HOME, so no repository fallback can mask a missing copy.
unzip -q "$ZIP" -d "$VERIFY"
if ! cmp -s "$CONTRACT" "$VERIFY/contract/contract.json"; then
  echo "error: packaged contract differs from $CONTRACT" >&2
  exit 1
fi
RESOLVED="$(cd "$VERIFY" && HOME="$VERIFY/home" XDG_STATE_HOME="$VERIFY/state" \
  node --input-type=module -e '
    const { pathToFileURL } = await import("node:url")
    const { configFromEnv, loadContract } = await import(pathToFileURL(process.argv[1]).href)
    console.log(configFromEnv({}).port, loadContract({}).version)
  ' "$VERIFY/src/contract.js")"
if [[ "$RESOLVED" != "$EXPECTED_PORT $EXPECTED_VERSION" ]]; then
  echo "error: packaged plugin resolved '$RESOLVED', expected '$EXPECTED_PORT $EXPECTED_VERSION'" >&2
  exit 1
fi

echo "Plugin package: $ZIP"
unzip -l "$ZIP"
