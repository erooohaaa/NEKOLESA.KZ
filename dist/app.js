'use strict';

const cars = [
  { id: 1, brand: 'BMW', name: 'BMW 530i', year: 2024, price: 32900000, km: 18000, engine: '2.0 л', body: 'sedan', transmission: 'automatic', country: 'Германия', photo: 'bmw' },
  { id: 2, brand: 'Mercedes-Benz', name: 'Mercedes-Benz E 300', year: 2024, price: 35900000, km: 21000, engine: '2.0 л', body: 'sedan', transmission: 'automatic', country: 'Германия', photo: 'mercedes' },
  { id: 3, brand: 'Audi', name: 'Audi A6 55 TFSI', year: 2023, price: 24900000, km: 36000, engine: '3.0 л', body: 'sedan', transmission: 'automatic', country: 'Германия', photo: 'audi' },
  { id: 4, brand: 'Porsche', name: 'Porsche Panamera', year: 2024, price: 61500000, km: 9000, engine: '2.9 л', body: 'liftback', transmission: 'automatic', country: 'Германия', photo: 'porsche' },
  { id: 5, brand: 'Volvo', name: 'Volvo S90', year: 2023, price: 22900000, km: 29000, engine: '2.0 л', body: 'sedan', transmission: 'automatic', country: 'Швеция', photo: 'volvo' },
  { id: 6, brand: 'Lexus', name: 'Lexus ES 300h', year: 2024, price: 26500000, km: 15000, engine: '2.5 л', body: 'sedan', transmission: 'automatic', country: 'Япония', photo: 'lexus' },
  { id: 7, brand: 'Genesis', name: 'Genesis G80', year: 2024, price: 28900000, km: 20000, engine: '2.5 л', body: 'sedan', transmission: 'automatic', country: 'Южная Корея', photo: 'genesis' },
  { id: 8, brand: 'Hongqi', name: 'Hongqi H9', year: 2025, price: 31900000, km: 11000, engine: '2.0 л', body: 'sedan', transmission: 'automatic', country: 'Китай', photo: 'hongqi' },
  { id: 9, brand: 'Ford', name: 'Ford Mustang GT Convertible', year: 2025, price: 42900000, km: 3000, engine: '5.0 л V8', body: 'convertible', transmission: 'automatic', country: 'США', photo: 'mustang' }
];

const bodyNames = {
  sedan: 'Седан',
  suv: 'Кроссовер / SUV',
  liftback: 'Лифтбек',
  convertible: 'Кабриолет'
};

const $ = id => document.getElementById(id);
const money = value => Number(value).toLocaleString('ru-RU') + ' ₸';
const escapeText = text => String(text).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const readStorage = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
};

let favorites = readStorage('nekolesa-v2-favorites', []);
let listings = [...cars, ...readStorage('nekolesa-v2-listings', [])];
let favoritesOnly = false;
let loadTimer;
let phoneTimer;
let toastTimer;

function filteredCars() {
  const brand = $('brand').value;
  const body = $('body-type').value;
  const gearbox = $('transmission').value;
  const maxPrice = Number($('max-price').value);
  const minYear = Number($('year-from').value);
  const query = $('search-input').value.trim().toLowerCase();
  const result = listings.filter(car =>
    (!favoritesOnly || favorites.includes(car.id)) &&
    (!brand || car.brand === brand) &&
    (!body || car.body === body) &&
    (!gearbox || car.transmission === gearbox) &&
    (!maxPrice || car.price <= maxPrice) &&
    (!minYear || car.year >= minYear) &&
    car.name.toLowerCase().includes(query)
  );
  if ($('sort').value === 'price-asc') result.sort((a, b) => a.price - b.price);
  if ($('sort').value === 'price-desc') result.sort((a, b) => b.price - a.price);
  if ($('sort').value === 'year-desc') result.sort((a, b) => b.year - a.year);
  return result;
}

function carCard(car) {
  const saved = favorites.includes(car.id);
  return `<article id="car-${car.id}" class="car-card" data-brand="${escapeText(car.brand)}" data-price="${car.price}">
    <div id="photo-${car.id}" class="car-photo" tabindex="0" role="button" aria-label="Фото ${escapeText(car.name)}" data-photo="${car.photo}">
      <span class="country-tag">${escapeText(car.country || "Астана")}</span>
      <span id="hover-${car.id}" class="photo-overlay">Двойной клик — открыть объявление</span>
    </div>
    <button id="favorite-${car.id}" class="favorite-button ${saved ? 'saved' : ''}" aria-label="Избранное" aria-pressed="${saved}">${saved ? '♥' : '♡'}</button>
    <div class="car-info">
      <h3 class="car-name">${escapeText(car.name)}</h3>
      <p class="car-price">${money(car.price)}</p>
      <div class="specs"><span>${car.year} г.</span><span>·</span><span>${car.km ? car.km.toLocaleString('ru-RU') + ' км' : 'Пробег не указан'}</span><span>·</span><span>${escapeText(car.engine)}</span><span>·</span><span>${car.transmission === 'manual' ? 'Механика' : 'Автомат'}</span></div>
      <div class="card-bottom"><span>Астана</span><button id="details-${car.id}" class="details-button">Подробнее</button></div>
    </div>
  </article>`;
}

