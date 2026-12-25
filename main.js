// ===== Контакты: впишите свои данные и сохраните файл =====
// Пустая строка — кнопка скрывается.
const CONTACTS = {
  telegram: "webjoi",   // ник без @, например: webjoi
  whatsapp: "",   // номер только цифрами с кодом страны, например: 37491000000
  email: "gosaweb7@gmail.com"       // например: hello@example.com
};
// ==========================================================
// Пока все три пустые, видна кнопка WhatsApp без получателя (только для просмотра). Перед публикацией впишите хотя бы один контакт.

const $ = (s) => document.querySelector(s), $$ = (s) => document.querySelectorAll(s);
const store = {}; // текущий язык и выбранная работа
const DICT = window.I18N;

// ---------- Язык: ?lang=hy|ru|en, иначе язык браузера, иначе армянский ----------
DICT.ru._title = document.title;
$$("[data-i18n]").forEach((el) => { DICT.ru[el.dataset.i18n] = el.textContent; });
$$("[data-i18n-alt]").forEach((el) => { DICT.ru[el.dataset.i18nAlt] = el.alt; });
$$("[data-i18n-aria]").forEach((el) => { DICT.ru[el.dataset.i18nAria] = el.getAttribute("aria-label"); });

function pickLang() {
  const m = location.search.match(/lang=(hy|ru|en)/);
  if (m) return m[1];
  for (const l of navigator.languages || [navigator.language || ""]) {
    const s = l.slice(0, 2).toLowerCase();
    if (s === "hy") return "hy";
    if (["ru", "uk", "be", "kk", "ky"].includes(s)) return "ru";
    if (s === "en") return "en";
  }
  return "hy";
}

const workUrl = (k, lang) => "works/" + k + "/index.html?lang=" + lang;
const shotUrl = (k) => "assets/home/" + k + "-" + store.lang + ".jpg";

// Снимок меняется, только когда новый уже загружен: без пустого места и мигания
function swapImage(img, src) {
  img.dataset.want = src;
  const next = new Image();
  next.onload = () => { if (img.dataset.want === src) img.src = src; };
  next.src = src;
}

// Все три языка лежат на странице друг на друге (stack.js), поэтому при переключении ничего не сдвигается
Stack.build(DICT, (copy, lang) => {
  copy.querySelectorAll('a[href^="works/"]').forEach((a) => { a.href = a.getAttribute("href") + "?lang=" + lang; });
});

function setLang(lang) {
  const d = DICT[lang];
  store.lang = lang;
  Stack.show(DICT, lang);
  document.title = d._title;
  $$("[data-i18n-alt]").forEach((el) => { el.alt = d[el.dataset.i18nAlt]; });
  $$("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", d[el.dataset.i18nAria]); });
  $$("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  $$("[data-shot]").forEach((i) => { swapImage(i, shotUrl(i.dataset.shot)); i.alt = d.shot[i.dataset.shot]; });
  labelPhone();
  tellFrame();
  updateMessage();
}

// ---------- Телефон на первом экране ----------
// На широком экране внутри живой сайт, на настоящем телефоне снимок со ссылкой: иначе страница застревает при прокрутке.
const phone = $(".phone"), wide = matchMedia("(min-width: 900px)");
let frame = null;

function scrollbarWidth() { // полоса прокрутки Windows прячется за край телефона
  const d = document.createElement("div");
  d.className = "probe";
  document.body.append(d);
  const w = d.offsetWidth - d.clientWidth;
  d.remove();
  return w;
}

// Сайт в телефоне переключает язык сам, без перезагрузки (works/common.js)
function tellFrame() {
  if (frame) frame.contentWindow.postMessage({ lang: store.lang }, "*");
}

function labelPhone() {
  const d = DICT[store.lang], k = store.work;
  const shot = $("[data-live-shot]"), link = $("[data-live]");
  swapImage(shot, shotUrl(k));
  shot.alt = d.shot[k];
  link.href = workUrl(k, store.lang);
  link.tabIndex = wide.matches ? -1 : 0;
  if (frame) frame.title = d.shot[k];
  Stack.text($("[data-hint]"), Object.fromEntries(Stack.LANGS.map((l) => [l, wide.matches ? DICT[l].live : DICT[l].tap])));
}

function showWork(k) {
  store.work = k;
  $$("[data-k]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === k));
  const old = [...phone.querySelectorAll("iframe")];
  frame = null;
  if (wide.matches) {
    const next = document.createElement("iframe");
    next.src = workUrl(k, store.lang) + "&shot";
    next.style.width = 390 + scrollbarWidth() + "px";
    // прежний сайт остаётся виден, пока новый не загрузится
    next.addEventListener("load", () => {
      if (frame !== next) return;
      next.classList.add("ready");
      tellFrame();
      setTimeout(() => old.forEach((f) => f.remove()), 350);
    });
    phone.append(next);
    frame = next;
  } else {
    old.forEach((f) => f.remove());
  }
  labelPhone();
}

const fitPhone = () => phone.style.setProperty("--k", phone.clientWidth / 390);
addEventListener("resize", fitPhone);
fitPhone();
wide.addEventListener("change", () => showWork(store.work));

// ---------- Анкета: складывает готовое сообщение, сама ничего не отправляет ----------
const form = $("[data-brief]");
const LINKS = {
  telegram: (v, t) => "https://t.me/" + encodeURIComponent(v.replace(/^@/, "")) + "?text=" + encodeURIComponent(t),
  whatsapp: (v, t) => "https://wa.me/" + v.replace(/\D/g, "") + "?text=" + encodeURIComponent(t),
  email: (v, t) => "mailto:" + v + "?subject=Webjoi&body=" + encodeURIComponent(t)
};
const noContacts = !Object.values(CONTACTS).some((v) => v.trim());

function updateMessage() {
  const box = form.elements.name;
  $("[data-count]").textContent = box.value.length + " / " + box.maxLength;
  Stack.text($("[data-msg]"), Object.fromEntries(Stack.LANGS.map((l) => [l, ""])));
  Stack.LANGS.forEach((l) => { $('[data-msg] .ln[lang="' + l + '"]').textContent = message(l); });
  const text = message(store.lang);
  $$("[data-contact]").forEach((a) => {
    const key = a.dataset.contact, value = CONTACTS[key].trim();
    a.hidden = !value && !(noContacts && key === "whatsapp");
    a.href = LINKS[key](value, text);
  });
  const by = ["telegram", "whatsapp", "email"].find((k) => CONTACTS[k].trim()) || "whatsapp";
  $("[data-ask]").href = LINKS[by](CONTACTS[by].trim(), DICT[store.lang].ask);
}

function message(lang) {
  const m = DICT[lang].m, f = form.elements;
  const biz = m[f.biz.value] || "", story = f.name.value.trim().replace(/\s+/g, " ");
  const stop = /[.!?…։:]$/.test(story) ? "" : m.end; // точку не ставим, если человек поставил её сам
  return [m.hi, biz && m.biz + biz + m.end, story && m.about + story + stop, m.goal + m[f.goal.value] + m.end].filter(Boolean).join(" ");
}

form.addEventListener("input", updateMessage);
form.addEventListener("submit", (e) => e.preventDefault());

$$("[data-k]").forEach((b) => b.addEventListener("click", () => {
  showWork(b.dataset.k);
  form.elements.biz.value = b.dataset.k;
  updateMessage();
}));
$$("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
$$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

store.work = "coffee";
store.lang = pickLang();
showWork("coffee");
setLang(store.lang);
