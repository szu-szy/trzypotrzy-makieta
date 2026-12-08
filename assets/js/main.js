// Trzy Po Trzy w Kamienicy - makieta strony głównej (moduł ES, bez zależności)

const root = document.documentElement;
root.classList.add('js');

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Godziny otwarcia: 0 = niedziela ... 6 = sobota, [otwarcie, zamknięcie] w minutach
const OPENING_HOURS = {
  0: [8 * 60, 21 * 60],
  1: [7 * 60, 21 * 60],
  2: [7 * 60, 21 * 60],
  3: [7 * 60, 21 * 60],
  4: [7 * 60, 21 * 60],
  5: [7 * 60, 22 * 60],
  6: [8 * 60, 22 * 60],
};

const formatTime = (minutes) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

/** Aktualny dzień tygodnia i minuta w strefie Europe/Warsaw. */
function warsawNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Warsaw',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type)?.value ?? '';
  const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return { day: days[get('weekday')] ?? 0, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

function initToday() {
  const { day, minutes } = warsawNow();
  const [open, close] = OPENING_HOURS[day];
  const target = document.querySelector('[data-today]');
  if (target) {
    const range = `${formatTime(open)}-${formatTime(close)}`;
    target.textContent = minutes >= open && minutes < close ? `otwarte, ${range}` : range;
  }
  document.querySelectorAll('[data-hours] [data-days]').forEach((row) => {
    const days = row.dataset.days.split(',').map(Number);
    row.classList.toggle('is-today', days.includes(day));
  });
}

function initHeader() {
  const header = document.querySelector('[data-header]');
  if (!header) return;
  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

function initDrawer() {
  const drawer = document.querySelector('[data-drawer]');
  const openBtn = document.querySelector('[data-drawer-open]');
  if (!drawer || !openBtn) return;
  const panel = drawer.querySelector('[data-drawer-panel]');
  const outside = [document.querySelector('main'), document.querySelector('.site-footer'), document.querySelector('[data-mobile-bar]')];
  let lastFocus = null;

  const open = () => {
    lastFocus = document.activeElement;
    drawer.hidden = false;
    openBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    outside.forEach((el) => el?.setAttribute('inert', ''));
    requestAnimationFrame(() => {
      drawer.classList.add('is-open');
      panel.querySelector(FOCUSABLE)?.focus();
    });
  };

  const close = ({ restoreFocus = true } = {}) => {
    if (drawer.hidden) return;
    drawer.classList.remove('is-open');
    openBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    outside.forEach((el) => el?.removeAttribute('inert'));
    const finish = () => { drawer.hidden = true; };
    if (prefersReducedMotion) finish();
    else panel.addEventListener('transitionend', finish, { once: true });
    if (restoreFocus) (lastFocus ?? openBtn).focus();
  };

  openBtn.addEventListener('click', open);
  drawer.querySelectorAll('[data-drawer-close]').forEach((el) => el.addEventListener('click', () => close()));
  drawer.querySelectorAll('a[href^="#"]').forEach((link) => link.addEventListener('click', () => close({ restoreFocus: false })));

  drawer.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.matchMedia('(min-width: 1241px)').addEventListener('change', (mq) => {
    if (mq.matches) close({ restoreFocus: false });
  });
}

function initActiveNav() {
  const links = [...document.querySelectorAll('.main-nav__list a[href^="#"]')];
  const sections = links.map((link) => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  if (!sections.length || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((link) => {
        if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((section) => observer.observe(section));
}

function initTabs() {
  document.querySelectorAll('[data-tabs]').forEach((wrapper) => {
    const tabs = [...wrapper.querySelectorAll('[role="tab"]')];
    const select = (tab, focus = true) => {
      tabs.forEach((item) => {
        const selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(item.getAttribute('aria-controls'));
        panel.hidden = !selected;
        if (selected) {
          panel.classList.remove('is-entering');
          void panel.offsetWidth;
          panel.classList.add('is-entering');
        }
      });
      if (focus) tab.focus();
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(tab, false));
      tab.addEventListener('keydown', (event) => {
        const moves = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
        if (event.key in moves) {
          event.preventDefault();
          select(tabs[(index + moves[event.key] + tabs.length) % tabs.length]);
        } else if (event.key === 'Home') {
          event.preventDefault();
          select(tabs[0]);
        } else if (event.key === 'End') {
          event.preventDefault();
          select(tabs[tabs.length - 1]);
        }
      });
    });
  });
}

function initLightbox() {
  const dialog = document.querySelector('[data-lightbox]');
  const buttons = [...document.querySelectorAll('[data-gallery] .gallery__btn')];
  if (!dialog || !buttons.length || typeof dialog.showModal !== 'function') return;
  const img = dialog.querySelector('[data-lightbox-img]');
  const caption = dialog.querySelector('[data-lightbox-caption]');
  let current = 0;
  let opener = null;

  const show = (index) => {
    current = (index + buttons.length) % buttons.length;
    const btn = buttons[current];
    const thumb = btn.querySelector('img');
    img.src = btn.dataset.full;
    img.width = Number(btn.dataset.w);
    img.height = Number(btn.dataset.h);
    img.alt = thumb.alt;
    caption.textContent = `${thumb.alt} (${current + 1} z ${buttons.length})`;
  };

  buttons.forEach((btn, index) => btn.addEventListener('click', () => {
    opener = btn;
    show(index);
    dialog.showModal();
    document.body.style.overflow = 'hidden';
  }));

  dialog.querySelector('[data-lightbox-prev]').addEventListener('click', () => show(current - 1));
  dialog.querySelector('[data-lightbox-next]').addEventListener('click', () => show(current + 1));
  dialog.querySelector('[data-lightbox-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') show(current + 1);
    if (event.key === 'ArrowLeft') show(current - 1);
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.classList.contains('lightbox__inner')) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.style.overflow = '';
    opener?.focus();
  });
}

// Komunikaty jak w Contact Form 7 (wersja polska)
const MESSAGES = {
  required: 'Pole jest wymagane.',
  email: 'Wprowadzony adres e-mail jest nieprawidłowy.',
  tel: 'Wprowadzony numer telefonu jest nieprawidłowy.',
  datePast: 'Data jest wcześniejsza niż najwcześniejsza dozwolona.',
  number: 'Liczba osób jest nieprawidłowa.',
  consent: 'Musisz zaakceptować warunki przed wysłaniem wiadomości.',
  summary: 'Jedno lub więcej pól zawiera błędne dane. Sprawdź je i spróbuj ponownie.',
  sent: 'Dziękujemy za wiadomość. Została ona wysłana.',
};

const todayIso = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

function validateField(field, form) {
  const value = field.type === 'checkbox' ? field.checked : field.value.trim();
  if (field.required && !value) return field.type === 'checkbox' ? MESSAGES.consent : MESSAGES.required;
  if (!value) return '';
  switch (field.name) {
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) ? '' : MESSAGES.email;
    case 'telefon':
      return /^(\+?48)?\d{9}$/.test(value.replace(/[\s()-]/g, '')) ? '' : MESSAGES.tel;
    case 'data':
      return value < todayIso() ? MESSAGES.datePast : '';
    case 'osoby': {
      const count = Number(value);
      return Number.isInteger(count) && count >= 1 && count <= 200 ? '' : MESSAGES.number;
    }
    case 'godzina': {
      const dateValue = form.elements.data.value;
      if (!dateValue) return '';
      const [h, m] = value.split(':').map(Number);
      const [open, close] = OPENING_HOURS[new Date(`${dateValue}T12:00:00`).getDay()];
      const minutes = h * 60 + m;
      return minutes >= open && minutes <= close - 60
        ? ''
        : `Wybierz godzinę w czasie otwarcia: ${formatTime(open)}-${formatTime(close - 60)}.`;
    }
    default:
      return '';
  }
}

