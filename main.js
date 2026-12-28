// Главная: телефон с живым сайтом и анкета. Контакты и язык лежат в base.js.

const workUrl = (k, lang) => "works/" + k + "/index.html?lang=" + lang;
const shotUrl = (k) => "assets/home/" + k + "-" + store.lang + ".jpg";

function onLang(lang) {
  $$("[data-shot]").forEach((i) => { i.alt = DICT[lang].shot[i.dataset.work]; });
  labelPhone();
  tellFrame();
  updateMessage();
}

// ---------- Телефон на первом экране ----------
// На широком экране внутри живой сайт, на настоящем телефоне снимок со ссылкой: иначе страница застревает при прокрутке.
const phone = $(".phone"), wide = matchMedia("(min-width: 900px)");
let frame = null;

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

wide.addEventListener("change", () => showWork(store.work));

// ---------- Анкета: складывает готовое сообщение, сама ничего не отправляет ----------
const form = $("[data-brief]");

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

store.work = "coffee";
store.lang = pickLang();
showWork("coffee");
setLang(store.lang);
