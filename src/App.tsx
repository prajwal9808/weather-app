import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchExploreWeather, fetchWeather, reverseGeocode } from './lib/api';
import {
  DEFAULT_CITY,
  EXPLORE_CITY_IDS,
  findPopularById,
  popularCityToPlace,
} from './lib/cities';
import { buildSkyReport } from './lib/derive';
import { buildExploreCity, type ExploreCity } from './lib/explore';
import type { Place, Units, View, WeatherBundle } from './types';
import { BrandMark } from './components/BrandMark';
import { CompareModal } from './components/CompareModal';
import { ExploreView } from './components/ExploreView';
import { Header } from './components/Header';
import { Toast, type ToastMessage, type ToastTone } from './components/Toast';
import { TodayView } from './components/TodayView';

const STORAGE_PLACE = 'skycred:place:v1';
const STORAGE_UNITS = 'skycred:units:v1';
const STORAGE_COMPARE = 'skycred:compare:v1';

function isPlace(value: unknown): value is Place {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<Place>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.latitude === 'number' &&
    Number.isFinite(candidate.latitude) &&
    typeof candidate.longitude === 'number' &&
    Number.isFinite(candidate.longitude)
  );
}

function normalizeStoredPlace(value: Place): Place {
  return {
    ...value,
    admin1: typeof value.admin1 === 'string' && value.admin1 ? value.admin1 : undefined,
    country: typeof value.country === 'string' ? value.country : '',
    countryCode: typeof value.countryCode === 'string' ? value.countryCode : '',
  };
}

function readStoredPlace(): Place | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_PLACE);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isPlace(parsed) ? normalizeStoredPlace(parsed) : null;
  } catch {
    return null;
  }
}

function initialPlaceFromUrl(): Place | null {
  const params = new URLSearchParams(window.location.search);
  const popular = findPopularById(params.get('city'));
  if (popular) return popularCityToPlace(popular);

  const latitude = Number(params.get('lat'));
  const longitude = Number(params.get('lon'));
  const name = params.get('name')?.trim();
  if (
    !name ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return null;
  }

  return {
    id: params.get('id') || `geo-${latitude.toFixed(3)}_${longitude.toFixed(3)}`,
    name,
    admin1: params.get('admin') || undefined,
    country: params.get('country') || '',
    countryCode: (params.get('cc') || '').toUpperCase(),
    latitude,
    longitude,
  };
}

function initialView(): View {
  return new URLSearchParams(window.location.search).get('view') === 'explore' ? 'explore' : 'today';
}

function initialUnits(): Units {
  try {
    return window.localStorage.getItem(STORAGE_UNITS) === 'imperial' ? 'imperial' : 'metric';
  } catch {
    return 'metric';
  }
}

function initialCompareIds(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_COMPARE);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed.filter(
          (id): id is string => typeof id === 'string' && EXPLORE_CITY_IDS.includes(id),
        ),
      ),
    ).slice(0, 4);
  } catch {
    return [];
  }
}

function errorMessage(caught: unknown): string {
  return caught instanceof Error
    ? caught.message
    : 'We couldn’t load the weather right now. Please try again in a moment.';
}

