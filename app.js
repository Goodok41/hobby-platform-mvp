const activities = [
  { id: 1, venue: "Гончарная мастерская", workshop: true, title: "Керамика для начинающих", category: "Творчество", location: "Центральный", format: "Очно", date: "2026-12-05", time: "12:00", price: 2400, trial: true, description: "Слепите первую чашку под руководством мастера." },
  { id: 2, surpriseReason: "В паделе мяч можно вернуть в игру после отскока от стены корта.", venue: "Падел-корт", title: "Падел: первое знакомство", category: "Спорт", location: "Западный", format: "Очно", date: "2026-12-06", time: "11:00", price: 1800, trial: true, description: "Групповая тренировка для тех, кто впервые держит ракетку." },
  { id: 3, venue: "Видеовстреча клуба", title: "Разговорный английский", category: "Языки", location: "Онлайн", format: "Онлайн", date: "2026-12-06", time: "19:00", price: 900, trial: false, description: "Практика речи в небольшой группе с преподавателем." },
  { id: 4, venue: "Студия современного танца", title: "Танцы: contemporary", category: "Танцы", location: "Северный", format: "Очно", date: "2026-12-07", time: "20:00", price: 1500, trial: true, description: "Мягкое занятие для знакомства с современной хореографией." },
  { id: 5, venue: "Гитарная студия", title: "Гитара с нуля", category: "Музыка", location: "Центральный", format: "Очно", date: "2026-12-08", time: "18:30", price: 2200, trial: false, description: "Освойте первые аккорды и сыграйте простую песню." },
  { id: 6, surpriseReason: "Здесь вы сами приготовите свежую пасту для своего ужина.", venue: "Кулинарная мастерская", workshop: true, title: "Паста своими руками", category: "Кулинария", location: "Центральный", format: "Очно", date: "2026-12-09", time: "19:00", price: 2900, trial: false, description: "Приготовьте свежую пасту и поужинайте результатом." },
  { id: 7, venue: "Зал йоги", title: "Йога для начинающих", category: "Спорт", location: "Западный", format: "Очно", date: "2026-12-10", time: "08:30", price: 1200, trial: true, description: "Спокойная практика для знакомства с основами йоги." },
  { id: 8, surpriseReason: "Попробуйте передать характер города несколькими акварельными штрихами.", venue: "Арт-мастерская", workshop: true, title: "Акварельный скетчинг", category: "Творчество", location: "Северный", format: "Очно", date: "2026-12-11", time: "15:00", price: 1700, trial: true, description: "Создайте городской скетч акварелью с преподавателем." },
  { id: 9, venue: "Онлайн-фотошкола", workshop: true, title: "Основы фотографии", category: "Творчество", location: "Онлайн", format: "Онлайн", date: "2026-12-12", time: "13:00", price: 1300, trial: false, description: "Разберитесь с композицией и настройками камеры." },
  { id: 10, surpriseReason: "За одно занятие вы попробуете два танца — сальсу и бачату.", venue: "Танцевальный зал", title: "Социальные латиноамериканские танцы", category: "Танцы", location: "Центральный", format: "Очно", date: "2026-12-13", time: "17:00", price: 1600, trial: true, description: "Первый шаг в salsa и bachata в дружелюбной группе." }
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
// Weekly recurring educational templates; never a confirmed studio timetable.
const DEMO_WEEK = 7 * 86400000;
const demoAnchors = new Map(activities.map(a=>[a.id,a.date]));
const moscowDay = new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Moscow",year:"numeric",month:"2-digit",day:"2-digit"});
function getTodayISO(now = Date.now()) {
  const p = Object.fromEntries(moscowDay.formatToParts(new Date(now)).map(x=>[x.type,x.value]));
  return p.year+"-"+p.month+"-"+p.day;
}
function startMs(a) { return Date.parse(a.date+"T"+a.time+":00+03:00"); }
function isUpcoming(a, now=Date.now()) { return Number.isFinite(startMs(a)) && startMs(a)>=now; }
function nextDemoDate(anchor,time,now=Date.now()) {
  const start=Date.parse(anchor+"T"+time+":00+03:00");
  if(!Number.isFinite(start)||!Number.isFinite(now))return null;
  return getTodayISO(start+Math.max(0,Math.ceil((now-start)/DEMO_WEEK))*DEMO_WEEK);
}
function upcomingActivities(now=Date.now()) {
  for(const a of activities)a.date=nextDemoDate(demoAnchors.get(a.id),a.time,now);
  return activities.filter(a=>isUpcoming(a,now));
}
function isValidISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}
function guestState() {
  return {
    saved: readStoredValue("savedActivities", [], validActivityIds),
    bookings: readStoredValue("bookedActivities", [], validActivityIds),
    searches: readStoredValue("searchCount", 0, (value) => Number.isInteger(value) && value >= 0)
  };
}
const state = guestState();
let activeProfile = null;
let accountLoading = false;
function applyProfile(profile) {
  activeProfile = profile;
  const {saved, bookings, searches} = profile || guestState();
  Object.assign(state, {saved, bookings, searches});
  renderCollections();
}

