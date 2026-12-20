import type { Place, WeatherBundle } from '../types';
import { formatTemp } from '../lib/format';
import { buildSkyReport } from '../lib/derive';
import CityCard from './CityCard';

interface ExploreViewProps {
  bundles: WeatherBundle[];
  onSelect: (place: Place) => void;
}

export default function ExploreView({ bundles, onSelect }: ExploreViewProps) {
  const items = bundles.map((bundle) => ({
    place: bundle.place,
    current: bundle.current,
    report: buildSkyReport(bundle),
  }));

  return (
    <section className="explore">
      <div className="section-header">
        <h2>Explore across locations</h2>
        <p>Compare conditions in popular cities before you plan your day.</p>
      </div>
      <div className="city-grid">
        {items.map((item) => (
          <CityCard
            key={item.place.id}
            place={item.place}
            temp={formatTemp(item.current.temperature_2m, 'metric')}
            kind={item.report.weather.kind}
            isDay={item.current.is_day === 1}
            score={item.report.score}
            band={item.report.band}
            onClick={() => onSelect(item.place)}
          />
        ))}
      </div>
    </section>
  );
}
