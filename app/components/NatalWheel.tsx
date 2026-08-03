const SIGN_NAMES = [
  "ARIES",
  "TAURUS",
  "GEMINI",
  "CANCER",
  "LEO",
  "VIRGO",
  "LIBRA",
  "SCORPIO",
  "SAGITTARIUS",
  "CAPRICORN",
  "AQUARIUS",
  "PISCES",
] as const;

const DEFAULT_PLANET_SYMBOLS: Record<string, string> = {
  sun: "☉",
  moon: "☽",
  mercury: "☿",
  venus: "♀",
  mars: "♂",
  jupiter: "♃",
  saturn: "♄",
  uranus: "♅",
  neptune: "♆",
  pluto: "♇",
  chiron: "⚷",
  "north node": "☊",
  "south node": "☋",
};

const VIEWBOX_SIZE = 640;
const CENTER = VIEWBOX_SIZE / 2;
const OUTER_RADIUS = 304;
const ZODIAC_INNER_RADIUS = 254;
const SIGN_LABEL_RADIUS = 279;
const CUSP_INNER_RADIUS = 176;
const ASPECT_RADIUS = 190;
const PLANET_RADIUS = 232;
const HOUSE_NUMBER_RADIUS = 207;
const PLANET_MARKER_RADIUS = 16;
const PLANET_CLUSTER_GAP = 8;
const PLANET_LABEL_SEPARATION = 8.5;

export type ZodiacSign = (typeof SIGN_NAMES)[number];

export interface NatalCusp {
  /** One-based Porphyry house number. */
  house: number;
  /** Tropical ecliptic longitude in degrees. */
  longitude: number;
}

export interface NatalAngles {
  ascendant: number;
  midheaven: number;
  descendant?: number;
  imumCoeli?: number;
}

export interface NatalPlanet {
  /** Stable key used by aspect.from and aspect.to. */
  id: string;
  name: string;
  /** Optional astrology glyph. A conventional glyph is used when omitted. */
  symbol?: string;
  /** Tropical ecliptic longitude in degrees. */
  longitude: number;
  retrograde?: boolean;
}

export type NatalAspectKind =
  | "conjunction"
  | "opposition"
  | "square"
  | "trine"
  | "sextile"
  | "quincunx";

export interface NatalAspect {
  id?: string;
  /** Planet id (preferred) or case-insensitive planet name. */
  from: string;
  /** Planet id (preferred) or case-insensitive planet name. */
  to: string;
  type: NatalAspectKind;
  orb?: number;
}

export interface NatalWheelProps {
  /** Omit cusps and angles for a birth-time-unknown, date-only wheel. */
  cusps?: readonly NatalCusp[];
  angles?: NatalAngles;
  planets: readonly NatalPlanet[];
  aspects?: readonly NatalAspect[];
  title?: string;
  description?: string;
  className?: string;
}

interface Point {
  x: number;
  y: number;
}

interface PositionedPlanet {
  planet: NatalPlanet;
  displayLongitude: number;
}

interface AspectStyle {
  stroke: string;
  strokeWidth: number;
  dash?: string;
  linecap?: "butt" | "round" | "square";
}

const ASPECT_STYLES: Record<NatalAspectKind, AspectStyle> = {
  conjunction: { stroke: "#2B2B2B", strokeWidth: 1.7 },
  opposition: { stroke: "#444444", strokeWidth: 1.5, dash: "16 5" },
  square: { stroke: "#666666", strokeWidth: 1.35, dash: "7 5" },
  trine: { stroke: "#929292", strokeWidth: 1.25 },
  sextile: {
    stroke: "#9D9D9D",
    strokeWidth: 1.2,
    dash: "2 5",
    linecap: "round",
  },
  quincunx: {
    stroke: "#B0B0B0",
    strokeWidth: 1.1,
    dash: "12 5 2 5",
  },
};

function normalizeDegrees(value: number): number {
  return ((value % 360) + 360) % 360;
}

function longitudeToSvgAngle(longitude: number, ascendant: number): number {
  return normalizeDegrees(
    180 - normalizeDegrees(longitude - normalizeDegrees(ascendant)),
  );
}

