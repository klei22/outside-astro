# Third-party notices

This notice applies to Natal Chart Kiosk version 0.1.0.

## Natal Chart Kiosk

Copyright (C) 2026 Natal Chart Kiosk contributors.

Natal Chart Kiosk is distributed under the GNU Affero General Public License,
version 3 or any later version (`AGPL-3.0-or-later`). It is provided without
warranty. See `LICENSE` for the complete license text and `SOURCE.md` for the
corresponding-source offer.

## astrosk-wasm

Natal Chart Kiosk uses `astrosk-wasm` version 0.3.1, WebAssembly bindings for
the Swiss Ephemeris.

- Copyright (C) 2026 skota.in
- License: `AGPL-3.0-or-later`
- Project: <https://github.com/skota-in/astrosk-wasm>
- Release tag: `v0.3.1`
- Source commit: `04378d655bf8c70a88d9cadabd6eadd437661403`
- npm package integrity:
  `sha512-NnLBe++07k2QBmmPeCmbUaT9rwnbbbvua1DjkfKVtBw+xcut/siGmzkNUjRsNjVf9rs0yFyWdC2hHgUEDYohZA==`

The source archive generated for this application includes the exact upstream
`astrosk-wasm` source at the commit above. That source includes the TypeScript
wrapper, Emscripten build script, Swiss Ephemeris C sources, tests, licenses,
notices, and bundled ephemeris data needed to rebuild the WebAssembly package.

## Swiss Ephemeris

`astrosk-wasm` incorporates Swiss Ephemeris 2.10.03 by Astrodienst AG.

- Copyright (C) 1997–2021 Astrodienst AG, Switzerland
- Project information: <https://www.astro.com/swisseph/>
- Source repository: <https://github.com/aloistr/swisseph>
- Licensing path used by this application: GNU Affero General Public License
  version 3 or later

Swiss Ephemeris is dual-licensed. This application uses the AGPL licensing
path, not the Swiss Ephemeris Professional License. The Swiss Ephemeris name
and the names of its authors or distributors do not imply endorsement of this
application or its astrological interpretations.

The deployed browser assets may include these Swiss Ephemeris data files from
the `astrosk-wasm` package:

- `sepl_18.se1` — planetary ephemerides for 1800–2400
- `semo_18.se1` — lunar ephemerides for 1800–2400
- `seleapsec.txt` — leap-second table
- `sefstars.txt` — fixed-star catalog
- `seorbel.txt` — orbital-element table

## GeoNames city index

The birth-location autocomplete includes a compact, locally hosted index derived
from the GeoNames `cities1000` dataset through `cities-1000-structured` 1.0.1.

- GeoNames project: <https://www.geonames.org/>
- Dataset license: Creative Commons Attribution 4.0 International (`CC-BY-4.0`)
- Loader project: <https://github.com/adamaveray/geonames/tree/main/packages/cities-1000-structured>
- Loader license: MIT License

The generated prefix shards retain city names, country and administrative codes,
coordinates, population, and IANA time-zone identifiers. GeoNames and the loader
authors do not endorse this application or its astrological interpretations.

## Artist QR assets

The receipt layout includes user-supplied QR images that encode verified artist
pages on JamBase. The local QR files are printed from `public/jambase-qr/` so a
receipt does not depend on a third-party image request at print time. JamBase
names and URLs remain the property of their respective owners; their inclusion
does not imply endorsement of this application or its recommendations.

## Song-title and lyric excerpts

The music recommendations include nine short lyric excerpts selected from the
user-supplied `outside_lands_lyrics` dataset. The full lyrics dataset is not
distributed with this application. Each displayed excerpt is limited to ten
words and is paired with its song title solely to provide commentary on the
user's generated music-astrology reading. Song lyrics, song titles, artist
names, and recordings remain the property of their respective rights holders;
their inclusion does not imply endorsement.

## Application framework and build dependencies

The exact dependency versions are recorded in `package-lock.json`. Principal
dependencies include:

- React and React DOM — MIT License
- Next.js — MIT License
- vinext — MIT License
- Vite — MIT License
- Cloudflare Vite plugin / Workers SDK — MIT License
- Tailwind CSS — MIT License
- Drizzle ORM — Apache License 2.0
- cities-1000-structured — MIT License; GeoNames data under CC-BY-4.0

Those projects retain their respective copyrights and license terms. Their
inclusion does not change the AGPL terms that apply to Natal Chart Kiosk as a
whole.
