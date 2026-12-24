// Бронь: считает сумму за ночи и собирает ссылку WhatsApp с готовым текстом на выбранном языке.
// Пример без настоящего номера: WhatsApp открывается с готовым текстом и спрашивает, кому отправить. Для клиента вписать номер.
const PHONE = "";
const FMT = {
  hy: (n) => n.toLocaleString("ru-RU").replace(/\u00a0/g, " ") + " ֏",
  ru: (n) => n.toLocaleString("ru-RU").replace(/\u00a0/g, " ") + " ֏",
  en: (n) => n.toLocaleString("en-US") + " ֏"
};
const NIGHTS = {
  hy: (n) => `${n} գիշեր`,
  ru: (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "ночь" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "ночи" : "ночей"}`,
  en: (n) => `${n} night${n === 1 ? "" : "s"}`
};
const SUM = { hy: "Գումարը", ru: "Сумма", en: "Total" };
const PICK = { hy: "Ընտրեք օրերը", ru: "Выберите даты", en: "Choose dates" };
const MSG = {
  hy: (r, a, b, g, s) => `Բարև ձեզ։ Ուզում եմ ամրագրել՝ ${r}, ${a} – ${b}, հյուրեր՝ ${g}${s ? `, ${s}` : ""}։`,
  ru: (r, a, b, g, s) => `Здравствуйте! Хочу забронировать: ${r}, ${a} – ${b}, гостей: ${g}${s ? `, ${s}` : ""}.`,
  en: (r, a, b, g, s) => `Hello! I'd like to book: ${r}, ${a} – ${b}, guests: ${g}${s ? `, ${s}` : ""}.`
};

const $ = (id) => document.getElementById(id);
const iso = (d) => d.toISOString().slice(0, 10);
const start = new Date(); start.setDate(start.getDate() + 7);
const end = new Date(start); end.setDate(end.getDate() + 3);
$("in").value = iso(start);
$("out").value = iso(end);
$("in").min = iso(new Date());

function update() {
  const lang = window.LANG || "hy";
  const a = $("in").value, b = $("out").value;
  const nights = a && b ? Math.round((new Date(b) - new Date(a)) / 864e5) : 0;
  const price = Number($("room").value);
  const sum = nights > 0 ? `${NIGHTS[lang](nights)} — ${FMT[lang](nights * price)}` : "";
  // Сумма стоит в своей ячейке постоянной ширины, остальные поля не двигаются
  const each = (fn) => Object.fromEntries(Stack.LANGS.map((l) => [l, fn(l)]));
  Stack.text($("nights"), each((l) => (sum ? NIGHTS[l](nights) : SUM[l])));
  Stack.text($("total"), each((l) => (sum ? FMT[l](nights * price) : PICK[l])));
  $("total").classList.toggle("empty", !sum);
  const room = $("room").selectedOptions[0].textContent;
  const text = MSG[lang](room, a || "?", b || "?", $("guests").value || "?", sum);
  $("wa").href = `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;
  $("wa").target = "_blank";
  $("wa").rel = "noopener";
}
// Перенесли заезд — выезд сдвигается следом, число ночей сохраняется
let stay = 3;
$("in").addEventListener("input", () => {
  if (!$("in").value) return;
  const day = new Date($("in").value);
  day.setUTCDate(day.getUTCDate() + 1);
  $("out").min = iso(day);
  if (!$("out").value || $("out").value < iso(day)) {
    day.setUTCDate(day.getUTCDate() + stay - 1);
    $("out").value = iso(day);
  }
});
$("out").addEventListener("input", () => {
  const n = Math.round((new Date($("out").value) - new Date($("in").value)) / 864e5);
  if (n > 0) stay = n;
});
["in", "out", "room", "guests"].forEach((id) => $(id).addEventListener("input", update));
document.addEventListener("langchange", update);
update();

// ---------- Галерея номера: миниатюра меняет большое фото, на телефоне можно листать пальцем ----------
const VIEWS = {
  hy: [["Մահճակալ և պատշգամբ", "Սենյակը՝ մուտքի կողմից", "Բազմոց պատշգամբի մոտ", "Տեսարան պատշգամբից"], ["Տնակը դրսից", "Հյուրասենյակ", "Ննջասենյակ", "Ճաշասեղան"], ["Մահճակալ տանիքի տակ", "Հյուրասենյակ՝ բուխարիով", "Բուխարի", "Տեռաս անտառում"]],
  ru: [["Кровать и балкон", "Комната со стороны входа", "Диван у балкона", "Вид с балкона"], ["Домик снаружи", "Гостиная", "Спальня", "Обеденный стол"], ["Кровать под крышей", "Гостиная с камином", "Камин", "Терраса в лесу"]],
  en: [["Bed and balcony", "The room from the entrance", "Sofa by the balcony", "View from the balcony"], ["The cabin outside", "Living room", "Bedroom", "Dining table"], ["Bed under the roof", "Living room with fireplace", "Fireplace", "Terrace in the forest"]]
};
document.querySelectorAll(".gal").forEach((gal, room) => {
  const main = gal.querySelector(".gal-main"), thumbs = [...gal.querySelectorAll("button")];
  let now = 0;
  const name = () => {
    const words = VIEWS[window.LANG || "hy"][room];
    thumbs.forEach((b, i) => b.setAttribute("aria-label", words[i]));
    main.lastElementChild.alt = words[now];
  };
  function show(i) {
    if (i === now || !thumbs[i]) return;
    now = i;
    thumbs.forEach((b, n) => b.setAttribute("aria-pressed", n === i));
    const next = new Image(1200, 800);
    next.src = thumbs[i].dataset.photo;
    // старое фото остаётся, пока новое не загрузится; быстрые щелчки не путаются
    next.decode().catch(() => {}).then(() => {
      if (now !== i) return;
      const old = main.lastElementChild;
      main.replaceChildren(old, next);
      name();
      setTimeout(() => old.remove(), 300);
    });
  }
  thumbs.forEach((b, i) => b.addEventListener("click", () => show(i)));
  // остальные большие фото подгружаем, когда человек потянулся к миниатюрам
  gal.addEventListener("pointerenter", () => thumbs.forEach((b) => { new Image().src = b.dataset.photo; }), { once: true });
  let x = null, y = null;
  main.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") { x = e.clientX; y = e.clientY; } });
  main.addEventListener("pointerup", (e) => {
    if (x === null) return;
    const dx = e.clientX - x, dy = e.clientY - y;
    x = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show((now + (dx < 0 ? 1 : thumbs.length - 1)) % thumbs.length);
  });
  main.addEventListener("pointercancel", () => { x = null; });
  document.addEventListener("langchange", name);
  name();
});
