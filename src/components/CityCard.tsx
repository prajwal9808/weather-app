import type { Place } from '../types';
import type { WeatherKind } from '../lib/weather';
import { WeatherGlyph } from './WeatherGlyph';

interface CityCardProps {
  place: Place;
  temp: string;
  kind: WeatherKind;
  isDay: boolean;
  score: number;
  band: string;
  onClick: () => void;
}

const BAND_COLOR: Record<string, string> = {
  excellent: 'var(--green)',
  good: 'var(--green)',
  fair: 'var(--amber)',
  poor: 'var(--orange)',
  unfavourable: 'var(--red)',
};

export default function CityCard({ place, temp, kind, isDay, score, band, onClick }: CityCardProps) {
  return (
    <div
      className="city-card"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onClick();
      }}
    >
      <div className="name">{place.name}</div>
      <span className="region">{place.country}</span>
      <div className="city-temp">
        <WeatherGlyph kind={kind} isDay={isDay} size={20} strokeWidth={1.6} />
        {temp}
      </div>
      <div className="city-score" style={{ color: BAND_COLOR[band] } as React.CSSProperties}>
        <span className="dot" style={{ backgroundColor: BAND_COLOR[band] } as React.CSSProperties}></span>
        {score} &mdash; {band}
      </div>
    </div>
  );
}
