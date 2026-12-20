import { Droplets, MapPin, Umbrella, Wind } from 'lucide-react';
import type { Units, WeatherBundle } from '../types';
import type { SkyReport } from '../lib/derive';
import { formatTemp, formatTempNumber, formatTime, formatWind } from '../lib/format';
import { WeatherGlyph } from './WeatherGlyph';
import { WeatherScene } from './WeatherScene';

interface SkyHeroProps {
  bundle: WeatherBundle;
  report: SkyReport;
  units: Units;
}

export function SkyHero({ bundle, report, units }: SkyHeroProps) {
  const { current, daily, place } = bundle;
  const isDay = current.is_day === 1;
  const { kind, theme, label } = report.weather;
  const high = daily.temperature_2m_max[0];
  const low = daily.temperature_2m_min[0];

  return (
    <article className={`sky-hero sky--${theme}`} aria-label={`Current weather in ${place.name}`}>
      <div className="sky-hero__veil" aria-hidden="true" />
      <WeatherScene kind={kind} isDay={isDay} />

      <header className="sky-hero__top">
        <span className="glass-pill">
          <MapPin size={14} strokeWidth={2.2} aria-hidden="true" />
          {place.name}
        </span>
        <span className="glass-pill glass-pill--status">
          <WeatherGlyph kind={kind} isDay={isDay} size={15} strokeWidth={2} />
          {label}
        </span>
      </header>

      <div className="sky-hero__main">
        <p className="sky-hero__eyebrow">Right now · {formatTime(current.time)} local</p>
        <div className="sky-hero__reading">
          <span
            className="sky-hero__temp"
            aria-label={`${formatTempNumber(current.temperature_2m, units)} degrees`}
          >
            {formatTempNumber(current.temperature_2m, units)}
            <span className="sky-hero__degree">°</span>
          </span>
          <div className="sky-hero__side">
            <p className="sky-hero__feels">Feels like {formatTemp(current.apparent_temperature, units)}</p>
            <p className="sky-hero__range">
              High {formatTemp(high, units)} · Low {formatTemp(low, units)}
            </p>
          </div>
        </div>
      </div>

      <footer className="sky-hero__footer">
        <span className="glass-fact">
          <Droplets size={15} strokeWidth={2} aria-hidden="true" />
          {Math.round(current.relative_humidity_2m)}% humidity
        </span>
        <span className="glass-fact">
          <Wind size={15} strokeWidth={2} aria-hidden="true" />
          {formatWind(current.wind_speed_10m, units)}
        </span>
        <span className="glass-fact">
          <Umbrella size={15} strokeWidth={2} aria-hidden="true" />
          {report.rainChanceNext6h}% rain chance
        </span>
      </footer>
    </article>
  );
}
