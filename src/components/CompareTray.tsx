import { ArrowLeftRight, ArrowRight, X } from 'lucide-react';
import type { ExploreCity } from '../lib/explore';

interface CompareTrayProps {
  cities: ExploreCity[];
  onRemove: (id: string) => void;
  onCompare: () => void;
}

export function CompareTray({ cities, onRemove, onCompare }: CompareTrayProps) {
  if (cities.length === 0) return null;
  const canCompare = cities.length >= 2;

  return (
    <div className="compare-tray" role="region" aria-label="Compare cities">
      <div className="compare-tray__inner">
        <div className="compare-tray__left">
          <span className="compare-tray__eyebrow">
            <ArrowLeftRight size={13} strokeWidth={2.2} aria-hidden="true" />
            Compare cities
          </span>
          <div className="compare-tray__chips">
            {cities.map((city) => (
              <span key={city.bundle.place.id} className="tray-chip">
                <span className={`tray-chip__dot tone-${city.report.band}`} aria-hidden="true" />
                {city.bundle.place.name}
                <button
                  type="button"
                  className="tray-chip__remove"
                  aria-label={`Remove ${city.bundle.place.name} from comparison`}
                  onClick={() => onRemove(city.bundle.place.id)}
                >
                  <X size={13} strokeWidth={2.4} aria-hidden="true" />
                </button>
              </span>
            ))}
            {cities.length < 4 && (
              <span className="compare-tray__hint">Add {4 - cities.length} more</span>
            )}
          </div>
        </div>

        <div className="compare-tray__right">
          {!canCompare && <span className="compare-tray__need">Pick one more to compare</span>}
          <button
            type="button"
            className="btn btn--lime compare-tray__go"
            disabled={!canCompare}
            onClick={onCompare}
          >
            {canCompare ? `Compare ${cities.length} cities` : 'Compare cities'}
            <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
