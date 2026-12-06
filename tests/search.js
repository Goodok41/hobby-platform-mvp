// Run on macOS: osascript -l JavaScript tests/search.js
// Uses the real app.js with a minimal DOM/localStorage harness, not a browser.
ObjC.import('Foundation');
const source = ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError('app.js', $.NSUTF8StringEncoding, null));
function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function start(storage = {}) {
  const elements = {};
  const document = {
    querySelectorAll() { return []; },
    querySelector(selector) {
      if (!elements[selector]) elements[selector] = {
        value: '', checked: false, textContent: '', innerHTML: '', listeners: {},
        addEventListener(type, callback) { this.listeners[type] = callback; },
        reset() {
          ['category', 'location', 'date', 'max-price', 'sort-order'].forEach(id => { document.querySelector('#' + id).value = id === 'sort-order' ? 'default' : ''; });
          document.querySelector('#trial-only').checked = false;
        },
        scrollIntoView() {}, classList: { add() {}, remove() {} }
      };
      return elements[selector];
    },
    addEventListener(type, callback) { this[type] = callback; }
  };
  const localStorage = {
    getItem(key) { return storage[key] ?? null; },
    setItem(key, value) { storage[key] = value; }
  };
  const api = new Function('document', 'localStorage', 'window', source + `
    return { results: () => currentResults, state, activities, sortedResults, resultWord, upcomingActivities };
  `)(document, localStorage, { setTimeout() {}, location: { hash: "" }, addEventListener() {}, scrollTo() {} });
  return {
    ...api, storage,
    element: (id) => document.querySelector('#' + id),
    filters(values = {}) {
      ['category', 'location', 'date', 'max-price'].forEach(id => {
        document.querySelector('#' + id).value = values[id] ?? '';
      });
    },
    search(surprise = false) {
      document.querySelector('#search-form').listeners.submit({
        preventDefault() {}, submitter: surprise ? { id: 'surprise-button' } : null
      });
    },
    click(kind, id) {
      document.click({ target: { closest(selector) {
        return selector === '.' + kind + '-button' ? { dataset: { id: String(id) } } : null;
      } } });
    }
  };
}
const app = start();
assert(app.results().length === 9, 'Initial catalog excludes past activities');
assert(!app.results().some(item => item.id === 1), 'Past activity excluded');
assert(app.resultWord(1) === 'вариант' && app.resultWord(2) === 'варианта' && app.resultWord(4) === 'варианта', 'Singular and 2-4 declension');
assert([5, 10, 11, 12, 14, 15, 20, 25, 111, 114].every(n => app.resultWord(n) === 'вариантов'), 'Plural declension');
assert(app.resultWord(21) === 'вариант' && app.resultWord(22) === 'варианта' && app.resultWord(24) === 'варианта', '21-24 declension');
const corrupted = start({ savedActivities: '{broken', bookedActivities: 'null', searchCount: 'not-a-number' });
assert(corrupted.state.saved.length === 0 && corrupted.state.bookings.length === 0 && corrupted.state.searches === 0, 'Corrupted storage falls back to empty state');
app.search(true);
assert(app.results().length === 1, 'One random result with empty filters');
for (let i = 0; i < 100; i++) {
  const previous = app.results()[0].id;
  app.search(true);
  assert(app.results().length === 1 && app.results()[0].id !== previous, 'No consecutive repeats');
}
app.filters({ category: 'Спорт', location: 'Западный', 'max-price': '1800' });
const seen = [];
for (let i = 0; i < 10; i++) {
  app.search(true);
  const result = app.results()[0];
  assert([2, 7].includes(result.id), 'Combined filters');
  assert(result.id !== seen[seen.length - 1], 'Two options alternate');
  seen.push(result.id);
}
app.filters({ category: 'Спорт', location: 'Западный', date: '2026-12-10', 'max-price': '1200' });
app.search(true);
assert(app.results()[0].id === 7, 'Date and inclusive price boundary');
app.search(true);
assert(app.results()[0].id === 7 && app.element('form-message').textContent.includes('только одно'), 'Single match explanation');
app.click('save', 7);
app.click('save', 7);
app.click('booking', 7);
app.click('booking', 7);
assert(app.state.saved.length === 1 && app.state.bookings.length === 1, 'No duplicate saves/bookings');
assert(app.results().length === 1 && app.results()[0].id === 7, 'Actions retain random result');
assert(app.element('results-grid').innerHTML.includes('Удалить из избранного') && app.element('results-grid').innerHTML.includes('Отменить запись'), 'Card states');
const restored = start(app.storage);
assert(restored.state.saved[0] === 7 && restored.state.bookings[0] === 7, 'Storage reload');
for (const filters of [{ 'max-price': '0' }, { date: '2026-12-31' }, { location: 'Северный', category: 'Музыка' }]) {
  app.filters(filters);
  app.search(true);
  assert(app.results().length === 0 && app.element('results-grid').innerHTML.includes('изменить условия'), 'No match message');
}
app.filters({ location: 'Онлайн' });
app.search(true);
assert([3, 9].includes(app.results()[0].id), 'Online filter and recovery after no matches');
app.search();
assert(app.results().map(x => x.id).join(',') === '3,9', 'Normal search after random');
assert(app.element('form-message').textContent === '', 'Old explanation cleared');
app.filters({ category: 'Творчество', location: 'Северный', date: '2026-12-11', 'max-price': '1700' });
app.search();
assert(app.results().length === 1 && app.results()[0].id === 8, 'Date lower bound includes selected date');
app.filters({ date: '2026-12-10' });
app.search();
assert(app.results().map(x => x.id).join(',') === '7,8,9,10', 'Date filter includes selected date and later dates');
app.filters({ date: '2026-02-30' });
const beforeInvalid = app.state.searches;
app.search();
assert(app.state.searches === beforeInvalid && app.element('form-message').textContent.includes('Проверьте фильтры'), 'Invalid date is rejected');
app.filters({ category: 'Несуществующая категория' });
app.search();
assert(app.state.searches === beforeInvalid, 'Invalid select value is rejected');
app.filters({});
app.element('trial-only').checked = true;
app.element('reset-filters').listeners.click();
assert(app.element('trial-only').checked === false && app.element('date').value === '' && app.results().length === 9, 'Reset clears all filters and restores upcoming catalog');
app.filters();
app.search();
assert(app.results().length === 9, 'Normal empty search restores future catalog');
app.filters({ 'max-price': '-1' });
const searches = app.state.searches;
const beforeInvalidBudget = app.results();
app.search(true);
assert(app.results() === beforeInvalidBudget && app.state.searches === searches, 'Invalid budget does not change results or metrics');
assert(app.element('form-message').textContent.includes('корректную'), 'Invalid budget message');
app.element('reset-metrics').listeners.click();
assert(app.state.searches === 0 && app.state.saved.length === 0 && app.state.bookings.length === 0, 'Reset unchanged');
// Combined trial filtering, sorting and collection management.
app.filters();
app.element('trial-only').checked = true;
app.search();
assert(app.results().map(x => x.id).join() === '2,4,7,8,10', 'Trial filter excludes past activity');
app.element('sort-order').value = 'price-asc';
assert(app.sortedResults(app.results()).map(x => x.id).join() === '7,4,10,8,2', 'Ascending prices');
app.element('sort-order').value = 'price-desc';
assert(app.sortedResults(app.results()).map(x => x.id).join() === '2,8,10,4,7', 'Descending prices');
app.element('sort-order').value = 'date';
const reversed = [...app.activities].reverse();
assert(app.sortedResults(reversed.filter(x => x.date >= '2026-12-06')).map(x => x.id).join() === '2,3,4,5,6,7,8,9,10', 'Date and time sorting');
assert(reversed[0].id === 10 && app.activities[0].id === 1, 'Sorting does not mutate catalog');
app.filters({ category: 'Спорт', location: 'Западный', date: '2026-12-10', 'max-price': '1200' });
app.search(true);
assert(app.results()[0].id === 7, 'Trial plus all filters and surprise');
app.click('save', 7);
app.click('booking', 7);
app.click('remove-saved', 7);
assert(app.state.saved.length === 0 && app.state.bookings[0] === 7, 'Removing favorite preserves booking');
assert(app.element('saved-grid').innerHTML.includes('Вы ещё ничего'), 'Empty favorites');
app.click('save', 7);
app.click('cancel-booking', 7);
assert(app.state.saved[0] === 7 && app.state.bookings.length === 0, 'Cancelling preserves favorite');
assert(app.element('bookings-grid').innerHTML.includes('пока нет записей'), 'Empty bookings');
assert(start(app.storage).state.bookings.length === 0, 'Cancellation persists');
app.click('booking', 7);
assert(app.element('bookings-grid').innerHTML.includes('Йога для начинающих'), 'Rebooking');
assert(app.results().length === 1 && app.results()[0].id === 7, 'Actions preserve surprise');
app.filters({ location: 'Онлайн' });
app.search();
assert(app.results().length === 0, 'No online trial results');
app.element('trial-only').checked = false;
app.search();
assert(app.results().length === 2, 'Disabling trial restores matches');
app.element('reset-metrics').listeners.click();
assert(app.element('bookings-grid').innerHTML.includes('пока нет записей'), 'Reset clears bookings view');
'PASS: search, surprise, declension, future dates, lower-bound date filter, invalid filters, reset, storage recovery, trial, sorting, remove/cancel, persistence';
