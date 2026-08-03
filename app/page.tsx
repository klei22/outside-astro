"use client";

import { FormEvent, KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import { BirthDateWheelDialog, BirthTimeWheelDialog } from "@/app/components/BirthWheelPickers";
import NatalWheel, { type NatalAspectKind } from "@/app/components/NatalWheel";
import {
  calculateDateOnlyNatalChart,
  calculateDayPlanetarySamples,
  calculateNatalChart,
  dateInTimeZone,
  formatZodiacPosition,
  planetMotionLabel,
  signOf,
  type NatalChart,
} from "@/lib/astro";
import {
  BIRTH_LOCATIONS,
  CITY_INDEX_PLACE_COUNT,
  birthLocationShardUrl,
  expandBirthLocationRows,
  locationDisplayLabel,
  mergeBirthLocations,
  searchBirthLocations,
  type BirthLocation,
  type CompactBirthLocationRow,
} from "@/lib/locations";
import { createMusicAstrology, type MusicAstrologyResult } from "@/lib/musicAstrology";
import { OUTSIDE_LANDS_2026, type FestivalPerformance } from "@/lib/outsideLands2026";

type FormState = {
  username: string;
  email: string;
  birthDate: string;
  birthTime: string;
  birthTimeUnknown: boolean;
  birthLocation: BirthLocation | null;
};

type ActivePicker = "date" | "time" | null;

const EMPTY_FORM: FormState = {
  username: "", email: "", birthDate: "", birthTime: "", birthTimeUnknown: false, birthLocation: null,
};

const LOCATION_SHARD_CACHE = new Map<string, Promise<BirthLocation[]>>();

function loadBirthLocationShard(url: string) {
  const cached = LOCATION_SHARD_CACHE.get(url);
  if (cached) return cached;

  const request = fetch(url)
    .then((response) => {
      if (!response.ok) return [];
      return response.json() as Promise<CompactBirthLocationRow[]>;
    })
    .then((rows) => expandBirthLocationRows(rows))
    .catch(() => {
      LOCATION_SHARD_CACHE.delete(url);
      return [];
    });
  LOCATION_SHARD_CACHE.set(url, request);
  return request;
}

function localDateLabel(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric" }).format(new Date(year, month - 1, day));
}

function localTimeLabel(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, hours, minutes));
}

function editorialPosition(longitude: number) {
  const [sign, position] = formatZodiacPosition(longitude).split(" ");
  return `${sign.charAt(0)}${sign.slice(1).toLowerCase()} ${position}`;
}

function ChartWheel({ chart, resultName, className }: { chart: NatalChart; resultName: string; className?: string }) {
  const timed = chart.mode === "timed";

  return (
    <NatalWheel
      className={className}
      cusps={timed ? chart.cusps.map((longitude, index) => ({ house: index + 1, longitude })) : undefined}
      angles={timed ? { ascendant: chart.ascendant!, midheaven: chart.midheaven!, descendant: chart.descendant!, imumCoeli: chart.imumCoeli! } : undefined}
      planets={chart.planets.map((planet) => ({ id: planet.name.toLowerCase(), name: planet.name, symbol: planet.glyph, longitude: planet.longitude, retrograde: planetMotionLabel(planet.longitudeSpeed) === "RETROGRADE" }))}
      aspects={chart.aspects.map((aspect, index) => ({ id: String(index), from: aspect.from.toLowerCase(), to: aspect.to.toLowerCase(), type: aspect.type.toLowerCase() as NatalAspectKind, orb: aspect.orb }))}
      title={timed ? `${resultName}'s tropical Porphyry natal chart` : `${resultName}'s time-independent tropical planetary profile`}
      description={timed ? "Zodiac signs, numbered Porphyry houses, angles, planets, cusp divisions, and major aspects." : "A date-only zodiac and planetary wheel. Houses and chart angles are omitted because the birth time is unknown; only aspects stable across the birth date are drawn."}
    />
  );
}

