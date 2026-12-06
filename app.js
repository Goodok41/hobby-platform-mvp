const activities = [
  { id: 1, title: "Керамика для начинающих", category: "Творчество", location: "Центральный", format: "Очно", date: "2026-12-05", time: "12:00", price: 2400, trial: true, description: "Слепите первую чашку под руководством мастера." },
  { id: 2, title: "Падел: первое знакомство", category: "Спорт", location: "Западный", format: "Очно", date: "2026-12-06", time: "11:00", price: 1800, trial: true, description: "Групповая тренировка для тех, кто впервые держит ракетку." },
  { id: 3, title: "Разговорный английский", category: "Языки", location: "Онлайн", format: "Онлайн", date: "2026-12-06", time: "19:00", price: 900, trial: false, description: "Практика речи в небольшой группе с преподавателем." },
  { id: 4, title: "Танцы: contemporary", category: "Танцы", location: "Северный", format: "Очно", date: "2026-12-07", time: "20:00", price: 1500, trial: true, description: "Мягкое занятие для знакомства с современной хореографией." },
  { id: 5, title: "Гитара с нуля", category: "Музыка", location: "Центральный", format: "Очно", date: "2026-12-08", time: "18:30", price: 2200, trial: false, description: "Освойте первые аккорды и сыграйте простую песню." },
  { id: 6, title: "Паста своими руками", category: "Кулинария", location: "Центральный", format: "Очно", date: "2026-12-09", time: "19:00", price: 2900, trial: false, description: "Приготовьте свежую пасту и поужинайте результатом." },
  { id: 7, title: "Йога для начинающих", category: "Спорт", location: "Западный", format: "Очно", date: "2026-12-10", time: "08:30", price: 1200, trial: true, description: "Спокойная практика для знакомства с основами йоги." },
  { id: 8, title: "Акварельный скетчинг", category: "Творчество", location: "Северный", format: "Очно", date: "2026-12-11", time: "15:00", price: 1700, trial: true, description: "Создайте городской скетч акварелью с преподавателем." },
  { id: 9, title: "Основы фотографии", category: "Творчество", location: "Онлайн", format: "Онлайн", date: "2026-12-12", time: "13:00", price: 1300, trial: false, description: "Разберитесь с композицией и настройками камеры." },
  { id: 10, title: "Социальные латиноамериканские танцы", category: "Танцы", location: "Центральный", format: "Очно", date: "2026-12-13", time: "17:00", price: 1600, trial: true, description: "Первый шаг в salsa и bachata в дружелюбной группе." }
];

function readStoredValue(key, fallback, validate) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const value = JSON.parse(raw);
    return validate(value) ? value : fallback;
  } catch {
    return fallback;
  }
}
function validActivityIds(value) {
  return Array.isArray(value) && value.every((id) => Number.isInteger(id) && activities.some((activity) => activity.id === id));
}
function getTodayISO() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
}
function upcomingActivities() {
  const today = getTodayISO();
  return activities.filter((activity) => activity.date >= today);
}
function isValidISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}
const state = {
  saved: readStoredValue("savedActivities", [], validActivityIds),
  bookings: readStoredValue("bookedActivities", [], validActivityIds),
  searches: readStoredValue("searchCount", 0, (value) => Number.isInteger(value) && value >= 0)
};

const $ = (selector) => document.querySelector(selector);
const resultsGrid = $("#results-grid");
const savedGrid = $("#saved-grid");

function renderHeroStats() {
  const activityCount = activities.length;
  const trialCount = activities.filter((activity) => activity.trial).length;
  const minPrice = Math.min(...activities.map((activity) => activity.price));
  $("#hero-activity-count").textContent = activityCount;
  $("#hero-trial-count").textContent = trialCount;
  $("#hero-min-price").textContent = `от ${minPrice.toLocaleString("ru-RU")} ₽`;
  $("#search-catalog-count").textContent = `${activityCount} занятий в каталоге`;
  $("#hero-copy").textContent = `Выбирайте пробные и обычные занятия в Москве — очно или онлайн. В каталоге ${trialCount} пробных вариантов, цены начинаются от ${minPrice.toLocaleString("ru-RU")} ₽.`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(new Date(`${value}T12:00:00`));
}

