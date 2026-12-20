import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CircleAlert,
  Clock,
  CornerDownLeft,
  LoaderCircle,
  MapPin,
  Search,
  TrendingUp,
  X,
} from 'lucide-react';
import type { Place } from '../types';
import { searchPlaces } from '../lib/api';
import { POPULAR_CITIES, placeRegion, popularCityToPlace } from '../lib/cities';

const STORAGE_RECENTS = 'skycred:recents:v1';
const MAX_RECENTS = 5;
const QUICK_PICKS = POPULAR_CITIES.slice(0, 5).map(popularCityToPlace);

type SearchStatus = 'idle' | 'loading' | 'done' | 'error';

interface SearchCommandProps {
  variant?: 'hero' | 'explore';
  onSelect: (place: Place) => void;
  placeholder?: string;
}

interface SearchOption {
  place: Place;
  meta: string;
  kind: 'recent' | 'popular' | 'result';
}

function isStoredPlace(value: unknown): value is Place {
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

function readRecents(): Place[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_RECENTS);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isStoredPlace)
      .map((place) => ({
        ...place,
        admin1: typeof place.admin1 === 'string' ? place.admin1 : undefined,
        country: typeof place.country === 'string' ? place.country : '',
        countryCode: typeof place.countryCode === 'string' ? place.countryCode : '',
      }))
      .slice(0, MAX_RECENTS);
  } catch {
    return [];
  }
}

function optionMeta(place: Place): string {
  return placeRegion(place);
}

