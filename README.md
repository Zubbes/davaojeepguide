# Davao Jeepney Route Guide

A mobile-first React, Vite, Tailwind CSS, and Leaflet guide for exploring 52 jeepney route variants around Davao City. Route geometry follows the route lines published by [Commute Davao](https://commutedavao.com/); the muted OpenStreetMap basemap needs no API key.

## Run locally

Install Node.js 20 or later, then run:

```sh
npm install
npm run dev
```

Create a production bundle with `npm run build` and preview it with `npm run preview`.

## Add routes

Route definitions live in [`src/data/routes.json`](src/data/routes.json). Each entry has an `id`, display `name`, jeepney `signboard`, route `color`, `type` (`traditional`, `modern`, or `both`), `landmarks`, and `coordinates` as `[latitude, longitude]` pairs. The map draws each array as a Leaflet polyline. For a new GeoJSON LineString, reverse each coordinate pair because GeoJSON uses `[longitude, latitude]`. Keep shared landmark names consistent so the trip planner can find transfers between routes.

Place autocomplete suggestions and their map coordinates are in the `places` array near the top of `src/App.jsx`. Route endpoints are added to autocomplete from the route data automatically. Add a curated place entry when you want a more familiar landmark name or a better point on the map.

Fare estimates use the 2026 rates and discount assumptions supplied in the project brief; confirm posted fare matrices when travelling.
