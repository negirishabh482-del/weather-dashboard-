const GEOCODING_API = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_API = "https://api.open-meteo.com/v1/forecast";

const form = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchButton = document.getElementById("search-button");
const statusMessage = document.getElementById("status");
const weatherContent = document.getElementById("weather-content");
const forecastGrid = document.getElementById("forecast-grid");

const weatherCodes = {
  0: { label: "Clear sky", icon: "☀" },
  1: { label: "Mainly clear", icon: "🌤" },
  2: { label: "Partly cloudy", icon: "⛅" },
  3: { label: "Overcast", icon: "☁" },
  45: { label: "Fog", icon: "〰" },
  48: { label: "Depositing rime fog", icon: "〰" },
  51: { label: "Light drizzle", icon: "🌦" },
  53: { label: "Moderate drizzle", icon: "🌦" },
  55: { label: "Dense drizzle", icon: "🌧" },
  56: { label: "Freezing drizzle", icon: "🌧" },
  57: { label: "Heavy freezing drizzle", icon: "🌧" },
  61: { label: "Slight rain", icon: "🌦" },
  63: { label: "Moderate rain", icon: "🌧" },
  65: { label: "Heavy rain", icon: "🌧" },
  66: { label: "Freezing rain", icon: "🌧" },
  67: { label: "Heavy freezing rain", icon: "🌧" },
  71: { label: "Slight snowfall", icon: "🌨" },
  73: { label: "Moderate snowfall", icon: "❄" },
  75: { label: "Heavy snowfall", icon: "❄" },
  77: { label: "Snow grains", icon: "❄" },
  80: { label: "Slight rain showers", icon: "🌦" },
  81: { label: "Moderate rain showers", icon: "🌧" },
  82: { label: "Violent rain showers", icon: "⛈" },
  85: { label: "Slight snow showers", icon: "🌨" },
  86: { label: "Heavy snow showers", icon: "🌨" },
  95: { label: "Thunderstorm", icon: "⛈" },
  96: { label: "Thunderstorm with hail", icon: "⛈" },
  99: { label: "Thunderstorm with heavy hail", icon: "⛈" }
};

function getWeatherInfo(code) {
  return weatherCodes[code] || { label: "Unknown conditions", icon: "☁" };
}

async function findCity(name) {
  const url = `${GEOCODING_API}?count=1&language=en&format=json&name=${encodeURIComponent(name)}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("The city search service is not responding. Please try again.");
  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error("City not found. Check the spelling and try again.");
  }

  const city = data.results[0];
  return {
    name: city.name,
    country: city.country || "",
    latitude: city.latitude,
    longitude: city.longitude
  };
}

async function getWeather(latitude, longitude) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: "temperature_2m,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days: "5",
    timezone: "auto"
  });

  const response = await fetch(`${FORECAST_API}?${params}`);
  if (!response.ok) throw new Error("Could not load the weather forecast. Please try again.");
  return response.json();
}

function formatDate(dateString, options) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString(undefined, options);
}

function setStatus(message, type = "") {
  statusMessage.textContent = message;
  statusMessage.className = `status ${type}`.trim();
}

function renderCurrentWeather(city, weather) {
  const current = weather.current;
  const today = weather.daily;
  const info = getWeatherInfo(current.weather_code);

  document.getElementById("location-name").textContent =
    `${city.name}${city.country ? `, ${city.country}` : ""}`;
  document.getElementById("current-date").textContent =
    formatDate(current.time.slice(0, 10), { weekday: "long", day: "numeric", month: "long" });
  document.getElementById("current-icon").textContent = info.icon;
  document.getElementById("current-temperature").textContent = `${Math.round(current.temperature_2m)}°`;
  document.getElementById("current-condition").textContent = info.label;
  document.getElementById("feels-note").textContent = "Current temperature";
  document.getElementById("today-high").textContent = `${Math.round(today.temperature_2m_max[0])}°`;
  document.getElementById("today-low").textContent = `${Math.round(today.temperature_2m_min[0])}°`;
  document.getElementById("coordinates").textContent =
    `${city.latitude.toFixed(2)}, ${city.longitude.toFixed(2)}`;
}

function renderForecast(daily) {
  forecastGrid.replaceChildren();

  daily.time.forEach((date, index) => {
    const info = getWeatherInfo(daily.weather_code[index]);
    const card = document.createElement("article");
    card.className = "forecast-card";

    const day = document.createElement("p");
    day.className = "forecast-day";
    day.textContent = index === 0 ? "Today" : formatDate(date, { weekday: "short" });

    const icon = document.createElement("div");
    icon.className = "forecast-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = info.icon;

    const condition = document.createElement("p");
    condition.className = "forecast-condition";
    condition.textContent = info.label;

    const temps = document.createElement("div");
    temps.className = "forecast-temps";
    const high = document.createElement("strong");
    high.textContent = `${Math.round(daily.temperature_2m_max[index])}°`;
    const low = document.createElement("span");
    low.textContent = `${Math.round(daily.temperature_2m_min[index])}°`;

    temps.append(high, low);
    card.append(day, icon, condition, temps);
    forecastGrid.append(card);
  });
}

async function searchWeather(cityName) {
  const trimmedName = cityName.trim();
  if (!trimmedName) {
    setStatus("Please type a city name before searching.", "error");
    cityInput.focus();
    return;
  }

  searchButton.disabled = true;
  searchButton.textContent = "Loading…";
  weatherContent.hidden = true;
  setStatus("Finding your city and fetching live weather…");

  try {
    const city = await findCity(trimmedName);
    const weather = await getWeather(city.latitude, city.longitude);

    renderCurrentWeather(city, weather);
    renderForecast(weather.daily);
    weatherContent.hidden = false;
    setStatus(`Weather updated for ${city.name}.`);
    localStorage.setItem("skycast-last-city", city.name);
  } catch (error) {
    setStatus(error.message || "Network problem. Check your connection and try again.", "error");
  } finally {
    searchButton.disabled = false;
    searchButton.innerHTML = 'Search <span aria-hidden="true">→</span>';
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  searchWeather(cityInput.value);
});

// Restore the last searched city without making repeated API calls while typing.
const lastCity = localStorage.getItem("skycast-last-city");
if (lastCity) {
  cityInput.value = lastCity;
  searchWeather(lastCity);
}
