# SkyCast — Pro Weather Dashboard

A responsive weather app built with HTML, CSS and vanilla JavaScript. Uses Open-Meteo's free Geocoding and Forecast APIs; no API key is needed.

## Features
- Current conditions and five-day forecast
- City autocomplete suggestions
- Use browser location (permission-based)
- Favorite cities and last searched city saved locally
- 10-minute weather cache to reduce repeat requests
- Loading skeleton, friendly errors, retry/refresh
- Responsive glass UI, subtle animations and reduced-motion support
- Safe DOM rendering with `textContent`, input length checks, URL encoding, request cancellation and storage fallbacks

## Run
Open `index.html` in a modern browser or use VS Code Live Server.

## Publish
Upload `index.html`, `style.css`, `script.js`, and `README.md` to the root of a GitHub repository. Go to **Settings → Pages → Deploy from a branch**, select `main` and `/ (root)`, then save.

## APIs
- Geocoding: https://geocoding-api.open-meteo.com/v1/search
- Forecast: https://api.open-meteo.com/v1/forecast

## Security and privacy notes
- No API key, password, or secret is stored in the frontend.
- Weather requests are made only to the fixed Open-Meteo API endpoints.
- City names are URL-encoded and user-facing content is rendered as text, not injected HTML.
- Browser location is requested only after the user presses the location button.
- Favorites and recent city are stored in the browser's localStorage. They are not sent to a server.
- This is a static frontend project; it does not include user accounts, server-side authentication, or a backend security layer.
- Use HTTPS hosting (GitHub Pages provides HTTPS). Avoid adding private keys or credentials to repository files.
