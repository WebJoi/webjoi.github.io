// Калькулятор стоимости ремонта (цены демонстрационные), тексты на трёх языках.
// План квартиры растёт вместе с площадью: прямоугольник 1.4 : 1, размеры подписаны как на чертеже.
const area = document.getElementById("area");       // ползунок, целые метры
const areaNum = document.getElementById("areaNum"); // точное число, можно с запятой
const LIMIT = { min: 10, max: 500 };
const design = document.getElementById("design");
const $ = (id) => document.getElementById(id);

function fmt(n) {
  return window.LANG === "en"
    ? n.toLocaleString("en-US") + " ֏"
    : n.toLocaleString("ru-RU").replace(/\u00a0/g, " ") + " ֏";
}
// 63.5 → «63,5» по-русски и по-армянски
const num = (n) => (window.LANG === "en" ? String(n) : String(n).replace(".", ","));

function daysText(w, lang) {
  if (lang === "en") return `Timeline: about ${w} weeks`;
  if (lang === "ru") {
    const word = w % 10 === 1 && w % 100 !== 11 ? "недели" : "недель"; // «около 21 недели», «около 4 недель»
    return `Срок: около ${w} ${word}`;
  }
  return `Ժամկետը՝ մոտ ${w} շաբաթ`;
}
const MSG = {
  hy: (m2, kind, d, total) => `Բարև ձեզ։ Հաշվարկ կայքից՝ ${m2} m², ${kind}${d ? ", դիզայն-նախագծով" : ""} — ${total}։ Ուզում եմ չափագրում։`,
  ru: (m2, kind, d, total) => `Здравствуйте! Расчёт с сайта: ${m2} м², ${kind}${d ? ", с дизайн-проектом" : ""} — ${total}. Хочу замер.`,
  en: (m2, kind, d, total) => `Hello! Estimate from the website: ${m2} m², ${kind}${d ? ", with a design project" : ""} — ${total}. I'd like a measurement visit.`
};

// План рисуется в настоящих пикселях поля: оно подстраивается под высоту экрана, а подписи остаются крупными
const PAD = { left: 60, top: 40, right: 60, bottom: 18 };
let m2 = 60;
function set(el, attrs) { Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k])); }

function drawPlan() {
  const W = $("plan").clientWidth, H = $("plan").clientHeight;
  if (!W || !H || !m2) return;
  set($("plan"), { viewBox: `0 0 ${W} ${H}` });
  const big = Math.max(200, m2), bigW = Math.sqrt(big * 1.4); // квартира 200 m² и больше заполняет поле
  const scale = Math.min((W - PAD.left - PAD.right) / bigW, (H - PAD.top - PAD.bottom) / (big / bigW));
  const wM = Math.sqrt(m2 * 1.4), hM = m2 / wM;
  const w = wM * scale, h = hM * scale;
  const x = PAD.left + (W - PAD.left - PAD.right - w) / 2;
  const y = PAD.top + (H - PAD.top - PAD.bottom - h) / 2;
  set($("room"), { x, y, width: w, height: h });
  set($("dimW"), { x1: x, y1: y - 12, x2: x + w, y2: y - 12 });
  set($("dimH"), { x1: x + w + 12, y1: y, x2: x + w + 12, y2: y + h });
  set($("txtW"), { x: x + w / 2, y: y - 19 });
  set($("txtH"), { x: x + w + 20, y: y + h / 2 + 5 });
  const label = num(m2) + " m²", size = Math.max(11, Math.min(30, h * .5, w / (label.length * .62)));
  set($("txtA"), { x: x + w / 2, y: y + h / 2 + size * .35, "font-size": size });
  $("txtW").textContent = num(wM.toFixed(1)) + " m";
  $("txtH").textContent = num(hM.toFixed(1)) + " m";
  $("txtA").textContent = label;
}

function update() {
  const kind = document.querySelector("input[name=kind]:checked");
  const perM2 = Number(kind.value) + (design.checked ? 4000 : 0);
  const total = Math.round(m2 * perM2);
  const weeks = Math.max(2, Math.round(m2 / 15 * (Number(kind.value) > 30000 ? 1.6 : 1)));
  if (document.activeElement !== areaNum) areaNum.value = num(m2);
  $("total").textContent = fmt(total);
  Stack.text($("days"), Object.fromEntries(Stack.LANGS.map((l) => [l, daysText(weeks, l)])));
  drawPlan();

  const kindName = Stack.read(kind.parentElement.querySelector("span"), window.LANG);
  const text = (MSG[window.LANG] || MSG.hy)(num(m2), kindName, design.checked, fmt(total));
  const send = $("send");
  send.href = "https://t.me/share/url?url=&text=" + encodeURIComponent(text);
  send.target = "_blank";
  send.rel = "noopener";
}

area.addEventListener("input", () => { m2 = Number(area.value); update(); });
// Пока человек печатает, считаем то, что уже введено; за границы не выходим, лишние знаки убираем
const clamp = (n) => Math.min(LIMIT.max, Math.max(LIMIT.min, n));
areaNum.addEventListener("input", () => {
  areaNum.value = areaNum.value.replace(/[^\d.,]/g, "");
  const n = Math.round(parseFloat(areaNum.value.replace(",", ".")) * 10) / 10;
  if (!(n >= LIMIT.min)) return; // «6» по дороге к «63» ещё не ответ
  m2 = clamp(n);
  area.value = m2;
  update();
});
areaNum.addEventListener("focus", () => areaNum.select());
areaNum.addEventListener("change", () => {
  const n = parseFloat(areaNum.value.replace(",", "."));
  if (n) m2 = clamp(Math.round(n * 10) / 10);
  area.value = m2;
  update();
  areaNum.value = num(m2);
});
areaNum.addEventListener("keydown", (e) => { if (e.key === "Enter") areaNum.blur(); });
document.querySelectorAll("input[name=kind], #design").forEach((i) => i.addEventListener("input", update));
new ResizeObserver(drawPlan).observe($("plan"));
document.addEventListener("langchange", update);
update();
