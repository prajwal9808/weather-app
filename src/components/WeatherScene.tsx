import type { WeatherKind } from '../lib/weather';

interface CloudSpec {
  x: number;
  y: number;
  scale: number;
  opacity: number;
  layer: 'back' | 'front';
  duration: number;
  delay?: number;
}

const STARS: readonly [number, number, number][] = [
  [36, 42, 1.6],
  [84, 24, 1.2],
  [140, 54, 1.4],
  [188, 26, 1.1],
  [236, 48, 1.5],
  [404, 34, 1.4],
  [430, 86, 1.1],
  [58, 102, 1.1],
  [108, 124, 1.3],
  [170, 96, 1],
  [420, 150, 1.2],
  [398, 58, 1.8],
  [26, 170, 1],
  [248, 18, 1.1],
];

interface Drop {
  x: number;
  delay: number;
  duration: number;
}

const RAIN_DROPS: Drop[] = Array.from({ length: 18 }, (_, i) => ({
  x: 134 + ((i * 53) % 286),
  delay: -((i * 0.37) % 1.8),
  duration: 0.78 + ((i * 13) % 10) / 24,
}));

const SNOW_FLAKES: Drop[] = Array.from({ length: 15 }, (_, i) => ({
  x: 142 + ((i * 47) % 276),
  delay: -((i * 0.83) % 6),
  duration: 5 + ((i * 7) % 4),
}));

function cloudSpecs(kind: WeatherKind, isDay: boolean): CloudSpec[] {
  switch (kind) {
    case 'clear':
      return isDay
        ? [{ x: 18, y: 48, scale: 0.56, opacity: 0.22, layer: 'back', duration: 14 }]
        : [{ x: 40, y: 186, scale: 0.62, opacity: 0.16, layer: 'back', duration: 16 }];
    case 'partly-cloudy':
      return [
        { x: 38, y: 32, scale: 0.56, opacity: isDay ? 0.36 : 0.22, layer: 'back', duration: 13 },
        { x: 142, y: 118, scale: 1.08, opacity: isDay ? 0.96 : 0.86, layer: 'front', duration: 10 },
        { x: 326, y: 160, scale: 0.5, opacity: 0.62, layer: 'front', duration: 8.5, delay: -2 },
      ];
    case 'cloudy':
      return [
        { x: 10, y: 24, scale: 0.86, opacity: 0.34, layer: 'back', duration: 14 },
        { x: 112, y: 92, scale: 1.28, opacity: 0.95, layer: 'front', duration: 11 },
        { x: 304, y: 134, scale: 0.7, opacity: 0.8, layer: 'front', duration: 9, delay: -3 },
      ];
    case 'fog':
      return [
        { x: 8, y: 26, scale: 0.88, opacity: 0.28, layer: 'back', duration: 14 },
        { x: 112, y: 88, scale: 1.22, opacity: 0.8, layer: 'front', duration: 11 },
        { x: 302, y: 132, scale: 0.7, opacity: 0.68, layer: 'front', duration: 9, delay: -2 },
      ];
    case 'drizzle':
      return [
        { x: 34, y: 40, scale: 0.64, opacity: 0.32, layer: 'back', duration: 13 },
        { x: 120, y: 98, scale: 1.15, opacity: 0.95, layer: 'front', duration: 10 },
        { x: 314, y: 134, scale: 0.62, opacity: 0.74, layer: 'front', duration: 8.5, delay: -2 },
      ];
    case 'rain':
      return [
        { x: 20, y: 28, scale: 0.76, opacity: 0.34, layer: 'back', duration: 13 },
        { x: 114, y: 92, scale: 1.2, opacity: 0.96, layer: 'front', duration: 10 },
        { x: 322, y: 138, scale: 0.6, opacity: 0.72, layer: 'front', duration: 8.5, delay: -3 },
      ];
    case 'thunder':
      return [
        { x: 10, y: 18, scale: 0.86, opacity: 0.28, layer: 'back', duration: 14 },
        { x: 108, y: 84, scale: 1.24, opacity: 0.96, layer: 'front', duration: 11 },
        { x: 318, y: 128, scale: 0.62, opacity: 0.66, layer: 'front', duration: 9, delay: -2 },
      ];
    case 'snow':
      return [
        { x: 34, y: 36, scale: 0.64, opacity: 0.34, layer: 'back', duration: 14 },
        { x: 118, y: 94, scale: 1.16, opacity: 0.95, layer: 'front', duration: 11 },
        { x: 312, y: 132, scale: 0.62, opacity: 0.74, layer: 'front', duration: 9, delay: -2 },
      ];
    default:
      return [];
  }
}

function CloudShape() {
  return (
    <>
      <rect x="8" y="56" width="190" height="46" rx="23" />
      <circle cx="62" cy="54" r="33" />
      <circle cx="108" cy="38" r="44" />
      <circle cx="150" cy="56" r="31" />
    </>
  );
}