export default function Home() {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [chart, setChart] = useState<NatalChart | null>(null);
  const [resultName, setResultName] = useState("");
  const [resultDetails, setResultDetails] = useState("");
  const [musicAstrology, setMusicAstrology] = useState<MusicAstrologyResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState("");
  const [activePicker, setActivePicker] = useState<ActivePicker>(null);
  const [resetDeadline, setResetDeadline] = useState(0);
  const [showResetWarning, setShowResetWarning] = useState(false);
  const dateTrigger = useRef<HTMLButtonElement>(null);
  const timeTrigger = useRef<HTMLButtonElement>(null);

  const location = form.birthLocation;

  useEffect(() => {
    if (!chart || !resetDeadline) return;
    const warningDelay = Math.max(0, resetDeadline - Date.now() - 15_000);
    const resetDelay = Math.max(0, resetDeadline - Date.now());
    const warning = window.setTimeout(() => setShowResetWarning(true), warningDelay);
    const reset = window.setTimeout(() => clearSession(), resetDelay);
    return () => { window.clearTimeout(warning); window.clearTimeout(reset); };
  }, [chart, resetDeadline]);

  async function createChart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!event.currentTarget.checkValidity()) {
      event.currentTarget.reportValidity();
      return;
    }
    if (!form.birthDate) {
      setError("Choose your birth date.");
      setActivePicker("date");
      return;
    }
    if (!form.birthTimeUnknown && !form.birthTime) {
      setError("Choose your exact birth time.");
      setActivePicker("time");
      return;
    }
    const calculationLocation = location;
    if (!calculationLocation) { setError("Choose a city from the suggestions."); return; }
    const birthDate = new Date(`${form.birthDate}T12:00:00Z`);
    if (!form.birthDate || Number.isNaN(birthDate.valueOf()) || birthDate < new Date("1800-01-01T00:00:00Z") || birthDate > new Date()) {
      setError("Enter a birth date between 1800 and today."); return;
    }
    setIsCalculating(true);
    try {
      const calculated = form.birthTimeUnknown
        ? await calculateDateOnlyNatalChart({ date: form.birthDate, timeZone: calculationLocation.timeZone })
        : await calculateNatalChart({ date: form.birthDate, time: form.birthTime, timeZone: calculationLocation.timeZone, latitude: calculationLocation.latitude, longitude: calculationLocation.longitude });
      const forecastDate = dateInTimeZone(new Date(), OUTSIDE_LANDS_2026.timeZone);
      const dailySamples = await calculateDayPlanetarySamples({ date: forecastDate, timeZone: OUTSIDE_LANDS_2026.timeZone, sampleCount: 5 });
      const musicReading = createMusicAstrology({ natal: calculated, dailySamples, date: forecastDate });
      setResultName(form.username.trim());
      setResultDetails(`${localDateLabel(form.birthDate)} · ${form.birthTimeUnknown ? "Birth time unknown" : localTimeLabel(form.birthTime)} · ${locationDisplayLabel(calculationLocation)}`);
      setChart(calculated);
      setMusicAstrology(musicReading);
      setForm((current) => ({ ...current, email: "" }));
      setResetDeadline(Date.now() + 180_000);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The chart could not be calculated. Please try again.");
    } finally { setIsCalculating(false); }
  }

  function clearSession() {
    setChart(null); setMusicAstrology(null); setForm(EMPTY_FORM); setResultName(""); setResultDetails(""); setError(""); setActivePicker(null); setShowResetWarning(false); setResetDeadline(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function keepViewing() {
    setShowResetWarning(false);
    setResetDeadline(Date.now() + 180_000);
  }

  function closePicker(kind: Exclude<ActivePicker, null>) {
    setActivePicker(null);
    window.requestAnimationFrame(() => {
      (kind === "date" ? dateTrigger.current : timeTrigger.current)?.focus();
    });
  }

  function confirmBirthDate(value: string) {
    setForm((current) => ({ ...current, birthDate: value }));
    setError("");
    closePicker("date");
  }

  function confirmBirthTime(value: string) {
    setForm((current) => ({ ...current, birthTime: value, birthTimeUnknown: false }));
    setError("");
    closePicker("time");
  }

  function chooseUnknownBirthTime() {
    setForm((current) => ({ ...current, birthTime: "", birthTimeUnknown: true }));
    setActivePicker(null);
    setError("");
  }

  if (chart) {
    const sun = chart.planets.find((planet) => planet.name === "Sun")!;
    const timed = chart.mode === "timed";
    return (
      <main className="result-page">
        <CelestialBackdrop subtle />
        <div className="screen-result">
        <header className="result-header">
          <div>
            <p className="eyebrow">{timed ? "PORPHYRY NATAL CHART" : "DATE-ONLY NATAL PROFILE"}</p>
            <h1>{resultName}&rsquo;s {timed ? "Natal Chart" : "Planetary Profile"}</h1>
            <p className="sun-sign">Sun sign: <strong>{signOf(sun.longitude)}</strong>{!timed && <span className="time-unknown-badge">Birth time unknown · time-independent reading</span>}</p>
            <p className="birth-summary">{resultDetails}</p>
          </div>
          <div className="result-actions screen-only" aria-label="Chart actions">
            <button className="button button-primary" type="button" onClick={() => window.print()}>Print 80 mm receipt</button>
            <button className="button button-secondary" type="button" onClick={() => { setChart(null); setMusicAstrology(null); }}>Edit details</button>
            <button className="text-button" type="button" onClick={clearSession}>Start over</button>
          </div>
        </header>

        <section className="result-grid" aria-label={timed ? "Natal wheel and Porphyry houses" : "Date-only planetary wheel and positions"}>
          <div className="wheel-panel">
            <ChartWheel chart={chart} resultName={resultName} />
            <div className="wheel-legend" aria-label="Aspect line key">
              <span><i className="line opposition" />Opposition</span><span><i className="line square" />Square</span><span><i className="line trine" />Trine</span><span><i className="line sextile" />Sextile</span>
            </div>
          </div>
          {timed ? <HouseTable chart={chart} /> : <DateOnlyPlanetTable chart={chart} />}
        </section>

        {musicAstrology && <MusicAstrologySection reading={musicAstrology} birthTimeKnown={timed} />}

        <footer className="result-footer">
          <p>{timed ? "Tropical zodiac · Porphyry houses · exact-time calculation" : "Tropical zodiac · houses and angles omitted · 25 samples across the birth date"} · Swiss Ephemeris {chart.swissVersion}</p>
          <a className="screen-only" href="/source/natal-chart-kiosk-0.1.0-source.tar.gz">Source code (AGPL-3.0-or-later)</a>
        </footer>
        </div>

        <ReceiptPrintout chart={chart} resultName={resultName} resultDetails={resultDetails} musicAstrology={musicAstrology} />

        {showResetWarning && <div className="reset-warning screen-only" role="dialog" aria-modal="true" aria-labelledby="reset-title"><div><p className="eyebrow">PRIVACY RESET</p><h2 id="reset-title">This chart will clear in 15 seconds.</h2><p>Touch below to keep it on screen.</p><button className="button button-primary" type="button" onClick={keepViewing}>Keep viewing</button></div></div>}
      </main>
    );
  }

  return (
    <>
      <main className="entry-page">
      <CelestialBackdrop />
      <section className="entry-intro" aria-labelledby="page-title">
        <div className="outside-astro-banner" role="img" aria-label="Outside Astro">
          <span aria-hidden="true">OUTSIDE</span>
          <span aria-hidden="true">ASTRO</span>
        </div>
        <p className="eyebrow">MUSIC ASTROLOGY / 01</p>
        <h1 id="page-title">Where music<br />meets Astrology</h1>
        <p className="intro-copy">Enter your birth details for a tropical natal chart and a personal music forecast, then print your festival keepsake.</p>
        <div className="method-note"><span>Calculation method</span><strong>Swiss Ephemeris</strong><strong>Porphyry houses when time is known</strong></div>
      </section>

      <section className="form-shell" aria-labelledby="details-title">
        <div className="form-heading"><p className="step-number">01</p><div><h2 id="details-title">Birth details</h2><p>Mark the time unknown if you do not have it.</p></div></div>
        <form onSubmit={createChart} autoComplete="off" noValidate>
          <label><span>Name or username</span><input name="username" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} placeholder="Name shown on your printout" minLength={2} maxLength={60} required autoCapitalize="words" /></label>
          <label><span>Email</span><input name="email" type="email" inputMode="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" required autoComplete="off" /></label>
          <div className="field-pair">
            <div className="picker-field">
              <span className="picker-field-label" id="birth-date-label">Birth date</span>
              <button
                ref={dateTrigger}
                className={`picker-trigger${form.birthDate ? "" : " empty"}`}
                type="button"
                aria-labelledby="birth-date-label birth-date-value"
                aria-haspopup="dialog"
                aria-expanded={activePicker === "date"}
                aria-describedby={error === "Choose your birth date." ? "form-error" : undefined}
                data-invalid={error === "Choose your birth date." || undefined}
                onClick={() => setActivePicker("date")}
              >
                <span id="birth-date-value">{form.birthDate ? localDateLabel(form.birthDate) : "Select month, day, year"}</span>
                <span className="picker-trigger-icon" aria-hidden="true">⌄</span>
              </button>
              <input type="hidden" name="birthDate" value={form.birthDate} />
            </div>
            <div className="picker-field">
              <span className="picker-field-label" id="birth-time-label">Exact birth time</span>
              <button
                ref={timeTrigger}
                className={`picker-trigger${form.birthTime ? "" : " empty"}${form.birthTimeUnknown ? " disabled" : ""}`}
                type="button"
                aria-labelledby="birth-time-label birth-time-value"
                aria-haspopup="dialog"
                aria-expanded={activePicker === "time"}
                aria-describedby={error === "Choose your exact birth time." ? "form-error" : undefined}
                data-invalid={error === "Choose your exact birth time." || undefined}
                onClick={() => setActivePicker("time")}
                disabled={form.birthTimeUnknown}
              >
                <span id="birth-time-value">{form.birthTimeUnknown ? "Not used for date-only reading" : form.birthTime ? localTimeLabel(form.birthTime) : "Select hour and minute"}</span>
                <span className="picker-trigger-icon" aria-hidden="true">⌄</span>
              </button>
              <input type="hidden" name="birthTime" value={form.birthTime} />
            </div>
          </div>
          <label className="unknown-time-toggle">
            <input
              type="checkbox"
              checked={form.birthTimeUnknown}
              onChange={(event) => {
                const unknown = event.target.checked;
                setForm((current) => ({ ...current, birthTimeUnknown: unknown, birthTime: unknown ? "" : current.birthTime }));
                if (unknown) setActivePicker(null);
                setError("");
              }}
            />
            <span className="toggle-track" aria-hidden="true"><span /></span>
            <span className="toggle-copy"><strong>I don&rsquo;t know my exact birth time</strong><small>We&rsquo;ll omit your rising sign and houses and use only placements that remain reliable across your birth date.</small></span>
          </label>
          <LocationCombobox value={form.birthLocation} onChange={(birthLocation) => setForm((current) => ({ ...current, birthLocation }))} />
          {error && <div id="form-error" className="error-box" role="alert">{error}</div>}
          <button className="button button-primary create-button" type="submit" disabled={isCalculating}><span>{isCalculating ? "Creating your music reading…" : "Create my Music Astrology Reading"}</span><span aria-hidden="true">→</span></button>
          <p className="privacy-copy">Your details are used only in this browser session. Your email is not stored, sent, or printed. Starting over clears the session.</p>
        </form>
        <p className="source-link"><a href="/source/natal-chart-kiosk-0.1.0-source.tar.gz">View source (AGPL-3.0-or-later)</a></p>
        </section>
      </main>
      {activePicker === "date" ? (
        <BirthDateWheelDialog
          value={form.birthDate}
          onCancel={() => closePicker("date")}
          onConfirm={confirmBirthDate}
        />
      ) : null}
      {activePicker === "time" ? (
        <BirthTimeWheelDialog
          value={form.birthTime}
          onCancel={() => closePicker("time")}
          onConfirm={confirmBirthTime}
          onUnknown={chooseUnknownBirthTime}
        />
      ) : null}
    </>
  );
}