export default function App() {
  const [place, setPlace] = useState<Place>(
    () => initialPlaceFromUrl() ?? readStoredPlace() ?? popularCityToPlace(DEFAULT_CITY),
  );
  const [view, setView] = useState<View>(() => initialView());
  const [units, setUnits] = useState<Units>(() => initialUnits());
  const [compareIds, setCompareIds] = useState<string[]>(() => initialCompareIds());

  const [bundle, setBundle] = useState<WeatherBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const weatherRequestRef = useRef(0);

  const [locating, setLocating] = useState(false);

  const [exploreCities, setExploreCities] = useState<ExploreCity[]>([]);
  const [exploreStatus, setExploreStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [exploreError, setExploreError] = useState<string | null>(null);
  const exploreRequestRef = useRef(0);

  const [compareOpen, setCompareOpen] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: ToastTone = 'info') => {
    setToast({ id: Date.now(), text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    },
    [],
  );

  // Load weather whenever the selected place changes.
  useEffect(() => {
    let active = true;
    const requestId = ++weatherRequestRef.current;
    setLoading(true);
    setRefreshing(false);
    setError(null);
    setBundle(null);

    fetchWeather(place)
      .then((data) => {
        if (!active || weatherRequestRef.current !== requestId) return;
        setBundle(data);
        setLoading(false);
      })
      .catch((caught: unknown) => {
        if (!active || weatherRequestRef.current !== requestId) return;
        setError(errorMessage(caught));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [place]);

  // Preload Explore data so comparisons and city cards feel instant.
  const loadExplore = useCallback(async (force = false) => {
    const requestId = ++exploreRequestRef.current;
    setExploreStatus('loading');
    setExploreError(null);
    try {
      const bundles = await fetchExploreWeather({ force });
      if (exploreRequestRef.current !== requestId) return;
      setExploreCities(bundles.map(buildExploreCity));
      setExploreStatus('ready');
    } catch (caught) {
      if (exploreRequestRef.current !== requestId) return;
      setExploreError(errorMessage(caught));
      setExploreStatus('error');
    }
  }, []);

  useEffect(() => {
    void loadExplore(false);
    return () => {
      exploreRequestRef.current += 1;
    };
  }, [loadExplore]);

  // Persist preferences and keep the URL shareable.
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PLACE, JSON.stringify(place));
    } catch {
      // Storage is optional.
    }

    const params = new URLSearchParams();
    if (view === 'explore') params.set('view', 'explore');
    const popular = findPopularById(place.id);
    if (popular) {
      params.set('city', popular.id);
    } else {
      params.set('lat', place.latitude.toFixed(4));
      params.set('lon', place.longitude.toFixed(4));
      params.set('name', place.name);
      if (place.admin1) params.set('admin', place.admin1);
      if (place.country) params.set('country', place.country);
      if (place.countryCode) params.set('cc', place.countryCode);
    }
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
  }, [place, view]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_UNITS, units);
    } catch {
      // Storage is optional.
    }
  }, [units]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_COMPARE, JSON.stringify(compareIds));
    } catch {
      // Storage is optional.
    }
  }, [compareIds]);

  const report = useMemo(() => (bundle ? buildSkyReport(bundle) : null), [bundle]);

  const handleNavigate = (next: View) => {
    if (next === view) return;
    setView(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectPlace = useCallback((next: Place) => {
    setView('today');
    setPlace((previous) =>
      previous.id === next.id &&
      previous.latitude === next.latitude &&
      previous.longitude === next.longitude
        ? previous
        : next,
    );
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleRefresh = useCallback(async () => {
    if (refreshing) return;
    const requestId = ++weatherRequestRef.current;
    const hadBundle = Boolean(bundle);
    setRefreshing(true);
    setError(null);
    if (!hadBundle) setLoading(true);
    try {
      const data = await fetchWeather(place, { force: true });
      if (weatherRequestRef.current !== requestId) return;
      setBundle(data);
      setLoading(false);
      setRefreshing(false);
      showToast('Forecast refreshed.', 'success');
    } catch (caught) {
      if (weatherRequestRef.current !== requestId) return;
      const message = errorMessage(caught);
      setRefreshing(false);
      setLoading(false);
      if (hadBundle) showToast(message, 'error');
      else setError(message);
    }
  }, [bundle, place, refreshing, showToast]);

  const handleNearMe = useCallback(() => {
    if (!('geolocation' in navigator)) {
      showToast('Your browser doesn’t support location access. Search for your city instead.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        reverseGeocode(latitude, longitude)
          .then((nearPlace) => {
            setView('today');
            setPlace(nearPlace);
            window.scrollTo({ top: 0, behavior: 'auto' });
            showToast(
              nearPlace.name === 'Your location'
                ? 'Showing weather for your location.'
                : `Showing weather for ${nearPlace.name}.`,
              'success',
            );
          })
          .catch(() => {
            showToast('We couldn’t find your location. Search for your city instead.', 'error');
          })
          .finally(() => setLocating(false));
      },
      (geoError) => {
        setLocating(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          showToast('Location access is off. Turn it on or search for your city instead.', 'info');
        } else if (geoError.code === geoError.TIMEOUT) {
          showToast('Locating took too long. Try again or search for your city.', 'error');
        } else {
          showToast('We couldn’t pin your location. Search for your city instead.', 'error');
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    );
  }, [showToast]);

  const handleHowItWorks = useCallback(() => {
    const section = document.getElementById('how-it-works');
    if (!section) return;
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, []);

  const handleToggleCompare = useCallback(
    (id: string) => {
      if (compareIds.includes(id)) {
        setCompareIds(compareIds.filter((item) => item !== id));
        return;
      }
      if (compareIds.length >= 4) {
        showToast('You can compare up to four cities at once. Remove one to add another.', 'info');
        return;
      }
      const city = exploreCities.find((item) => item.bundle.place.id === id);
      setCompareIds([...compareIds, id]);
      if (city) showToast(`${city.bundle.place.name} added to compare.`, 'success');
    },
    [compareIds, exploreCities, showToast],
  );

  const handleRemoveCompare = useCallback((id: string) => {
    setCompareIds((previous) => previous.filter((item) => item !== id));
  }, []);

  const selectedForCompare = useMemo(
    () =>
      compareIds
        .map((id) => exploreCities.find((city) => city.bundle.place.id === id))
        .filter((city): city is ExploreCity => Boolean(city)),
    [compareIds, exploreCities],
  );

  const handleOpenCompare = useCallback(() => {
    if (selectedForCompare.length >= 2) setCompareOpen(true);
    else showToast('Pick at least two cities to compare.', 'info');
  }, [selectedForCompare.length, showToast]);

  const handleCloseCompare = useCallback(() => setCompareOpen(false), []);

  return (
    <div className="app">
      <Header view={view} units={units} onNavigate={handleNavigate} onUnitsChange={setUnits} />

      {view === 'today' ? (
        <TodayView
          place={place}
          bundle={bundle}
          report={report}
          loading={loading}
          refreshing={refreshing}
          error={error}
          units={units}
          locating={locating}
          onSelectPlace={handleSelectPlace}
          onNearMe={handleNearMe}
          onRefresh={() => {
            void handleRefresh();
          }}
          onHowItWorks={handleHowItWorks}
        />
      ) : (
        <ExploreView
          cities={exploreCities}
          status={exploreStatus}
          error={exploreError}
          units={units}
          compareIds={compareIds}
          onRetry={() => {
            void loadExplore(true);
          }}
          onSelectPlace={handleSelectPlace}
          onToggleCompare={handleToggleCompare}
          onRemoveCompare={handleRemoveCompare}
          onOpenCompare={handleOpenCompare}
        />
      )}

      <footer className="site-footer">
        <div className="page-shell site-footer__inner">
          <div className="site-footer__brand">
            <BrandMark size={32} />
            <div>
              <strong>SKY CRED</strong>
              <span>Weather, rated for your day.</span>
            </div>
          </div>
          <p className="site-footer__note">
            Weather data by Open-Meteo. SkyScore is a lifestyle guide, not an official weather
            warning — always check local alerts for severe conditions.
          </p>
          <p className="site-footer__copy">© {new Date().getFullYear()} SKY CRED</p>
        </div>
      </footer>

      <Toast toast={toast} />

      {compareOpen && selectedForCompare.length >= 2 && (
        <CompareModal cities={selectedForCompare} units={units} onClose={handleCloseCompare} />
      )}
    </div>
  );
}
