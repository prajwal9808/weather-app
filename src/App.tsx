import { useCallback, useEffect, useState } from 'react';
import type { Place, View, WeatherBundle } from './types';
import { buildSkyReport } from './lib/derive';
import type { SkyReport } from './lib/derive';
import { DEFAULT_CITY, popularCityToPlace } from './lib/cities';
import { fetchExploreWeather, fetchWeather, searchPlaces } from './lib/api';
import { BrandMark } from './components/BrandMark';
import SearchBar from './components/SearchBar';
import TodayView from './components/TodayView';
import ExploreView from './components/ExploreView';
import './index.css';

export default function App() {
  const [view, setView] = useState<View>('today');
  const [place, setPlace] = useState<Place | null>(null);
  const [bundle, setBundle] = useState<WeatherBundle | null>(null);
  const [report, setReport] = useState<SkyReport | null>(null);
  const [explore, setExplore] = useState<WeatherBundle[] | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setLoadingState = useCallback((value: boolean) => {
    setLoading(value);
  }, []);

  const handleSelect = useCallback(
    (p: Place) => {
      setView('today');
      setError(null);
      setLoadingState(true);
      fetchWeather(p)
        .then((b) => {
          setBundle(b);
          setReport(buildSkyReport(b));
          setPlace(p);
        })
        .catch(() => {
          setError("We couldn't load that location's weather. Try another city.");
        })
        .finally(() => setLoadingState(false));
    },
    [setLoadingState],
  );

  const handleSearch = useCallback(
    (value: string) => {
      const trimmed = value.trim();
      if (!trimmed) return;
      setError(null);
      setLoadingState(true);
      searchPlaces(trimmed)
        .then((results) => {
          if (!results.length) {
            setError("No results found for that city. Try Bengaluru, Mumbai, Delhi or another place.");
            setLoadingState(false);
            return;
          }
          handleSelect(results[0]);
        })
        .catch(() => {
          setError('Search failed. Check your connection and try again.');
          setLoadingState(false);
        });
    },
    [handleSelect, setLoadingState],
  );

  const loadExplore = useCallback(() => {
    setLoadingState(true);
    fetchExploreWeather()
      .then(setExplore)
      .catch(() => {
        setError("We couldn't load the explore view right now.");
        setLoadingState(false);
      })
      .finally(() => setLoadingState(false));
  }, [setLoadingState]);

  useEffect(() => {
    setError(null);
    setLoadingState(true);
    fetchWeather(popularCityToPlace(DEFAULT_CITY))
      .then((b) => {
        setBundle(b);
        setReport(buildSkyReport(b));
        setPlace(popularCityToPlace(DEFAULT_CITY));
      })
      .catch(() => {
        setError("We couldn't load the default weather. Try refreshing.");
      })
      .finally(() => setLoadingState(false));

    if (view === 'explore' && !explore) {
      loadExplore();
    }
  }, [view, explore, loadExplore, setLoadingState]);

  const retry = useCallback(() => {
    if (view === 'explore') {
      loadExplore();
    } else if (place) {
      handleSelect(place);
    } else {
      window.location.reload();
    }
  }, [view, place, handleSelect, loadExplore]);

  return (
    <div className="app">
      <header className="site-header">
        <div className="container">
          <div className="header-inner">
            <BrandMark size={32} />
            <div className="brand-text">
              <div className="brand-name">SKY<span>CRED</span></div>
              <p className="tagline">Know what the weather means for your day, not just what the temperature is.</p>
            </div>
          </div>
          <div className="tabs">
            <button className={view === 'today' ? 'active' : ''} onClick={() => setView('today')}>
              Today
            </button>
            <button className={view === 'explore' ? 'active' : ''} onClick={() => setView('explore')}>
              Explore
            </button>
          </div>
        </div>
      </header>

      <div className="container">
        {error && (
          <div className="error-banner">
            <span>{error}</span>
            <button type="button" onClick={retry}>Retry</button>
          </div>
        )}

        <SearchBar value={query} onChange={setQuery} onSubmit={handleSearch} />

        {view === 'today' ? (
          loading && !bundle ? (
            <div className="loading">Loading sky&hellip;</div>
          ) : (
            bundle && report && place ? (
              <TodayView place={place} bundle={bundle} report={report} />
            ) : null
          )
        ) : (
          loading && !explore ? (
            <div className="loading">Loading locations&hellip;</div>
          ) : (
            explore ? <ExploreView bundles={explore} onSelect={handleSelect} /> : null
          )
        )}
      </div>

      <footer className="site-footer">
        <div className="container">
          <p>
            SKY CRED V1 &bull; Weather data by Open-Meteo &bull; For everyday planning &mdash; not emergency alerts.
          </p>
        </div>
      </footer>
    </div>
  );
}
