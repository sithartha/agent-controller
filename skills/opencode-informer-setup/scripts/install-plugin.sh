#!/usr/bin/env bash
# Download and install the OpenCode Informer plugin from a GitHub release.
#
# Usage:
#   install-plugin.sh --app-version 0.1.4 --plugin-version 0.1.2 [--force|--repair]
#
# --force replaces an existing installation, including a working one.
# --repair replaces an existing installation that is incomplete (no bundled contract).
#
# Installs to:
#   ${XDG_CONFIG_HOME:-$HOME/.config}/opencode/open-island-mobile-plugin/
#   ${XDG_CONFIG_HOME:-$HOME/.config}/opencode/plugins/open-island-mobile.js
set -euo pipefail

REPO="sithartha/opencode-informer"
APP_VERSION=""
PLUGIN_VERSION=""
FORCE=0
REPAIR=0

usage() {
  sed -n '2,14p' "$0" | sed 's/^# \{0,1\}//'
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --app-version) APP_VERSION="${2:-}"; shift 2 ;;
    --plugin-version) PLUGIN_VERSION="${2:-}"; shift 2 ;;
    --force) FORCE=1; shift ;;
    --repair) REPAIR=1; FORCE=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "error: unknown argument: $1" >&2; usage >&2; exit 2 ;;
  esac
done

if [[ -z "$APP_VERSION" || -z "$PLUGIN_VERSION" ]]; then
  echo "error: --app-version and --plugin-version are required" >&2
  usage >&2
  exit 2
fi

CONFIG_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/opencode"
PLUGIN_DIR="$CONFIG_DIR/open-island-mobile-plugin"
LOADER="$CONFIG_DIR/plugins/open-island-mobile.js"
CONTRACT="$PLUGIN_DIR/contract/contract.json"
ZIP_NAME="open-island-mobile-plugin-${PLUGIN_VERSION}.zip"
BASE_URL="https://github.com/$REPO/releases/download/app-v${APP_VERSION}"

if [[ -e "$LOADER" || -d "$PLUGIN_DIR" ]]; then
  if [[ "$REPAIR" -eq 1 && -f "$CONTRACT" ]]; then
    echo "error: the existing installation already has its bundled contract:" >&2
    echo "       $CONTRACT" >&2
    echo "       use --force to replace it anyway" >&2
    exit 1
  fi
  if [[ "$FORCE" -ne 1 ]]; then
    echo "error: a plugin installation already exists:" >&2
    echo "       $PLUGIN_DIR" >&2
    echo "       $LOADER" >&2
    echo "       re-run with --repair (incomplete install) or --force (replace it)" >&2
    exit 1
  fi
  if [[ "$REPAIR" -eq 1 ]]; then
    echo "==> Repairing the incomplete plugin installation"
  else
    echo "==> Replacing the existing plugin installation"
  fi
fi

TMP="$(mktemp -d)"
STAGE=""
trap 'rm -rf "$TMP"; [[ -n "$STAGE" ]] && rm -rf "$STAGE"' EXIT

echo "==> Downloading $ZIP_NAME (app-v$APP_VERSION)"
curl -fL --proto '=https' --tlsv1.2 -o "$TMP/$ZIP_NAME" "$BASE_URL/$ZIP_NAME"

echo "==> Verifying checksum"
if curl -fsL --proto '=https' --tlsv1.2 -o "$TMP/SHA256SUMS" "$BASE_URL/SHA256SUMS"; then
  EXPECTED="$(awk -v name="$ZIP_NAME" '$2 == name { print $1 }' "$TMP/SHA256SUMS")"
  if [[ -z "$EXPECTED" ]]; then
    echo "error: $ZIP_NAME is not listed in SHA256SUMS" >&2
    exit 1
  fi
  ACTUAL="$(shasum -a 256 "$TMP/$ZIP_NAME" | awk '{ print $1 }')"
  if [[ "$EXPECTED" != "$ACTUAL" ]]; then
    echo "error: checksum mismatch for $ZIP_NAME" >&2
    echo "       expected $EXPECTED" >&2
    echo "       actual   $ACTUAL" >&2
    exit 1
  fi
  echo "    ok"
else
  echo "warning: SHA256SUMS is not available for this release; continuing without verification" >&2
fi

# Unpack next to the target so the swap is a rename, then verify before touching the
# existing installation.
mkdir -p "$CONFIG_DIR/plugins"
STAGE="$(mktemp -d "$CONFIG_DIR/.open-island-plugin-stage.XXXXXX")"
unzip -q "$TMP/$ZIP_NAME" -d "$STAGE"

for file in open-island-mobile.js contract/contract.json; do
  if [[ ! -f "$STAGE/$file" ]]; then
    echo "error: the archive does not contain $file" >&2
    echo "       this release is incomplete; the existing installation was not changed" >&2
    exit 1
  fi
done
if ! node -e 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))' "$STAGE/contract/contract.json" 2>/dev/null; then
  echo "error: the archive's contract/contract.json is not valid JSON" >&2
  echo "       the existing installation was not changed" >&2
  exit 1
fi

echo "==> Installing to $PLUGIN_DIR"
BACKUP=""
if [[ -e "$PLUGIN_DIR" ]]; then
  BACKUP="$PLUGIN_DIR.backup.$$"
  mv "$PLUGIN_DIR" "$BACKUP"
fi
if ! mv "$STAGE" "$PLUGIN_DIR"; then
  echo "error: could not install to $PLUGIN_DIR; restoring the previous installation" >&2
  [[ -n "$BACKUP" ]] && mv "$BACKUP" "$PLUGIN_DIR"
  exit 1
fi
STAGE=""
[[ -n "$BACKUP" ]] && rm -rf "$BACKUP"

cat > "$LOADER" <<EOF
export { default } from "$PLUGIN_DIR/open-island-mobile.js"
EOF

echo "==> Loader written to $LOADER"
echo "    Installed plugin $PLUGIN_VERSION with its bundled contract."
echo "    Pairing is preserved; restart OpenCode to load the plugin."