function pointAtLongitude(
  longitude: number,
  radius: number,
  ascendant: number,
): Point {
  const radians =
    (longitudeToSvgAngle(longitude, ascendant) * Math.PI) / 180;

  return {
    x: CENTER + Math.cos(radians) * radius,
    y: CENTER + Math.sin(radians) * radius,
  };
}

function readableTangentRotation(svgAngle: number): number {
  let rotation = normalizeDegrees(svgAngle + 90);
  if (rotation > 90 && rotation < 270) rotation += 180;
  return normalizeDegrees(rotation);
}

function signForLongitude(longitude: number): ZodiacSign {
  const index = Math.floor(normalizeDegrees(longitude) / 30);
  return SIGN_NAMES[index];
}

function degreeMinuteForLongitude(longitude: number): {
  degree: number;
  minute: number;
} {
  const signLongitude = normalizeDegrees(longitude) % 30;
  let degree = Math.floor(signLongitude);
  let minute = Math.round((signLongitude - degree) * 60);

  if (minute === 60) {
    minute = 0;
    degree += 1;
  }

  if (degree === 30) degree = 0;
  return { degree, minute };
}

function formatPlacement(longitude: number): string {
  const { degree, minute } = degreeMinuteForLongitude(longitude);
  const sign = signForLongitude(longitude).toLowerCase();
  const readableSign = sign.charAt(0).toUpperCase() + sign.slice(1);
  return `${readableSign} ${degree}°${String(minute).padStart(2, "0")}′`;
}

function validPlanet(planet: NatalPlanet): boolean {
  return Boolean(planet.id && planet.name && Number.isFinite(planet.longitude));
}

function validCusp(cusp: NatalCusp): boolean {
  return (
    Number.isInteger(cusp.house) &&
    cusp.house >= 1 &&
    cusp.house <= 12 &&
    Number.isFinite(cusp.longitude)
  );
}

function midpointLongitude(start: number, end: number): number {
  return normalizeDegrees(start + normalizeDegrees(end - start) / 2);
}

/**
 * Spreads only tightly clustered markers. Their leader lines retain the exact
 * astronomical longitude, so label collision avoidance never changes data.
 */
function positionPlanetLabels(
  sourcePlanets: readonly NatalPlanet[],
): PositionedPlanet[] {
  const planets = sourcePlanets
    .filter(validPlanet)
    .map((planet) => ({ planet, longitude: normalizeDegrees(planet.longitude) }))
    .sort((a, b) => a.longitude - b.longitude);

  if (planets.length <= 1) {
    return planets.map(({ planet, longitude }) => ({
      planet,
      displayLongitude: longitude,
    }));
  }

  // Begin after the largest circular gap so a cluster crossing 0° is kept
  // together instead of being split between the start and end of the array.
  let largestGap = -1;
  let startIndex = 0;
  planets.forEach((entry, index) => {
    const next = planets[(index + 1) % planets.length];
    const gap = normalizeDegrees(next.longitude - entry.longitude);
    if (gap > largestGap) {
      largestGap = gap;
      startIndex = (index + 1) % planets.length;
    }
  });

  const ordered = [
    ...planets.slice(startIndex),
    ...planets.slice(0, startIndex),
  ].map((entry, index, entries) => {
    let unwrapped = entry.longitude;
    if (index > 0) {
      const previous = entries[index - 1] as typeof entry & {
        unwrapped?: number;
      };
      const previousUnwrapped = previous.unwrapped ?? previous.longitude;
      while (unwrapped < previousUnwrapped) unwrapped += 360;
    }
    return { ...entry, unwrapped };
  });

  // The map callback above cannot expose a generated property to the next
  // callback item, so perform a small deterministic unwrapping pass.
  for (let index = 1; index < ordered.length; index += 1) {
    while (ordered[index].unwrapped < ordered[index - 1].unwrapped) {
      ordered[index].unwrapped += 360;
    }
  }

  const clusters: Array<typeof ordered> = [];
  ordered.forEach((entry) => {
    const current = clusters.at(-1);
    const previous = current?.at(-1);

    if (
      !current ||
      !previous ||
      entry.unwrapped - previous.unwrapped > PLANET_CLUSTER_GAP
    ) {
      clusters.push([entry]);
    } else {
      current.push(entry);
    }
  });

  return clusters.flatMap((cluster) => {
    if (cluster.length === 1) {
      return [
        {
          planet: cluster[0].planet,
          displayLongitude: normalizeDegrees(cluster[0].unwrapped),
        },
      ];
    }

    const clusterCenter =
      cluster.reduce((sum, entry) => sum + entry.unwrapped, 0) /
      cluster.length;
    const firstDisplayLongitude =
      clusterCenter -
      (PLANET_LABEL_SEPARATION * (cluster.length - 1)) / 2;

    return cluster.map((entry, index) => ({
      planet: entry.planet,
      displayLongitude: normalizeDegrees(
        firstDisplayLongitude + index * PLANET_LABEL_SEPARATION,
      ),
    }));
  });
}

