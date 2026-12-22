const FAV_KEY = "souss_meteo_favoris";

const cityTitleEl = document.querySelector("#city-title");
const dateEl = document.querySelector("#current-date");
const timeEl = document.querySelector("#local-time");
const iconEl = document.querySelector("#weather-icon");
const conditionEl = document.querySelector("#condition-text");
const tempEl = document.querySelector("#temperature");
const feelsLikeEl = document.querySelector("#feels-like");
const sunriseEl = document.querySelector("#sunrise");
const sunsetEl = document.querySelector("#sunset");
const dayLengthEl = document.querySelector("#day-length");
const rainChanceEl = document.querySelector("#rain-chance");
const humidityEl = document.querySelector("#humidity");
const windEl = document.querySelector("#wind");
const statusEl = document.querySelector("#status");
const forecastListEl = document.querySelector("#forecast-list");
const favBtn = document.querySelector("#fav-btn");
const favoritesListEl = document.querySelector("#favorites-list");
const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");
const bgBtn = document.querySelector("#bg-btn");

const BACKGROUNDS = [
  "url('./meteo.jpg')",
  "url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80')",
  "url('https://images.unsplash.com/photo-1504386106331-3e4e71712b38?auto=format&fit=crop&w=1600&q=80')",
  "url('https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1600&q=80')"
];
let bgIndex = 0;

let currentCity = { name: "Belfaa", country: "Maroc", lat: 30.0444, lon: -9.5564 };
let favorites = JSON.parse(localStorage.getItem(FAV_KEY)) || [];

function setEtat(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}

function getWeatherInfo(code) {
  if (code === 0) return { icon: "☀️", label: "Ensoleillé" };
  if (code <= 2) return { icon: "⛅", label: "Partiellement nuageux" };
  if (code === 3) return { icon: "☁️", label: "Nuageux" };
  if (code <= 48) return { icon: "🌫️", label: "Brouillard" };
  if (code <= 67) return { icon: "🌧️", label: "Pluie" };
  if (code <= 82) return { icon: "🌦️", label: "Averses" };
  return { icon: "⛈️", label: "Orage" };
}

function setWeatherBackground(code, cityName) {
  let weatherKey;
  let index;
  if (code === 0) {
    weatherKey = "sunny";
    index = 3;
  } else if (code <= 2) {
    weatherKey = "partly-cloudy";
    index = 1;
  } else if (code <= 48) {
    weatherKey = "fog";
    index = 0;
  } else if (code <= 67) {
    weatherKey = "rain";
    index = 2;
  } else {
    weatherKey = "storm";
    index = 2;
  }

  const cityKey = cityName.toLowerCase().trim();
  let lock = 0;
  for (let i = 0; i < cityKey.length; i++) {
    lock = (lock * 31 + cityKey.charCodeAt(i)) >>> 0;
  }

  const cityImage = `https://loremflickr.com/1600/900/${encodeURIComponent(cityKey)},${weatherKey}?lock=${lock}`;
  bgIndex = index;
  document.body.style.backgroundImage = `url('${cityImage}'), ${BACKGROUNDS[bgIndex]}`;
}

function formatHour(isoString) {
  return isoString ? isoString.slice(11, 16) : "--:--";
}

