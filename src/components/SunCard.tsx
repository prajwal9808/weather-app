import { Sunrise, Sunset, Sun, SunMedium } from 'lucide-react';
import type { WeatherBundle } from '../types';
import { buildSunInfo } from '../lib/derive';
import { uvInfo } from '../lib/weather';

const CX = 122;
const CY = 104;
const R = 84;
const ARC_PATH = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`;

export function SunCard({ bundle }: { bundle: WeatherBundle }) {
  const sun = buildSunInfo(bundle);
  const uv = uvInfo(sun.uvMax);
  const progress = sun.progress;
  const angle = progress != null ? Math.PI - Math.PI * progress : null;
  const point =
    angle != null ? { x: CX + R * Math.cos(angle), y: CY - R * Math.sin(angle) } : null;

  const statusText =
    sun.state === 'before' ? 'Before sunrise' : sun.state === 'after' ? 'After sunset' : 'Daylight now';

  return (
    <section className="card sun-card" aria-labelledby="sun-title">
      <header className="section-head section-head--tight">
        <div>
          <span className="eyebrow">Sun &amp; daylight</span>
          <h2 id="sun-title" className="serif section-title">
            Chasing the <em>light.</em>
          </h2>
        </div>
        <span className="soft-pill">{statusText}</span>
      </header>

      <div className="sun-card__viz">
        <svg
          viewBox="0 0 244 122"
          className="sun-card__svg"
          role="img"
          aria-label={`Sun path: sunrise at ${sun.sunriseLabel}, sunset at ${sun.sunsetLabel}`}
        >
          <defs>
            <linearGradient id="sunArcGradient" gradientUnits="userSpaceOnUse" x1="38" y1="0" x2="206" y2="0">
              <stop offset="0%" stopColor="#FFC65C" />
              <stop offset="55%" stopColor="#FFB23F" />
              <stop offset="100%" stopColor="#FF8758" />
            </linearGradient>
          </defs>

          <line x1="22" y1={CY} x2="222" y2={CY} className="sun-card__horizon" />
          <path d={ARC_PATH} pathLength={100} className="sun-card__track" />

          {progress != null && point && (
            <>
              <path
                d={ARC_PATH}
                pathLength={100}
                strokeDasharray={`${Math.max(progress * 100, 0.5)} 100`}
                className="sun-card__progress"
              />
              <circle cx={point.x} cy={point.y} r="16" className="sun-card__glow" />
              <circle cx={point.x} cy={point.y} r="7.5" className="sun-card__dot" />
            </>
          )}

          <circle cx={CX - R} cy={CY} r="3" className="sun-card__anchor" />
          <circle cx={CX + R} cy={CY} r="3" className="sun-card__anchor" />
          <circle cx={CX} cy={CY - R} r="2.5" className="sun-card__halo" />
        </svg>
      </div>

      <dl className="sun-card__times">
        <div>
          <dt>
            <Sunrise size={15} aria-hidden="true" /> Sunrise
          </dt>
          <dd>{sun.sunriseLabel}</dd>
        </div>
        <div>
          <dt>
            <Sun size={15} aria-hidden="true" /> Daylight
          </dt>
          <dd>{sun.daylightLabel}</dd>
        </div>
        <div>
          <dt>
            <Sunset size={15} aria-hidden="true" /> Sunset
          </dt>
          <dd>{sun.sunsetLabel}</dd>
        </div>
      </dl>

      <p className="sun-card__note">
        <SunMedium size={15} aria-hidden="true" />
        <span>
          Peak UV today is {sun.uvMax >= 10 ? Math.round(sun.uvMax) : sun.uvMax.toFixed(1)} (
          {uv.label.toLowerCase()}). {uv.advice}
        </span>
      </p>
    </section>
  );
}
