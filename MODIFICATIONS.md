# Modification record

This file documents application-level work that combines the unmodified
`astrosk-wasm` 0.3.1 package with Natal Chart Kiosk.

## Version 0.1.0 — 2026-08-01

- Created a touch-oriented kiosk flow for collecting a display name, email,
  birth date, birth time, and birth location.
- Added client-side natal-chart calculation using Swiss Ephemeris 2.10.03 via
  `astrosk-wasm` 0.3.1.
- Selected tropical, apparent, geocentric planetary positions with speed data
  and the Porphyry (`O`) house system.
- Added a natal wheel and a planetary placement table ordered by ascending
  occupied house number.
- Added print-oriented output containing the person's display name, Sun sign,
  natal wheel, and house-ordered table.
- Added an AGPL network source offer, full license, third-party attribution,
  deterministic source archive, and machine-readable source manifest.

## Interface update — 2026-08-02

- Replaced native browser date and time controls with full-screen scrolling
  wheel selectors designed for touch kiosks and keyboard access.
- Added calendar-aware day counts, leap-year handling, future-date rejection,
  12-hour display with exact 24-hour stored values, and explicit guidance when
  the visitor does not know their birth time.
- Added the code-native celestial visual system: gradient star and music-note
  decoration, Manrope typography, rounded controls, translucent cards, and
  print/high-contrast fallbacks that preserve chart readability.

## Upstream status

Natal Chart Kiosk does not modify the `astrosk-wasm` package or Swiss
Ephemeris C sources. Its work is in the application wrapper, browser asset
loading, birth-input handling, chart data presentation, visualization, and
print layout.

Upstream engine reference:

- Package: `astrosk-wasm` 0.3.1
- Tag: `v0.3.1`
- Commit: `04378d655bf8c70a88d9cadabd6eadd437661403`
- Swiss Ephemeris: 2.10.03

If a future release patches any upstream engine source, the exact patch and
build instructions must be added here and included in that release's
corresponding-source archive.
