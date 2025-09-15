const cityInput = document.getElementById("cityInput");
const output = document.getElementById("output");
const cardsContainer = document.getElementById("cards");
const errorMessage = document.getElementById("errorMessage");
const weatherAlert = document.getElementById("weatherAlert");
const tempToggle = document.getElementById("tempToggle");
const weatherAnimation = document.getElementById("weatherAnimation");

let recentCities = JSON.parse(localStorage.getItem("recentCities")) || [];
let lastCoords = null;
let lastWeather = null;
let showFahrenheit = false;

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove("hidden");
  setTimeout(() => { errorMessage.classList.add("hidden"); }, 4000);
}

function showWeatherAlert(message) {
  weatherAlert.textContent = message;
  weatherAlert.classList.remove("hidden");
  setTimeout(() => { weatherAlert.classList.add("hidden"); }, 5000);
}

function convertTemperature(tempC) {
  return showFahrenheit
    ? `${Math.round(tempC * 9 / 5 + 32)}°F`
    : `${Math.round(tempC)}°C`;
}

function updateBackground(weatherCode) {
  document.body.className = '';
  document.body.classList.add('flex', 'flex-col', 'items-center', 'justify-center', 'min-h-screen', 'p-6', 'overflow-hidden');
  
  weatherAnimation.innerHTML = '';

  if (weatherCode >= 0 && weatherCode <= 1) {
    document.body.classList.add('bg-clear');
  } else if (weatherCode >= 2 && weatherCode <= 3) {
    document.body.classList.add('bg-clouds');
    for (let i = 0; i < 50; i++) {
      const drop = document.createElement('div');
      drop.className = 'raindrop';
      drop.style.left = `${Math.random() * 100}%`;
      drop.style.animationDuration = `${0.5 + Math.random()}s`;
      drop.style.animationDelay = `${Math.random() * 2}s`;
      weatherAnimation.appendChild(drop);
    }
  } else {
    document.body.classList.add('bg-rain');
    for (let i = 0; i < 50; i++) {
      const drop = document.createElement('div');
      drop.className = 'raindrop';
      drop.style.left = `${Math.random() * 100}%`;
      drop.style.animationDuration = `${0.5 + Math.random()}s`;
      drop.style.animationDelay = `${Math.random() * 2}s`;
      weatherAnimation.appendChild(drop);
    }
  }
}

function getWeatherIcon(code) {
  if (code <= 1) return "☀️";
  if (code <= 3) return "🌥️";
  if (code <= 49) return "🌫️";
  if (code <= 77) return "❄️";
  if (code <= 99) return "🌧️";
  return "🌈";
}

async function getCoords(city) {
  const geoURL = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
  const res = await fetch(geoURL);
  const data = await res.json();
  if (!data.results || data.results.length === 0) throw new Error("City not found");
  return data.results[0];
}

async function getWeather(lat, lon) {
  const apiURL = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
  const res = await fetch(apiURL);
  const data = await res.json();
  return data.current_weather;
}

