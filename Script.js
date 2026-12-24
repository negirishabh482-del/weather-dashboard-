const API = {
  geocode: "https://geocoding-api.open-meteo.com/v1/search",
  forecast: "https://api.open-meteo.com/v1/forecast",
};

const WEATHER_CODES = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  56: "Light freezing drizzle",
  57: "Dense freezing drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snow",
  73: "Moderate snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  85: "Slight snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with slight hail",
  99: "Thunderstorm with heavy hail",
};

function weatherLabel(code) {
  return WEATHER_CODES[code] || "Unknown condition";
}

const form = document.getElementById("form");
const cityInput = document.getElementById("city");
const searchBtn = document.getElementById("searchBtn");
const statusEl = document.getElementById("status");
const currentCard = document.getElementById("currentCard");
const forecastSection = document.getElementById("forecastSection");
const forecastGrid = document.getElementById("forecastGrid");
const cityNameEl = document.getElementById("cityName");
const cityCountryEl = document.getElementById("cityCountry");
const currentTempEl = document.getElementById("currentTemp");
const currentConditionEl = document.getElementById("currentCondition");

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = "status" + (type ? " " + type : "");
}

function setLoading(isLoading) {
  searchBtn.disabled = isLoading;
  cityInput.disabled = isLoading;
  if (isLoading) {
    setStatus("Loading...", "loading");
  }
}

async function findCity(name) {
  const url = API.geocode + "?count=1&name=" + encodeURIComponent(name);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("The search service is not responding.");
  }
  const data = await res.json();
  if (!data.results || data.results.length === 0) {
    throw new Error("City not found. Please check the spelling.");
  }
  const c = data.results[0];
  return {
    name: c.name,
    country: c.country || "",
    lat: c.latitude,
    lon: c.longitude,
  };
}

async function getWeather(lat, lon) {
  const url =
    API.forecast +
    "?latitude=" + lat +
    "&longitude=" + lon +
    "&current=temperature_2m,weather_code" +
    "&daily=temperature_2m_max,temperature_2m_min,weather_code" +
    "&forecast_days=5" +
    "&timezone=auto";
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("Could not load the forecast. Please try again.");
  }
  return res.json();
}

function renderCurrent(city, weather) {
  cityNameEl.textContent = city.name;
  cityCountryEl.textContent = city.country;
  currentTempEl.textContent = Math.round(weather.current.temperature_2m);
  currentConditionEl.textContent = weatherLabel(weather.current.weather_code);
  currentCard.classList.remove("hidden");
}

function renderForecast(weather) {
  forecastGrid.innerHTML = "";
  const daily = weather.daily;
  if (!daily || !daily.time) return;

  for (let i = 0; i < daily.time.length; i++) {
    const date = new Date(daily.time[i] + "T00:00:00");

    const card = document.createElement("div");
    card.className = "forecast-card";

    const dateEl = document.createElement("p");
    dateEl.className = "forecast-date";
    dateEl.textContent = date.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });

    const condEl = document.createElement("p");
    condEl.className = "forecast-condition";
    condEl.textContent = weatherLabel(daily.weather_code[i]);

    const tempsEl = document.createElement("p");
    tempsEl.className = "forecast-temps";

    const maxSpan = document.createElement("span");
    maxSpan.className = "max";
    maxSpan.textContent = Math.round(daily.temperature_2m_max[i]) + "°";

    const minSpan = document.createElement("span");
    minSpan.className = "min";
    minSpan.textContent = Math.round(daily.temperature_2m_min[i]) + "°";

    tempsEl.appendChild(maxSpan);
    tempsEl.appendChild(document.createTextNode(" / "));
    tempsEl.appendChild(minSpan);

    card.appendChild(dateEl);
    card.appendChild(condEl);
    card.appendChild(tempsEl);
    forecastGrid.appendChild(card);
  }

  forecastSection.classList.remove("hidden");
}

function hideResults() {
  currentCard.classList.add("hidden");
  forecastSection.classList.add("hidden");
}

async function handleSearch(cityName) {
  const name = cityName.trim();

  if (!name) {
    hideResults();
    setStatus("Please type a city name.", "error");
    return;
  }

  setLoading(true);
  hideResults();

  try {
    const city = await findCity(name);
    const weather = await getWeather(city.lat, city.lon);

    renderCurrent(city, weather);
    renderForecast(weather);

    try {
      localStorage.setItem("lastCity", name);
    } catch (e) {}

    setStatus("Showing weather for " + city.name + ", " + city.country);
  } catch (err) {
    hideResults();
    if (err && err.message) {
      setStatus(err.message, "error");
    } else {
      setStatus("Network problem. Please check your connection.", "error");
    }
  } finally {
    setLoading(false);
  }
}

form.addEventListener("submit", function (e) {
  e.preventDefault();
  handleSearch(cityInput.value);
});

(function init() {
  let lastCity = "";
  try {
    lastCity = localStorage.getItem("lastCity") || "";
  } catch (e) {
    lastCity = "";
  }

  if (lastCity) {
    cityInput.value = lastCity;
    handleSearch(lastCity);
  } else {
    setStatus("Type a city name above to get started.");
  }
})();
