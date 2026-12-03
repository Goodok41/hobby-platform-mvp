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
    querySelector(selector) {
      if (!elements[selector]) elements[selector] = {
        value: '', textContent: '', innerHTML: '', listeners: {},
        addEventListener(type, callback) { this.listeners[type] = callback; },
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
    return { results: () => currentResults, state, activities };
  `)(document, localStorage, { setTimeout() {} });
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
assert(app.results().length === 10, 'Initial catalog');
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
assert(app.element('results-grid').innerHTML.includes('Сохранено') && app.element('results-grid').innerHTML.includes('Записано'), 'Card states');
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
assert(app.results().length === 1 && app.results()[0].id === 8, 'Normal search with all filters');
app.filters();
app.search();
assert(app.results().length === 10, 'Normal empty search restores catalog');
app.filters({ 'max-price': '-1' });
const searches = app.state.searches;
app.search(true);
assert(app.results().length === 10 && app.state.searches === searches, 'Invalid budget does not change results or metrics');
assert(app.element('form-message').textContent.includes('корректную'), 'Invalid budget message');
app.element('reset-metrics').listeners.click();
assert(app.state.searches === 0 && app.state.saved.length === 0 && app.state.bookings.length === 0, 'Reset unchanged');
'PASS: search, surprise, filters, repeats, empty/single results, save/book, persistence, reset';
