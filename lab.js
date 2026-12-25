// Раздел «Видео и 3D»: ролики без звука и двигатель, который загружается только по нажатию.

// ---------- Ролики: идут, пока видны; кнопка останавливает ----------
const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator.connection && navigator.connection.saveData);
$$(".clip").forEach((box) => {
  const video = box.querySelector("video");
  let stopped = quiet; // остановил сам гость или он просил меньше движения и трафика
  const play = () => { video.play().catch(() => {}); };
  video.muted = true;
  video.addEventListener("play", () => box.classList.add("playing"));
  video.addEventListener("pause", () => box.classList.remove("playing"));
  box.querySelector("button").addEventListener("click", () => {
    stopped = !video.paused;
    if (stopped) video.pause(); else play();
  });
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) video.pause();
    else if (!stopped) play();
  }, { threshold: .35 }).observe(video);
});

// ---------- Двигатель ----------
const stage = $("[data-stage]"), go = $("[data-engine-go]"), mix = $("[data-explode]"), back = $("[data-engine-back]");
const byLang = (f) => Object.fromEntries(Stack.LANGS.map((l) => [l, f(DICT[l])]));
let engine = null, loading = null, part = null;

const partButtons = Object.keys(DICT.ru.parts).map((id) => {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.part = id;
  Stack.text(b, byLang((d) => d.parts[id][0]));
  b.addEventListener("click", () => {
    if (stage.getBoundingClientRect().top < -60) stage.scrollIntoView(); // на телефоне список ниже двигателя
    openEngine().then(() => pick(id === part ? null : id), () => {});
  });
  return b;
});
$("[data-parts]").append(...partButtons);

function describe() {
  Stack.text($("[data-part-name]"), byLang((d) => part ? d.parts[part][0] : d.eH));
  Stack.text($("[data-part-text]"), byLang((d) => part ? d.parts[part][1] : d.eP));
  partButtons.forEach((b) => b.setAttribute("aria-pressed", b.dataset.part === part));
  back.hidden = !part;
}

function pick(id) {
  if (!engine) return;
  part = id;
  engine.isolate(id);
  describe();
}

function script(src) {
  return new Promise((done, fail) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = done;
    s.onerror = fail;
    document.head.append(s);
  });
}

function openEngine() {
  if (loading) return loading;
  go.disabled = true;
  Stack.text(go, byLang((d) => d.eWait));
  loading = script("engine/three.js").then(() => script("engine/engine.js")).then(() => {
    engine = window.startEngine(stage, pick);
    const focused = document.activeElement === go || document.activeElement === document.body;
    go.remove();
    $("[data-mix]").hidden = false;
    if (focused) mix.focus({ preventScroll: true });
  });
  loading.catch(() => Stack.text(go, byLang((d) => d.eFail)));
  return loading;
}

go.addEventListener("click", () => openEngine().then(() => { mix.value = 100; engine.explode(1); }, () => {}));
mix.addEventListener("input", () => openEngine().then(() => {
  if (part) pick(null);
  engine.explode(mix.value / 100);
}, () => {}));
back.addEventListener("click", () => { pick(null); mix.focus({ preventScroll: true }); });
describe();
