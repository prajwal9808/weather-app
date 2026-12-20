import { describe, expect, it } from 'vitest';
import {
  cToF,
  clamp,
  degreesToCompass,
  formatDateLong,
  formatDateShort,
  formatDaylight,
  formatHour,
  formatTemp,
  formatTempNumber,
  formatTime,
  formatWeekdayLong,
  formatWeekdayShort,
  formatWind,
  getGreeting,
  getLocalMinutes,
  normalizeText,
  relativeUpdated,
  tempValue,
  windValue,
} from './format';
import { DEFAULT_CITY, EXPLORE_CITY_IDS, POPULAR_CITIES, findPopularById, matchPopular, placeRegion, popularCityToPlace } from './cities';

describe('temperature and wind formatting', () => {
  it('converts Celsius to Fahrenheit', () => {
    expect(cToF(0)).toBe(32);
    expect(cToF(100)).toBe(212);
    expect(cToF(-40)).toBe(-40);
  });

  it('formats temperatures per unit system', () => {
    expect(tempValue(26, 'metric')).toBe(26);
    expect(tempValue(26, 'imperial')).toBe(79);
    expect(formatTemp(26.4, 'metric')).toBe('26°');
    expect(formatTempNumber(26, 'imperial')).toBe('79');
    expect(formatTemp(0, 'imperial')).toBe('32°');
  });

  it('formats wind in km/h or mph', () => {
    expect(windValue(10, 'metric')).toBe(10);
    expect(windValue(10, 'imperial')).toBe(6);
    expect(formatWind(18, 'metric')).toBe('18 km/h');
    expect(formatWind(18, 'imperial')).toBe('11 mph');
  });
});

describe('time and date helpers', () => {
  it('formats local ISO times', () => {
    expect(formatHour('2026-12-20T00:00')).toBe('12 AM');
    expect(formatHour('2026-12-20T12:00')).toBe('12 PM');
    expect(formatHour('2026-12-20T15:00')).toBe('3 PM');
    expect(formatTime('2026-12-20T15:05')).toBe('3:05 PM');
    expect(formatTime('2026-12-20T00:30')).toBe('12:30 AM');
  });

  it('computes local minutes from an ISO string', () => {
    expect(getLocalMinutes('2026-12-20T15:30')).toBe(930);
    expect(getLocalMinutes('2026-12-20T06:30')).toBe(390);
  });

  it('chooses a greeting by hour', () => {
    expect(getGreeting(5)).toBe('Good morning');
    expect(getGreeting(11)).toBe('Good morning');
    expect(getGreeting(12)).toBe('Good afternoon');
    expect(getGreeting(16)).toBe('Good afternoon');
    expect(getGreeting(17)).toBe('Good evening');
    expect(getGreeting(20)).toBe('Good evening');
    expect(getGreeting(21)).toBe('Good night');
    expect(getGreeting(3)).toBe('Good night');
  });

  it('formats dates without timezone drift', () => {
    expect(formatDateLong('2026-12-20')).toBe('Sunday, 20 December');
    expect(formatWeekdayLong('2026-12-20')).toBe('Sunday');
    expect(formatWeekdayShort('2026-12-20')).toBe('Sun');
    expect(formatWeekdayShort('2026-12-20', true)).toBe('Today');
    expect(formatDateShort('2026-01-05')).toBe('5 Jan');
  });

  it('describes how fresh the data is', () => {
    const now = 1_000_000_000;
    expect(relativeUpdated(now, now)).toBe('Updated just now');
    expect(relativeUpdated(now - 30_000, now)).toBe('Updated just now');
    expect(relativeUpdated(now - 5 * 60_000, now)).toBe('Updated 5 min ago');
    expect(relativeUpdated(now - 2 * 3_600_000, now)).toBe('Updated 2 hrs ago');
    expect(relativeUpdated(now - 3_600_000, now)).toBe('Updated 1 hr ago');
    expect(relativeUpdated(now + 10_000, now)).toBe('Updated just now');
  });

  it('formats daylight durations', () => {
    expect(formatDaylight(0)).toBe('0h 00m');
    expect(formatDaylight(41_400)).toBe('11h 30m');
    expect(formatDaylight(-50)).toBe('0h 00m');
  });
});

describe('misc helpers', () => {
  it('converts degrees to compass points', () => {
    expect(degreesToCompass(0)).toBe('N');
    expect(degreesToCompass(45)).toBe('NE');
    expect(degreesToCompass(90)).toBe('E');
    expect(degreesToCompass(180)).toBe('S');
    expect(degreesToCompass(270)).toBe('W');
    expect(degreesToCompass(350)).toBe('N');
    expect(degreesToCompass(-90)).toBe('W');
    expect(degreesToCompass(720)).toBe('N');
  });

  it('clamps and normalises text', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(50, 0, 10)).toBe(10);
    expect(normalizeText('  Île-de-France  ')).toBe('ile-de-france');
  });
});

describe('popular cities', () => {
  it('ships a curated list of 16 unique cities with valid coordinates', () => {
    expect(POPULAR_CITIES).toHaveLength(16);
    expect(new Set(POPULAR_CITIES.map((city) => city.id)).size).toBe(16);
    expect(EXPLORE_CITY_IDS).toHaveLength(16);
    expect(POPULAR_CITIES.filter((city) => city.region === 'india')).toHaveLength(10);
    expect(POPULAR_CITIES.filter((city) => city.region === 'world')).toHaveLength(6);
    for (const city of POPULAR_CITIES) {
      expect(Math.abs(city.latitude)).toBeLessThanOrEqual(90);
      expect(Math.abs(city.longitude)).toBeLessThanOrEqual(180);
      expect(city.timezone).toBeTruthy();
    }
  });

  it('looks up cities by id', () => {
    expect(DEFAULT_CITY.id).toBe('bengaluru');
    expect(findPopularById('new-delhi')?.name).toBe('New Delhi');
    expect(findPopularById('atlantis')).toBeUndefined();
    expect(findPopularById(null)).toBeUndefined();

    const place = popularCityToPlace(DEFAULT_CITY);
    expect(place).not.toHaveProperty('region');
    expect(place).not.toHaveProperty('aliases');
    expect(place.name).toBe('Bengaluru');
  });

  it('matches geocoder results to curated cities, including aliases', () => {
    expect(matchPopular('Bangalore', 'IN')?.id).toBe('bengaluru');
    expect(matchPopular('bangalore', 'in', 12.97, 77.59)?.id).toBe('bengaluru');
    expect(matchPopular('Bangalore', 'IN', 28.6, 77.2)).toBeUndefined();
    expect(matchPopular('Bangalore', 'US')).toBeUndefined();
    expect(matchPopular('Mumbai', 'IN')?.id).toBe('mumbai');
    expect(matchPopular('Paris', 'FR')).toBeUndefined();
  });

  it('builds a readable region label', () => {
    expect(placeRegion(popularCityToPlace(POPULAR_CITIES[0]))).toBe('Karnataka, India');
    expect(placeRegion(popularCityToPlace(POPULAR_CITIES.find((city) => city.id === 'singapore')!))).toBe('Singapore');
    expect(placeRegion({ id: 'x', name: 'Paris', country: 'France', countryCode: 'FR', latitude: 0, longitude: 0 })).toBe('France');
  });
});