function card(activity) {
  const isSaved = state.saved.includes(activity.id);
  const isBooked = state.bookings.includes(activity.id);
  return `<article class="card" data-id="${activity.id}">
    <span class="card-tag">${activity.category}</span>
    <h3>${activity.title}</h3>
    <p>${activity.description}</p>
    <div class="card-meta">
      <span>📍 ${activity.location} · ${activity.format}</span>
      <span>🗓 ${formatDate(activity.date)}, ${activity.time}</span>
      ${activity.trial ? '<span class="trial">Пробное занятие</span>' : ""}
    </div>
    <div class="card-footer">
      <span class="price">${activity.price.toLocaleString("ru-RU")} ₽</span>
      <div class="card-actions">
        <button class="button ${isSaved ? "secondary remove-saved-button" : "primary save-button"}" data-id="${activity.id}" type="button">${isSaved ? "Удалить из избранного" : "Сохранить"}</button>
        <button class="button ${isBooked ? "secondary cancel-booking-button" : "outline booking-button"}" data-id="${activity.id}" type="button">${isBooked ? "Отменить запись" : "Записаться"}</button>
      </div>
    </div>
  </article>`;
}

function byDate(a, b) {
  return `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`);
}

function sortedResults(items) {
  const order = $("#sort-order").value;
  return [...items].sort((a, b) => {
    if (order === "price-asc") return a.price - b.price || byDate(a, b);
    if (order === "price-desc") return b.price - a.price || byDate(a, b);
    if (order === "date") return byDate(a, b);
    return 0;
  });
}

function resultWord(count) {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return "вариантов";
  if (last === 1) return "вариант";
  if (last >= 2 && last <= 4) return "варианта";
  return "вариантов";
}
function renderResults(items) {
  $("#result-count").textContent = `${items.length} ${resultWord(items.length)}`;
  resultsGrid.innerHTML = items.length ? sortedResults(items).map(card).join("") : '<div class="empty">Подходящих занятий на сегодня и позже не найдено. Попробуйте изменить условия поиска.</div>';
}

function renderSaved() {
  const items = activities.filter((activity) => state.saved.includes(activity.id));
  savedGrid.innerHTML = items.length ? items.map(card).join("") : '<div class="empty">Вы ещё ничего не сохранили. Найдите занятие, которое захотите попробовать.</div>';
}

function renderBookings() {
  const items = activities.filter((activity) => state.bookings.includes(activity.id)).sort(byDate);
  $("#bookings-grid").innerHTML = items.length ? items.map(card).join("") : '<div class="empty">У вас пока нет записей. Найдите интересное занятие и нажмите «Записаться».</div>';
}

function renderCollections() {
  renderResults(currentResults);
  renderSaved();
  renderBookings();
  renderMetrics();
}

function renderMetrics() {
  const savedCount = state.saved.length;
  const bookingCount = state.bookings.length;
  const byCategory = activities.reduce((acc, activity) => {
    if (state.saved.includes(activity.id)) acc[activity.category] = (acc[activity.category] || 0) + 1;
    return acc;
  }, {});
  const popular = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";
  const averagePrice = Math.round(activities.reduce((sum, activity) => sum + activity.price, 0) / activities.length);
  const savesPerSearch = state.searches ? (savedCount / state.searches).toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—";
  const metrics = [[activities.length, "Занятий в каталоге"], [state.searches, "Поисковых действий"], [savedCount, "Сохранений"], [bookingCount, "Записей на занятия"], [savesPerSearch, "Сохранений на поисковое действие"], [popular, "Популярное направление"], [`${averagePrice.toLocaleString("ru-RU")} ₽`, "Средняя стоимость"]];
  $("#metrics-grid").innerHTML = metrics.map(([value, label]) => `<div class="metric"><div class="metric-value">${value}</div><div class="metric-label">${label}</div></div>`).join("");
}

function persist() {
  localStorage.setItem("savedActivities", JSON.stringify(state.saved));
  localStorage.setItem("bookedActivities", JSON.stringify(state.bookings));
  localStorage.setItem("searchCount", String(state.searches));
}

function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");
  window.setTimeout(() => element.classList.remove("show"), 2400);
}

function saveActivity(id) {
  if (state.saved.includes(id)) {
    toast("Это занятие уже сохранено");
    return;
  }
  state.saved.push(id);
  persist();
  renderCollections();
  toast("Занятие сохранено");
}