function planetLookup(planets: readonly NatalPlanet[]): Map<string, NatalPlanet> {
  const lookup = new Map<string, NatalPlanet>();
  planets.filter(validPlanet).forEach((planet) => {
    lookup.set(planet.id.trim().toLowerCase(), planet);
    lookup.set(planet.name.trim().toLowerCase(), planet);
  });
  return lookup;
}

function angleLabel(
  label: "ASC" | "DSC" | "MC" | "IC",
  longitude: number,
  ascendant: number,
) {
  const point = pointAtLongitude(longitude, ZODIAC_INNER_RADIUS - 20, ascendant);
  const tickInner = pointAtLongitude(longitude, ZODIAC_INNER_RADIUS - 9, ascendant);
  const tickOuter = pointAtLongitude(longitude, ZODIAC_INNER_RADIUS, ascendant);
  const horizontalOffset = point.x < CENTER - 20 ? 7 : point.x > CENTER + 20 ? -7 : 0;
  const verticalOffset = point.y < CENTER - 20 ? 8 : point.y > CENTER + 20 ? -4 : 4;

  return (
    <g key={label} aria-label={label}>
      <line
        x1={tickInner.x}
        y1={tickInner.y}
        x2={tickOuter.x}
        y2={tickOuter.y}
        stroke="#171717"
        strokeWidth="1.35"
        vectorEffect="non-scaling-stroke"
      />
      <text
        x={point.x + horizontalOffset}
        y={point.y + verticalOffset}
        fill="#171717"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fontSize="10"
        fontWeight="800"
        letterSpacing="0.07em"
        paintOrder="stroke"
        stroke="#FFFFFF"
        strokeWidth="4"
        textAnchor="middle"
        vectorEffect="non-scaling-stroke"
      >
        {label}
      </text>
    </g>
  );
}

