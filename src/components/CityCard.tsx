import { ArrowDown, ArrowUp, ArrowUpRight, Check, Clock, Plus, Trophy, Umbrella } from 'lucide-react';
import type { Place, Units } from '../types';
import { placeRegion } from '../lib/cities';
import type { ExploreCity } from '../lib/explore';
import { formatTemp, formatTempNumber, formatTime } from '../lib/format';
import { WeatherGlyph } from './WeatherGlyph';

interface CityCardProps {
  city: ExploreCity;
  units: Units;
  isTopPick: boolean;
  isCompared: boolean;
  onToggleCompare: (id: string) => void;
  onOpen: (place: Place) => void;
}

export function CityCard({ city, units, isTopPick, isCompared, onToggleCompare, onOpen }: CityCardProps) {
  const { bundle, report } = city;
  const { place, current } = bundle;
  const isDay = current.is_day === 1;
  const { kind, theme, label } = report.weather;

  return (
    <article className={`city-card${isCompared ? ' is-compared' : ''}`}>
      <div className={`city-card__visual sky--${theme}`}>
        <div className="city-card__veil" aria-hidden="true" />
        <div className="city-card__top">
          <span className="score-chip">
            <span className={`score-chip__dot tone-${report.band}`} aria-hidden="true" />
            <strong>{report.score}</strong>
            <span>{report.bandLabel}</span>
          </span>
          {isTopPick && (
            <span className="top-pick">
              <Trophy size={12} strokeWidth={2.2} aria-hidden="true" />
              Top pick
            </span>
          )}
        </div>

        <div className="city-card__glyph" aria-hidden="true">
          <WeatherGlyph kind={kind} isDay={isDay} size={88} strokeWidth={1.4} />
        </div>

        <div className="city-card__visual-bottom">
          <span className="city-card__temp">
            {formatTempNumber(current.temperature_2m, units)}
            <span>°</span>
          </span>
          <span className="city-card__cond">{label}</span>
        </div>
      </div>

      <div className="city-card__body">
        <div className="city-card__heading">
          <div>
            <h3>{place.name}</h3>
            <p>{placeRegion(place)}</p>
          </div>
          <span className="city-card__time">
            <Clock size={12} aria-hidden="true" />
            {formatTime(current.time)}
          </span>
        </div>

        <p className="city-card__summary">{report.summary}</p>

        <div className="city-card__stats">
          <span>
            <ArrowUp size={12} strokeWidth={2.4} aria-hidden="true" /> H {formatTemp(city.high, units)}
          </span>
          <span>
            <ArrowDown size={12} strokeWidth={2.4} aria-hidden="true" /> L {formatTemp(city.low, units)}
          </span>
          <span>
            <Umbrella size={12} strokeWidth={2.2} aria-hidden="true" /> {report.rainChanceNext6h}%
          </span>
        </div>

        <div className="city-card__actions">
          <button
            type="button"
            className={`compare-toggle${isCompared ? ' is-selected' : ''}`}
            aria-pressed={isCompared}
            onClick={() => onToggleCompare(place.id)}
          >
            {isCompared ? (
              <Check size={15} strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
            )}
            {isCompared ? 'Added' : 'Compare'}
          </button>
          <button type="button" className="details-link" onClick={() => onOpen(place)}>
            View details
            <ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
