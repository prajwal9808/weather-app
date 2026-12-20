import { Droplet } from 'lucide-react';
import type { Units, WeatherBundle } from '../types';
import type { SkyReport } from '../lib/derive';
import { buildHourlyPoints } from '../lib/derive';
import { formatTemp } from '../lib/format';
import { getWeatherInfo } from '../lib/weather';
import { WeatherGlyph } from './WeatherGlyph';

interface HourlyStripProps {
  bundle: WeatherBundle;
  report: SkyReport;
  units: Units;
}

export function HourlyStrip({ bundle, report, units }: HourlyStripProps) {
  const points = buildHourlyPoints(bundle, report.currentHourIndex, 24);

  return (
    <section className="card hourly" aria-labelledby="hourly-title">
      <header className="section-head">
        <div>
          <span className="eyebrow">Next 24 hours</span>
          <h2 id="hourly-title" className="serif section-title">
            How the day <em>unfolds.</em>
          </h2>
        </div>
        <div className="legend" aria-hidden="true">
          <span>
            <i className="legend__dot legend__dot--temp" /> Temperature
          </span>
          <span>
            <i className="legend__dot legend__dot--rain" /> Rain chance
          </span>
        </div>
      </header>

      <div
        className="hourly__scroller"
        role="region"
        aria-label="Hourly forecast for the next 24 hours"
        tabIndex={0}
      >
        <ol className="hourly__track">
          {points.map((point) => {
            const info = getWeatherInfo(point.weatherCode, point.isDay);
            return (
              <li key={point.time} className={`hour${point.isNow ? ' hour--now' : ''}`}>
                <span className="hour__time">{point.label}</span>
                <WeatherGlyph
                  kind={info.kind}
                  isDay={point.isDay}
                  size={24}
                  strokeWidth={1.9}
                  className="hour__glyph"
                />
                <span className="hour__temp">{formatTemp(point.temperature, units)}</span>
                <span className={`hour__rain${point.rainChance === 0 ? ' is-zero' : ''}`}>
                  <Droplet size={11} strokeWidth={2.2} aria-hidden="true" />
                  {point.rainChance}%
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