function CelestialBackdrop({ subtle = false }: { subtle?: boolean }) {
  return (
    <div className={`celestial-backdrop${subtle ? " subtle" : ""}`} aria-hidden="true">
      <span className="celestial-ornament star star-one">✦</span>
      <span className="celestial-ornament star star-two">⋆</span>
      <span className="celestial-ornament star star-three">✧</span>
      <span className="celestial-ornament star star-four">✦</span>
      <span className="celestial-ornament star star-five">⋆</span>
      <span className="celestial-ornament star star-six">✧</span>
      <span className="celestial-ornament note note-one">♪</span>
      <span className="celestial-ornament note note-two">♫</span>
      <span className="celestial-ornament note note-three">♩</span>
      <span className="celestial-ornament note note-four">♪</span>
    </div>
  );
}

function LocationCombobox({ value, onChange }: { value: BirthLocation | null; onChange: (location: BirthLocation | null) => void }) {
  const inputId = useId();
  const listId = `${inputId}-results`;
  const [query, setQuery] = useState(value ? locationDisplayLabel(value) : "");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const shardUrl = birthLocationShardUrl(query);
  const [loadedShard, setLoadedShard] = useState<{ url: string | null; locations: BirthLocation[] }>({ url: null, locations: [] });
  const locations = shardUrl && loadedShard.url === shardUrl ? loadedShard.locations : BIRTH_LOCATIONS;
  const loading = Boolean(shardUrl && loadedShard.url !== shardUrl);
  const suggestions = useMemo(() => searchBirthLocations(query, 6, locations), [locations, query]);
  const selected = value;

  useEffect(() => {
    if (!shardUrl) return;

    let active = true;
    loadBirthLocationShard(shardUrl).then((shard) => {
      if (!active) return;
      setLoadedShard({ url: shardUrl, locations: mergeBirthLocations(BIRTH_LOCATIONS, shard) });
    });
    return () => { active = false; };
  }, [shardUrl]);

  function choose(location: BirthLocation) {
    setQuery(locationDisplayLabel(location));
    onChange(location);
    setOpen(false);
    setActiveIndex(0);
  }

  function updateQuery(nextQuery: string) {
    setQuery(nextQuery);
    onChange(null);
    setOpen(true);
    setActiveIndex(0);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => Math.min(current + 1, Math.max(0, suggestions.length - 1)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => Math.max(0, current - 1));
    } else if (event.key === "Home" && open) {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End" && open) {
      event.preventDefault();
      setActiveIndex(Math.max(0, suggestions.length - 1));
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      const choice = suggestions[activeIndex];
      if (choice) choose(choice);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="location-field">
      <label htmlFor={inputId}><span>Birth location</span></label>
      <div className="location-combobox">
        <input
          id={inputId}
          name="locationSearch"
          type="search"
          value={query}
          placeholder="Start typing a city — for example, San Fran"
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && suggestions[activeIndex] ? `${listId}-${suggestions[activeIndex].id}` : undefined}
          onChange={(event) => updateQuery(event.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 140)}
          onKeyDown={handleKeyDown}
          required
        />
        {query && <button className="location-clear" type="button" aria-label="Clear birth location" onMouseDown={(event) => event.preventDefault()} onClick={() => updateQuery("")}>×</button>}
        {open && <div className="location-menu">
          <div className="location-menu-heading"><span>Closest matches</span><span>{loading ? "Searching…" : `${suggestions.length} available`}</span></div>
          <ul id={listId} role="listbox" aria-label="Birth location suggestions">
            {suggestions.map((item, index) => <li id={`${listId}-${item.id}`} key={item.id} role="option" aria-selected={selected?.id === item.id} className={activeIndex === index ? "active" : ""}>
              <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => choose(item)}>
                <strong>{locationDisplayLabel(item)}</strong>
                <small>{item.label} · {item.timeZone.replaceAll("_", " ")}</small>
              </button>
            </li>)}
            {!suggestions.length && <li className="location-empty">{loading ? `Searching ${CITY_INDEX_PLACE_COUNT.toLocaleString("en-US")} places…` : "No matching city found. Check the spelling or add the state or country."}</li>}
          </ul>
        </div>}
      </div>
      {selected ? <p className="location-confirmed"><span aria-hidden="true">✓</span> Selected: <strong>{locationDisplayLabel(selected)}</strong></p> : <small>Choose one suggestion so the chart uses verified coordinates and historical time-zone rules. City index based on <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> data.</small>}
    </div>
  );
}

