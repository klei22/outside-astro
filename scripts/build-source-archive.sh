#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

APP_NAME="natal-chart-kiosk"
APP_VERSION="$(node -p "require('./package.json').version")"
ASTROSK_VERSION="0.3.1"
ASTROSK_COMMIT="04378d655bf8c70a88d9cadabd6eadd437661403"
ASTROSK_SOURCE_URL="https://github.com/skota-in/astrosk-wasm/archive/${ASTROSK_COMMIT}.tar.gz"
SOURCE_DIR="public/source"
ARCHIVE_NAME="${APP_NAME}-${APP_VERSION}-source.tar.gz"
ARCHIVE_PATH="${SOURCE_DIR}/${ARCHIVE_NAME}"
STAGE_DIR="$(mktemp -d "${TMPDIR:-/tmp}/${APP_NAME}-source.XXXXXX")"

cleanup() {
  rm -rf "$STAGE_DIR"
}
trap cleanup EXIT

if [[ "$APP_VERSION" != "0.1.0" ]]; then
  echo "Source packaging metadata must be reviewed for application version ${APP_VERSION}." >&2
  exit 1
fi

if [[ ! -f "node_modules/astrosk-wasm/package.json" ]]; then
  echo "astrosk-wasm is not installed; run npm ci before creating the source archive." >&2
  exit 1
fi

INSTALLED_ASTROSK_VERSION="$(node -p "require('./node_modules/astrosk-wasm/package.json').version")"
if [[ "$INSTALLED_ASTROSK_VERSION" != "$ASTROSK_VERSION" ]]; then
  echo "Expected astrosk-wasm ${ASTROSK_VERSION}, found ${INSTALLED_ASTROSK_VERSION}." >&2
  exit 1
fi

mkdir -p "$SOURCE_DIR"
cp LICENSE "${SOURCE_DIR}/LICENSE.txt"
cp NOTICE.md "${SOURCE_DIR}/THIRD_PARTY_NOTICES.txt"

APP_STAGE="${STAGE_DIR}/${APP_NAME}-${APP_VERSION}"
mkdir -p "$APP_STAGE"

tar \
  --exclude='./.git' \
  --exclude='./.git/**' \
  --exclude='./node_modules' \
  --exclude='./node_modules/**' \
  --exclude='./dist' \
  --exclude='./dist/**' \
  --exclude='./.vinext' \
  --exclude='./.vinext/**' \
  --exclude='./.next' \
  --exclude='./.next/**' \
  --exclude='./.sites-runtime' \
  --exclude='./.sites-runtime/**' \
  --exclude='./.wrangler' \
  --exclude='./.wrangler/**' \
  --exclude='./outputs' \
  --exclude='./outputs/**' \
  --exclude='./work' \
  --exclude='./work/**' \
  --exclude='./.env' \
  --exclude='./.env.*' \
  --exclude='./.openai/hosting.json' \
  --exclude='./public/source/*.tar.gz' \
  --exclude='./public/source/manifest.json' \
  --exclude='./npm-debug.log*' \
  --exclude='./*.tsbuildinfo' \
  -cf - . | tar -xf - -C "$APP_STAGE"

mkdir -p "${APP_STAGE}/.openai"
cp .openai/hosting.example.json "${APP_STAGE}/.openai/hosting.example.json"

THIRD_PARTY_STAGE="${APP_STAGE}/third_party/astrosk-wasm-${ASTROSK_VERSION}"
mkdir -p "$THIRD_PARTY_STAGE"
ASTROSK_DOWNLOAD="${STAGE_DIR}/astrosk-wasm-${ASTROSK_COMMIT}.tar.gz"

if [[ -n "${ASTROSK_SOURCE_TARBALL:-}" ]]; then
  if [[ ! -f "$ASTROSK_SOURCE_TARBALL" ]]; then
    echo "ASTROSK_SOURCE_TARBALL does not name a readable file." >&2
    exit 1
  fi
  cp "$ASTROSK_SOURCE_TARBALL" "$ASTROSK_DOWNLOAD"
else
  curl --fail --silent --show-error --location \
    --retry 3 --retry-delay 1 \
    "$ASTROSK_SOURCE_URL" \
    --output "$ASTROSK_DOWNLOAD"
fi

