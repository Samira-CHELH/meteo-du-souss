// Nom utilisé pour enregistrer les villes favorites dans le stockage local du navigateur.
const FAV_KEY = "souss_meteo_favoris";

// Récupération des éléments HTML qui afficheront les données météo.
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

// Récupération des boutons et formulaires utilisés pour les interactions.
const favBtn = document.querySelector("#fav-btn");
const favoritesListEl = document.querySelector("#favorites-list");
const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");
const bgBtn = document.querySelector("#bg-btn");

// Liste des arrière-plans locaux ou distants disponibles.
const BACKGROUNDS = [
  "url('./meteo.jpg')",
  "url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80')",
  "url('https://images.unsplash.com/photo-1504386106331-3e4e71712b38?auto=format&fit=crop&w=1600&q=80')",
  "url('https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1600&q=80')"
];
// Index de l'arrière-plan actuellement affiché.
let bgIndex = 0;

// Ville affichée au démarrage de l'application.
let currentCity = { name: "Belfaa", country: "Maroc", lat: 30.0444, lon: -9.5564 };
// Chargement des favoris sauvegardés, ou tableau vide si aucun favori n'existe.
let favorites = JSON.parse(localStorage.getItem(FAV_KEY)) || [];

// Affiche un message d'état et ajoute la classe "error" seulement en cas d'erreur.
function setEtat(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}

// Convertit un code météo Open-Meteo en icône et texte compréhensible.
function getWeatherInfo(code) {
  if (code === 0) return { icon: "☀️", label: "Ensoleillé" };
  if (code <= 2) return { icon: "⛅", label: "Partiellement nuageux" };
  if (code === 3) return { icon: "☁️", label: "Nuageux" };
  if (code <= 48) return { icon: "🌫️", label: "Brouillard" };
  if (code <= 67) return { icon: "🌧️", label: "Pluie" };
  if (code <= 82) return { icon: "🌦️", label: "Averses" };
  return { icon: "⛈️", label: "Orage" };
}

// Choisit une image correspondant au temps, puis crée une image spécifique à la ville.
function setWeatherBackground(code, cityName) {
  let weatherKey;
  let index;
  // Chaque type de météo utilise un mot-clé et un arrière-plan de secours.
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

  // Normalise le nom de la ville pour générer une clé stable.
  const cityKey = cityName.toLowerCase().trim();
  let lock = 0;
  // Calcule un nombre à partir du nom pour obtenir une image constante.
  for (let i = 0; i < cityKey.length; i++) {
    lock = (lock * 31 + cityKey.charCodeAt(i)) >>> 0;
  }

  // URL de l'image de ville, avec le temps et la clé de verrouillage.
  const cityImage = `https://loremflickr.com/1600/900/${encodeURIComponent(cityKey)},${weatherKey}?lock=${lock}`;
  bgIndex = index;
  // La première image est principale; le fond de secours apparaît si elle échoue.
  document.body.style.backgroundImage = `url('${cityImage}'), ${BACKGROUNDS[bgIndex]}`;
}

// Extrait uniquement l'heure (HH:MM) d'une chaîne ISO, ou affiche une valeur vide.
function formatHour(isoString) {
  return isoString ? isoString.slice(11, 16) : "--:--";
}