function formatDayLength(sunriseIso, sunsetIso) {
  if (!sunriseIso || !sunsetIso) return "--h --m";
  const diffMs = new Date(sunsetIso) - new Date(sunriseIso);
  const totalMin = Math.floor(diffMs / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

function creerCartePrevision(dayData) {
  const card = document.createElement("article");
  card.className = "forecast-day-card";

  const d = new Date(dayData.date);
  const dayName = document.createElement("span");
  dayName.className = "f-day";
  dayName.textContent = d.toLocaleDateString("fr-FR", { weekday: "short" });

  const dateText = document.createElement("span");
  dateText.className = "f-date";
  dateText.textContent = d.toLocaleDateString("fr-FR", { month: "short", day: "numeric" });

  const icon = document.createElement("span");
  icon.className = "f-icon";
  icon.textContent = getWeatherInfo(dayData.code).icon;

  const maxT = document.createElement("span");
  maxT.className = "f-max";
  maxT.textContent = `${Math.round(dayData.max)}°`;

  const minT = document.createElement("span");
  minT.className = "f-min";
  minT.textContent = `${Math.round(dayData.min)}°`;

  card.append(dayName, dateText, icon, maxT, minT);
  return card;
}

function renderFavorites() {
  favoritesListEl.innerHTML = "";
  if (favorites.length === 0) {
    const empty = document.createElement("span");
    empty.className = "empty-msg";
    empty.textContent = "Aucune ville";
    favoritesListEl.appendChild(empty);
    return;
  }

  favorites.forEach((city) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "fav-chip";
    chip.textContent = city.name;
    chip.addEventListener("click", () => {
      currentCity = city;
      chargerMeteo(city.name, city.country, city.lat, city.lon);
    });
    favoritesListEl.appendChild(chip);
  });
}

function updateFavButton() {
  const isFav = favorites.some((c) => c.name.toLowerCase() === currentCity.name.toLowerCase());
  favBtn.textContent = isFav ? "♥" : "♡";
}

async function chargerMeteo(name, country, lat, lon) {
  setEtat("Chargement en cours...");
  forecastListEl.innerHTML = "";

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max` +
    `&timezone=auto&forecast_days=7`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    const info = getWeatherInfo(data.current.weather_code);
    setWeatherBackground(data.current.weather_code, name);

    cityTitleEl.textContent = `📍 ${name}${country ? ", " + country : ""}`;

    const now = new Date();
    dateEl.textContent = now.toLocaleDateString("fr-FR", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    });
    timeEl.textContent = now.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: data.timezone
    });

    iconEl.textContent = info.icon;
    conditionEl.textContent = info.label;
    tempEl.textContent = `${Math.round(data.current.temperature_2m)}°C`;
    feelsLikeEl.textContent = `Feels like ${Math.round(data.current.apparent_temperature)}°C`;

    const sunrise = data.daily.sunrise[0];
    const sunset = data.daily.sunset[0];
    sunriseEl.textContent = formatHour(sunrise);
    sunsetEl.textContent = formatHour(sunset);
    dayLengthEl.textContent = formatDayLength(sunrise, sunset);

    const rain = data.daily.precipitation_probability_max?.[0] ?? 0;
    rainChanceEl.textContent = `💧 ${rain}%`;
    humidityEl.textContent = `💦 ${Math.round(data.current.relative_humidity_2m)}%`;
    windEl.textContent = `💨 ${Math.round(data.current.wind_speed_10m)} km/h`;

    for (let i = 0; i < data.daily.time.length; i++) {
      forecastListEl.appendChild(
        creerCartePrevision({
          date: data.daily.time[i],
          code: data.daily.weather_code[i],
          max: data.daily.temperature_2m_max[i],
          min: data.daily.temperature_2m_min[i]
        })
      );
    }

    setEtat("");
    updateFavButton();
  } catch (err) {
    console.error(err);
    setEtat("Erreur lors du chargement de la météo.", true);
  }
}

async function rechercherVille(query) {
  setEtat("Recherche de la ville...");
  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=fr&format=json`;
    const res = await fetch(geoUrl);
    if (!res.ok) throw new Error("Erreur geocoding");

    const data = await res.json();
    if (!data.results || data.results.length === 0) {
      setEtat(`Ville "${query}" introuvable.`, true);
      return;
    }

    const place = data.results[0];
    currentCity = {
      name: place.name,
      country: place.country || "",
      lat: place.latitude,
      lon: place.longitude
    };
    chargerMeteo(currentCity.name, currentCity.country, currentCity.lat, currentCity.lon);
  } catch (err) {
    console.error(err);
    setEtat("Impossible de rechercher cette ville.", true);
  }
}

document.querySelectorAll(".city-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentCity = {
      name: btn.dataset.city,
      country: "Maroc",
      lat: Number(btn.dataset.lat),
      lon: Number(btn.dataset.lon)
    };
    chargerMeteo(currentCity.name, currentCity.country, currentCity.lat, currentCity.lon);
  });
});

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = searchInput.value.trim();
  if (!q) return;
  rechercherVille(q);
  searchInput.value = "";
});

favBtn.addEventListener("click", () => {
  const index = favorites.findIndex((c) => c.name.toLowerCase() === currentCity.name.toLowerCase());
  if (index >= 0) {
    favorites.splice(index, 1);
  } else {
    favorites.push(currentCity);
  }
  localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
  renderFavorites();
  updateFavButton();
});

bgBtn.addEventListener("click", () => {
  bgIndex = (bgIndex + 1) % BACKGROUNDS.length;
  document.body.style.backgroundImage = BACKGROUNDS[bgIndex];
});

renderFavorites();
chargerMeteo(currentCity.name, currentCity.country, currentCity.lat, currentCity.lon);