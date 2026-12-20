# SKY CRED

**SKY CRED** is a weather application that transforms complex weather data into simple, timely and engaging insights, helping users understand weather conditions and make better everyday decisions.

> Know what the weather means for your day, not just what the temperature is.

## Product Brief (V1)

- **Primary persona:** Everyday Weather User (students, working professionals, travellers, outdoor planners)
- **Core experience:** Three critical user journeys
  1. **Check weather conditions** — search a location and view accurate, up-to-date weather (temperature, feels-like, humidity, wind speed, UV index)
  2. **Understand weather suitability** — credit-score-inspired weather assessment (0–100) with bands, factors and activity suitability
  3. **Explore weather across locations** — compare conditions in popular cities
- **Explicitly out of scope (V1):** user registration/login, social sharing, advanced meteorological analytics, historical weather analysis, severe weather prediction and emergency alerts, travel itinerary planning, user-generated content, paid subscriptions, native mobile apps

## Tech stack

- React 19 + TypeScript + Vite
- [Open-Meteo](https://open-meteo.com/) API — geocoding, forecast and air quality (no API key required)
- Lucide React icons, Fontsource (Manrope, Instrument Serif)
- Deployed on Vercel as a static site

## Getting started

```bash
# Install dependencies
npm install

# Run the dev server
npm run dev

# Build for production
npm run build

# Preview the production build locally
npm run preview
```

## Deployment

Push to GitHub, then import the repository in Vercel. It is detected as a Vite app and deploys as a static site with zero configuration.

## Data sources

Weather data is provided by [Open-Meteo](https://open-meteo.com/) (no API key required for non-commercial use). SKY CRED V1 is intended for everyday planning only — it does not provide severe weather predictions or emergency alert systems.
