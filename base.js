// Общее для главной и страницы «3D и видео»: контакты, язык, ссылки.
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
const byLang = (f) => Object.fromEntries(Stack.LANGS.map((l) => [l, f(DICT[l])]));

const LINKS = {
  telegram: (v, t) => "https://t.me/" + encodeURIComponent(v.replace(/^@/, "")) + "?text=" + encodeURIComponent(t),
  whatsapp: (v, t) => "https://wa.me/" + v.replace(/\D/g, "") + "?text=" + encodeURIComponent(t),
  email: (v, t) => "mailto:" + v + "?subject=Webjoi&body=" + encodeURIComponent(t)
};
const noContacts = !Object.values(CONTACTS).some((v) => v.trim());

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

// Ссылки на наши же страницы открываются на том языке, который выбрал гость
const OWN = 'a[href*="index.html"]';
function ownLink(a, lang) {
  const [, page, hash] = a.getAttribute("href").match(/^([^?#]*)[^#]*(#.*)?$/);
  a.href = page + "?lang=" + lang + (hash || "");
}

// Снимок меняется, только когда новый уже загружен: без пустого места и мигания
function swapImage(img, src) {
  img.dataset.want = src;
  const next = new Image();
  next.onload = () => { if (img.dataset.want === src) img.src = src; };
  next.src = src;
}

// Все три языка лежат на странице друг на друге (stack.js), поэтому при переключении ничего не сдвигается
Stack.build(DICT, (copy, lang) => { copy.querySelectorAll(OWN).forEach((a) => ownLink(a, lang)); });

function setLang(lang) {
  const d = DICT[lang];
  store.lang = lang;
  Stack.show(DICT, lang);
  document.title = d._title;
  $$("[data-i18n-alt]").forEach((el) => { el.alt = d[el.dataset.i18nAlt]; });
  $$("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", d[el.dataset.i18nAria]); });
  $$("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  $$(OWN).forEach((a) => { if (!a.closest(".ln")) ownLink(a, lang); });
  $$("[data-shot]").forEach((i) => { swapImage(i, i.dataset.shot + "-" + lang + ".jpg"); });
  const by = ["telegram", "whatsapp", "email"].find((k) => CONTACTS[k].trim()) || "whatsapp";
  $$("[data-ask]").forEach((a) => { a.href = LINKS[by](CONTACTS[by].trim(), d[a.dataset.ask] || d.ask); });
  if (typeof onLang === "function") onLang(lang); // своё у каждой страницы
}

// ---------- Живая страница в телефоне ----------
function scrollbarWidth() { // полоса прокрутки Windows прячется за край телефона
  const d = document.createElement("div");
  d.className = "probe";
  document.body.append(d);
  const w = d.offsetWidth - d.clientWidth;
  d.remove();
  return w;
}
const fitPhone = () => $$(".phone").forEach((p) => p.style.setProperty("--k", p.clientWidth / 390));
addEventListener("resize", fitPhone);
fitPhone();

$$("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
$$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
