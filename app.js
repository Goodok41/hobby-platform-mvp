const activities = GoodokProduct.enrich([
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
]);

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
  $("#hero-copy").textContent = "Открой новые занятия в Москве. Сравни цены, условия первого посещения и выбери, куда отправиться — одному или с друзьями.";
}
function formatDate(value) {
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(new Date(`${value}T12:00:00`));
}

function card(activity, detailed = false) {
  const isSaved = state.saved.includes(activity.id);
  const isBooked = state.bookings.includes(activity.id);
  const past = !isUpcoming(activity);
  return `<article class="card" data-id="${activity.id}">
    <img class="activity-art" src="${GoodokProduct.image(activity)}" alt="" loading="lazy" width="360" height="120">
    <span class="card-tag">${activity.category} · Учебный пример</span>
    <h3>${activity.title}</h3>
    <p>${activity.description}</p>
    ${GoodokProduct.badges(activity)}
    <div class="card-meta">
      <span class="venue">${activity.venue} · ${activity.format === "Онлайн" ? "онлайн" : [activity.district || activity.location, activity.metro ? "м. " + activity.metro : ""].filter(Boolean).join(" · ")}</span>
      <time datetime="${activity.date}T${activity.time}:00+03:00">${formatDate(activity.date)} · ${activity.time} мск</time>
      ${activity.trial ? '<span class="trial">Пробное занятие</span>' : ""}
    </div>
    <div class="card-footer">
      <span class="price">${GoodokProduct.money(activity.firstPrice)}<small>первое посещение</small></span>
      <div class="card-actions">
        ${detailed === true ? "" : `<a class="button secondary detail-link" href="#activity-${activity.id}">Подробнее</a>`}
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
  if (detailId(route()) !== null) renderDetail(detailId(route()));
  if (route() === "quiz") renderQuizResults();
}

function renderMetrics() {
  const savedCount = state.saved.length;
  const bookingCount = state.bookings.length;
  const byCategory = activities.reduce((acc, activity) => {
    if (state.saved.includes(activity.id)) acc[activity.category] = (acc[activity.category] || 0) + 1;
    return acc;
  }, {});
  const entries = Object.entries(byCategory).sort((a,b)=>b[1]-a[1]);
  const popular = entries.length ? entries.filter(e=>e[1]===entries[0][1]).map(e=>e[0]).join(", ") : "—";
  const prices = activities.map(a=>a.firstPrice).filter(Number.isFinite);
  const averagePrice = prices.length ? Math.round(prices.reduce((a,b)=>a+b,0)/prices.length) : null;
  const savesPerSearch = state.searches ? (savedCount / state.searches).toLocaleString("ru-RU",{minimumFractionDigits:2,maximumFractionDigits:2}) : "—";
  const tracked = GoodokProduct.stats(ownerKey());
  const successRate = tracked.total ? (100*tracked.success/tracked.total).toLocaleString("ru-RU",{maximumFractionDigits:1})+"% ("+tracked.success+"/"+tracked.total+")" : "—";
  const metrics = [[activities.length,"Занятий в учебном каталоге"],[state.searches,"Поисковых действий"],[savedCount,"Сейчас в избранном"],[bookingCount,"Сейчас в планах"],[successRate,"Результативные поисковые действия (с обновления, в этом браузере)"],[savesPerSearch,"Сохранений на поисковое действие (отношение)"],[popular,"Популярные направления по избранному"],[GoodokProduct.money(averagePrice),"Средняя стоимость первого посещения"]];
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
      if (kind === "search") GoodokProduct.track(ownerKey(),add);
      if (kind === "reset") GoodokProduct.resetStats(ownerKey());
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
  if (kind === "search") GoodokProduct.track(ownerKey(),add);
  if (kind === "reset") GoodokProduct.resetStats(ownerKey());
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
  const format = $("#format").value;
  const friendOnly = $("#friend-only").checked;
  let error = "";
  if (price.validity?.badInput || (price.value !== "" && (!Number.isFinite(maxPrice) || maxPrice < 0))) {
    error = "Введите корректную максимальную цену — ноль или больше.";
  } else if ($("#date").validity?.badInput || (date && !isValidISODate(date))) {
    error = "Проверьте фильтры. Укажите полную дату.";
  } else if ((category && !activities.some(a => a.category === category)) || (location && !GoodokProduct.locations(activities).includes(location)) || (format && !["Очно","Онлайн"].includes(format))) {
    error = "Проверьте фильтры. Выберите направление и район из списка.";
  }
  if (error) {
    formMessage.textContent = error;
    return;
  }
  lastSearchResults = GoodokProduct.filter(upcomingActivities(),{category,location,format,date,maxPrice,trialOnly,friendOnly});
  setResults(lastSearchResults);
  goToResults();
  changeActivity("search",null,lastSearchResults.length > 0);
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
  if(!choices.length){setResults([],{surpriseReason:"Предстоящих идей пока нет."});$("#next-surprise").hidden=true;goToResults();changeActivity("search",null,false);return;}
  const selected=choices[Math.floor(Math.random()*choices.length)];
  seenSuggestions.add(selected.id);lastSuggestionId=selected.id;
  setResults([selected],{surpriseReason:selected.surpriseReason||selected.description});
  $("#next-surprise").hidden=pool.length===1;
  goToResults();changeActivity("search",null,true);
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
  syncFormat();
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

$("#reset-metrics").addEventListener("click", () => { if (window.confirm("Очистить избранное, личные планы и метрики текущего профиля?")) changeActivity("reset", null, false, "Списки и метрики сброшены"); });

// The source catalog is a dated educational fixture. Use its explicit Moscow demo clock.
// The weekly window follows the current Moscow clock.
const collections = {
  workshops: {title:"Творческие хобби", note:"Занятия из направления «Творчество».", items:() => upcomingActivities().filter(a => a.category === "Творчество")},
  trials: {title:"Попробовать впервые", note:"Предстоящие пробные занятия. Условия и цены — учебные.", items:() => upcomingActivities().filter(a => a.trial)},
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
  saved:["saved"], bookings:["bookings"], metrics:["metrics"], account:["account"], quiz:["quiz"], detail:["activity-detail"]};
Object.keys(collections).forEach(key => { pages[key] = ["collection"]; });
const pageTitles = {top:"твоё место для хобби","how-it-works":"Как это работает",search:"Каталог",results:"Каталог",saved:"Избранное",bookings:"Мои планы",metrics:"Метрики",account:"Личный кабинет",quiz:"Какое хобби мне подойдёт?"};
function renderPage(event) {
  const key = route();
  if (key === "main-content") return;
  const id = detailId(key);
  const visible = id !== null ? pages.detail : Object.hasOwn(pages,key) ? pages[key] : pages.top;
  for (const sectionId of new Set(Object.values(pages).flat())) $("#" + sectionId).hidden = !visible.includes(sectionId);
  upcomingActivities();
  if (Object.hasOwn(collections,key)) {
    if (lastCollectionRoute !== key) categoryFilter = "";
    lastCollectionRoute = key;
    renderCollection();
  }
  if (id !== null) renderDetail(id);
  if (key === "quiz" && quizParameters) {quizMatches=GoodokProduct.recommend(upcomingActivities(),quizParameters);renderQuizResults();}
  if (key === "search" || key === "results") renderResults(currentResults.filter(a=>isUpcoming(a)));
  if (key === "saved") renderSaved();
  if (key === "bookings") renderBookings();
  document.title = "Goodok — " + (id !== null ? (activities.find(a=>a.id===id)?.title || "Занятие") : pageTitles[key] || collections[key]?.title || pageTitles.top);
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

let detailsBack="search",lastCollectionRoute="",quizMatches=null,quizParameters=null;
const ownerKey=()=>activeProfile?"profile:"+activeProfile.email:"guest";
function detailId(key){const m=/^activity-(\d+)$/.exec(key);return m?Number(m[1]):null;}
function renderDetail(id) {
  const a=activities.find(x=>x.id===id);
  $("#detail-back").href="#"+detailsBack;
  $("#detail-title").textContent=a?.title||"Занятие не найдено";
  $("#detail-body").innerHTML=a?`<div class="product-detail">${card(a,true)}<section class="panel"><h2>Условия первого посещения</h2><p class="hint">Все условия и география ниже — учебные примеры; наличие и цену необходимо уточнять у реальной площадки.</p>${GoodokProduct.detailFields(a)}</section>${GoodokProduct.reviewMarkup(a,ownerKey())}</div>`:'<div class="empty">Такого занятия нет в каталоге.</div>';
}
function renderQuizResults(){
  if(quizMatches===null)return;
  $("#quiz-message").textContent=quizMatches.length?`Подобрано: ${quizMatches.length} ${resultWord(quizMatches.length)}. ${quizMatches.length<2?"Других подходящих вариантов пока нет.":""}`:"Не нашли занятия по всем условиям. Попробуй изменить бюджет, местоположение или другие ответы.";
  $("#quiz-results").innerHTML=quizMatches.map(({activity,reason})=>`<div class="quiz-entry"><div class="quiz-reason">Почему подходит: ${GoodokProduct.escape(reason)}</div>${card(activity)}</div>`).join("");
}
function syncFormat(){const online=$("#format").value==="Онлайн";if(online)$("#location").value="";$("#location").disabled=online;}
function syncQuizNear(){const near=$("#quiz-where").value==="near";$("#quiz-near-row").hidden=!near;$("#quiz-location").disabled=!near;$("#quiz-location").required=near;if(!near)$("#quiz-location").value="";}
function initProduct(){
  for(const selector of ["#location","#quiz-location"]){const select=$(selector);for(const place of GoodokProduct.locations(activities))select.add(new Option(place,place));}
  $("#format").addEventListener("change",syncFormat);
  $("#quiz-where").addEventListener("change",syncQuizNear);
  $("#quiz-form").addEventListener("submit",event=>{
    event.preventDefault();if(!event.currentTarget.reportValidity())return;
    const max=$("#quiz-budget").value;
    quizParameters={interest:$("#quiz-interest").value,maxPrice:max==="any"?Infinity:Number(max),company:$("#quiz-company").value,where:$("#quiz-where").value,location:$("#quiz-location").value};
    quizMatches=GoodokProduct.recommend(upcomingActivities(),quizParameters);renderQuizResults();changeActivity("search",null,quizMatches.length>0);
  });
  document.addEventListener("click",event=>{const link=event.target.closest(".detail-link");if(link&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&event.button===0&&detailId(route())===null)detailsBack=route();},true);
  document.addEventListener("submit",event=>{
    if(event.target.id!=="review-form")return;event.preventDefault();
    if(accountLoading){toast("Профиль загружается. Повторите действие.");return;}
    if(!event.target.reportValidity())return;
    const id=Number(event.target.dataset.activity);if(!activities.some(a=>a.id===id))return;
    const result=GoodokProduct.saveReview(ownerKey(),id,Object.fromEntries(new FormData(event.target)));
    if(!result.ok){toast("Проверьте оценки и комментарий.");return;}
    renderDetail(id);toast(result.persisted?"Локальный отзыв сохранён":"Отзыв сохранён до перезагрузки страницы");
  });
  syncFormat();syncQuizNear();
}
initProduct();
renderHeroStats();
renderCollections();
renderPage();
