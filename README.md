# SKY CRED

**Weather, rated for your day.**

SKY CRED turns raw weather data into a simple, timely answer: *is today a good day for the things you want to do?* It does this with **SkyScore** — a 0–100 suitability rating inspired by credit scores — alongside a clear read of current conditions, a plain-language decode of your day, and a way to explore and compare the weather in popular cities.

> Built for everyday weather users: students commuting, professionals planning the day, travellers, and outdoor planners.

## What you can do

### 1. Check conditions
- Search any city, town or region (debounced geocoding with keyboard navigation, recent searches and quick picks)
- Use **Near me** to detect your location, or jump straight to one of 16 popular cities
- See temperature, feels-like, daily high/low, humidity, wind, gusts, UV, visibility, pressure, cloud cover, sunrise/sunset and air quality
- Switch between **°C / km/h** and **°F / mph**
- Browse a 24-hour strip and a 7-day outlook with a score for each day

### 2. Understand suitability with SkyScore
- **0–100 score** with five intuitive bands — Excellent, Good, Fair, Poor, Unfavourable
- **Five weighted factors:** Comfort (30%), Rain risk (25%), Wind (15%), UV index (15%), Air quality (15%)
- **Plain-language verdict and summary** that explain the number, not just report it
- **“The day, decoded”** — practical guidance for outdoor plans, commuting, a run or cycle, and an evening out
- **How SkyScore works** section inside the app that shows the scale, weights and caps
- SkyScore is a planning aid, not a medical or safety service

### 3. Explore and compare cities
- 16 popular cities (10 in India, 6 international) with live scores, conditions and local time
- Highlights for the top pick, warmest and coolest city right now
- Filter by region and sort by SkyScore, temperature or name
- Select up to 4 cities to compare side by side, with the stronger value highlighted in every row

## How SkyScore is calculated

Each factor gets a 0–100 sub-score from piecewise-linear comfort curves, then the weighted total is rounded.

| Factor | Weight | What it looks at |
| --- | --- | --- |
| Comfort | 30% | Apparent temperature (“feels like”), judged against a comfortable band around 21–27°C |
| Rain risk | 25% | Maximum rain chance in the next 6 hours, current precipitation and the current weather code |
| Wind | 15% | Sustained wind speed, with an extra penalty for strong gusts |
| UV index | 15% | Current UV index (daily scores use the day’s maximum) |
| Air quality | 15% | US AQI; falls back to visibility when AQI is unavailable |

**Bands**

| Band | Range |
| --- | --- |
| Excellent | 85–100 |
| Good | 70–84 |
| Fair | 50–69 |
| Poor | 30–49 |
| Unfavourable | 0–29 |

**Caps** keep a single serious problem from being averaged away:

- Thunderstorm in the area → score capped at **45**
- Heavy rain (rain sub-score ≤ 25) → capped at **45**
- Extreme temperature (comfort sub-score ≤ 20) → capped at **45**
- Unhealthy air (US AQI ≥ 150) → capped at **69**
- Very unhealthy air (US AQI ≥ 200) → capped at **35**

Daily outlook scores use daytime apparent highs, the day’s maximum rain chance and precipitation total, maximum wind, maximum UV and the current AQI. The “day decoded” activities combine these factors with rain timing and air quality; they are heuristics designed to be helpful, not prescriptive.

## Tech stack

- **React 19**, **TypeScript**, **Vite 8**
- **Vitest** for unit tests
- Hand-written CSS (no UI framework), self-hosted **Manrope** and **Instrument Serif** via Fontsource
- **lucide-react** icons
- 100% client-side static site — no backend, no API keys, no accounts

## Data sources

- [Open-Meteo](https://open-meteo.com/) — geocoding, forecast, and air-quality APIs (free for non-commercial use, no API key)
- [BigDataCloud](https://www.bigdatacloud.com/) reverse geocoding — resolves coordinates from “Near me” to a place name

Weather responses are cached in memory for a few minutes per location. Recent searches, unit preference and selected cities are stored only in your browser’s `localStorage`; location coordinates are kept in the URL so a view can be shared or bookmarked.

## Getting started

Requires Node.js 20+.

```bash
npm install
npm run dev       # start the Vite dev server (http://localhost:5173)
npm test          # run the unit tests
npm run build     # type-check and build for production into dist/
npm run preview   # serve the production build locally
```

> On Windows PowerShell with a restricted execution policy, use `npm.cmd` / `npx.cmd` instead of `npm` / `npx`.

## Project structure

```
src/
  App.tsx                 app shell, state, URL + localStorage sync, geolocation, compare
  components/             header, hero, score card + gauge, activity cards, hourly, weekly,
                          conditions, sun arc, method section, search, explore cards, tray, modal, toast
  lib/
    score.ts              SkyScore factors, bands, curves and caps
    derive.ts             builds the sky report, daily outlook, hourly points, sun info, activities
    weather.ts            weather-code labels, sky themes, AQI/UV/humidity descriptions
    api.ts                Open-Meteo + BigDataCloud fetch helpers with short-lived caches
    cities.ts             curated popular cities and matching helpers
    format.ts             units, time, date and text formatting
    *.test.ts             unit tests for the scoring and derivation logic
  styles/                 base tokens, today view, cards, search/explore, overlays and responsive rules
  index.css               entry stylesheet importing the files above
```

## Deployment

The app is a static single-page site. `vercel.json` sets long-lived caching for hashed assets and rewrites all other routes to `index.html`.

```bash
npm run build
npx vercel deploy --prod
```

Or import the repository in Vercel; it is detected as a Vite project. No environment variables are needed.

## Scope (V1)

**In scope:** current conditions, SkyScore suitability, activity guidance, 24-hour and 7-day outlook, city exploration and comparison, metric/imperial units, “Near me”.

**Out of scope for V1:** accounts and login, social sharing or community reporting, advanced meteorological analytics, historical weather, severe-weather prediction or emergency alerts, travel itinerary planning, user-generated content, payments, native mobile apps.

SKY CRED is intended for everyday planning. For severe weather, always follow official local warnings and emergency guidance.