// Calcule la durée du jour entre l'heure du lever et celle du coucher du soleil.
function formatDayLength(sunriseIso, sunsetIso) {
  // Retourne une valeur vide si une heure manque.
  if (!sunriseIso || !sunsetIso) return "--h --m";
  // Convertit la différence en minutes, puis sépare les heures et les minutes.
  const diffMs = new Date(sunsetIso) - new Date(sunriseIso);
  const totalMin = Math.floor(diffMs / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

// Crée une carte HTML pour une journée de prévision.
function creerCartePrevision(dayData) {
  // Création de l'article principal de la carte.
  const card = document.createElement("article");
  card.className = "forecast-day-card";

  // Conversion de la date de la prévision en objet Date.
  const d = new Date(dayData.date);

  // Ajout du nom abrégé du jour en français.
  const dayName = document.createElement("span");
  dayName.className = "f-day";
  dayName.textContent = d.toLocaleDateString("fr-FR", { weekday: "short" });

  // Ajout de la date abrégée (mois et jour).
  const dateText = document.createElement("span");
  dateText.className = "f-date";
  dateText.textContent = d.toLocaleDateString("fr-FR", { month: "short", day: "numeric" });

  // Ajout de l'icône correspondant au code météo du jour.
  const icon = document.createElement("span");
  icon.className = "f-icon";
  icon.textContent = getWeatherInfo(dayData.code).icon;

  // Ajout de la température maximale arrondie.
  const maxT = document.createElement("span");
  maxT.className = "f-max";
  maxT.textContent = `${Math.round(dayData.max)}°`;

  // Ajout de la température minimale arrondie.
  const minT = document.createElement("span");
  minT.className = "f-min";
  minT.textContent = `${Math.round(dayData.min)}°`;

  // Assemblage de tous les éléments dans la carte.
  card.append(dayName, dateText, icon, maxT, minT);
  return card;
}

// Affiche la liste des villes favorites dans la page.
function renderFavorites() {
  // Vide la liste avant de la reconstruire.
  favoritesListEl.innerHTML = "";

  // Affiche un message si aucune ville favorite n'est enregistrée.
  if (favorites.length === 0) {
    const empty = document.createElement("span");
    empty.className = "empty-msg";
    empty.textContent = "Aucune ville";
    favoritesListEl.appendChild(empty);
    return;
  }

  // Crée un bouton pour chaque ville favorite.
  favorites.forEach((city) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "fav-chip";
    chip.textContent = city.name;

    // Au clic, sélectionne cette ville et charge sa météo.
    chip.addEventListener("click", () => {
      currentCity = city;
      chargerMeteo(city.name, city.country, city.lat, city.lon);
    });
    favoritesListEl.appendChild(chip);
  });
}

// Met à jour le cœur du bouton selon que la ville actuelle est favorite ou non.
function updateFavButton() {
  const isFav = favorites.some((c) => c.name.toLowerCase() === currentCity.name.toLowerCase());
  favBtn.textContent = isFav ? "♥" : "♡";
}

// Charge les données météo actuelles et les prévisions pour une ville donnée.
async function chargerMeteo(name, country, lat, lon) {
  // Informe l'utilisateur et vide les anciennes prévisions.
  setEtat("Chargement en cours...");
  forecastListEl.innerHTML = "";

  // Construction de l'URL API avec les coordonnées et les champs demandés.
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max` +
    `&timezone=auto&forecast_days=7`;

  try {
    // Envoi de la requête et vérification du statut HTTP.
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    // Lecture de la réponse JSON et conversion du code météo.
    const data = await res.json();
    const info = getWeatherInfo(data.current.weather_code);
    setWeatherBackground(data.current.weather_code, name);

    // Affichage du nom de la ville et du pays.
    cityTitleEl.textContent = `📍 ${name}${country ? ", " + country : ""}`;

    // Affichage de la date locale actuelle.
    const now = new Date();
    dateEl.textContent = now.toLocaleDateString("fr-FR", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    });

    // Affichage de l'heure locale de la ville grâce au fuseau horaire API.
    timeEl.textContent = now.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: data.timezone
    });

    // Affichage de la condition actuelle, de l'icône et des températures.
    iconEl.textContent = info.icon;
    conditionEl.textContent = info.label;
    tempEl.textContent = `${Math.round(data.current.temperature_2m)}°C`;
    feelsLikeEl.textContent = `Feels like ${Math.round(data.current.apparent_temperature)}°C`;

    // Lecture des heures de lever et coucher du soleil du premier jour.
    const sunrise = data.daily.sunrise[0];
    const sunset = data.daily.sunset[0];
    sunriseEl.textContent = formatHour(sunrise);
    sunsetEl.textContent = formatHour(sunset);
    dayLengthEl.textContent = formatDayLength(sunrise, sunset);

    // Affichage des probabilités de pluie, de l'humidité et du vent.
    const rain = data.daily.precipitation_probability_max?.[0] ?? 0;
    rainChanceEl.textContent = `💧 ${rain}%`;
    humidityEl.textContent = `💦 ${Math.round(data.current.relative_humidity_2m)}%`;
    windEl.textContent = `💨 ${Math.round(data.current.wind_speed_10m)} km/h`;

    // Création d'une carte pour chaque jour de prévision reçu.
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

    // Efface le message de chargement et actualise l'état du bouton favori.
    setEtat("");
    updateFavButton();
  } catch (err) {
    // Affiche l'erreur dans la console et un message compréhensible à l'utilisateur.
    console.error(err);
    setEtat("Erreur lors du chargement de la météo.", true);
  }
}

// Recherche les coordonnées d'une ville à partir du texte saisi.
async function rechercherVille(query) {
  setEtat("Recherche de la ville...");
  try {
    // Construction de l'URL du service de géocodage avec la requête encodée.
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=fr&format=json`;
    const res = await fetch(geoUrl);
    if (!res.ok) throw new Error("Erreur geocoding");

    // Lecture des résultats retournés par l'API.
    const data = await res.json();
    // Si aucun résultat n'existe, affiche une erreur sans poursuivre.
    if (!data.results || data.results.length === 0) {
      setEtat(`Ville "${query}" introuvable.`, true);
      return;
    }

    // Récupération du premier lieu trouvé et mise à jour de la ville actuelle.
    const place = data.results[0];
    currentCity = {
      name: place.name,
      country: place.country || "",
      lat: place.latitude,
      lon: place.longitude
    };
    // Lance le chargement météo avec les coordonnées trouvées.
    chargerMeteo(currentCity.name, currentCity.country, currentCity.lat, currentCity.lon);
  } catch (err) {
    // Informe l'utilisateur en cas d'échec de la recherche.
    console.error(err);
    setEtat("Impossible de rechercher cette ville.", true);
  }
}