function setError(field, message) {
  const error = document.getElementById(`${field.id}-err`);
  field.setAttribute('aria-invalid', message ? 'true' : 'false');
  if (!error) return;
  error.textContent = message;
  error.hidden = !message;
}

function initForm() {
  const form = document.querySelector('[data-form]');
  if (!form) return;
  const alertBox = form.querySelector('[data-form-alert]');
  const fields = [...form.querySelectorAll('input[required], textarea[required]')];
  const startedAt = Date.now();
  const submitBtn = form.querySelector('[type="submit"]');
  let pressingSubmit = false;
  submitBtn.addEventListener('pointerdown', () => { pressingSubmit = true; });
  window.addEventListener('pointerup', () => { setTimeout(() => { pressingSubmit = false; }, 0); });
  form.elements.data.min = todayIso();

  fields.forEach((field) => {
    const check = () => setError(field, validateField(field, form));
    // Przy przejściu prosto na „Wyślij” nie pokazujemy błędu na blur: komunikat przesunąłby przycisk
    // między mousedown a mouseup i kliknięcie by przepadło. Walidację robi wtedy submit.
    field.addEventListener('blur', (event) => {
      if (pressingSubmit || event.relatedTarget === submitBtn) return;
      if (field.value || field.type === 'checkbox') check();
    });
    field.addEventListener('input', () => { if (field.getAttribute('aria-invalid') === 'true') check(); });
    field.addEventListener('change', () => { if (field.getAttribute('aria-invalid') === 'true') check(); });
  });

  // Przyciski „Zarezerwuj” / „Zapytaj o wolne terminy” ustawiają rodzaj zapytania
  document.querySelectorAll('[data-reserve]').forEach((link) => link.addEventListener('click', () => {
    const radio = form.querySelector(`input[name="rodzaj"][value="${link.dataset.reserve}"]`);
    if (radio) radio.checked = true;
  }));

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    let firstInvalid = null;
    fields.forEach((field) => {
      const message = validateField(field, form);
      setError(field, message);
      if (message && !firstInvalid) firstInvalid = field;
    });

    if (firstInvalid) {
      alertBox.className = 'form__alert';
      alertBox.textContent = MESSAGES.summary;
      alertBox.hidden = false;
      firstInvalid.focus();
      return;
    }

    // Antyspam po stronie serwera w motywie: honeypot + próg czasu + reCAPTCHA v3. Tu tylko podgląd.
    const isBot = form.elements.www.value !== '' || Date.now() - startedAt < 3000;
    alertBox.hidden = false;
    alertBox.className = 'form__alert is-success';
    alertBox.textContent = isBot ? MESSAGES.summary : MESSAGES.sent;
    alertBox.focus();
    if (!isBot) {
      form.reset();
      fields.forEach((field) => field.removeAttribute('aria-invalid'));
    }
  });
}

function initMobileBar() {
  const bar = document.querySelector('[data-mobile-bar]');
  const hero = document.querySelector('.hero');
  const booking = document.querySelector('#rezerwacja');
  if (!bar || !hero || !('IntersectionObserver' in window)) return;
  let pastHero = false;
  let atBooking = false;
  const update = () => bar.classList.toggle('is-visible', pastHero && !atBooking);
  new IntersectionObserver(([entry]) => { pastHero = !entry.isIntersecting; update(); }).observe(hero);
  new IntersectionObserver(([entry]) => { atBooking = entry.isIntersecting; update(); }).observe(booking);
}

function initReveal() {
  const items = document.querySelectorAll('[data-reveal]');
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('is-in'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach((item) => observer.observe(item));
}

initToday();
initHeader();
initDrawer();
initActiveNav();
initTabs();
initLightbox();
initForm();
initMobileBar();
initReveal();