function HouseTable({ chart }: { chart: NatalChart }) {
  const placements = chart.planets
    .filter((planet): planet is typeof planet & { house: number } => planet.house !== null)
    .sort((a, b) => a.house - b.house || a.longitude - b.longitude);

  return (
    <section className="house-panel" aria-labelledby="house-table-title">
      <div className="table-heading">
        <div><p className="eyebrow">PORPHYRY EDITORIAL POSITIONS</p><h2 id="house-table-title">Planets by house</h2></div>
        <p>House 1 → House 12 · empty houses omitted</p>
      </div>
      <table className="placement-table">
        <thead className="sr-only"><tr><th>House</th><th>Planet</th><th>Position</th><th>Motion</th></tr></thead>
        <tbody>
          {placements.map((planet) => (
            <tr key={planet.name}>
              <td className="house-number" aria-label={`House ${planet.house}`}>{planet.house}</td>
              <td className="planet-cell"><span className="planet-label"><span className="planet-glyph" aria-hidden="true">{planet.glyph}</span><strong>{planet.name}</strong></span></td>
              <td className="position-cell">{editorialPosition(planet.longitude)}</td>
              <td className="motion-cell">{planetMotionLabel(planet.longitudeSpeed)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr aria-label={`Ascendant, ${editorialPosition(chart.ascendant!)}, time-sensitive`}>
            <td className="house-number" aria-label="No planet house">—</td>
            <td className="planet-cell"><span className="planet-label"><span className="angle-monogram" aria-hidden="true">AC</span><strong>Ascendant</strong></span></td>
            <td className="position-cell">{editorialPosition(chart.ascendant!)}</td>
            <td className="motion-cell">TIME-SENSITIVE</td>
          </tr>
        </tfoot>
      </table>
      <p className="house-note">Signs describe zodiac longitude; houses are separate intervals between the exact calculated Porphyry cusps.</p>
      <details className="cusp-details">
        <summary>View exact Porphyry cusp boundaries</summary>
        <div className="cusp-grid">
          {chart.cusps.map((cusp, index) => <span key={index}><b>House {index + 1}</b>{editorialPosition(cusp)}</span>)}
        </div>
      </details>
    </section>
  );
}

function DateOnlyPlanetTable({ chart }: { chart: NatalChart }) {
  return (
    <section className="house-panel date-only-panel" aria-labelledby="date-only-table-title">
      <div className="table-heading">
        <div><p className="eyebrow">TIME-INDEPENDENT POSITIONS</p><h2 id="date-only-table-title">Planets by date</h2></div>
        <p>25 samples across the local birth date</p>
      </div>
      <div className="house-unavailable-note" role="note">
        <strong>House numbers require an exact birth time.</strong>
        <span>Use Edit details above to add a recorded birth time; the kiosk will not invent houses from an assumed noon chart.</span>
      </div>
      <table className="placement-table date-only-table">
        <thead className="sr-only"><tr><th>Planet</th><th>Position</th><th>Reliability</th><th>Motion</th></tr></thead>
        <tbody>
          {chart.planets.map((planet) => (
            <tr key={planet.name}>
              <td className="planet-cell"><span className="planet-label"><span className="planet-glyph" aria-hidden="true">{planet.glyph}</span><strong>{planet.name}</strong></span></td>
              <td className="position-cell">{planet.signStable ? editorialPosition(planet.longitude) : "Sign changes that day"}</td>
              <td className="reliability-cell">{planet.uncertaintyDegrees < .05 ? "STABLE" : `±${planet.uncertaintyDegrees.toFixed(1)}°`}</td>
              <td className="motion-cell">{planetMotionLabel(planet.longitudeSpeed)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="house-note">No noon chart is substituted. Houses, Ascendant, Descendant, MC, and IC are omitted. The displayed longitude is the circular mean of 25 samples; only aspects present in at least 80% of those samples are drawn.</p>
    </section>
  );
}

function ReceiptPrintout({
  chart,
  resultName,
  resultDetails,
  musicAstrology,
}: {
  chart: NatalChart;
  resultName: string;
  resultDetails: string;
  musicAstrology: MusicAstrologyResult | null;
}) {
  const timed = chart.mode === "timed";
  const sun = chart.planets.find((planet) => planet.name === "Sun")!;
  const placements = chart.planets
    .filter((planet): planet is typeof planet & { house: number } => planet.house !== null)
    .sort((a, b) => a.house - b.house || a.longitude - b.longitude);

  return (
    <article className="receipt-print" aria-label="80 millimeter astrology receipt printout">
      <header className="receipt-header">
        <p className="receipt-kicker">MUSIC ASTROLOGY · OUTSIDE ASTRO</p>
        <h1>{resultName}</h1>
        <p className="receipt-sun"><span aria-hidden="true">☉</span> {signOf(sun.longitude)}</p>
        <p className="receipt-details">{resultDetails}</p>
      </header>

      <section className="receipt-section receipt-wheel-section">
        <div className="receipt-rule-title"><span>01</span><h2>{timed ? "Porphyry natal wheel" : "Date-only planetary wheel"}</h2></div>
        <ChartWheel chart={chart} resultName={resultName} className="receipt-wheel" />
        {!timed && <p className="receipt-note">Birth time unknown: houses and chart angles are intentionally omitted.</p>}
      </section>

      <section className={`receipt-section receipt-houses${timed ? " has-house-column" : ""}`}>
        <div className="receipt-rule-title"><span>02</span><h2>{timed ? "Planets by house" : "Planet positions"}</h2></div>
        <table>
          <thead>
            <tr>{timed && <th>House</th>}<th>Planet</th><th>Position</th></tr>
          </thead>
          <tbody>
            {(timed ? placements : chart.planets).map((planet) => (
              <tr key={planet.name}>
                {timed && <td className="receipt-house-number" aria-label={`House ${planet.house}`}>{planet.house}</td>}
                <td><span aria-hidden="true">{planet.glyph}</span> {planet.name}</td>
                <td className="receipt-position">{editorialPosition(planet.longitude)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {musicAstrology && (
        <section className="receipt-section receipt-music">
          <div className="receipt-rule-title"><span>03</span><h2>Music astrology of the day</h2></div>
          <p className="receipt-date">{localDateLabel(musicAstrology.date)}</p>
          <h3 className="receipt-resonance">{musicAstrology.topMoods.join(" · ")}</h3>
          <p>{musicAstrology.resonanceSummary}</p>
          <div className="receipt-theme-readings">
            {musicAstrology.themes.map((theme) => (
              <article key={theme.key}>
                <h3>{theme.label}: {theme.index}/100</h3>
                <p>{theme.summary} {theme.cue}</p>
              </article>
            ))}
          </div>

          <div className="receipt-artist">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="receipt-artist-image" src={musicAstrology.artist.imagePath} alt={`${musicAstrology.artist.name}, your recommended artist`} />
            <p className="receipt-kicker">YOUR OUTSIDE LANDS 2026 MATCH</p>
            <h3>Listen to {musicAstrology.artist.name}</h3>
            <p>{musicAstrology.artist.sound}.</p>
            <blockquote className="receipt-featured-lyric">
              <p>&ldquo;{musicAstrology.featuredRecommendation.lyric.excerpt}&rdquo;</p>
              <cite>{musicAstrology.featuredRecommendation.lyric.song}</cite>
            </blockquote>
            <div className="receipt-showtimes">
              {musicAstrology.artist.performances.map((performance) => (
                <div key={`${performance.start}-${performance.stage}`}>
                  <span>{performanceDate(performance)}</span>
                  <time dateTime={performance.start}>{performanceTime(performance)}</time>
                  <strong>PDT · {performance.stage}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="receipt-category-recommendations">
            <h3 className="receipt-category-title">Your three category matches</h3>
            {musicAstrology.recommendations.map((recommendation) => {
              const theme = musicAstrology.themes.find((candidate) => candidate.key === recommendation.themeKey)!;
              return (
                <article className="receipt-recommendation" key={recommendation.themeKey}>
                  <p className="receipt-kicker">{theme.label.toUpperCase()} · {recommendation.matchScore}/100 MATCH</p>
                  <h3>{recommendation.artist.name}</h3>
                  <div className="receipt-recommendation-times">
                    {recommendation.artist.performances.map((performance) => (
                      <div key={`${performance.start}-${performance.stage}`}>
                        <span>{performanceDate(performance)}</span>
                        <time dateTime={performance.start}>{performanceTime(performance)}</time>
                        <strong>PDT · {performance.stage}</strong>
                      </div>
                    ))}
                  </div>
                  <blockquote className="receipt-lyric">
                    <p>&ldquo;{recommendation.lyric.excerpt}&rdquo;</p>
                    <cite>{recommendation.lyric.song}</cite>
                  </blockquote>
                  <a className="receipt-qr-link" href={recommendation.artist.jambaseUrl}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={recommendation.artist.qrCodePath} alt={`QR code for ${recommendation.artist.name} on JamBase`} />
                    <span>Scan for artist details</span>
                    <small>{recommendation.artist.jambaseUrl}</small>
                  </a>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <footer className="receipt-footer">
        <p>Swiss Ephemeris {chart.swissVersion} · tropical zodiac{timed ? " · Porphyry houses" : " · date-only method"}</p>
        <p>Astrological and music interpretations are for reflection and entertainment.</p>
        <p>✦ THANK YOU · KEEP LOOKING UP ✦</p>
      </footer>
    </article>
  );
}

function performanceDate(performance: FestivalPerformance) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: OUTSIDE_LANDS_2026.timeZone,
    weekday: "long", month: "long", day: "numeric",
  }).format(new Date(performance.start));
}

function performanceTime(performance: FestivalPerformance) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: OUTSIDE_LANDS_2026.timeZone,
    hour: "numeric", minute: "2-digit",
  });
  return `${formatter.format(new Date(performance.start))}–${formatter.format(new Date(performance.end))}`;
}

function MusicAstrologySection({ reading, birthTimeKnown }: { reading: MusicAstrologyResult; birthTimeKnown: boolean }) {
  return (
    <section className="music-section" aria-labelledby="music-reading-title">
      <div className="music-heading">
        <div>
          <p className="eyebrow">MUSIC ASTROLOGY OF THE DAY / {localDateLabel(reading.date).toUpperCase()}</p>
          <h2 id="music-reading-title">A soundtrack for today</h2>
        </div>
        <p className="music-method">Daily resonance indexes describe astrological emphasis, not probability or compatibility.</p>
      </div>

      <div className="theme-grid">
        {reading.themes.map((theme) => (
          <article className={`theme-card theme-${theme.key}`} key={theme.key}>
            <div className="theme-score"><strong>{theme.index}</strong><span>/ 100</span></div>
            <div>
              <p className="theme-level">{theme.level} · {theme.tone}</p>
              <h3>{theme.label}</h3>
              <p>{theme.summary}</p>
              <p className="theme-cue">{theme.cue}</p>
              {theme.evidence && <p className="theme-evidence">Transit {theme.evidence.transit} {theme.evidence.aspect.toLowerCase()} natal {theme.evidence.natal} · average orb {theme.evidence.orb.toFixed(1)}°</p>}
            </div>
          </article>
        ))}
      </div>

      <div className="resonance-card">
        <p className="eyebrow">STRONGEST RESONANCE</p>
        <h3>{reading.topMoods.join(" · ")}</h3>
        <p>{reading.resonanceSummary}</p>
        {!birthTimeKnown && <p className="uncertainty-note">Birth-time-unknown method: natal contributions are averaged across 25 birth-date samples. Houses and angles are never used.</p>}
      </div>

      <article className="artist-card" aria-labelledby="artist-name">
        <div className="artist-image-wrap">
          {/* The user supplied these artist images for the printed festival keepsake. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={reading.artist.imagePath} alt={`${reading.artist.name}, the recommended Outside Lands 2026 artist`} />
          <span>{reading.strongestTheme.label}</span>
        </div>
        <div className="artist-copy">
          <p className="eyebrow">YOUR OUTSIDE LANDS 2026 MATCH</p>
          <h3 id="artist-name">Listen to {reading.artist.name}</h3>
          <p className="artist-sound">{reading.artist.sound}.</p>
          <div className="mood-chips" aria-label="Matching musical qualities">
            {reading.topMoods.map((mood) => <span key={mood}>{mood}</span>)}
            <span>{reading.artistMatchScore}/100 mood match</span>
          </div>
          <div className="showtimes" aria-label="Outside Lands 2026 performance schedule">
            {reading.artist.performances.map((performance) => (
              <div className="showtime-row" key={`${performance.start}-${performance.stage}`}>
                <div><span className="showtime-label">SET TIME</span><time className="set-time" dateTime={performance.start}>{performanceTime(performance)}</time></div>
                <p><strong>{performanceDate(performance)}</strong><span>PDT · {performance.stage}</span></p>
              </div>
            ))}
          </div>
          <a className="jambase-link" href={reading.artist.jambaseUrl} target="_blank" rel="noreferrer">Artist details on JamBase <span aria-hidden="true">↗</span></a>
          <blockquote className="artist-lyric">
            <p>&ldquo;{reading.featuredRecommendation.lyric.excerpt}&rdquo;</p>
            <cite>From {reading.featuredRecommendation.lyric.song}</cite>
          </blockquote>
          <p className="artist-reason">Why this match: your {reading.strongestTheme.label.toLowerCase()} signal and {reading.topMoods.join(", ")} mood profile align with this artist&rsquo;s curated sound tags.</p>
          <p className="schedule-note">Schedule verified August 2, 2026; subject to change. <a href={OUTSIDE_LANDS_2026.officialScheduleUrl} target="_blank" rel="noreferrer">Official Outside Lands schedule</a></p>
        </div>
      </article>

      <section className="category-recommendations" aria-labelledby="category-recommendations-title">
        <div className="category-recommendations-heading">
          <div><p className="eyebrow">THREE WAYS TO LISTEN</p><h3 id="category-recommendations-title">An artist for each part of today</h3></div>
          <p>One distinct match for affection, emotional connection, and turning points—each with a resonant song line from the supplied lyrics collection.</p>
        </div>
        <div className="category-recommendation-grid">
          {reading.recommendations.map((recommendation) => {
            const theme = reading.themes.find((candidate) => candidate.key === recommendation.themeKey)!;
            return (
              <article className={`category-artist-card category-${recommendation.themeKey}`} key={recommendation.themeKey}>
                <p className="category-label">{theme.label} · {theme.index}/100</p>
                <h4>{recommendation.artist.name}</h4>
                <p className="category-summary">{theme.summary}</p>
                <div className="category-set-times" aria-label={`${recommendation.artist.name} Outside Lands 2026 set time`}>
                  {recommendation.artist.performances.map((performance) => (
                    <div key={`${performance.start}-${performance.stage}`}>
                      <span>{performanceDate(performance)}</span>
                      <time dateTime={performance.start}>{performanceTime(performance)}</time>
                      <small>PDT · {performance.stage}</small>
                    </div>
                  ))}
                </div>
                <blockquote className="category-lyric">
                  <p>&ldquo;{recommendation.lyric.excerpt}&rdquo;</p>
                  <cite>{recommendation.lyric.song}</cite>
                </blockquote>
                <a href={recommendation.artist.jambaseUrl} target="_blank" rel="noreferrer">JamBase details <span aria-hidden="true">↗</span></a>
              </article>
            );
          })}
        </div>
      </section>

      <p className="interpretive-note">Swiss Ephemeris provides the astronomical positions. Astrological meanings and music matches are interpretive and intended for reflection and entertainment; they are not scientific predictions or measurements of personal taste.</p>
    </section>
  );
}
