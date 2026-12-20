import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  CircleAlert,
  RefreshCw,
  Snowflake,
  Thermometer,
  Trophy,
} from 'lucide-react';
import type { Place, Units } from '../types';
import type { ExploreCity } from '../lib/explore';
import { formatTemp } from '../lib/format';
import { CityCard } from './CityCard';
import { CompareTray } from './CompareTray';
import { SearchCommand } from './SearchCommand';

type FilterId = 'all' | 'india' | 'world';
type SortId = 'score' | 'warmest' | 'coolest' | 'az';

interface ExploreViewProps {
  cities: ExploreCity[];
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  units: Units;
  compareIds: string[];
  onRetry: () => void;
  onSelectPlace: (place: Place) => void;
  onToggleCompare: (id: string) => void;
  onRemoveCompare: (id: string) => void;
  onOpenCompare: () => void;
}

const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'all', label: 'All places' },
  { id: 'india', label: 'India' },
  { id: 'world', label: 'International' },
];

const SORTS: { id: SortId; label: string }[] = [
  { id: 'score', label: 'SkyScore: high to low' },
  { id: 'warmest', label: 'Warmest first' },
  { id: 'coolest', label: 'Coolest first' },
  { id: 'az', label: 'A to Z' },
];

function sortCities(list: ExploreCity[], sort: SortId): ExploreCity[] {
  return [...list].sort((a, b) => {
    switch (sort) {
      case 'warmest':
        return b.bundle.current.temperature_2m - a.bundle.current.temperature_2m;
      case 'coolest':
        return a.bundle.current.temperature_2m - b.bundle.current.temperature_2m;
      case 'az':
        return a.bundle.place.name.localeCompare(b.bundle.place.name);
      default:
        return (
          b.report.score - a.report.score ||
          a.bundle.place.name.localeCompare(b.bundle.place.name)
        );
    }
  });
}

