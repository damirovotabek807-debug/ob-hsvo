const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const weatherBox = document.getElementById("weather-box");
const errorMsg = document.getElementById("error-msg");
const hourlyContainer = document.getElementById("hourly-container");
const dailyContainer = document.getElementById("daily-container");

function getWeatherInfo(code) {
  const weatherCodes = {
    0: { text: "Ochiq osmon", icon: "☀️" },
    1: { text: "Asosan ochiq", icon: "🌤️" },
    2: { text: "Qisman bulutli", icon: "⛅" },
    3: { text: "Bulutli", icon: "☁️" },
    45: { text: "Tuman", icon: "🌫️" },
    48: { text: "Qirovli tuman", icon: "🌫️" },
    51: { text: "Yengil yomg'ir", icon: "🌦️" },
    61: { text: "Yomg'ir", icon: "🌧️" },
    63: { text: "Kuchli yomg'ir", icon: "🌧️" },
    71: { text: "Qor", icon: "❄️" },
    73: { text: "Kuchli qor", icon: "❄️" },
    80: { text: "Jala", icon: "🌦️" },
    95: { text: "Momaqaldiroq", icon: "⛈️" },
  };
  return weatherCodes[code] || { text: "O'zgaruvchan", icon: "🌡️" };
}

// Sana stringidan ("2026-12-03") o'zbekcha hafta kunini aniqlash
function getUzbekDayName(dateString, index) {
  if (index === 0) return "Bugun";
  if (index === 1) return "Ertaga";

  const days = [
    "Yakshanba",
    "Dushanba",
    "Seshanba",
    "Chorshanba",
    "Payshanba",
    "Juma",
    "Shanba",
  ];
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return days[date.getDay()];
}

async function checkWeather(city) {
  if (!city.trim()) return;

  try {
    // 1. Shahar koordinatalarini olish
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=uz&format=json`;
    const geoRes = await fetch(geoUrl);
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      errorMsg.style.display = "block";
      weatherBox.style.display = "none";
      return;
    }

    const { latitude, longitude, name, country } = geoData.results[0];

    // 2. Hozirgi, soatlik (hourly) va kunlik (daily) ma'lumotlarni olish (timezone=auto mahalliy vaqt uchun muhim)
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
    const weatherRes = await fetch(weatherUrl);
    const weatherData = await weatherRes.json();

    // 3. Hozirgi ob-havoni chiqarish
    const current = weatherData.current;
    const currentInfo = getWeatherInfo(current.weather_code);

    document.getElementById("city").innerText = `${name}, ${country || ""}`;
    document.getElementById("temp").innerText =
      `${Math.round(current.temperature_2m)}°C`;
    document.getElementById("humidity").innerText =
      `${current.relative_humidity_2m}%`;
    document.getElementById("wind").innerText =
      `${current.wind_speed_10m} km/s`;
    document.getElementById("description").innerText = currentInfo.text;
    document.getElementById("weather-icon").innerText = currentInfo.icon;

    // 4. Keyingi 24 soatlik ob-havoni chiqarish
    hourlyContainer.innerHTML = "";
    const currentHourPrefix = current.time.slice(0, 13); // Masalan: "2026-12-03T17"
    let startIndex = weatherData.hourly.time.findIndex((t) =>
      t.startsWith(currentHourPrefix),
    );
    if (startIndex === -1) startIndex = 0;

    for (
      let i = startIndex;
      i < startIndex + 24 && i < weatherData.hourly.time.length;
      i++
    ) {
      const timeStr = weatherData.hourly.time[i].slice(11, 16); // "17:00"
      const hourTemp = Math.round(weatherData.hourly.temperature_2m[i]);
      const hourInfo = getWeatherInfo(weatherData.hourly.weather_code[i]);

      const hourEl = document.createElement("div");
      hourEl.className = "hour-item";
      hourEl.innerHTML = `
                <div class="hour-time">${i === startIndex ? "Hozir" : timeStr}</div>
                <div class="hour-icon">${hourInfo.icon}</div>
                <div class="hour-temp">${hourTemp}°</div>
            `;
      hourlyContainer.appendChild(hourEl);
    }

    // 5. 7 kunlik (hafta kunlari) ob-havoni chiqarish
    dailyContainer.innerHTML = "";
    for (let i = 0; i < weatherData.daily.time.length; i++) {
      const dateStr = weatherData.daily.time[i];
      const dayName = getUzbekDayName(dateStr, i);
      const dayInfo = getWeatherInfo(weatherData.daily.weather_code[i]);
      const maxTemp = Math.round(weatherData.daily.temperature_2m_max[i]);
      const minTemp = Math.round(weatherData.daily.temperature_2m_min[i]);

      const dayEl = document.createElement("div");
      dayEl.className = "day-item";
      dayEl.innerHTML = `
                <div class="day-name">${dayName}</div>
                <div class="day-icon">${dayInfo.icon}</div>
                <div class="day-temps">${maxTemp}° <span>/ ${minTemp}°</span></div>
            `;
      dailyContainer.appendChild(dayEl);
    }

    weatherBox.style.display = "block";
    errorMsg.style.display = "none";
  } catch (error) {
    console.error("Xatolik:", error);
    errorMsg.innerText = "Ma'lumot olishda xatolik yuz berdi!";
    errorMsg.style.display = "block";
    weatherBox.style.display = "none";
  }
}

searchBtn.addEventListener("click", () => checkWeather(cityInput.value));
cityInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") checkWeather(cityInput.value);
});

// Boshlang'ich shahar
checkWeather("Tashkent");