export function SearchCommand({
  variant = 'hero',
  onSelect,
  placeholder = 'Search a city, town or region…',
}: SearchCommandProps) {
  const listboxId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [results, setResults] = useState<Place[]>([]);
  const [recents, setRecents] = useState<Place[]>(() => readRecents());
  const [activeIndex, setActiveIndex] = useState(0);

  const trimmed = query.trim();
  const isSearching = trimmed.length >= 2;

  const quickPicks = useMemo(() => {
    const recentIds = new Set(recents.map((place) => place.id));
    return QUICK_PICKS.filter((place) => !recentIds.has(place.id));
  }, [recents]);

  const recentOptions: SearchOption[] = useMemo(
    () => (isSearching ? [] : recents.map((place) => ({ place, meta: optionMeta(place), kind: 'recent' }))),
    [isSearching, recents],
  );

  const quickOptions: SearchOption[] = useMemo(
    () => (isSearching ? [] : quickPicks.map((place) => ({ place, meta: optionMeta(place), kind: 'popular' }))),
    [isSearching, quickPicks],
  );

  const resultOptions: SearchOption[] = useMemo(
    () => (isSearching ? results.map((place) => ({ place, meta: optionMeta(place), kind: 'result' })) : []),
    [isSearching, results],
  );

  const options = useMemo(
    () => [...recentOptions, ...quickOptions, ...resultOptions],
    [recentOptions, quickOptions, resultOptions],
  );

  const safeActive = options.length > 0 ? Math.min(activeIndex, options.length - 1) : -1;

  // Debounced geocoding as the user types.
  useEffect(() => {
    if (!isSearching) {
      setResults([]);
      setStatus('idle');
      setActiveIndex(0);
      return;
    }

    const controller = new AbortController();
    setStatus('loading');
    setActiveIndex(0);

    const timer = window.setTimeout(() => {
      searchPlaces(trimmed, controller.signal)
        .then((places) => {
          if (controller.signal.aborted) return;
          setResults(places);
          setStatus('done');
        })
        .catch((caught: unknown) => {
          if (controller.signal.aborted) return;
          if (caught instanceof DOMException && caught.name === 'AbortError') return;
          setResults([]);
          setStatus('error');
        });
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, isSearching]);

  // Close the panel when clicking outside.
  useEffect(() => {
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, []);

  const commit = useCallback(
    (place: Place) => {
      setRecents((previous) => {
        const next = [place, ...previous.filter((item) => item.id !== place.id)].slice(0, MAX_RECENTS);
        try {
          window.localStorage.setItem(STORAGE_RECENTS, JSON.stringify(next));
        } catch {
          // Storage is optional.
        }
        return next;
      });
      setQuery('');
      setResults([]);
      setStatus('idle');
      setOpen(false);
      setActiveIndex(0);
      inputRef.current?.blur();
      onSelect(place);
    },
    [onSelect],
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (safeActive >= 0 && options[safeActive]) {
      commit(options[safeActive].place);
      return;
    }
    if (!isSearching) {
      inputRef.current?.focus();
      setOpen(true);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (options.length > 0) setActiveIndex((safeActive + 1) % options.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (options.length > 0) setActiveIndex((safeActive - 1 + options.length) % options.length);
      return;
    }
    if (event.key === 'Enter') {
      if (open && safeActive >= 0 && options[safeActive]) {
        event.preventDefault();
        commit(options[safeActive].place);
      }
    }
  };

  const clearQuery = () => {
    setQuery('');
    setResults([]);
    setStatus('idle');
    setActiveIndex(0);
    setOpen(true);
    inputRef.current?.focus();
  };

  const showPanel = open && (isSearching || options.length > 0);
  const recentCount = recentOptions.length;

  const renderOption = (option: SearchOption, index: number) => (
    <li
      key={`${option.kind}-${option.place.id}-${index}`}
      id={`${listboxId}-option-${index}`}
      role="option"
      aria-selected={index === safeActive}
      className={`search__option${index === safeActive ? ' is-active' : ''}`}
      onMouseEnter={() => setActiveIndex(index)}
      onMouseDown={(event) => {
        event.preventDefault();
        commit(option.place);
      }}
    >
      <span className={`search__option-icon search__option-icon--${option.kind}`}>
        {option.kind === 'recent' ? (
          <Clock size={15} strokeWidth={2} aria-hidden="true" />
        ) : option.kind === 'popular' ? (
          <TrendingUp size={15} strokeWidth={2} aria-hidden="true" />
        ) : (
          <MapPin size={15} strokeWidth={2} aria-hidden="true" />
        )}
      </span>
      <span className="search__option-text">
        <strong>{option.place.name}</strong>
        <span>{option.meta}</span>
      </span>
      {option.kind === 'popular' && <span className="search__option-tag">Popular</span>}
      <ArrowUpRight
        size={15}
        strokeWidth={2.2}
        className="search__option-go"
        aria-hidden="true"
      />
    </li>
  );

  return (
    <div className={`search search--${variant}`} ref={wrapRef}>
      <form className="search__bar" role="search" onSubmit={handleSubmit}>
        <Search size={18} strokeWidth={2.1} className="search__leading" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          className="search__input"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={showPanel && safeActive >= 0 ? `${listboxId}-option-${safeActive}` : undefined}
          aria-label="Search for a city or place"
          placeholder={placeholder}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
        />

        {status === 'loading' && isSearching && (
          <LoaderCircle size={16} className="search__spinner spin" aria-hidden="true" />
        )}

        {query.length > 0 && (
          <button type="button" className="search__clear" onClick={clearQuery} aria-label="Clear search">
            <X size={15} strokeWidth={2.2} aria-hidden="true" />
          </button>
        )}

        <span className="search__hint" aria-hidden="true">
          <CornerDownLeft size={12} strokeWidth={2.2} />
        </span>
      </form>

      {showPanel && (
        <div className="search__panel">
          <div className="search__list" role="listbox" id={listboxId} aria-label="Search suggestions">
            {!isSearching && recentCount > 0 && (
              <>
                <p className="search__group-label">Recent</p>
                {recentOptions.map((option, index) => renderOption(option, index))}
              </>
            )}

            {!isSearching && quickOptions.length > 0 && (
              <>
                <p className="search__group-label">
                  {recentCount > 0 ? 'Popular right now' : 'Popular right now'}
                </p>
                {quickOptions.map((option, index) => renderOption(option, recentCount + index))}
              </>
            )}

            {isSearching && status === 'done' && resultOptions.length > 0 && (
              <>
                <p className="search__group-label">
                  {resultOptions.length === 1 ? '1 place found' : `${resultOptions.length} places found`}
                </p>
                {resultOptions.map((option, index) => renderOption(option, index))}
              </>
            )}

            {isSearching && status === 'done' && resultOptions.length === 0 && (
              <div className="search__empty">
                <span className="search__empty-icon">
                  <MapPin size={18} strokeWidth={1.9} aria-hidden="true" />
                </span>
                <strong>No places match “{trimmed}”.</strong>
                <span>Try a nearby town, a different spelling or a larger city.</span>
              </div>
            )}

            {isSearching && status === 'error' && (
              <div className="search__empty">
                <span className="search__empty-icon">
                  <CircleAlert size={18} strokeWidth={1.9} aria-hidden="true" />
                </span>
                <strong>Search is taking a breather.</strong>
                <span>Check your connection and try typing again.</span>
              </div>
            )}

            {isSearching && status === 'loading' && (
              <div className="search__empty search__empty--loading">
                <span className="search__empty-icon">
                  <LoaderCircle size={18} className="spin" aria-hidden="true" />
                </span>
                <strong>Looking for “{trimmed}”…</strong>
              </div>
            )}
          </div>

          <div className="search__foot" aria-hidden="true">
            <span>
              <kbd>↑</kbd>
              <kbd>↓</kbd> to navigate
            </span>
            <span>
              <kbd>↵</kbd> to select
            </span>
            <span>
              <kbd>esc</kbd> to close
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