function bookActivity(id) {
  if (state.bookings.includes(id)) {
    toast("Вы уже записаны на это занятие");
    return;
  }
  state.bookings.push(id);
  persist();
  renderCollections();
  toast("Запись подтверждена");
}

function removeSavedActivity(id) {
  state.saved = state.saved.filter((savedId) => savedId !== id);
  persist();
  renderCollections();
  toast("Занятие удалено из избранного");
}

function cancelBooking(id) {
  state.bookings = state.bookings.filter((bookedId) => bookedId !== id);
  persist();
  renderCollections();
  toast("Запись отменена");
}

let currentResults = upcomingActivities();
let lastSurpriseId = null;
$("#search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const category = $("#category").value;
  const location = $("#location").value;
  const date = $("#date").value;
  const trialOnly = $("#trial-only").checked;
  const maxPriceValue = $("#max-price").value.trim();
  const maxPrice = maxPriceValue === "" ? Infinity : Number(maxPriceValue);
  const message = $("#form-message");
  const allowedCategories = ["Спорт", "Танцы", "Музыка", "Творчество", "Кулинария", "Языки"];
  const allowedLocations = ["Центральный", "Северный", "Западный", "Онлайн"];
  if ((category && !allowedCategories.includes(category)) || (location && !allowedLocations.includes(location)) || (date && !isValidISODate(date)) || (maxPriceValue !== "" && (!Number.isFinite(maxPrice) || maxPrice < 0))) {
    message.textContent = "Проверьте фильтры: выберите значение из списка, корректную дату и неотрицательную максимальную стоимость.";
    return;
  }
  const matches = upcomingActivities().filter((activity) =>
    (!category || activity.category === category)
    && (!location || activity.location === location || activity.format === location)
    && (!date || activity.date >= date)
    && activity.price <= maxPrice
    && (!trialOnly || activity.trial)
  );
  message.textContent = "";
  if (event.submitter?.id === "surprise-button") {
    const alternatives = matches.filter((activity) => activity.id !== lastSurpriseId);
    const candidates = alternatives.length ? alternatives : matches;
    const selected = candidates[Math.floor(Math.random() * candidates.length)];
    currentResults = selected ? [selected] : [];
    if (selected) lastSurpriseId = selected.id;
    if (matches.length === 1) message.textContent = "По этим параметрам подходит только одно занятие. Измените условия поиска, чтобы получить другой вариант.";
  } else currentResults = matches;
  state.searches += 1;
  persist();
  renderResults(currentResults);
  renderMetrics();
  $("#results").scrollIntoView({ behavior: "smooth", block: "start" });
});
$("#reset-filters").addEventListener("click", () => {
  $("#search-form").reset();
  $("#form-message").textContent = "";
  lastSurpriseId = null;
  currentResults = upcomingActivities();
  renderResults(currentResults);
});

$("#sort-order").addEventListener("change", () => renderResults(currentResults));

document.addEventListener("click", (event) => {
  const categoryButton = event.target.closest(".quick-category");
  if (categoryButton) {
    $("#category").value = categoryButton.dataset.category;
    $("#search-form").requestSubmit();
    return;
  }
  const button = event.target.closest(".save-button");
  if (button) saveActivity(Number(button.dataset.id));
  const bookingButton = event.target.closest(".booking-button");
  if (bookingButton) bookActivity(Number(bookingButton.dataset.id));
  const removeButton = event.target.closest(".remove-saved-button");
  if (removeButton) removeSavedActivity(Number(removeButton.dataset.id));
  const cancelButton = event.target.closest(".cancel-booking-button");
  if (cancelButton) cancelBooking(Number(cancelButton.dataset.id));
});

$("#reset-metrics").addEventListener("click", () => {
  state.saved = [];
  state.bookings = [];
  state.searches = 0;
  persist();
  renderCollections();
  toast("Данные MVP сброшены");
});

renderHeroStats();
renderCollections();

// «Мои записи» — отдельный экран; остальные ссылки возвращают общий каталог.
function renderPage() {
  const showBookings = window.location.hash === "#bookings";
  [".hero", "#hero-stats", "#quick-categories", "#search", "#results", "#how-it-works", "#saved", "#metrics"].forEach((selector) => {
    $(selector).hidden = showBookings;
  });
  $("#bookings").hidden = !showBookings;
  if (showBookings) window.scrollTo({ top: 0, behavior: "instant" });
}

window.addEventListener("hashchange", renderPage);
renderPage();
