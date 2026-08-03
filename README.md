# Natal Chart Kiosk

Natal Chart Kiosk is a focused, touch-friendly web application for creating a
printable natal chart at an event, consultation desk, or self-service kiosk.
The visitor enters a display name, email, birth date, exact birth time, and
birth location. The application calculates a tropical Porphyry natal chart,
shows a wheel and house-ordered placement table, and produces a clean printed
keepsake. Its on-screen experience uses a soft celestial gradient, decorative
stars and musical notes, and high-contrast rounded form surfaces; print output
remains intentionally monochrome.

## Astronomy methodology

- Engine: Swiss Ephemeris 2.10.03 through `astrosk-wasm` 0.3.1
- Zodiac: tropical
- Planet positions: apparent, geocentric
- Calculation flags: `SE.FLG.SWIEPH | SE.FLG.SPEED`
- Houses: Porphyry (`SE.HSYS.PORPHYRIUS`, Swiss house code `O`)
- Bodies: Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune,
  and Pluto
- Coordinates: geographic longitude is east-positive and west-negative
- Time: local civil birth time is resolved using the birth location's
  historical time zone before conversion to Universal Time

The date, time-zone conversion, latitude, and longitude are all material to
the Ascendant and houses. An unknown or assumed birth time must not be
presented as an exact timed chart.

## Experience

1. Enter display name and email.
2. Choose the birth date and exact local birth time with the full-screen,
   touch-friendly wheel selectors.
3. Select or resolve the birth location.
4. Generate the Porphyry natal wheel.
5. Review all 12 calculated cusps and planet placements in ascending house order.
6. Print the personalized result with the visitor's name, Sun sign, wheel,
   and placement table.

Kiosk form data should remain ephemeral unless a deployment explicitly adds
and discloses storage. Do not log birth details or email addresses in browser
diagnostics.

## Development

Requirements:

- Node.js 22.13 or later
- npm

Install and run locally:

```sh
npm ci
npm run dev
```

Build the deployable artifact:

```sh
npm run build
```

Other useful checks:

```sh
npm run lint
npm test
npm run validate:artifact
```

The Sites lifecycle owns deployment and its Cloudflare resource bindings.
`.openai/hosting.json` is the deployment identity and binding manifest.

## Swiss Ephemeris browser assets

The release serves the `astrosk.wasm` binary and the required ephemeris data
as same-origin static assets. For the supported 1800–2400 range, the essential
planet and Moon files are `sepl_18.se1` and `semo_18.se1`; the leap-second file
is used for UTC conversion. The application must initialize ephemeris loading
with missing files treated as errors and verify that calculations return the
`SWIEPH` flag rather than silently accepting a fallback.

## License and source

Natal Chart Kiosk is free software licensed under
`AGPL-3.0-or-later`. Because users interact with it over a network, the
deployed interface provides corresponding source for the exact running
version.

- Full license: `LICENSE`
- Third-party notices: `NOTICE.md`
- Source offer and build instructions: `SOURCE.md`
- Modification record: `MODIFICATIONS.md`
- Public source archive: `public/source/natal-chart-kiosk-0.1.0-source.tar.gz`
- Machine-readable checksum: `public/source/manifest.json`

Run the following after all source changes for a release:

```sh
bash scripts/build-source-archive.sh
```

The source archive includes the complete upstream `astrosk-wasm` 0.3.1 source,
including its Swiss Ephemeris C sources and WebAssembly build script, at tag
`v0.3.1`, commit `04378d655bf8c70a88d9cadabd6eadd437661403`.
