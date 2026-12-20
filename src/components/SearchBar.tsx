import { useCallback, useEffect, useRef, useState } from 'react';
import type { Place } from '../types';
import { searchPlaces } from '../lib/api';
import { BrandMark } from './BrandMark';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
}

export default function SearchBar({ value, onChange, onSubmit }: SearchBarProps) {
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.currentTarget.value;
      onChange(val);
      setOpen(val.length >= 2);
      if (timerRef.current) clearTimeout(timerRef.current);
      if (val.length < 2) {
        setSuggestions([]);
        return;
      }
      timerRef.current = setTimeout(async () => {
        try {
          const results = await searchPlaces(val);
          setSuggestions(results);
        } catch {
          setSuggestions([]);
        }
      }, 250);
    },
    [onChange],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleSelect = useCallback(
    (place: Place) => {
      setSuggestions([]);
      setOpen(false);
      if (inputRef.current) inputRef.current.value = place.name;
      onSubmit(place.name);
    },
    [onSubmit],
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setSuggestions([]);
      setOpen(false);
      onSubmit(value);
    },
    [value, onSubmit],
  );

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (inputRef.current && !inputRef.current.contains(e.target as Node)) {
        setSuggestions([]);
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div className="search-wrap">
      <form className="search-card" onSubmit={handleSubmit}>
        <div className="brand-left">
          <BrandMark size={30} />
        </div>
        <input
          ref={inputRef}
          className="search-input"
          value={value}
          onChange={handleInput}
          placeholder="Search a city (e.g., Bengaluru, Mumbai, Delhi)"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="words"
          autoCorrect="off"
        />
        <button type="submit" className="search-btn">
          Check
        </button>
      </form>
      {open && suggestions.length > 0 ? (
        <div className="suggestions visible" role="listbox">
          {suggestions.map((place) => (
            <div
              key={place.id}
              className="suggestion"
              role="option"
              aria-selected={false}
              onClick={() => handleSelect(place)}
            >
              {place.admin1 ? `${place.name}, ${place.admin1}` : place.name}
              <span className="suggestion-country">{place.country}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
