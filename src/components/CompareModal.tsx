import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowLeftRight, Info, X } from 'lucide-react';
import type { Units } from '../types';
import { placeRegion } from '../lib/cities';
import type { ExploreCity } from '../lib/explore';
import { formatTemp, formatTime, formatWind } from '../lib/format';
import { aqiInfo, uvInfo } from '../lib/weather';
import { WeatherGlyph } from './WeatherGlyph';

interface CompareModalProps {
  cities: ExploreCity[];
  units: Units;
  onClose: () => void;
}

interface CompareRow {
  key: string;
  label: string;
  hint?: string;
  best?: 'max' | 'min';
  value?: (city: ExploreCity) => number | null;
  render: (city: ExploreCity) => ReactNode;
}

function formatUv(value: number): string {
  return value >= 10 ? String(Math.round(value)) : value.toFixed(1);
}

export function CompareModal({ cities, units, onClose }: CompareModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    modalRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const rows: CompareRow[] = [
    {
      key: 'score',
      label: 'SkyScore',
      best: 'max',
      value: (city) => city.report.score,
      render: (city) => (
        <div className="compare-score">
          <strong>{city.report.score}</strong>
          <span className={`band-badge band-badge--sm tone-${city.report.band}`}>
            {city.report.bandLabel}
          </span>
        </div>
      ),
    },
    {
      key: 'conditions',
      label: 'Conditions',
      render: (city) => {
        const isDay = city.bundle.current.is_day === 1;
        return (
          <div className="compare-conditions">
            <WeatherGlyph
              kind={city.report.weather.kind}
              isDay={isDay}
              size={20}
              strokeWidth={1.9}
            />
            <span>{city.report.weather.label}</span>
          </div>
        );
      },
    },
    {
      key: 'temp',
      label: 'Temperature',
      render: (city) => (
        <span className="compare-big">{formatTemp(city.bundle.current.temperature_2m, units)}</span>
      ),
    },
    {
      key: 'feels',
      label: 'Feels like',
      render: (city) => formatTemp(city.bundle.current.apparent_temperature, units),
    },
    {
      key: 'highlow',
      label: 'High / low',
      render: (city) => `${formatTemp(city.high, units)} / ${formatTemp(city.low, units)}`,
    },
    {
      key: 'rain',
      label: 'Rain chance',
      hint: 'next 6 hours',
      best: 'min',
      value: (city) => city.report.rainChanceNext6h,
      render: (city) => `${city.report.rainChanceNext6h}%`,
    },
    {
      key: 'humidity',
      label: 'Humidity',
      render: (city) => `${Math.round(city.bundle.current.relative_humidity_2m)}%`,
    },
    {
      key: 'wind',
      label: 'Wind',
      best: 'min',
      value: (city) => city.bundle.current.wind_speed_10m,
      render: (city) => formatWind(city.bundle.current.wind_speed_10m, units),
    },
    {
      key: 'uv',
      label: 'UV index',
      best: 'min',
      value: (city) => city.report.uvNow,
      render: (city) => (
        <span>
          <strong className="compare-inline-strong">{formatUv(city.report.uvNow)}</strong>{' '}
          <span className="compare-muted">{uvInfo(city.report.uvNow).label}</span>
        </span>
      ),
    },
    {
      key: 'air',
      label: 'Air quality',
      hint: 'US AQI',
      best: 'min',
      value: (city) => city.bundle.air.usAqi,
      render: (city) => {
        const value = city.bundle.air.usAqi;
        if (value == null) return <span className="compare-muted">Unavailable</span>;
        return (
          <span>
            <strong className="compare-inline-strong">{Math.round(value)}</strong>{' '}
            <span className="compare-muted">{aqiInfo(value).short}</span>
          </span>
        );
      },
    },
    {
      key: 'bestfor',
      label: 'Best for',
      render: (city) =>
        city.report.bestFor.length > 0 ? (
          <div className="compare-tags">
            {city.report.bestFor.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        ) : (
          <span className="compare-muted">A quiet day indoors</span>
        ),
    },
    {
      key: 'read',
      label: 'The read',
      render: (city) => (
        <div className="compare-read">
          <strong>{city.report.verdict}</strong>
          <span>{city.report.summary}</span>
        </div>
      ),
    },
  ];

  const gridStyle = {
    gridTemplateColumns: `132px repeat(${cities.length}, minmax(150px, 1fr))`,
    minWidth: `${132 + cities.length * 152}px`,
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="compare-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-title"
        tabIndex={-1}
        ref={modalRef}
      >
        <header className="compare-modal__head">
          <div>
            <span className="eyebrow">
              <ArrowLeftRight size={13} strokeWidth={2.2} aria-hidden="true" />
              Compare cities
            </span>
            <h2 id="compare-title" className="serif compare-modal__title">
              {cities.length} skies, <em>side by side.</em>
            </h2>
            <p>Local conditions at each destination, compared live.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close comparison">
            <X size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </header>

        <div
          className="compare-scroll"
          role="region"
          aria-label="City comparison table"
          tabIndex={0}
        >
          <div className="compare-grid" style={gridStyle}>
            <div className="compare-row compare-row--head">
              <div className="compare-label compare-label--head">
                <span className="eyebrow">At a glance</span>
              </div>
              {cities.map((city) => {
                const { place, current } = city.bundle;
                const isDay = current.is_day === 1;
                return (
                  <div key={place.id} className={`compare-city tone-${city.report.band}`}>
                    <div className="compare-city__top">
                      <span className="compare-city__flagline">
                        <span className="compare-city__dot" aria-hidden="true" />
                        {formatTime(current.time)} local
                      </span>
                    </div>
                    <h3>{place.name}</h3>
                    <p>{placeRegion(place)}</p>
                    <div className="compare-city__now">
                      <WeatherGlyph
                        kind={city.report.weather.kind}
                        isDay={isDay}
                        size={22}
                        strokeWidth={1.9}
                      />
                      <span>{city.report.weather.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {rows.map((row) => {
              let bestValue: number | null = null;
              if (row.best && row.value) {
                const values = cities
                  .map((city) => row.value?.(city) ?? null)
                  .filter((value): value is number => value != null && Number.isFinite(value));
                if (values.length > 0) {
                  const best = row.best === 'max' ? Math.max(...values) : Math.min(...values);
                  if (values.some((value) => value !== best)) bestValue = best;
                }
              }

              return (
                <div className="compare-row" key={row.key}>
                  <div className="compare-label">
                    <strong>{row.label}</strong>
                    {row.hint && <small>{row.hint}</small>}
                  </div>
                  {cities.map((city) => {
                    const rawValue = row.value?.(city) ?? null;
                    const isBest = bestValue != null && rawValue === bestValue;
                    return (
                      <div
                        key={city.bundle.place.id}
                        className={`compare-cell${isBest ? ' is-best' : ''}${row.key === 'read' ? ' compare-cell--read' : ''}`}
                      >
                        {isBest && <span className="compare-best-tag">Best</span>}
                        {row.render(city)}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        <footer className="compare-modal__foot">
          <p>
            <Info size={14} strokeWidth={2} aria-hidden="true" />
            Green highlights mark the most favourable value in a row. SkyScore is a lifestyle guide,
            not an official weather warning.
          </p>
          <button type="button" className="btn btn--ink" onClick={onClose}>
            Done
          </button>
        </footer>
      </div>
    </div>
  );
}