export function WeatherScene({ kind, isDay }: { kind: WeatherKind; isDay: boolean }) {
  const orbVisible = kind === 'clear' || kind === 'partly-cloudy' || kind === 'cloudy' || kind === 'fog';
  const showSun = orbVisible && isDay;
  const showMoon = orbVisible && !isDay;
  const dimOrb = kind === 'cloudy' || kind === 'fog';
  const showStars = !isDay && (kind === 'clear' || kind === 'partly-cloudy' || kind === 'cloudy');
  const starCount = kind === 'clear' ? STARS.length : kind === 'partly-cloudy' ? 9 : 4;
  const clouds = cloudSpecs(kind, isDay);
  const isDrizzle = kind === 'drizzle';
  const dropCount = kind === 'rain' ? 17 : kind === 'thunder' ? 10 : isDrizzle ? 10 : 0;
  const cloudFill = isDay ? '#FFFFFF' : '#E7EEF9';

  return (
    <svg className="weather-scene" viewBox="0 0 460 320" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="sceneSunGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF4C9" stopOpacity="0.85" />
          <stop offset="48%" stopColor="#FFE08A" stopOpacity="0.36" />
          <stop offset="100%" stopColor="#FFE08A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sceneSunDisc" cx="38%" cy="34%" r="72%">
          <stop offset="0%" stopColor="#FFF8DC" />
          <stop offset="55%" stopColor="#FFE07D" />
          <stop offset="100%" stopColor="#FFB84D" />
        </radialGradient>
        <radialGradient id="sceneMoonGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.42" />
          <stop offset="55%" stopColor="#CFE0FF" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#CFE0FF" stopOpacity="0" />
        </radialGradient>
        <mask id="sceneMoonMask" maskUnits="userSpaceOnUse" x="0" y="0" width="460" height="320">
          <rect x="0" y="0" width="460" height="320" fill="white" />
          <circle cx="336" cy="88" r="39" fill="black" />
        </mask>
      </defs>

      {showStars && (
        <g className="scene__stars">
          {STARS.slice(0, starCount).map(([cx, cy, r], index) => (
            <circle
              key={`${cx}-${cy}`}
              cx={cx}
              cy={cy}
              r={r}
              fill="#FFF9E8"
              className="scene__star"
              style={{ animationDelay: `${(index * 0.7) % 4}s`, animationDuration: `${3 + (index % 4) * 0.8}s` }}
            />
          ))}
        </g>
      )}

      {showSun && (
        <g className={dimOrb ? 'scene__orb scene__orb--dim' : 'scene__orb'}>
          <circle cx="322" cy="102" r="128" fill="url(#sceneSunGlow)" className="scene__glow" />
          <circle cx="322" cy="102" r="54" fill="url(#sceneSunDisc)" />
          <circle cx="322" cy="102" r="78" stroke="rgba(255,255,255,0.38)" strokeWidth="1.4" strokeDasharray="1 10" strokeLinecap="round" className="scene__orbit" />
        </g>
      )}

      {showMoon && (
        <g className={dimOrb ? 'scene__orb scene__orb--dim' : 'scene__orb'}>
          <circle cx="316" cy="106" r="122" fill="url(#sceneMoonGlow)" className="scene__glow" />
          <circle cx="312" cy="108" r="46" fill="#F8F2DF" mask="url(#sceneMoonMask)" />
        </g>
      )}

      {clouds.map((cloud, index) => (
        <g
          key={index}
          transform={`translate(${cloud.x} ${cloud.y}) scale(${cloud.scale})`}
          opacity={cloud.opacity}
          fill={cloudFill}
        >
          <g
            className={`scene__cloud scene__cloud--${cloud.layer}`}
            style={{ animationDuration: `${cloud.duration}s`, animationDelay: `${cloud.delay ?? 0}s` }}
          >
            <CloudShape />
          </g>
        </g>
      ))}

      {kind === 'fog' && (
        <g className="scene__fog">
          <rect x="34" y="206" width="310" height="22" rx="11" className="scene__fog-band scene__fog-band--1" />
          <rect x="120" y="240" width="320" height="26" rx="13" className="scene__fog-band scene__fog-band--2" />
          <rect x="52" y="276" width="280" height="20" rx="10" className="scene__fog-band scene__fog-band--3" />
        </g>
      )}

      {dropCount > 0 && (
        <g className={isDrizzle ? 'scene__rain scene__rain--light' : 'scene__rain'}>
          {RAIN_DROPS.slice(0, dropCount).map((drop, index) => (
            <line
              key={index}
              x1={drop.x}
              y1={isDrizzle ? 204 : 190}
              x2={drop.x - (isDrizzle ? 8 : 22)}
              y2={332}
              className={isDrizzle ? 'scene__drop scene__drop--light' : 'scene__drop'}
              style={{ animationDelay: `${drop.delay}s`, animationDuration: `${drop.duration}s` }}
            />
          ))}
        </g>
      )}

      {kind === 'thunder' && (
        <g className="scene__bolt-wrap">
          <polygon
            points="292,186 258,248 284,248 268,306 324,232 296,232 316,186"
            fill="#FFE36E"
            className="scene__bolt"
          />
        </g>
      )}

      {kind === 'snow' && (
        <g className="scene__snow">
          {SNOW_FLAKES.map((flake, index) => (
            <circle
              key={index}
              cx={flake.x}
              cy={186 + (index % 3) * 12}
              r={2.6 + (index % 3) * 1.1}
              fill="#FFFFFF"
              opacity="0.9"
              className="scene__flake"
              style={{ animationDelay: `${flake.delay}s`, animationDuration: `${flake.duration}s` }}
            />
          ))}
        </g>
      )}
    </svg>
  );
}
