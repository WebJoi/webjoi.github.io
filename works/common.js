// Общий скрипт демо-сайтов.
// Язык: армянский — в самой разметке (по умолчанию), русский и английский — в window.DICT страницы.
// ?shot — режим для снимков и для телефона на главной (без кнопки «назад»).
(function () {
  const root = document.documentElement;
  root.classList.add("js");
  if (location.search.indexOf("shot") !== -1) root.classList.add("shot");

  const dict = window.DICT;
  dict.hy = { _title: document.title };
  document.querySelectorAll("[data-i18n]").forEach((el) => { dict.hy[el.dataset.i18n] = el.innerHTML; });
  Stack.build(dict);

  function setLang(lang) {
    Stack.show(dict, lang);
    document.title = dict[lang]._title;
    document.querySelectorAll("[data-lang]").forEach((b) => {
      const on = b.dataset.lang === lang;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on);
    });
    window.LANG = lang;
    document.querySelectorAll(".back-pill").forEach((a) => { a.href = "../../index.html?lang=" + lang + "#works"; });
    document.dispatchEvent(new CustomEvent("langchange", { detail: lang }));
  }
  document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
  // Главная страница переключает язык сайта в телефоне без перезагрузки
  addEventListener("message", (e) => {
    if (e.source === parent && e.data && Stack.LANGS.includes(e.data.lang)) setLang(e.data.lang);
  });
  const m = location.search.match(/lang=(hy|ru|en)/);
  setLang(m ? m[1] : "hy");
})();