const $ = (selector) => document.querySelector(selector);
const resultsGrid = $("#results-grid");
const savedGrid = $("#saved-grid");

function renderHeroStats() {
  const minPrice = Math.min(...activities.map((activity) => activity.price));
  $("#hero-copy").textContent = `Мастер-классы и пробные занятия в Москве — очно и онлайн. От ${minPrice.toLocaleString("ru-RU")} ₽ за занятие.`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(new Date(`${value}T12:00:00`));
}

function card(activity) {
  const isSaved = state.saved.includes(activity.id);
  const isBooked = state.bookings.includes(activity.id);
  const past = !isUpcoming(activity);
  return `<article class="card" data-id="${activity.id}">
    <span class="card-tag">${activity.category}</span>
    <h3>${activity.title}</h3>
    <p>${activity.description}</p>
    <div class="card-meta">
      <span class="venue">${activity.venue} · ${activity.format === "Онлайн" ? "онлайн" : activity.location + " район"}</span>
      <time datetime="${activity.date}T${activity.time}:00+03:00">${formatDate(activity.date)} · ${activity.time} мск</time>
      ${activity.trial ? '<span class="trial">Пробное занятие</span>' : ""}
    </div>
    <div class="card-footer">
      <span class="price">${activity.price.toLocaleString("ru-RU")} ₽</span>
      <div class="card-actions">
        <button class="button ${isSaved ? "secondary remove-saved-button" : "primary save-button"}" data-id="${activity.id}" type="button">${isSaved ? "Удалить из избранного" : "Сохранить"}</button>
        <button class="button ${isBooked ? "secondary cancel-booking-button" : "outline booking-button"}" data-id="${activity.id}" type="button" ${past && !isBooked ? "disabled" : ""}>${isBooked ? "Удалить из планов" : past ? "Занятие прошло" : "Добавить в мои планы"}</button>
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
  const count = `${items.length} ${resultWord(items.length)}`;
  $("#search-catalog-count").textContent = showingSurprise ? "Идея из каталога" : count;
  $("#result-count").textContent = count;
  let emptyMessage = "Подходящих занятий нет. Попробуйте изменить условия поиска или нажмите «Удиви меня».";
  if (!items.length && !upcomingActivities().length) emptyMessage = "В учебном расписании пока нет предстоящих занятий.";
  resultsGrid.innerHTML = items.length ? sortedResults(items).map(card).join("") : `<div class="empty">${emptyMessage}</div>`;
}

function renderSaved() {
  const items = activities.filter((activity) => state.saved.includes(activity.id));
  savedGrid.innerHTML = items.length ? items.map(card).join("") : '<div class="empty">Вы ещё ничего не сохранили. Найдите занятие, которое захотите попробовать.</div>';
}

function renderBookings() {
  const items = activities.filter((activity) => state.bookings.includes(activity.id)).sort(byDate);
  $("#bookings-grid").innerHTML = items.length ? items.map(card).join("") : '<div class="empty">У вас пока нет планов. Найдите интересное занятие и нажмите «Добавить в мои планы».</div>';
}

function renderCollections() {
  renderResults(currentResults);
  renderSaved();
  renderBookings();
  renderMetrics();
  if (Object.hasOwn(collections,route())) renderCollection();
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
  const metrics = [[activities.length, "Занятий в каталоге"], [state.searches, "Поисковых действий"], [savedCount, "Сохранений"], [bookingCount, "Занятий в планах"], [savesPerSearch, "Сохранений на поисковое действие"], [popular, "Популярное направление"], [`${averagePrice.toLocaleString("ru-RU")} ₽`, "Средняя стоимость"]];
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

let accountWrites = Promise.resolve();
function changeActivity(kind, id, add, success) {
  if (accountLoading) { toast("Загружаем профиль. Повторите действие через секунду."); return; }
  if (activeProfile) {
    const owner = activeProfile.email;
    accountWrites = accountWrites.then(async () => {
      if (activeProfile?.email !== owner) return;
      const profile = await window.goodokAccounts.request("activity", {owner,kind,id,add});
      if (activeProfile?.email !== owner) return;
      Object.assign(state, {saved:profile.saved, bookings:profile.bookings, searches:profile.searches});
      renderCollections();
      if (success) toast(success);
    }).catch(error => toast(error.message || "Не удалось сохранить действие."));
    return;
  }
  if (kind === "reset") Object.assign(state, {saved:[], bookings:[], searches:0});
  else if (kind === "search") state.searches++;
  else if (add && !state[kind].includes(id)) state[kind].push(id);
  else if (!add) state[kind] = state[kind].filter(value => value !== id);
  try {
    persist();
  } catch (error) {
    if (error.name !== "SecurityError" && error.name !== "QuotaExceededError") throw error;
    if (success) success += ". Данные доступны до перезагрузки страницы.";
  }
  renderCollections();
  if (success) toast(success);
}

let lastSearchResults = upcomingActivities();
let currentResults = lastSearchResults;
const searchForm = $("#search-form");
let showingSurprise = false;
const formMessage = $("#form-message");
const seenSuggestions = new Set();
let lastSuggestionId = null;

function setResults(items, suggestion = null) {
  currentResults = items;
  showingSurprise = Boolean(suggestion);
  $("#results-title").textContent = showingSurprise ? "Идея из всего каталога" : "Подходящие занятия";
  $("#surprise-note").textContent = suggestion?.surpriseReason || "";
  $("#surprise-note").hidden = !showingSurprise;
  $("#surprise-actions").hidden = !showingSurprise;
  $("#sort-controls").hidden = showingSurprise;
  formMessage.textContent = "";
  renderResults(items);
}

function submitSearch(event) {
  event.preventDefault();
  if (!searchForm.reportValidity()) return;
  const category = $("#category").value;
  const location = $("#location").value;
  const date = $("#date").value;
  const price = $("#max-price");
  const maxPrice = price.value === "" ? Infinity : Number(price.value);
  const trialOnly = $("#trial-only").checked;
  let error = "";
  if (price.validity?.badInput || (price.value !== "" && (!Number.isFinite(maxPrice) || maxPrice < 0))) {
    error = "Введите корректную максимальную цену — ноль или больше.";
  } else if ($("#date").validity?.badInput || (date && !isValidISODate(date))) {
    error = "Проверьте фильтры. Укажите полную дату.";
  } else if ((category && !activities.some(a => a.category === category)) || (location && !activities.some(a => a.location === location))) {
    error = "Проверьте фильтры. Выберите направление и район из списка.";
  }
  if (error) {
    formMessage.textContent = error;
    return;
  }
  lastSearchResults = upcomingActivities().filter(activity =>
    (!category || activity.category === category)
    && (!location || activity.location === location)
    && (!date || activity.date >= date)
    && activity.price <= maxPrice
    && (!trialOnly || activity.trial)
  );
  setResults(lastSearchResults);
  goToResults();
  changeActivity("search");
}

function goToResults() {
  $("#results-title").focus({preventScroll: true});
  $("#results").scrollIntoView({behavior: "smooth", block: "start"});
}

function showSurprise() {
  const future = upcomingActivities();
  const ideas = future.filter(a=>a.surpriseReason);
  const pool = ideas.length ? ideas : future;
  let choices = pool.filter(a=>!seenSuggestions.has(a.id));
  if(!choices.length){seenSuggestions.clear();choices=pool.filter(a=>a.id!==lastSuggestionId||pool.length===1);}
  if(!choices.length){setResults([],{surpriseReason:"Предстоящих идей пока нет."});$("#next-surprise").hidden=true;goToResults();return;}
  const selected=choices[Math.floor(Math.random()*choices.length)];
  seenSuggestions.add(selected.id);lastSuggestionId=selected.id;
  setResults([selected],{surpriseReason:selected.surpriseReason||selected.description});
  $("#next-surprise").hidden=pool.length===1;
  goToResults();changeActivity("search");
}

// Render the local catalog even when an embedded preview disallows native form submission.
$("#search-form button[type=submit]").addEventListener("click", submitSearch);
searchForm.addEventListener("submit", submitSearch);
searchForm.addEventListener("invalid", event => {
  formMessage.textContent = event.target.validationMessage;
}, true);
searchForm.addEventListener("input", () => { formMessage.textContent = ""; });
$("#surprise-button").addEventListener("click", showSurprise);
$("#next-surprise").addEventListener("click", showSurprise);
$("#back-to-results").addEventListener("click", () => {
  setResults(lastSearchResults);
  goToResults();
});
$("#reset-filters").addEventListener("click", () => {
  searchForm.reset();
  formMessage.textContent = "";
});
$("#sort-order").addEventListener("change", () => renderResults(currentResults));

document.addEventListener("click", (event) => {
  const button = event.target.closest(".save-button");
  if (button) changeActivity("saved", Number(button.dataset.id), true, "Занятие сохранено");
  const bookingButton = event.target.closest(".booking-button");
  if (bookingButton) changeActivity("bookings", Number(bookingButton.dataset.id), true, "Занятие добавлено в планы. Это не бронирование.");
  const removeButton = event.target.closest(".remove-saved-button");
  if (removeButton) changeActivity("saved", Number(removeButton.dataset.id), false, "Занятие удалено из избранного");
  const cancelButton = event.target.closest(".cancel-booking-button");
  if (cancelButton) changeActivity("bookings", Number(cancelButton.dataset.id), false, "Занятие удалено из планов");
});

$("#reset-metrics").addEventListener("click", () => changeActivity("reset", null, false, "Данные занятий сброшены"));

// The source catalog is a dated educational fixture. Use its explicit Moscow demo clock.
// The weekly window follows the current Moscow clock.
const collections = {
  workshops: {title:"Мастер-классы", note:"Практические занятия, где можно сделать что-то своими руками или освоить новый приём.", items:() => upcomingActivities().filter(a => a.workshop)},
  trials: {title:"Пробные занятия", note:"Выбери направление и запишись на первое занятие. Цена указана на карточке.", items:() => upcomingActivities().filter(a => a.trial)},
  hot: {title:"Чем заняться на этой неделе", note:"Ближайшие учебные занятия в течение семи дней по московскому времени.", items:() => {const now=Date.now();return upcomingActivities(now).filter(a=>startMs(a)<now+DEMO_WEEK).sort(byDate);}}
};
let categoryFilter = "";
const route = () => window.location.hash.slice(1) || "top";
function renderCollection() {
  const collection = collections[route()];
  if (!collection) return;
  const items = collection.items();
  const categories = ["", ...new Set(items.map(a => a.category))];
  $("#collection-title").textContent = collection.title;
  $("#collection-note").textContent = collection.note;
  $("#collection-filters").innerHTML = categories.map(name =>
    `<button type="button" data-category="${name}" aria-pressed="${name === categoryFilter}">${name || "Все направления"}</button>`
  ).join("");
  const filtered = items.filter(a => !categoryFilter || a.category === categoryFilter);
  $("#collection-grid").innerHTML = filtered.length ? filtered.map(card).join("") : '<div class="empty">В этой подборке пока нет предстоящих занятий.</div>';
}
$("#collection-filters").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  categoryFilter = button.dataset.category;
  renderCollection();
  $("#collection-filters [aria-pressed=true]").focus();
});

const pages = {top:["home","how-it-works"], "how-it-works":["how-it-works"], search:["search","results"], results:["search","results"],
  saved:["saved"], bookings:["bookings"], metrics:["metrics"], account:["account"]};
Object.keys(collections).forEach(key => { pages[key] = ["collection"]; });
const pageTitles = {top:"твоё место для хобби","how-it-works":"Как это работает",search:"Каталог",results:"Каталог",saved:"Избранное",bookings:"Мои планы",metrics:"Метрики",account:"Личный кабинет"};
function renderPage(event) {
  const key = route();
  if (key === "main-content") return;
  const visible = Object.hasOwn(pages,key) ? pages[key] : pages.top;
  for (const id of new Set(Object.values(pages).flat())) $("#" + id).hidden = !visible.includes(id);
  categoryFilter = "";
  if (Object.hasOwn(collections,key)) renderCollection();
  document.title = "Goodok — " + (pageTitles[key] || collections[key]?.title || pageTitles.top);
  document.querySelectorAll(".site-header a").forEach(a => {
    if (a.hash === "#" + key) a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });
  if (event) $("#main-content").focus({preventScroll:true});
  if (key === "results") $("#results").scrollIntoView();
  else window.scrollTo({top:0,behavior:"instant"});
}
$(".skip").addEventListener("click", event => {
  event.preventDefault();
  $("#main-content").focus();
});
// Fragment links in an inline preview otherwise resolve against the embedding page.
if (window.location.href?.startsWith("about:srcdoc")) {
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    window.location.hash = link.hash;
  });
}
window.addEventListener("hashchange", renderPage);
renderHeroStats();
renderCollections();
renderPage();
