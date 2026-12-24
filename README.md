# Project 04 — Live Weather Dashboard

A responsive weather dashboard built with HTML, CSS and vanilla JavaScript. It uses the free Open-Meteo Geocoding and Forecast APIs, so no API key is required.

## Features

- Search for cities around the world.
- Live current temperature and weather condition.
- Five-day forecast with daily high and low temperatures.
- Weather-code mapping with condition labels and icons.
- Loading, empty-input, city-not-found and network error states.
- Search button is disabled while data is loading.
- Remembers the last searched city with `localStorage`.
- Responsive layout for mobile and desktop.

## Project files

- `index.html` — page structure.
- `style.css` — responsive styling.
- `script.js` — API requests, validation and rendering.

## Run locally

1. Download or clone this repository.
2. Open the folder in VS Code.
3. Run `index.html` with the Live Server extension.

You can also open `index.html` directly in a modern browser, but Live Server is recommended.

## APIs used

- Geocoding: `https://geocoding-api.open-meteo.com/v1/search`
- Forecast: `https://api.open-meteo.com/v1/forecast`

## Publish with GitHub Pages

1. Create a new GitHub repository, for example `live-weather-dashboard`.
2. Upload `index.html`, `style.css`, `script.js` and `README.md` to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the `main` branch and `/ (root)` folder, then save.
6. Wait for GitHub Pages to publish your website. Your live URL will appear in the Pages section.

## Error handling

The app checks `response.ok` before parsing API responses. It shows a friendly message for empty input, unknown cities and failed API/network requests. The search button is disabled during loading to prevent duplicate submissions.

## Credits

Weather data provided by [Open-Meteo](https://open-meteo.com/).
