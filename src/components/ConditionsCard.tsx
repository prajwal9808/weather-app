import {
  Droplets,
  Leaf,
  SunMedium,
  Thermometer,
  Umbrella,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import type { Units, WeatherBundle } from '../types';
import type { SkyReport } from '../lib/derive';
import { clamp, degreesToCompass, formatTemp, formatWind } from '../lib/format';
import { bandFor } from '../lib/score';
import {
  aqiInfo,
  feelsLikeInfo,
  humidityInfo,
  rainChanceInfo,
  uvInfo,
  windInfo,
} from '../lib/weather';

interface ConditionsCardProps {
  bundle: WeatherBundle;
  report: SkyReport;
  units: Units;
}

interface ConditionTile {
  key: string;
  title: string;
  value: string;
  note: string;
  icon: LucideIcon;
  fill: number;
  toneScore: number;
}

export function ConditionsCard({ bundle, report, units }: ConditionsCardProps) {
  const { current, air } = bundle;
  const humidity = humidityInfo(current.relative_humidity_2m);
  const uv = uvInfo(report.uvNow);
  const aqi = aqiInfo(air.usAqi);
  const windDir = degreesToCompass(current.wind_direction_10m);
  const aqiValue = air.usAqi;

  const tiles: ConditionTile[] = [
    {
      key: 'feels',
      title: 'Feels like',
      value: formatTemp(current.apparent_temperature, units),
      note: feelsLikeInfo(current.apparent_temperature, current.temperature_2m),
      icon: Thermometer,
      fill: report.factorScores.comfort,
      toneScore: report.factorScores.comfort,
    },
    {
      key: 'humidity',
      title: 'Humidity',
      value: `${Math.round(current.relative_humidity_2m)}%`,
      note: humidity.label,
      icon: Droplets,
      fill: humidity.meter,
      toneScore: humidity.meter,
    },
    {
      key: 'wind',
      title: 'Wind',
      value: formatWind(current.wind_speed_10m, units),
      note: `${windInfo(current.wind_speed_10m)} from ${windDir}`,
      icon: Wind,
      fill: report.factorScores.wind,
      toneScore: report.factorScores.wind,
    },
    {
      key: 'uv',
      title: 'UV index',
      value: report.uvNow >= 10 ? String(Math.round(report.uvNow)) : report.uvNow.toFixed(1),
      note: `${uv.label} · ${uv.advice}`,
      icon: SunMedium,
      fill: report.factorScores.uv,
      toneScore: report.factorScores.uv,
    },
    {
      key: 'rain',
      title: 'Rain chance',
      value: `${report.rainChanceNext6h}%`,
      note: rainChanceInfo(report.rainChanceNext6h),
      icon: Umbrella,
      fill: report.rainChanceNext6h,
      toneScore: report.factorScores.rain,
    },
    {
      key: 'air',
      title: 'Air quality',
      value: aqiValue != null ? String(Math.round(aqiValue)) : '—',
      note: aqiValue != null ? `${aqi.short} · US AQI` : 'Air quality data unavailable',
      icon: Leaf,
      fill: aqiValue != null ? clamp((aqiValue / 300) * 100, 3, 100) : 0,
      toneScore: report.factorScores.air,
    },
  ];

  return (
    <section className="card conditions" aria-labelledby="conditions-title">
      <header className="section-head section-head--tight">
        <div>
          <span className="eyebrow">Right now</span>
          <h2 id="conditions-title" className="serif section-title">
            The full <em>picture.</em>
          </h2>
        </div>
      </header>

      <div className="conditions__grid">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <article key={tile.key} className={`condition-tile condition-tile--${tile.key}`}>
              <div className="condition-tile__head">
                <span className="condition-tile__icon">
                  <Icon size={17} strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="condition-tile__title">{tile.title}</span>
              </div>
              <div className="condition-tile__value">{tile.value}</div>
              <p className="condition-tile__note">{tile.note}</p>
              <div
                className="condition-tile__meter"
                role="meter"
                aria-label={`${tile.title} indicator`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(tile.fill)}
              >
                <span
                  className={`tone-${bandFor(tile.toneScore)}`}
                  style={{ width: `${Math.max(5, Math.round(tile.fill))}%` }}
                />
              </div>
            </article>
          );
        })}
      </div>

      <p className="conditions__foot">
        Gusts up to {formatWind(current.wind_gusts_10m, units)} · Cloud cover{' '}
        {Math.round(current.cloud_cover)}%
        {typeof current.surface_pressure === 'number'
          ? ` · Pressure ${Math.round(current.surface_pressure)} hPa`
          : ''}
      </p>
    </section>
  );
}
