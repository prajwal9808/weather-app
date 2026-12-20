import type { Place, PopularCity } from '../types';

export const POPULAR_CITIES: PopularCity[] = [
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    admin1: 'Karnataka',
    country: 'India',
    countryCode: 'IN',
    latitude: 12.9719,
    longitude: 77.5937,
    timezone: 'Asia/Kolkata',
    region: 'india',
    aliases: ['bangalore', 'bengaluru'],
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    admin1: 'Maharashtra',
    country: 'India',
    countryCode: 'IN',
    latitude: 19.076,
    longitude: 72.8777,
    timezone: 'Asia/Kolkata',
    region: 'india',
    aliases: ['bombay', 'mumbai'],
  },
  {
    id: 'new-delhi',
    name: 'New Delhi',
    admin1: 'Delhi',
    country: 'India',
    countryCode: 'IN',
    latitude: 28.6139,
    longitude: 77.209,
    timezone: 'Asia/Kolkata',
    region: 'india',
    aliases: ['delhi', 'new delhi'],
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    admin1: 'Telangana',
    country: 'India',
    countryCode: 'IN',
    latitude: 17.385,
    longitude: 78.4867,
    timezone: 'Asia/Kolkata',
    region: 'india',
  },
  {
    id: 'chennai',
    name: 'Chennai',
    admin1: 'Tamil Nadu',
    country: 'India',
    countryCode: 'IN',
    latitude: 13.0827,
    longitude: 80.2707,
    timezone: 'Asia/Kolkata',
    region: 'india',
    aliases: ['madras', 'chennai'],
  },
  {
    id: 'kolkata',
    name: 'Kolkata',
    admin1: 'West Bengal',
    country: 'India',
    countryCode: 'IN',
    latitude: 22.5726,
    longitude: 88.3639,
    timezone: 'Asia/Kolkata',
    region: 'india',
    aliases: ['calcutta', 'kolkata'],
  },
  {
    id: 'pune',
    name: 'Pune',
    admin1: 'Maharashtra',
    country: 'India',
    countryCode: 'IN',
    latitude: 18.5204,
    longitude: 73.8567,
    timezone: 'Asia/Kolkata',
    region: 'india',
  },
  {
    id: 'jaipur',
    name: 'Jaipur',
    admin1: 'Rajasthan',
    country: 'India',
    countryCode: 'IN',
    latitude: 26.9124,
    longitude: 75.7873,
    timezone: 'Asia/Kolkata',
    region: 'india',
  },
  {
    id: 'panaji',
    name: 'Panaji',
    admin1: 'Goa',
    country: 'India',
    countryCode: 'IN',
    latitude: 15.4909,
    longitude: 73.8278,
    timezone: 'Asia/Kolkata',
    region: 'india',
    aliases: ['panaji', 'panjim', 'goa'],
  },
  {
    id: 'srinagar',
    name: 'Srinagar',
    admin1: 'Jammu and Kashmir',
    country: 'India',
    countryCode: 'IN',
    latitude: 34.0837,
    longitude: 74.7973,
    timezone: 'Asia/Kolkata',
    region: 'india',
  },
  {
    id: 'singapore',
    name: 'Singapore',
    country: 'Singapore',
    countryCode: 'SG',
    latitude: 1.3521,
    longitude: 103.8198,
    timezone: 'Asia/Singapore',
    region: 'world',
  },
  {
    id: 'dubai',
    name: 'Dubai',
    admin1: 'Dubai',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    latitude: 25.2048,
    longitude: 55.2708,
    timezone: 'Asia/Dubai',
    region: 'world',
  },
  {
    id: 'london',
    name: 'London',
    admin1: 'England',
    country: 'United Kingdom',
    countryCode: 'GB',
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: 'Europe/London',
    region: 'world',
  },
  {
    id: 'new-york',
    name: 'New York',
    admin1: 'New York',
    country: 'United States',
    countryCode: 'US',
    latitude: 40.7128,
    longitude: -74.006,
    timezone: 'America/New_York',
    region: 'world',
    aliases: ['new york', 'nyc', 'new york city'],
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    admin1: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
    region: 'world',
  },
  {
    id: 'sydney',
    name: 'Sydney',
    admin1: 'New South Wales',
    country: 'Australia',
    countryCode: 'AU',
    latitude: -33.8688,
    longitude: 151.2093,
    timezone: 'Australia/Sydney',
    region: 'world',
  },
];

export const DEFAULT_CITY: PopularCity = POPULAR_CITIES[0];

export const EXPLORE_CITY_IDS = POPULAR_CITIES.map((city) => city.id);

export function findPopularById(id: string | null | undefined): PopularCity | undefined {
  if (!id) return undefined;
  return POPULAR_CITIES.find((city) => city.id === id);
}

export function popularCityToPlace(city: PopularCity): Place {
  const { region: _region, aliases: _aliases, ...place } = city;
  return place;
}

/**
 * Matches a geocoder result against our curated list so that names stay
 * consistent (e.g. "Bengaluru" instead of "Bangalore") and comparisons work.
 */
export function matchPopular(
  name: string,
  countryCode: string,
  latitude?: number,
  longitude?: number,
): PopularCity | undefined {
  const normalized = name.trim().toLowerCase();
  return POPULAR_CITIES.find((city) => {
    if (city.countryCode !== countryCode.toUpperCase()) return false;
    const names = [city.name.toLowerCase(), ...(city.aliases ?? [])];
    if (!names.includes(normalized)) return false;
    if (typeof latitude === 'number' && typeof longitude === 'number') {
      return Math.abs(city.latitude - latitude) < 1.2 && Math.abs(city.longitude - longitude) < 1.2;
    }
    return true;
  });
}

export function placeRegion(place: Place): string {
  const parts: string[] = [];
  if (place.admin1 && place.admin1.toLowerCase() !== place.name.toLowerCase()) parts.push(place.admin1);
  if (place.country && place.country.toLowerCase() !== place.name.toLowerCase()) parts.push(place.country);
  return parts.join(', ') || place.country || 'Location';
}
