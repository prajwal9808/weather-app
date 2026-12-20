import { useEffect, useState } from 'react';
import { CircleAlert, Clock, LocateFixed, LoaderCircle, RefreshCw } from 'lucide-react';
import type { Place, Units, WeatherBundle } from '../types';
import type { SkyReport } from '../lib/derive';
import {
  formatDateLong,
  formatTime,
  getGreeting,
  getLocalHour,
  relativeUpdated,
} from '../lib/format';
import { ConditionsCard } from './ConditionsCard';
import { DayDecoded } from './DayDecoded';
import { HourlyStrip } from './HourlyStrip';
import { HowItWorks } from './HowItWorks';
import { ScoreCard } from './ScoreCard';
import { SearchCommand } from './SearchCommand';
import { SkyHero } from './SkyHero';
import { SunCard } from './SunCard';
import { WeeklyOutlook } from './WeeklyOutlook';

interface TodayViewProps {
  place: Place;
  bundle: WeatherBundle | null;
  report: SkyReport | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  units: Units;
  locating: boolean;
  onSelectPlace: (place: Place) => void;
  onNearMe: () => void;
  onRefresh: () => void;
  onHowItWorks: () => void;
}

function useNow(intervalMs = 30000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

function browserDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function TodaySkeleton({ placeName }: { placeName: string }) {
  return (
    <div className="today-skeleton" aria-hidden="true">
      <div className="today-grid">
        <div className="skeleton skeleton--hero" />
        <div className="card skeleton-card skeleton-card--score">
          <span className="skeleton" style={{ width: 96, height: 12 }} />
          <span className="skeleton skeleton--round skeleton--gauge" />
          <span className="skeleton" style={{ width: '56%', height: 26 }} />
          <span className="skeleton" style={{ width: '92%', height: 13 }} />
          <span className="skeleton" style={{ width: '78%', height: 13 }} />
          <div className="skeleton-lines">
            {[0, 1, 2, 3, 4].map((line) => (
              <span key={line} className="skeleton" style={{ height: 9, width: '100%' }} />
            ))}
          </div>
        </div>

        <div className="today-stack today-stack--main">
          <div className="card skeleton-card">
            <span className="skeleton" style={{ width: 120, height: 12 }} />
            <span className="skeleton" style={{ width: '48%', height: 30, marginTop: 12 }} />
            <div className="skeleton-grid skeleton-grid--two">
              {[0, 1, 2, 3].map((item) => (
                <span key={item} className="skeleton skeleton--tile" />
              ))}
            </div>
          </div>
          <div className="card skeleton-card">
            <span className="skeleton" style={{ width: 130, height: 12 }} />
            <span className="skeleton" style={{ width: '36%', height: 28, marginTop: 12 }} />
            <div className="skeleton-row">
              {Array.from({ length: 9 }, (_, item) => (
                <span key={item} className="skeleton skeleton--hour" />
              ))}
            </div>
          </div>
          <div className="card skeleton-card">
            <span className="skeleton" style={{ width: 110, height: 12 }} />
            <span className="skeleton" style={{ width: '34%', height: 28, marginTop: 12 }} />
            <div className="skeleton-lines skeleton-lines--loose">
              {[0, 1, 2, 3, 4, 5, 6].map((item) => (
                <span key={item} className="skeleton" style={{ height: 26, width: '100%' }} />
              ))}
            </div>
          </div>
        </div>

        <div className="today-stack today-stack--side">
          <div className="card skeleton-card">
            <span className="skeleton" style={{ width: 94, height: 12 }} />
            <span className="skeleton" style={{ width: '44%', height: 28, marginTop: 12 }} />
            <div className="skeleton-grid skeleton-grid--two">
              {Array.from({ length: 6 }, (_, item) => (
                <span key={item} className="skeleton skeleton--tile skeleton--tile-tall" />
              ))}
            </div>
          </div>
          <div className="card skeleton-card">
            <span className="skeleton" style={{ width: 110, height: 12 }} />
            <span className="skeleton" style={{ width: '50%', height: 28, marginTop: 12 }} />
            <span className="skeleton skeleton--round skeleton--arc" />
          </div>
        </div>
      </div>
      <span className="sr-only" role="status">
        Loading today’s weather for {placeName}.
      </span>
    </div>
  );
}

export function TodayView({
  place,
  bundle,
  report,
  loading,
  refreshing,
  error,
  units,
  locating,
  onSelectPlace,
  onNearMe,
  onRefresh,
  onHowItWorks,
}: TodayViewProps) {
  const now = useNow();
  const localHour = bundle ? getLocalHour(bundle.current.time) : new Date().getHours();
  const greeting = getGreeting(localHour);
  const dateLine = bundle
    ? formatDateLong(bundle.current.time.slice(0, 10))
    : formatDateLong(browserDateString());

  const isInitialError = !bundle && !loading && Boolean(error);
  const showSkeleton = !bundle && !isInitialError;

  return (
    <main className="page-shell today-view">
      <section className="today-intro">
        <div className="today-intro__copy">
          <span className="eyebrow">{dateLine} · Today</span>
          <h1 className="today-greeting">
            {greeting}, <em>{place.name}.</em>
          </h1>

          {bundle ? (
            <p className="today-meta">
              <Clock size={14} strokeWidth={2} aria-hidden="true" />
              <span>{formatTime(bundle.current.time)} local time</span>
              <span className="today-meta__dot" aria-hidden="true" />
              <span>{relativeUpdated(bundle.fetchedAt, now)}</span>
              <button
                type="button"
                className="refresh-btn"
                onClick={onRefresh}
                disabled={refreshing}
                aria-label="Refresh weather"
              >
                <RefreshCw
                  size={13}
                  strokeWidth={2.2}
                  className={refreshing ? 'spin' : ''}
                  aria-hidden="true"
                />
                {refreshing ? 'Refreshing' : 'Refresh'}
              </button>
            </p>
          ) : loading ? (
            <p className="today-meta today-meta--loading">
              <LoaderCircle size={14} className="spin" aria-hidden="true" />
              Reading the sky over {place.name}…
            </p>
          ) : (
            <p className="today-meta today-meta--loading">
              <CircleAlert size={14} aria-hidden="true" />
              Couldn’t load the weather just now.
            </p>
          )}
        </div>

        <div className="today-intro__tools">
          <SearchCommand variant="hero" onSelect={onSelectPlace} />
          <button type="button" className="near-me" onClick={onNearMe} disabled={locating}>
            {locating ? (
              <LoaderCircle size={16} className="spin" aria-hidden="true" />
            ) : (
              <LocateFixed size={16} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{locating ? 'Locating…' : 'Near me'}</span>
          </button>
        </div>
      </section>

      {isInitialError && (
        <div className="state-card card" role="alert">
          <span className="state-card__icon">
            <CircleAlert size={24} strokeWidth={1.9} aria-hidden="true" />
          </span>
          <h2 className="serif">We lost the sky for a second.</h2>
          <p>{error ?? 'We couldn’t load the weather right now. Please try again in a moment.'}</p>
          <button type="button" className="btn btn--ink" onClick={onRefresh}>
            <RefreshCw size={16} strokeWidth={2.2} aria-hidden="true" />
            Try again
          </button>
        </div>
      )}

      {showSkeleton && <TodaySkeleton placeName={place.name} />}

      {bundle && report && (
        <>
          <div className="today-grid">
            <SkyHero bundle={bundle} report={report} units={units} />
            <ScoreCard report={report} onHowItWorks={onHowItWorks} />

            <div className="today-stack today-stack--main">
              <DayDecoded report={report} />
              <HourlyStrip bundle={bundle} report={report} units={units} />
              <WeeklyOutlook bundle={bundle} units={units} />
            </div>

            <div className="today-stack today-stack--side">
              <ConditionsCard bundle={bundle} report={report} units={units} />
              <SunCard bundle={bundle} />
            </div>
          </div>

          <HowItWorks />
        </>
      )}
    </main>
  );
}
