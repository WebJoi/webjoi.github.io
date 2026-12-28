// Смена языка без скачков: армянский, русский и английский лежат в одной ячейке друг на друге.
// Место всегда занято под самый длинный текст, при переключении меняется только видимость (stack.css).
// data-i18n — отдельный текст; data-stack — целый блок (заголовок с абзацем) копируется на каждый язык;
// data-plain — просто подменить текст на месте (строки меню, где запас места был бы виден).
window.Stack = (function () {
  const LANGS = ["hy", "ru", "en"];
  const plain = [];
  let shown = false;
  // Строка не начинается с тире, а короткое последнее слово длинного текста не остаётся на строке одно
  const tidy = (html) => html.replace(/ —/g, "\u00a0—").replace(/^([^<]{60,}) ([^ <]{1,10})$/, "$1\u00a0$2");

  function layer(lang, tag) {
    const el = document.createElement(tag);
    el.className = "ln";
    el.lang = lang;
    return el;
  }

  function build(dict, onCopy) {
    document.querySelectorAll("[data-stack]").forEach((box) => {
      const html = box.innerHTML;
      box.classList.add("stack");
      box.replaceChildren(...LANGS.map((lang) => {
        const copy = layer(lang, "div");
        copy.innerHTML = html;
        copy.querySelectorAll("[data-i18n]").forEach((el) => {
          el.innerHTML = tidy(dict[lang][el.dataset.i18n]);
          el.removeAttribute("data-i18n");
        });
        if (onCopy) onCopy(copy, lang);
        return copy;
      }));
    });
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      if (el.matches("option, text, [data-plain]")) { plain.push(el); return; }
      text(el, Object.fromEntries(LANGS.map((lang) => [lang, dict[lang][el.dataset.i18n]])));
    });
  }

  // Три варианта текста в одном элементе; повторный вызов обновляет их
  function text(el, values) {
    let box = el.firstElementChild;
    if (!box || !box.classList.contains("stack")) {
      box = document.createElement("span");
      box.className = "stack";
      box.append(...LANGS.map((lang) => layer(lang, "span")));
      el.replaceChildren(box);
    }
    LANGS.forEach((lang, i) => { box.children[i].innerHTML = tidy(values[lang]); });
  }

  // Плавно меняем только по нажатию: при открытии страницы нужный язык стоит сразу
  function show(dict, lang) {
    if (shown) document.documentElement.classList.add("lang-live");
    shown = true;
    document.documentElement.lang = lang;
    plain.forEach((el) => { el.innerHTML = dict[lang][el.dataset.i18n]; });
  }

  const read = (el, lang) => (el.querySelector('.ln[lang="' + lang + '"]') || el).textContent.trim();

  return { LANGS, build, text, show, read };
})();