EXPECTED_PREFIX="astrosk-wasm-${ASTROSK_COMMIT}/"
ACTUAL_PREFIX="$(tar -tzf "$ASTROSK_DOWNLOAD" | sed -n '1p')"
if [[ "$ACTUAL_PREFIX" != "$EXPECTED_PREFIX" ]]; then
  echo "Unexpected astrosk-wasm source archive root: ${ACTUAL_PREFIX}" >&2
  exit 1
fi

tar -xzf "$ASTROSK_DOWNLOAD" --strip-components=1 -C "$THIRD_PARTY_STAGE"
rm -rf "${THIRD_PARTY_STAGE}/.claude"

if [[ ! -f "${THIRD_PARTY_STAGE}/scripts/build.sh" || \
      ! -f "${THIRD_PARTY_STAGE}/deps/swisseph/sweph.c" || \
      ! -f "${THIRD_PARTY_STAGE}/NOTICE" ]]; then
  echo "The astrosk-wasm source archive is missing required corresponding source." >&2
  exit 1
fi

SOURCE_ASTROSK_VERSION="$(node -p "require('${THIRD_PARTY_STAGE}/package.json').version")"
if [[ "$SOURCE_ASTROSK_VERSION" != "$ASTROSK_VERSION" ]]; then
  echo "Expected upstream astrosk-wasm ${ASTROSK_VERSION}, found ${SOURCE_ASTROSK_VERSION}." >&2
  exit 1
fi

node --input-type=module - "$THIRD_PARTY_STAGE/SOURCE_PROVENANCE.json" "$ASTROSK_VERSION" "$ASTROSK_COMMIT" <<'NODE'
import { writeFileSync } from "node:fs";

const [, , destination, version, commit] = process.argv;
const provenance = {
  package: "astrosk-wasm",
  version,
  releaseTag: `v${version}`,
  sourceCommit: commit,
  repository: "https://github.com/skota-in/astrosk-wasm",
  license: "AGPL-3.0-or-later",
};
writeFileSync(destination, `${JSON.stringify(provenance, null, 2)}\n`);
NODE

rm -f "$ARCHIVE_PATH"
tar \
  --sort=name \
  --mtime='@0' \
  --owner=0 \
  --group=0 \
  --numeric-owner \
  -C "$STAGE_DIR" \
  -cf - "${APP_NAME}-${APP_VERSION}" | gzip -n -9 > "$ARCHIVE_PATH"

ARCHIVE_SHA256="$(sha256sum "$ARCHIVE_PATH" | awk '{print $1}')"
ARCHIVE_BYTES="$(stat -c '%s' "$ARCHIVE_PATH")"
GENERATED_AT="$(date -u +'%Y-%m-%dT%H:%M:%SZ')"

node --input-type=module - \
  "${SOURCE_DIR}/manifest.json" \
  "$APP_VERSION" \
  "$ARCHIVE_NAME" \
  "$ARCHIVE_SHA256" \
  "$ARCHIVE_BYTES" \
  "$GENERATED_AT" \
  "$ASTROSK_VERSION" \
  "$ASTROSK_COMMIT" <<'NODE'
import { writeFileSync } from "node:fs";

const [
  ,
  ,
  destination,
  appVersion,
  archiveFile,
  sha256,
  bytes,
  generatedAt,
  astroskVersion,
  astroskCommit,
] = process.argv;

const manifest = {
  schemaVersion: 1,
  application: {
    name: "Natal Chart Kiosk",
    packageName: "natal-chart-kiosk",
    version: appVersion,
    license: "AGPL-3.0-or-later",
  },
  sourceArchive: {
    file: archiveFile,
    mediaType: "application/gzip",
    sha256,
    bytes: Number(bytes),
    generatedAt,
  },
  astronomyEngine: {
    package: "astrosk-wasm",
    version: astroskVersion,
    releaseTag: `v${astroskVersion}`,
    sourceCommit: astroskCommit,
    swissEphemerisVersion: "2.10.03",
    license: "AGPL-3.0-or-later",
  },
  documents: {
    license: "LICENSE.txt",
    notices: "THIRD_PARTY_NOTICES.txt",
    sourceInstructions: "SOURCE.md inside the source archive",
  },
};

writeFileSync(destination, `${JSON.stringify(manifest, null, 2)}\n`);
NODE

echo "Created ${ARCHIVE_PATH}"
echo "SHA-256 ${ARCHIVE_SHA256}"
echo "Bytes ${ARCHIVE_BYTES}"
