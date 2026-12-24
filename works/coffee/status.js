// «Открыто сейчас?» — по ереванскому времени и часам работы кофейни
const HOURS = { weekday: [8, 22], weekend: [9, 23] }; // Пн–Пт, Сб–Вс
const TEXT = {
  hy: { open: (t) => `Բաց է հիմա՝ մինչև ${t}`, closed: (t) => `Փակ է, կբացվենք ${t}-ին` },
  ru: { open: (t) => `Открыто сейчас — до ${t}`, closed: (t) => `Сейчас закрыто, откроемся в ${t}` },
  en: { open: (t) => `Open now — until ${t}`, closed: (t) => `Closed now, we open at ${t}` }
};

function yerevanNow() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Yerevan", weekday: "short", hour: "numeric", minute: "numeric", hour12: false })
    .formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type).value;
  return { day: get("weekday"), h: Number(get("hour")) % 24 + Number(get("minute")) / 60 };
}

function renderStatus() {
  const now = yerevanNow();
  const weekend = now.day === "Sat" || now.day === "Sun";
  const [from, to] = weekend ? HOURS.weekend : HOURS.weekday;
  const open = now.h >= from && now.h < to;
  let next = from;
  if (!open && now.h >= to) {
    const tomorrowWeekend = now.day === "Fri" || now.day === "Sat";
    next = tomorrowWeekend ? HOURS.weekend[0] : HOURS.weekday[0];
  }
  const el = document.getElementById("status");
  Stack.text(el, Object.fromEntries(Stack.LANGS.map((l) => [l, open ? TEXT[l].open(to + ":00") : TEXT[l].closed(next + ":00")])));
  el.classList.toggle("open", open);
}

renderStatus();
setInterval(renderStatus, 60000);