function ExploreSkeleton() {
  return (
    <div className="explore-skeleton" aria-hidden="true">
      <div className="explore-stats card explore-stats--skeleton">
        {[0, 1, 2].map((index) => (
          <div className="explore-stat" key={index}>
            <span className="skeleton skeleton--round" />
            <div className="explore-stat__skeleton-text">
              <span className="skeleton" style={{ width: 96, height: 10 }} />
              <span className="skeleton" style={{ width: 168, height: 22 }} />
            </div>
          </div>
        ))}
      </div>

      <div className="explore-toolbar">
        <div className="filter-pills">
          {[86, 74, 116].map((width, index) => (
            <span key={index} className="skeleton" style={{ width, height: 38, borderRadius: 999 }} />
          ))}
        </div>
        <span className="skeleton" style={{ width: 196, height: 40, borderRadius: 999 }} />
      </div>

      <div className="explore-grid">
        {Array.from({ length: 6 }, (_, index) => (
          <div className="city-card-skeleton" key={index}>
            <div className="skeleton city-card-skeleton__visual" />
            <div className="city-card-skeleton__body">
              <span className="skeleton" style={{ width: '52%', height: 22 }} />
              <span className="skeleton" style={{ width: '32%', height: 12 }} />
              <span className="skeleton" style={{ width: '94%', height: 14, marginTop: 8 }} />
              <span className="skeleton" style={{ width: '68%', height: 14 }} />
              <div className="city-card-skeleton__actions">
                <span className="skeleton" style={{ width: 112, height: 38, borderRadius: 999 }} />
                <span className="skeleton" style={{ width: 96, height: 14 }} />
              </div>
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only" role="status">
        Loading destinations…
      </span>
    </div>
  );
}

export function ExploreView({
  cities,
  status,
  error,
  units,
  compareIds,
  onRetry,
  onSelectPlace,
  onToggleCompare,
  onRemoveCompare,
  onOpenCompare,
}: ExploreViewProps) {
  const [filter, setFilter] = useState<FilterId>('all');
  const [sort, setSort] = useState<SortId>('score');

  const visibleCities = useMemo(
    () => sortCities(cities.filter((city) => filter === 'all' || city.region === filter), sort),
    [cities, filter, sort],
  );

  const selectedCities = useMemo(
    () =>
      compareIds
        .map((id) => cities.find((city) => city.bundle.place.id === id))
        .filter((city): city is ExploreCity => Boolean(city)),
    [cities, compareIds],
  );

  const topPick = useMemo(
    () => (cities.length > 0 ? sortCities(cities, 'score')[0] : null),
    [cities],
  );
  const warmest = useMemo(
    () => (cities.length > 0 ? sortCities(cities, 'warmest')[0] : null),
    [cities],
  );
  const coolest = useMemo(
    () => (cities.length > 0 ? sortCities(cities, 'coolest')[0] : null),
    [cities],
  );

  const counts: Record<FilterId, number> = {
    all: cities.length,
    india: cities.filter((city) => city.region === 'india').length,
    world: cities.filter((city) => city.region === 'world').length,
  };

  const isLoading = status === 'loading' && cities.length === 0;
  const isError = status === 'error' && cities.length === 0;

  return (
    <main className={`page-shell explore-view${selectedCities.length > 0 ? ' has-tray' : ''}`}>
      <header className="explore-head">
        <div className="explore-head__copy">
          <span className="eyebrow">Explore the sky</span>
          <h1 className="display-title">
            Where is the sky <em>smiling</em> today?
          </h1>
          <p className="lead">
            Live conditions and SkyScores for places worth a trip. Pick up to four and compare them
            side by side.
          </p>
        </div>
        <div className="explore-head__search">
          <SearchCommand
            variant="explore"
            onSelect={onSelectPlace}
            placeholder="Search any city to check its SkyScore…"
          />
          <p className="explore-head__search-note">Can’t find your city below? Search it here.</p>
        </div>
      </header>

      {isLoading && <ExploreSkeleton />}

      {isError && (
        <div className="state-card card" role="alert">
          <span className="state-card__icon">
            <CircleAlert size={24} strokeWidth={1.9} aria-hidden="true" />
          </span>
          <h2 className="serif">The sky map is taking a breather.</h2>
          <p>{error ?? 'We couldn’t load destinations right now. Please try again in a moment.'}</p>
          <button type="button" className="btn btn--ink" onClick={onRetry}>
            <RefreshCw size={16} strokeWidth={2.2} aria-hidden="true" />
            Try again
          </button>
        </div>
      )}

      {!isLoading && !isError && cities.length > 0 && (
        <>
          <section className="explore-stats card" aria-label="Today’s highlights">
            {topPick && (
              <div className="explore-stat explore-stat--pick">
                <span className="explore-stat__icon explore-stat__icon--pick">
                  <Trophy size={18} strokeWidth={2} aria-hidden="true" />
                </span>
                <div>
                  <span className="explore-stat__label">Top pick right now</span>
                  <p className="explore-stat__value">
                    {topPick.bundle.place.name}
                    <strong>{topPick.report.score}</strong>
                    <span className={`band-badge band-badge--sm tone-${topPick.report.band}`}>
                      {topPick.report.bandLabel}
                    </span>
                  </p>
                </div>
              </div>
            )}
            {warmest && (
              <div className="explore-stat">
                <span className="explore-stat__icon explore-stat__icon--warm">
                  <Thermometer size={18} strokeWidth={2} aria-hidden="true" />
                </span>
                <div>
                  <span className="explore-stat__label">Warmest right now</span>
                  <p className="explore-stat__value">
                    {warmest.bundle.place.name}
                    <strong>{formatTemp(warmest.bundle.current.temperature_2m, units)}</strong>
                  </p>
                </div>
              </div>
            )}
            {coolest && (
              <div className="explore-stat">
                <span className="explore-stat__icon explore-stat__icon--cool">
                  <Snowflake size={18} strokeWidth={2} aria-hidden="true" />
                </span>
                <div>
                  <span className="explore-stat__label">Coolest right now</span>
                  <p className="explore-stat__value">
                    {coolest.bundle.place.name}
                    <strong>{formatTemp(coolest.bundle.current.temperature_2m, units)}</strong>
                  </p>
                </div>
              </div>
            )}
          </section>

          <div className="explore-toolbar">
            <div className="filter-pills" role="group" aria-label="Filter destinations">
              {FILTERS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`filter-pill${filter === option.id ? ' is-active' : ''}`}
                  aria-pressed={filter === option.id}
                  onClick={() => setFilter(option.id)}
                >
                  {option.label}
                  <span className="filter-pill__count">{counts[option.id]}</span>
                </button>
              ))}
            </div>

            <label className="sort-select">
              <ArrowUpDown size={15} strokeWidth={2} aria-hidden="true" />
              <span className="sr-only">Sort destinations</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as SortId)}>
                {SORTS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} strokeWidth={2.2} aria-hidden="true" />
            </label>
          </div>

          {visibleCities.length > 0 ? (
            <div className="explore-grid">
              {visibleCities.map((city) => (
                <CityCard
                  key={city.bundle.place.id}
                  city={city}
                  units={units}
                  isTopPick={topPick?.bundle.place.id === city.bundle.place.id}
                  isCompared={compareIds.includes(city.bundle.place.id)}
                  onToggleCompare={onToggleCompare}
                  onOpen={onSelectPlace}
                />
              ))}
            </div>
          ) : (
            <div className="state-card card">
              <h2 className="serif">No places in this view yet.</h2>
              <p>Try another filter — or search for a city above.</p>
            </div>
          )}

          <CompareTray cities={selectedCities} onRemove={onRemoveCompare} onCompare={onOpenCompare} />
        </>
      )}
    </main>
  );
}