function renderCars() {
  const result = filteredCars();
  $('car-list').innerHTML = result.length ? result.map(carCard).join('') : '<div id="empty-results" class="empty">Автомобили не найдены. Попробуйте изменить фильтры.</div>';
  $('results-count').textContent = 'Найдено: ' + result.length;
  $('favorite-count').textContent = favorites.length;
  $('loading').hidden = true;
  $('search-button').disabled = false;

  result.forEach(car => {
    $('favorite-' + car.id).onclick = event => toggleFavorite(car.id, event.currentTarget);
    $('details-' + car.id).onclick = () => openCar(car);
    $('photo-' + car.id).ondblclick = () => openCar(car);
    $('photo-' + car.id).onkeydown = event => {
      if (event.key === 'Enter' || event.key === ' ') openCar(car);
    };
  });
}

function loadCars(delay = 1800) {
  clearTimeout(loadTimer);
  $('car-list').innerHTML = '';
  $('loading').hidden = false;
  $('results-count').textContent = 'Ищем объявления…';
  $('search-button').disabled = true;
  loadTimer = setTimeout(renderCars, delay);
}

function showToast(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => $('toast').hidden = true, 2500);
}

function toggleFavorite(id, button) {
  const saved = favorites.includes(id);
  favorites = saved ? favorites.filter(item => item !== id) : [...favorites, id];
  localStorage.setItem('nekolesa-v2-favorites', JSON.stringify(favorites));
  $('favorite-count').textContent = favorites.length;
  if (favoritesOnly) renderCars();
  else {
    button.classList.toggle('saved', !saved);
    button.setAttribute('aria-pressed', String(!saved));
    button.textContent = saved ? '♡' : '♥';
  }
  showToast(saved ? 'Удалено из избранного' : 'Добавлено в избранное');
}

function openCar(car) {
  clearTimeout(phoneTimer);
  $('car-details').innerHTML = `<div class="detail-photo" data-photo="${car.photo}"></div>
    <div class="detail-content"><h2 id="detail-title">${escapeText(car.name)}</h2><div class="car-price">${money(car.price)}</div>
    <p>${car.year} год · ${escapeText(car.engine)} · Астана · ${bodyNames[car.body] || 'Не указан'}</p>
    <p>Демонстрационное объявление. Контакты продавца условные.</p>
    <button id="show-phone" class="button primary">Показать телефон</button>
    <div id="phone-area" aria-live="polite"></div></div>`;
  $('car-dialog').showModal();
  $('show-phone').onclick = () => {
    $('show-phone').disabled = true;
    $('show-phone').textContent = 'Загрузка…';
    phoneTimer = setTimeout(() => {
      $('phone-area').innerHTML = '<p id="seller-phone"><strong>+7 (000) 000-00-00</strong> · Демо-номер</p>';
      $('show-phone').hidden = true;
    }, 2500);
  };
}

function showCatalog(onlyFavorites) {
  favoritesOnly = onlyFavorites;
  $('filter-form').reset();
  $('sort').value = 'default';
  $('catalog-link').classList.toggle('active', !onlyFavorites);
  $('favorites-link').classList.toggle('active', onlyFavorites);
  $('results-title').textContent = onlyFavorites ? 'Избранные автомобили' : 'Автомобили в Астане';
  loadCars(900);
}

$('filter-form').onsubmit = event => {
  event.preventDefault();
  loadCars();
};
$('reset-button').onclick = () => {
  $('filter-form').reset();
  $('sort').value = 'default';
  loadCars(900);
};
$('sort').onchange = () => loadCars(500);
$('catalog-link').onclick = () => showCatalog(false);
$('favorites-link').onclick = () => showCatalog(true);
$('close-details').onclick = () => $('car-dialog').close();
$('add-listing').onclick = () => $('listing-dialog').showModal();
$('cancel-listing').onclick = () => $('listing-dialog').close();
$('listing-form').onsubmit = event => {
  event.preventDefault();
  const name = $('listing-name').value.trim();
  const car = {id: Date.now(), brand: name.split(' ')[0], name, price: Number($('listing-price').value), year: Number($('listing-year').value), body: $('listing-body').value, transmission: 'automatic', km: 0, engine: 'Не указан', photo: 'listing'};
  const custom = readStorage('nekolesa-v2-listings', []);
  custom.push(car);
  localStorage.setItem('nekolesa-v2-listings', JSON.stringify(custom));
  listings.push(car);
  $('listing-dialog').close();
  $('listing-form').reset();
  showCatalog(false);
  showToast('Объявление опубликовано в этом браузере');
};

loadCars(1600);
