# Davao Jeepney Route Guide

A mobile-first React, Vite, Tailwind CSS, and Leaflet guide for exploring jeepney routes around Davao City.

## Run locally

Install Node.js 20 or later, then run:

```sh
npm install
npm run dev
```

Create a production bundle with `npm run build` and preview it with `npm run preview`.

## Add routes

Route definitions live in [`src/data/routes.json`](src/data/routes.json). Add an object with an `id`, display `name`, jeepney `signboard`, unique high-contrast `color`, `type` (`traditional`, `modern`, or `both`), an array of useful `landmarks`, and a `coordinates` array of `[latitude, longitude]` pairs. The map draws each array as a Leaflet polyline. For a more detailed route, replace the sample coordinate array with the ordered coordinate pairs from your GeoJSON LineString (GeoJSON uses `[longitude, latitude]`, so reverse each pair when copying it here). Keep route landmark names consistent to let the trip planner find transfer points shared by multiple routes.

Place autocomplete suggestions and their map coordinates are in the `places` array near the top of `src/App.jsx`. Add a matching place there when a new route introduces a destination that should be searchable.

The seed lines are illustrative route corridors, not official GPS traces. Fare estimates use the 2026 rates and discount assumptions supplied in the project brief; confirm posted fare matrices when travelling.