/** Ink-friendly Porphyry natal wheel with exact cusp geometry and house labels. */
export default function NatalWheel({
  cusps = [],
  angles,
  planets,
  aspects = [],
  title = "Porphyry natal chart",
  description =
    "Black and white tropical natal wheel showing zodiac signs, numbered Porphyry houses, angles, planets, and major aspects.",
  className,
}: NatalWheelProps) {
  // A date-only wheel uses 0° Aries as its fixed orientation. This is a visual
  // reference only; it is not presented as an Ascendant.
  const ascendant = normalizeDegrees(angles?.ascendant ?? 0);
  const midheaven = normalizeDegrees(angles?.midheaven ?? 90);
  const descendant = normalizeDegrees(
    angles?.descendant ?? ascendant + 180,
  );
  const imumCoeli = normalizeDegrees(angles?.imumCoeli ?? midheaven + 180);
  const visibleCusps = cusps
    .filter(validCusp)
    .slice()
    .sort((a, b) => a.house - b.house);
  const visiblePlanets = planets.filter(validPlanet);
  const positionedPlanets = positionPlanetLabels(visiblePlanets);
  const planetsByKey = planetLookup(visiblePlanets);

  return (
    <svg
      aria-label={title}
      className={className}
      role="img"
      viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
      xmlns="http://www.w3.org/2000/svg"
      style={{
        background: "#FFFFFF",
        display: "block",
        height: "auto",
        maxWidth: "100%",
        width: "100%",
      }}
    >
      <title>{title}</title>
      <desc>{description}</desc>

      <circle
        cx={CENTER}
        cy={CENTER}
        r={OUTER_RADIUS}
        fill="#171717"
        stroke="#171717"
        strokeWidth="2.4"
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx={CENTER}
        cy={CENTER}
        r={ZODIAC_INNER_RADIUS}
        fill="#FFFFFF"
        stroke="#707070"
        strokeWidth="1.3"
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx={CENTER}
        cy={CENTER}
        r={PLANET_RADIUS}
        fill="none"
        stroke="#D2D2D2"
        strokeWidth="0.8"
        vectorEffect="non-scaling-stroke"
      />

      <g aria-label="Zodiac signs">
        {SIGN_NAMES.map((sign, index) => {
          const boundaryLongitude = index * 30;
          const inner = pointAtLongitude(
            boundaryLongitude,
            ZODIAC_INNER_RADIUS,
            ascendant,
          );
          const outer = pointAtLongitude(
            boundaryLongitude,
            OUTER_RADIUS,
            ascendant,
          );
          const labelLongitude = boundaryLongitude + 15;
          const labelPoint = pointAtLongitude(
            labelLongitude,
            SIGN_LABEL_RADIUS,
            ascendant,
          );
          const svgAngle = longitudeToSvgAngle(labelLongitude, ascendant);

          return (
            <g key={sign}>
              <line
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke="#ECECEC"
                strokeWidth="1.1"
                vectorEffect="non-scaling-stroke"
              />
              <text
                x={labelPoint.x}
                y={labelPoint.y}
                fill="#FFFFFF"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fontSize="14"
                fontWeight="650"
                letterSpacing="0.06em"
                textAnchor="middle"
                dominantBaseline="middle"
                transform={`rotate(${readableTangentRotation(svgAngle)} ${labelPoint.x} ${labelPoint.y})`}
              >
                {sign}
              </text>
            </g>
          );
        })}
      </g>

      {angles ? <g aria-label="Porphyry house cusps">
        {visibleCusps.map((cusp) => {
          const inner = pointAtLongitude(
            cusp.longitude,
            CUSP_INNER_RADIUS,
            ascendant,
          );
          const outer = pointAtLongitude(
            cusp.longitude,
            ZODIAC_INNER_RADIUS,
            ascendant,
          );

          return (
            <line
              key={`cusp-${cusp.house}`}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="#BEBEBE"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </g> : null}

      <g aria-label="Major aspects">
        {aspects.map((aspect, index) => {
          const from = planetsByKey.get(aspect.from.trim().toLowerCase());
          const to = planetsByKey.get(aspect.to.trim().toLowerCase());
          if (!from || !to) return null;

          const fromPoint = pointAtLongitude(
            from.longitude,
            ASPECT_RADIUS,
            ascendant,
          );
          const toPoint = pointAtLongitude(
            to.longitude,
            ASPECT_RADIUS,
            ascendant,
          );
          const style = ASPECT_STYLES[aspect.type];
          const orbLabel = Number.isFinite(aspect.orb)
            ? ` with a ${aspect.orb?.toFixed(1)} degree orb`
            : "";
          const aspectLabel = `${from.name} ${aspect.type} ${to.name}${orbLabel}`;

          return (
            <g
              key={aspect.id ?? `${aspect.from}-${aspect.to}-${aspect.type}-${index}`}
              aria-label={aspectLabel}
            >
              <title>{aspectLabel}</title>
              <line
                x1={fromPoint.x}
                y1={fromPoint.y}
                x2={toPoint.x}
                y2={toPoint.y}
                stroke={style.stroke}
                strokeWidth={style.strokeWidth}
                strokeDasharray={style.dash}
                strokeLinecap={style.linecap ?? "butt"}
                vectorEffect="non-scaling-stroke"
              />
              <circle
                cx={fromPoint.x}
                cy={fromPoint.y}
                r="1.8"
                fill={style.stroke}
              />
              <circle
                cx={toPoint.x}
                cy={toPoint.y}
                r="1.8"
                fill={style.stroke}
              />
            </g>
          );
        })}
      </g>

      {angles && visibleCusps.length === 12 && visibleCusps.every((cusp, index) => cusp.house === index + 1) ? (
        <g aria-label="Porphyry house numbers">
          {visibleCusps.map((cusp, index) => {
            const next = visibleCusps[(index + 1) % visibleCusps.length];
            const midpoint = midpointLongitude(cusp.longitude, next.longitude);
            const point = pointAtLongitude(midpoint, HOUSE_NUMBER_RADIUS, ascendant);

            return (
              <text
                key={`house-number-${cusp.house}`}
                x={point.x}
                y={point.y + 1}
                aria-label={`House ${cusp.house}`}
                fill="#242424"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fontSize="23"
                fontWeight="900"
                paintOrder="stroke"
                stroke="#FFFFFF"
                strokeWidth="6"
                strokeLinejoin="round"
                textAnchor="middle"
                dominantBaseline="middle"
                vectorEffect="non-scaling-stroke"
              >
                {cusp.house}
              </text>
            );
          })}
        </g>
      ) : null}

      {angles ? <g aria-label="Chart angle labels">
        {/*
          Keep the exact angles identifiable without drawing full ASC–DSC or
          MC–IC diameters through the aspect field. The Porphyry cusp lines
          still show the calculated house geometry at the wheel's perimeter.
        */}
        {angleLabel("ASC", ascendant, ascendant)}
        {angleLabel("DSC", descendant, ascendant)}
        {angleLabel("MC", midheaven, ascendant)}
        {angleLabel("IC", imumCoeli, ascendant)}
      </g> : null}

      <g aria-label="Planets">
        {positionedPlanets.map(({ planet, displayLongitude }) => {
          const exactAspectPoint = pointAtLongitude(
            planet.longitude,
            ASPECT_RADIUS,
            ascendant,
          );
          const exactTickInner = pointAtLongitude(
            planet.longitude,
            ZODIAC_INNER_RADIUS - 7,
            ascendant,
          );
          const exactTickOuter = pointAtLongitude(
            planet.longitude,
            ZODIAC_INNER_RADIUS,
            ascendant,
          );
          const marker = pointAtLongitude(
            displayLongitude,
            PLANET_RADIUS,
            ascendant,
          );
          const symbol =
            planet.symbol ??
            DEFAULT_PLANET_SYMBOLS[planet.name.trim().toLowerCase()] ??
            planet.name.slice(0, 1).toUpperCase();
          const placement = formatPlacement(planet.longitude);
          const motion = planet.retrograde ? ", retrograde" : "";
          const planetLabel = `${planet.name}, ${placement}${motion}`;

          return (
            <g
              key={planet.id}
              aria-label={planetLabel}
              role="img"
              tabIndex={0}
            >
              <title>{planetLabel}</title>
              <line
                x1={exactAspectPoint.x}
                y1={exactAspectPoint.y}
                x2={marker.x}
                y2={marker.y}
                stroke="#8C8C8C"
                strokeWidth="0.8"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1={exactTickInner.x}
                y1={exactTickInner.y}
                x2={exactTickOuter.x}
                y2={exactTickOuter.y}
                stroke="#171717"
                strokeWidth="1.15"
                vectorEffect="non-scaling-stroke"
              />
              <circle
                cx={marker.x}
                cy={marker.y}
                r={PLANET_MARKER_RADIUS}
                fill="#FFFFFF"
                stroke="#3E3E3E"
                strokeWidth="1.25"
                vectorEffect="non-scaling-stroke"
              />
              <text
                x={marker.x}
                y={marker.y + 1}
                fill="#111111"
                fontFamily="Noto Sans Symbols 2, Segoe UI Symbol, Arial Unicode MS, sans-serif"
                fontSize="20"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {symbol}
              </text>
              {planet.retrograde ? (
                <text
                  x={marker.x + 11}
                  y={marker.y + 13}
                  fill="#444444"
                  fontFamily="Georgia, serif"
                  fontSize="9"
                  fontWeight="700"
                  paintOrder="stroke"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                  textAnchor="middle"
                  vectorEffect="non-scaling-stroke"
                >
                  ℞
                </text>
              ) : null}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
