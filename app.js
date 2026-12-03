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

const state = {
  saved: JSON.parse(localStorage.getItem("savedActivities") || "[]"),
  bookings: JSON.parse(localStorage.getItem("bookedActivities") || "[]"),
  searches: Number(localStorage.getItem("searchCount") || 0)
};

const $ = (selector) => document.querySelector(selector);
const resultsGrid = $("#results-grid");
const savedGrid = $("#saved-grid");

function formatDate(value) {
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(new Date(`${value}T12:00:00`));
}

function card(activity) {
  const isSaved = state.saved.includes(activity.id);
  return `<article class="card">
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
        <button class="button ${isSaved ? "secondary" : "primary"} save-button" data-id="${activity.id}" type="button">${isSaved ? "Сохранено" : "Сохранить"}</button>
        <button class="button booking-button ${state.bookings.includes(activity.id) ? "secondary" : "outline"}" data-id="${activity.id}" type="button">${state.bookings.includes(activity.id) ? "Записано" : "Записаться"}</button>
      </div>
    </div>
  </article>`;
}

function renderResults(items) {
  $("#result-count").textContent = `${items.length} ${items.length === 1 ? "вариант" : "варианта"}`;
  resultsGrid.innerHTML = items.length ? items.map(card).join("") : '<div class="empty">По этим параметрам ничего не найдено. Попробуйте изменить условия поиска.</div>';
}

function renderSaved() {
  const items = activities.filter((activity) => state.saved.includes(activity.id));
  savedGrid.innerHTML = items.length ? items.map(card).join("") : '<div class="empty">Вы ещё ничего не сохранили. Найдите занятие, которое захотите попробовать.</div>';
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
  const conversion = state.searches ? `${Math.round((savedCount / state.searches) * 100)}%` : "0%";
  const metrics = [[activities.length, "Занятий в каталоге"], [state.searches, "Поисковых действий"], [savedCount, "Сохранений"], [bookingCount, "Записей на занятия"], [conversion, "Конверсия поиска в сохранение"], [popular, "Популярное направление"], [`${averagePrice.toLocaleString("ru-RU")} ₽`, "Средняя стоимость"]];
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
  renderResults(currentResults);
  renderSaved();
  renderMetrics();
  toast("Занятие сохранено");
}

function bookActivity(id) {
  if (state.bookings.includes(id)) {
    toast("Вы уже записаны на это занятие");
    return;
  }
  state.bookings.push(id);
  persist();
  renderResults(currentResults);
  renderSaved();
  renderMetrics();
  toast("Запись подтверждена");
}

let currentResults = activities;
let lastSurpriseId = null;
$("#search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const category = $("#category").value;
  const location = $("#location").value;
  const date = $("#date").value;
  const maxPriceValue = $("#max-price").value;
  const maxPrice = maxPriceValue ? Number(maxPriceValue) : Infinity;
  const message = $("#form-message");
  if (maxPriceValue && maxPrice < 0) {
    message.textContent = "Укажите корректную максимальную стоимость.";
    return;
  }
  const matches = activities.filter((activity) => (!category || activity.category === category) && (!location || activity.location === location || activity.format === location) && (!date || activity.date === date) && activity.price <= maxPrice);
  message.textContent = "";
  if (event.submitter?.id === "surprise-button") {
    const alternatives = matches.filter((activity) => activity.id !== lastSurpriseId);
    const candidates = alternatives.length ? alternatives : matches;
    const selected = candidates[Math.floor(Math.random() * candidates.length)];
    currentResults = selected ? [selected] : [];
    if (selected) lastSurpriseId = selected.id;
    if (matches.length === 1) {
      message.textContent = "По этим параметрам подходит только одно занятие. Измените условия поиска, чтобы получить другой вариант.";
    }
  } else {
    currentResults = matches;
  }
  state.searches += 1;
  persist();
  renderResults(currentResults);
  renderMetrics();
  $("#results").scrollIntoView({ behavior: "smooth", block: "start" });
});

document.addEventListener("click", (event) => {
  const button = event.target.closest(".save-button");
  if (button) saveActivity(Number(button.dataset.id));
  const bookingButton = event.target.closest(".booking-button");
  if (bookingButton) bookActivity(Number(bookingButton.dataset.id));
});

$("#reset-metrics").addEventListener("click", () => {
  state.saved = [];
  state.bookings = [];
  state.searches = 0;
  persist();
  renderResults(currentResults);
  renderSaved();
  renderMetrics();
  toast("Данные MVP сброшены");
});

renderResults(activities);
renderSaved();
renderMetrics();