async function getForecast(lat, lon) {
  const apiURL = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,weathercode&forecast_days=5&timezone=auto`;
  const res = await fetch(apiURL);
  const data = await res.json();
  return data.daily;
}

document.getElementById("searchBtn").addEventListener("click", async () => {
  const city = cityInput.value.trim();
  cardsContainer.innerHTML = "";
  output.textContent = "";
  weatherAlert.classList.add("hidden");

  if (!city) {
    showError("Please enter a city name.");
    return;
  }

  try {
    const { latitude, longitude, name, country } = await getCoords(city);
    const weather = await getWeather(latitude, longitude);

    lastCoords = { latitude, longitude };
    lastWeather = weather;

    updateBackground(weather.weathercode);

    const tempC = weather.temperature;
    const tempText = convertTemperature(tempC);

    if (tempC >= 40) showWeatherAlert("⚠️ Extreme heat alert! Stay hydrated.");

    const icon = getWeatherIcon(weather.weathercode);

    output.innerHTML =
      `🌍 Weather for ${name}, ${country}\n` +
      `${icon} Temperature: ${tempText}\n` +
      `💨 Windspeed: ${weather.windspeed} km/h\n` +
      `☁ Weather Code: ${weather.weathercode}`;

    if (!recentCities.includes(name)) {
      recentCities.unshift(name);
      if (recentCities.length > 5) recentCities.pop();
      localStorage.setItem("recentCities", JSON.stringify(recentCities));
    }

  } catch (err) {
    showError(err.message);
  }
});

document.getElementById("locationBtn").addEventListener("click", () => {
  cardsContainer.innerHTML = "";
  output.textContent = "";
  weatherAlert.classList.add("hidden");

  if (!navigator.geolocation) {
    showError("Geolocation not supported by your browser.");
    return;
  }

  navigator.geolocation.getCurrentPosition(async pos => {
    const { latitude, longitude } = pos.coords;

    try {
      const weather = await getWeather(latitude, longitude);

      lastCoords = { latitude, longitude };
      lastWeather = weather;

      updateBackground(weather.weathercode);

      const tempC = weather.temperature;
      const tempText = convertTemperature(tempC);

      if (tempC >= 40) showWeatherAlert("⚠️ Extreme heat alert! Stay hydrated.");

      const icon = getWeatherIcon(weather.weathercode);

      output.innerHTML =
        `🌍 Weather at Your Location\n` +
        `${icon} Temperature: ${tempText}\n` +
        `💨 Windspeed: ${weather.windspeed} km/h\n` +
        `☁ Weather Code: ${weather.weathercode}`;

    } catch (err) {
      showError(err.message);
    }
  }, err => {
    showError("Location error: " + err.message);
  });
});

document.getElementById("recentBtn").addEventListener("click", () => {
  cardsContainer.innerHTML = "";
  output.textContent = "";
  weatherAlert.classList.add("hidden");

  if (recentCities.length === 0) {
    output.textContent = "No recent cities.";
    return;
  }

  const list = document.createElement('ul');
  list.className = "bg-white text-black rounded-lg p-4 shadow-lg w-72 mx-auto";

  recentCities.forEach(city => {
    const listItem = document.createElement('li');
    listItem.textContent = city;
    listItem.className = "cursor-pointer p-2 mb-2 rounded hover:bg-gray-200 text-center";
    listItem.addEventListener('click', () => {
      cityInput.value = city;
      document.getElementById("searchBtn").click();
    });
    list.appendChild(listItem);
  });

  cardsContainer.appendChild(list);
});

document.getElementById("forecastBtn").addEventListener("click", async () => {
  if (!lastCoords) {
    showError("Search a city or use your location first.");
    return;
  }

  try {
    const daily = await getForecast(lastCoords.latitude, lastCoords.longitude);

    output.textContent = "5-Day Forecast:";
    cardsContainer.innerHTML = "";

    daily.time.forEach((date, i) => {
      const card = document.createElement("div");
      card.className = "bg-white bg-opacity-20 rounded-lg p-4 text-center text-white shadow-md";

      const tempMax = convertTemperature(daily.temperature_2m_max[i]);
      const tempMin = convertTemperature(daily.temperature_2m_min[i]);
      const icon = getWeatherIcon(daily.weathercode[i]);

      card.innerHTML = `
        <h3 class="text-lg font-semibold mb-2">${date}</h3>
        <p class="text-4xl">${icon}</p>
        <p>🌡 Max: ${tempMax}</p>
        <p>🌡 Min: ${tempMin}</p>
        <p>☁ Code: ${daily.weathercode[i]}</p>
      `;

      cardsContainer.appendChild(card);
    });

  } catch (err) {
    showError(err.message);
  }
});

tempToggle.addEventListener("change", () => {
  showFahrenheit = tempToggle.checked;

  if (lastWeather && lastCoords) {
    document.getElementById("searchBtn").click();
  }
});