// Ajoute un gestionnaire de clic à chaque bouton de ville prédéfini.
document.querySelectorAll(".city-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    // Lit les données de la ville depuis les attributs data-* du bouton.
    currentCity = {
      name: btn.dataset.city,
      country: "Maroc",
      lat: Number(btn.dataset.lat),
      lon: Number(btn.dataset.lon)
    };
    // Charge la météo de la ville sélectionnée.
    chargerMeteo(currentCity.name, currentCity.country, currentCity.lat, currentCity.lon);
  });
});

// Gestion de l'envoi du formulaire de recherche.
searchForm.addEventListener("submit", (e) => {
  // Empêche le navigateur de recharger la page.
  e.preventDefault();
  // Supprime les espaces au début et à la fin du texte saisi.
  const q = searchInput.value.trim();
  if (!q) return;
  rechercherVille(q);
  // Vide le champ après avoir lancé la recherche.
  searchInput.value = "";
});

// Gestion du bouton permettant d'ajouter ou supprimer la ville actuelle des favoris.
favBtn.addEventListener("click", () => {
  // Cherche si la ville actuelle existe déjà dans les favoris.
  const index = favorites.findIndex((c) => c.name.toLowerCase() === currentCity.name.toLowerCase());
  if (index >= 0) {
    // Supprime la ville si elle est déjà favorite.
    favorites.splice(index, 1);
  } else {
    // Ajoute la ville actuelle sinon.
    favorites.push(currentCity);
  }
  // Sauvegarde le tableau mis à jour dans le stockage local.
  localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
  // Actualise l'affichage des favoris et l'état du cœur.
  renderFavorites();
  updateFavButton();
});

// Gestion du bouton permettant de changer l'arrière-plan manuellement.
bgBtn.addEventListener("click", () => {
  // Passe à l'image suivante en revenant au début après la dernière image.
  bgIndex = (bgIndex + 1) % BACKGROUNDS.length;
  document.body.style.backgroundImage = BACKGROUNDS[bgIndex];
});

// Initialisation au chargement du script: affiche les favoris puis la météo de Belfaa.
renderFavorites();
chargerMeteo(currentCity.name, currentCity.country, currentCity.lat, currentCity.lon);