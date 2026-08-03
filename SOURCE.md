# Corresponding source offer

Natal Chart Kiosk version 0.1.0 is licensed under the GNU Affero General Public
License, version 3 or any later version (`AGPL-3.0-or-later`). Users interacting
with the deployed application over a network are entitled to obtain the
corresponding source for the version they are using.

## Download

The versioned source archive is published with the application at:

`/source/natal-chart-kiosk-0.1.0-source.tar.gz`

Metadata and the SHA-256 checksum are published at:

`/source/manifest.json`

The full license and third-party notices are also available at:

- `/source/LICENSE.txt`
- `/source/THIRD_PARTY_NOTICES.txt`

The application interface should keep a clearly visible **Source / AGPL** link
to these materials.

## What the archive contains

The archive contains the preferred source form needed to inspect, modify,
install, build, and run this deployed release, including:

- application TypeScript, React, styles, and static assets;
- build, validation, and source-packaging scripts;
- package metadata and the exact npm lockfile;
- Sites/Cloudflare deployment configuration and database migrations;
- the complete AGPL license, notices, and modification record; and
- a vendored copy of the exact `astrosk-wasm` 0.3.1 upstream source under
  `third_party/astrosk-wasm-0.3.1/`.

Generated build output, dependency installation directories, local caches,
credentials, environment files, and Git metadata are intentionally excluded.

## Reproduce the build

Prerequisites:

- Node.js 22.13 or later;
- npm with network access to the registry, unless its cache is already
  populated; and
- a Unix-like environment compatible with the included build scripts.

From the extracted archive:

```sh
npm ci
npm run generate:locations
npm run build
```

The generated location shards are already included in the release archive. The
optional `generate:locations` step reproduces them from the pinned GeoNames
loader package before building.

The lockfile resolves `astrosk-wasm` 0.3.1 with npm integrity:

```text
sha512-NnLBe++07k2QBmmPeCmbUaT9rwnbbbvua1DjkfKVtBw+xcut/siGmzkNUjRsNjVf9rs0yFyWdC2hHgUEDYohZA==
```

Its published provenance resolves release tag `v0.3.1` to source commit:

```text
04378d655bf8c70a88d9cadabd6eadd437661403
```

## Verify the download

After downloading both files, compare the archive with the `sha256` field in
`manifest.json`:

```sh
sha256sum natal-chart-kiosk-0.1.0-source.tar.gz
```

On macOS, use:

```sh
shasum -a 256 natal-chart-kiosk-0.1.0-source.tar.gz
```

## Regenerate the source archive

Maintainers regenerate the source bundle from the exact release checkout with:

```sh
bash scripts/build-source-archive.sh
```

The script creates a deterministic archive, retrieves the immutable upstream
AstroSK source commit, copies the current legal notices to the public
source-offer directory, and rewrites `public/source/manifest.json` with the
resulting size and SHA-256 digest. It requires `curl` unless
`ASTROSK_SOURCE_TARBALL` names a previously downloaded archive of the exact
commit. It must be rerun after every source change included in a deployment.

## Astronomy engine source

This release uses `astrosk-wasm` 0.3.1 and Swiss Ephemeris 2.10.03 under the
AGPL path. The exact upstream commit, including the Swiss Ephemeris C sources
and WebAssembly build script, is included in the archive. The authoritative
upstream sources remain:

- <https://github.com/skota-in/astrosk-wasm/tree/v0.3.1>
- <https://github.com/aloistr/swisseph>

See `NOTICE.md` for copyright and attribution details.
