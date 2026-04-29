const tg = window.Telegram?.WebApp;
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const RANKS = [
  { name: "Избранный", min: 0, max: 90, plus: 30, minus: 5 },
  { name: "Пробуждённый", min: 90, max: 210, plus: 25, minus: 10 },
  { name: "Выкованный", min: 210, max: 420, plus: 20, minus: 20 },
  { name: "Воин", min: 420, max: 780, plus: 16, minus: 45 },
  { name: "Элита", min: 780, max: 1250, plus: 14, minus: 105 },
  { name: "Титан", min: 1250, max: 1850, plus: 12, minus: 119 },
  { name: "Вознесённый", min: 1850, max: 2500, plus: 11, minus: 132 },
  { name: "Абсолютный", min: 2500, max: 3250, plus: 10, minus: 140 },
  { name: "Мифический", min: 3250, max: 4000, plus: 9, minus: 150 },
  { name: "Легенда", min: 4000, max: 4600, plus: 8, minus: 200 },
  { name: "Греческий человек", min: 4600, max: 5000, plus: 7, minus: 300 }
];

const FEATURES = [
  { key: "goals", label: "Цели", icon: "◎", desc: "Главные направления" },
  { key: "tasks", label: "Задания", icon: "✎", desc: "День и действия" },
  { key: "habits", label: "Привычки", icon: "♧", desc: "Повторяемые правила" },
  { key: "slips", label: "Срывы", icon: "⊗", desc: "Штраф и фиксация" },
  { key: "schedule", label: "Расписание", icon: "□", desc: "Блоки времени" },
  { key: "reminders", label: "Напоминания", icon: "♢", desc: "Сигналы контроля" },
  { key: "stats", label: "Статистика", icon: "▥", desc: "Рост и данные" },
  { key: "rating", label: "Рейтинг", icon: "♕", desc: "Топ-200" },
  { key: "greek", label: "Греческая дисциплина", icon: "Π", desc: "Режим с союзником" },
  { key: "obsession", label: "Одержимость", icon: "∞", desc: "Серия с союзником" },
  { key: "duels", label: "Дуэли", icon: "⚔", desc: "7 дней против соперника" },
  { key: "future", label: "Письма", icon: "✉", desc: "Сообщения в будущее" },
  { key: "enemy", label: "Твой враг", icon: "☻", desc: "Дисциплина говорит" },
  { key: "forbidden", label: "Запретные пути", icon: "⊘", desc: "Анти-саботаж" },
  { key: "premium", label: "Premium", icon: "♛", desc: "299₽ / месяц" }
];

const DEFAULT_STATE = {
  points: 0,
  dailyPoints: 0,
  dailyDate: "",
  completedToday: 0,
  tasks: [
    { id: uid(), title: "Утренняя тренировка", time: "24 часа", category: "Спорт", done: false, createdAt: Date.now() - 600000 },
    { id: uid(), title: "Чтение 30 минут", time: "2 часа", category: "Развитие", done: false, createdAt: Date.now() - 300000 }
  ],
  goals: [{ id: uid(), title: "Собрать сильный режим", deadline: "30 дней", done: false, createdAt: Date.now() }],
  habits: [{ id: uid(), title: "Не начинать утро с телефона", streak: 0, doneToday: false, createdAt: Date.now() }],
  slips: [],
  schedule: [
    { id: uid(), time: "09:00", title: "Первый блок работы" },
    { id: uid(), time: "22:30", title: "Закрыть день" }
  ],
  reminders: [{ id: uid(), time: "21:30", title: "Проверка дня", active: true }],
  forbidden: [
    { id: uid(), title: "Не удалять цели вечером", active: true },
    { id: uid(), title: "Не переносить всё на завтра", active: true }
  ],
  enemy: {
    name: "Алекс",
    character: "холодный, собранный, без переговоров",
    principles: "Не обсуждать слабость. Делать минимум. Не начинать заново каждый понедельник."
  },
  greek: {
    active: false,
    partnerName: "Союзник",
    partnerId: "",
    rank: 0,
    lastClosedDate: ""
  },
  obsession: {
    active: true,
    partnerName: "Союзник",
    partnerId: "",
    streak: 0,
    todayMe: false,
    todayPartner: false,
    lastDate: "",
    closedDate: ""
  },
  duels: [
    { id: uid(), opponent: "Старая версия", days: 7, myWins: 0, opponentWins: 0, active: true, createdAt: Date.now() }
  ],
  futureLetters: [],
  premium: false,
  mutedUntil: 0,
  completeClicks: [],
  history: []
};

const TelegramUser = getTelegramUser();
const STORAGE_KEY = `qwion_webapp_v3_${TelegramUser.id || "guest"}`;
let state = loadState();
let currentView = "home";
let toastTimer;

function forceCloseSheetOnBoot() {
  const sheet = document.getElementById('sheet');
  if (!sheet) return;
  sheet.style.display = 'none';
  sheet.setAttribute('aria-hidden', 'true');
  sheet.classList.remove('is-open');
  sheet.classList.add('is-closed');
}

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getTelegramUser() {
  const user = tg?.initDataUnsafe?.user || {};
  const firstName = user.first_name || "Qwion";
  const lastName = user.last_name || "";
  const fullName = `${firstName} ${lastName}`.trim();
  return {
    id: user.id ? String(user.id) : "728374618",
    username: user.username ? `@${user.username}` : "@qwion_master",
    name: fullName || "Qwion User",
    photoUrl: user.photo_url || ""
  };
}

function cloneDefaultState() {
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function loadState() {
  let loaded = null;
  try {
    loaded = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  } catch (_) {
    loaded = null;
  }
  const merged = deepMerge(cloneDefaultState(), loaded || {});
  if (merged.dailyDate !== todayKey()) {
    merged.dailyDate = todayKey();
    merged.dailyPoints = 0;
    merged.completedToday = 0;
    merged.habits = merged.habits.map(h => ({ ...h, doneToday: false }));
    if (merged.obsession) {
      merged.obsession.todayMe = false;
      merged.obsession.todayPartner = false;
      merged.obsession.closedDate = "";
    }
  }
  return merged;
}

function deepMerge(base, extra) {
  if (!extra || typeof extra !== "object") return base;
  for (const [key, value] of Object.entries(extra)) {
    if (Array.isArray(value)) base[key] = value;
    else if (value && typeof value === "object" && base[key] && typeof base[key] === "object") base[key] = deepMerge(base[key], value);
    else base[key] = value;
  }
  return base;
}

function saveState() {
  state.points = Math.max(0, Math.min(5000, Number(state.points) || 0));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function rankFor(points = state.points) {
  return RANKS.slice().reverse().find(rank => points >= rank.min) || RANKS[0];
}

function nextRank(points = state.points) {
  return RANKS.find(rank => points < rank.min) || null;
}

function rankIndex(points = state.points) {
  return RANKS.findIndex(rank => points >= rank.min && points < rank.max);
}

function rankProgress(points = state.points) {
  const rank = rankFor(points);
  const span = Math.max(1, rank.max - rank.min);
  return clamp(((points - rank.min) / span) * 100, 0, 100);
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function isTelegram() {
  return Boolean(tg && tg.initData !== undefined);
}

function haptic(type = "light") {
  try { tg?.HapticFeedback?.impactOccurred(type); } catch (_) {}
}

function closeApp() {
  if (isTelegram()) tg.close();
  else window.history.length > 1 ? window.history.back() : window.close();
}

function initTelegram() {
  forceCloseSheetOnBoot();
  if (!isTelegram()) return;
  tg.ready();
  tg.expand();
  tg.BackButton.show();
  tg.BackButton.onClick(() => {
    if (currentView !== "home") navigate("home");
    else closeApp();
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function toast(message) {
  const el = $("#toast");
  el.innerHTML = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

function setActiveNav(view) {
  $$(".nav-btn").forEach(btn => btn.classList.toggle("active", btn.dataset.nav === view));
}

function navigate(view) {
  currentView = view;
  const navView = ["home", "tasks", "profile", "settings"].includes(view) ? view : "";
  setActiveNav(navView);
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function avatarHtml(kind = "user", extra = "") {
  if (kind === "user" && TelegramUser.photoUrl) {
    return `<div class="avatar ${extra}"><img src="${escapeHtml(TelegramUser.photoUrl)}" alt="${escapeHtml(TelegramUser.name)}"></div>`;
  }
  if (kind === "partner") return `<div class="avatar partner ${extra}" aria-label="Союзник"></div>`;
  const initials = TelegramUser.name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase() || "Q";
  return `<div class="avatar ${extra}"><span class="avatar-initials">${escapeHtml(initials)}</span></div>`;
}

function userLine() {
  return `<b>${escapeHtml(TelegramUser.username)}</b><small>ID: ${escapeHtml(TelegramUser.id)}</small>`;
}

function pageHeader(title, subtitle = "", right = "") {
  return `
    <div class="section-head">
      <div>
        <h1>${title}</h1>
        ${subtitle ? `<p>${subtitle}</p>` : ""}
      </div>
      ${right}
    </div>`;
}

function render() {
  saveState();
  const view = $("#view");
  const routes = {
    home: renderHome,
    tasks: renderTasks,
    goals: renderGoals,
    habits: renderHabits,
    slips: renderSlips,
    schedule: renderSchedule,
    reminders: renderReminders,
    stats: renderStats,
    rating: renderRating,
    greek: renderGreek,
    obsession: renderObsession,
    duels: renderDuels,
    future: renderFuture,
    data: renderData,
    enemy: renderEnemy,
    forbidden: renderForbidden,
    premium: renderPremium,
    profile: renderProfile,
    settings: renderSettings
  };
  view.innerHTML = (routes[currentView] || renderHome)();
  bindViewEvents(view);
}

function renderHome() {
  const rank = rankFor();
  const partnerName = state.greek.partnerName || "Союзник";
  return `
    <section class="hero-link">
      <div class="avatars-row">
        <div class="identity">
          ${avatarHtml("user")}
          ${userLine()}
        </div>
        <div class="link-orbit"><span>∞</span></div>
        <div class="identity">
          ${avatarHtml("partner")}
          <b>${escapeHtml(partnerName)}</b>
          <small>${state.greek.partnerId ? `ID: ${escapeHtml(state.greek.partnerId)}` : "не привязан"}</small>
        </div>
      </div>
      <div class="hero-copy">
        <h2>Главная</h2>
        <p class="status-dot">Дисциплина. Фокус. Результат.</p>
      </div>
    </section>

    <section class="card">
      <h3>Состояние</h3>
      <p>Сегодня: <b>${state.dailyPoints}/200</b> очков · ранг: <b>${rank.name}</b></p>
      <div class="progress"><span style="width:${(state.dailyPoints / 200) * 100}%"></span></div>
      <div class="stats-row">
        <div class="stat"><span>Одержимость</span><b>${state.obsession?.streak || 0}</b></div>
        <div class="stat"><span>Заданий</span><b>${state.tasks.length}</b></div>
        <div class="stat"><span>Данные</span><b>${TelegramUser.id ? "TG" : "local"}</b></div>
      </div>
    </section>

    <section class="grid cols-3">
      ${FEATURES.map(item => `
        <button class="tile" data-go="${item.key}" type="button">
          <span class="ico">${item.icon}</span>
          <strong>${item.label}</strong>
        </button>
      `).join("")}
    </section>
  `;
}

function renderTasks() {
  const active = state.tasks.filter(t => !t.done);
  const done = state.tasks.filter(t => t.done);
  const rank = rankFor();
  return `
    ${pageHeader("Задания", "Создавай сколько угодно. Очки ограничены: 200 в день.", `<button class="secondary" data-open-sheet="task">＋</button>`)}
    ${calendarHtml()}
    <section class="card">
      <div class="section-head mb">
        <div><h3>Активные задания <span class="soft-pill">${active.length}</span></h3><p>За задание сейчас: +${rank.plus} очков</p></div>
      </div>
      <div class="list">
        ${active.length ? active.map(taskItemHtml).join("") : emptyHtml("Нет активных заданий. Создай первое действие.")}
      </div>
    </section>
    <section class="card">
      <h3>Быстрые действия</h3>
      <div class="grid cols-2 mt">
        <button class="card-btn" data-open-sheet="task" type="button">＋ Создать</button>
        <button class="card-btn" data-complete-first type="button">✓ Выполнить первое</button>
        <button class="card-btn" data-go="schedule" type="button">□ Расписание</button>
        <button class="card-btn" data-open-sheet="slip" type="button">⚡ Срыв</button>
      </div>
    </section>
    <section class="card">
      <div class="stats-row">
        <div class="stat"><span>Лимит очков</span><b>${state.dailyPoints}/200</b></div>
        <div class="stat"><span>Ранг</span><b>${rank.name}</b></div>
        <div class="stat"><span>Выполнено</span><b>${state.completedToday}</b></div>
      </div>
    </section>
    ${done.length ? `<section class="card"><h3>Закрытые</h3><div class="list mt">${done.slice(0, 6).map(taskItemHtml).join("")}</div></section>` : ""}
  `;
}

function taskItemHtml(task) {
  return `
    <article class="item ${task.done ? "done" : ""}">
      <div class="item-icon">${categoryIcon(task.category)}</div>
      <div>
        <h4>${escapeHtml(task.title)}</h4>
        <p>${escapeHtml(task.category || "Действие")} · ${escapeHtml(task.time || "24 часа")}</p>
        <div class="progress"><span style="width:${task.done ? 100 : 0}%"></span></div>
      </div>
      ${task.done ? `<button class="mini-btn" data-remove-task="${task.id}" type="button">×</button>` : `<button class="mini-btn" data-complete-task="${task.id}" type="button">✓</button>`}
    </article>`;
}

function categoryIcon(category = "") {
  const lower = category.toLowerCase();
  if (lower.includes("спорт")) return "⌁";
  if (lower.includes("развит")) return "▤";
  if (lower.includes("уч")) return "▥";
  if (lower.includes("здоров")) return "♢";
  return "✎";
}

function calendarHtml() {
  const now = new Date();
  const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  const current = (now.getDay() + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - current);
  return `<section class="card tight"><div class="calendar-row">${days.map((d, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    return `<div class="day ${i === current ? "active" : ""}">${d}<b>${date.getDate()}</b></div>`;
  }).join("")}</div></section>`;
}

function renderGoals() {
  return `
    ${pageHeader("Цели", "Держи крупные направления отдельно от ежедневных заданий.", `<button class="secondary" data-open-sheet="goal">＋</button>`)}
    <div class="list">${state.goals.length ? state.goals.map(goal => `
      <article class="item ${goal.done ? "done" : ""}">
        <div class="item-icon">◎</div>
        <div><h4>${escapeHtml(goal.title)}</h4><p>Срок: ${escapeHtml(goal.deadline || "без срока")}</p></div>
        <button class="mini-btn" data-toggle-goal="${goal.id}" type="button">${goal.done ? "↺" : "✓"}</button>
      </article>`).join("") : emptyHtml("Целей пока нет.")}</div>
  `;
}

function renderHabits() {
  return `
    ${pageHeader("Привычки", "Повторяемые правила, которые держат форму.", `<button class="secondary" data-open-sheet="habit">＋</button>`)}
    <div class="list">${state.habits.length ? state.habits.map(habit => `
      <article class="item ${habit.doneToday ? "done" : ""}">
        <div class="item-icon">♧</div>
        <div><h4>${escapeHtml(habit.title)}</h4><p>Серия: ${habit.streak || 0} · сегодня: ${habit.doneToday ? "закрыто" : "не закрыто"}</p></div>
        <button class="mini-btn" data-toggle-habit="${habit.id}" type="button">${habit.doneToday ? "✓" : "+"}</button>
      </article>`).join("") : emptyHtml("Привычек пока нет.")}</div>
  `;
}

function renderSlips() {
  const rank = rankFor();
  return `
    ${pageHeader("Срывы", `Штраф по текущему рангу: -${rank.minus} очков.`, `<button class="secondary" data-open-sheet="slip">＋</button>`)}
    <section class="card"><h3>Зафиксировать</h3><p>Срыв отнимает очки и обновляет статистику сразу.</p><button class="primary mt" data-open-sheet="slip" type="button">Записать срыв</button></section>
    <div class="list">${state.slips.length ? state.slips.slice().reverse().map(slip => `
      <article class="item">
        <div class="item-icon">⊗</div>
        <div><h4>${escapeHtml(slip.reason)}</h4><p>${formatDate(slip.ts)} · штраф: -${slip.penalty}</p></div>
        <span class="dim">${slip.pointsAfter}</span>
      </article>`).join("") : emptyHtml("Срывов пока нет.")}</div>
  `;
}

function renderSchedule() {
  return `
    ${pageHeader("Расписание", "Собери день из блоков времени.", `<button class="secondary" data-open-sheet="schedule">＋</button>`)}
    <div class="list">${state.schedule.length ? state.schedule.sort((a,b) => String(a.time).localeCompare(String(b.time))).map(block => `
      <article class="item">
        <div class="item-icon">${escapeHtml(block.time || "--")}</div>
        <div><h4>${escapeHtml(block.title)}</h4><p>Блок дня</p></div>
        <button class="mini-btn" data-remove-schedule="${block.id}" type="button">×</button>
      </article>`).join("") : emptyHtml("Расписание пустое.")}</div>
  `;
}

function renderReminders() {
  return `
    ${pageHeader("Напоминания", "Сигналы контроля. В webapp они хранятся локально.", `<button class="secondary" data-open-sheet="reminder">＋</button>`)}
    <div class="list">${state.reminders.length ? state.reminders.map(rem => `
      <article class="item ${!rem.active ? "done" : ""}">
        <div class="item-icon">${escapeHtml(rem.time || "--")}</div>
        <div><h4>${escapeHtml(rem.title)}</h4><p>${rem.active ? "активно" : "выключено"}</p></div>
        <button class="mini-btn" data-toggle-reminder="${rem.id}" type="button">${rem.active ? "−" : "+"}</button>
      </article>`).join("") : emptyHtml("Напоминаний пока нет.")}</div>
  `;
}

function renderStats() {
  const rank = rankFor();
  const next = nextRank();
  const completed = state.history.filter(item => item.type === "task_complete").length;
  const slips = state.slips.length;
  return `
    ${pageHeader("Статистика", "Все данные обновляются внутри мини-приложения.")}
    <section class="card">
      <h3>${rank.name}</h3>
      <p>${state.points} очков · ${next ? `${next.min - state.points} до ранга «${next.name}»` : "максимальный ранг"}</p>
      <div class="progress"><span style="width:${rankProgress()}%"></span></div>
      <div class="stats-row">
        <div class="stat"><span>Сегодня</span><b>${state.dailyPoints}/200</b></div>
        <div class="stat"><span>Заданий</span><b>${completed}</b></div>
        <div class="stat"><span>Срывов</span><b>${slips}</b></div>
      </div>
    </section>
    <section class="card"><h3>Данные функций</h3><div class="stats-row">
      <div class="stat"><span>Целей</span><b>${state.goals.length}</b></div>
      <div class="stat"><span>Привычек</span><b>${state.habits.length}</b></div>
      <div class="stat"><span>Одержимость</span><b>${state.obsession?.streak || 0}</b></div>
    </div></section>
    <section class="card"><h3>Последние события</h3><div class="list mt">${state.history.length ? state.history.slice(-8).reverse().map(event => historyItemHtml(event)).join("") : emptyHtml("История пока пустая.")}</div></section>
  `;
}

function historyItemHtml(event) {
  return `<article class="item"><div class="item-icon">${eventIcon(event.type)}</div><div><h4>${escapeHtml(event.title)}</h4><p>${formatDate(event.ts)}</p></div><span class="dim">${event.delta > 0 ? "+" : ""}${event.delta || ""}</span></article>`;
}

function eventIcon(type) {
  if (type === "task_complete") return "✓";
  if (type === "slip") return "⊗";
  if (type === "goal") return "◎";
  if (type === "mute") return "⌁";
  if (type === "obsession") return "∞";
  if (type === "duel") return "⚔";
  if (type === "future") return "✉";
  return "•";
}

function renderRating() {
  const top = buildTop200();
  const meIndex = top.findIndex(row => row.me);
  return `
    ${pageHeader("Рейтинг", "Топ-200 дисциплины. Ниже 200 места тебя не видно.")}
    <section class="card">
      <h3>Твоё место</h3>
      <p>${meIndex >= 0 ? `#${meIndex + 1} · ${state.points} очков · ${rankFor().name}` : "Ты пока ниже топ-200."}</p>
    </section>
    <div class="list">${top.slice(0, 20).map((row, i) => `
      <article class="item ${row.me ? "" : ""}">
        <div class="item-icon">#${i + 1}</div>
        <div><h4>${escapeHtml(row.name)}</h4><p>${escapeHtml(row.rank)}</p></div>
        <b>${row.points}</b>
      </article>`).join("")}</div>
  `;
}

function buildTop200() {
  const rows = [];
  for (let i = 0; i < 199; i++) {
    const points = Math.max(0, 4980 - i * 24 - (i % 7) * 3);
    rows.push({ name: `Qwion_${String(i + 1).padStart(3, "0")}`, points, rank: rankFor(points).name });
  }
  rows.push({ name: TelegramUser.username, points: state.points, rank: rankFor().name, me: true });
  return rows.sort((a, b) => b.points - a.points).slice(0, 200);
}

function renderGreek() {
  return `
    ${pageHeader("Греческая дисциплина", "Два человека закрывают день. Пропуск сбрасывает ранг режима.")}
    <section class="card">
      <div class="avatars-row">
        <div class="identity">${avatarHtml("user")}<b>${escapeHtml(TelegramUser.username)}</b><small>ты</small></div>
        <div class="link-orbit"><span>Π</span></div>
        <div class="identity">${avatarHtml("partner")}<b>${escapeHtml(state.greek.partnerName || "Союзник")}</b><small>${state.greek.partnerId || "ID не указан"}</small></div>
      </div>
      <h3>Ранг режима: ${state.greek.rank}</h3>
      <p>Последнее закрытие: ${state.greek.lastClosedDate || "ещё нет"}</p>
      <div class="actions">
        <button class="primary" data-greek-close type="button">Закрыть день</button>
        <button class="danger" data-greek-miss type="button">Пропуск</button>
      </div>
    </section>
    <button class="card-btn" data-open-sheet="greek" type="button">♙ Настроить союзника</button>
  `;
}

function renderObsession() {
  const o = state.obsession || {};
  const both = Boolean(o.todayMe && o.todayPartner);
  return `
    ${pageHeader("Одержимость", "Ежедневная связка с союзником. Оба закрывают день — серия растёт.", `<button class="secondary" data-open-sheet="obsession">✎</button>`)}
    <section class="card">
      <div class="avatars-row">
        <div class="identity">${avatarHtml("user")}<b>${escapeHtml(TelegramUser.username)}</b><small>${o.todayMe ? "день закрыт" : "ждёт закрытия"}</small></div>
        <div class="link-orbit"><span>∞</span></div>
        <div class="identity">${avatarHtml("partner")}<b>${escapeHtml(o.partnerName || "Союзник")}</b><small>${o.todayPartner ? "день закрыт" : "ждёт"}</small></div>
      </div>
      <h3>Серия: ${o.streak || 0} дней</h3>
      <p>${both ? "Сегодня связка закрыта. Завтра серия продолжится." : "Нужно закрытие обоих. Один пропуск сбрасывает серию."}</p>
      <div class="progress"><span style="width:${both ? 100 : (o.todayMe || o.todayPartner ? 50 : 0)}%"></span></div>
      <div class="actions mt">
        <button class="primary" data-obsession-me type="button">Я закрыл день</button>
        <button class="secondary" data-obsession-partner type="button">Союзник закрыл</button>
      </div>
      <button class="danger mt" data-obsession-miss type="button">Пропуск: сбросить серию</button>
    </section>
  `;
}

function renderDuels() {
  return `
    ${pageHeader("Дуэли", "7 дней против соперника. Фиксируй победы без лишнего шума.", `<button class="secondary" data-open-sheet="duel">＋</button>`)}
    <div class="list">${state.duels?.length ? state.duels.map(duel => `
      <article class="item">
        <div class="item-icon">⚔</div>
        <div>
          <h4>${escapeHtml(duel.opponent)}</h4>
          <p>${duel.days || 7} дней · ты ${duel.myWins || 0}:${duel.opponentWins || 0} соперник · ${duel.active ? "активна" : "закрыта"}</p>
        </div>
        <div class="two-line right">
          <button class="mini-btn" data-duel-win="${duel.id}" type="button">＋</button>
          <button class="mini-btn" data-duel-loss="${duel.id}" type="button">−</button>
        </div>
      </article>`).join("") : emptyHtml("Дуэлей пока нет.")}</div>
  `;
}

function renderFuture() {
  return `
    ${pageHeader("Письма в будущее", "Запиши обещание себе. Оно сохранится в данных webapp.", `<button class="secondary" data-open-sheet="future">＋</button>`)}
    <div class="list">${state.futureLetters?.length ? state.futureLetters.slice().reverse().map(letter => `
      <article class="item">
        <div class="item-icon">✉</div>
        <div><h4>${escapeHtml(letter.title)}</h4><p>Открыть через ${letter.days} дней · создано ${formatDate(letter.ts)}</p></div>
        <button class="mini-btn" data-remove-letter="${letter.id}" type="button">×</button>
      </article>`).join("") : emptyHtml("Писем пока нет.")}</div>
  `;
}

function renderData() {
  const muted = state.mutedUntil && state.mutedUntil > Date.now();
  return `
    ${pageHeader("Мои данные", "Telegram-профиль и локальные данные мини-приложения.")}
    <section class="card profile-card">
      ${avatarHtml("user")}
      <div><h3>${escapeHtml(TelegramUser.name)}</h3><p>${escapeHtml(TelegramUser.username)} · ID: ${escapeHtml(TelegramUser.id)}</p><p class="muted">Данные Telegram берутся автоматически при открытии Mini App.</p></div>
    </section>
    <section class="card"><h3>Сводка</h3><div class="stats-row">
      <div class="stat"><span>Очки</span><b>${state.points}</b></div>
      <div class="stat"><span>Ранг</span><b>${rankFor().name}</b></div>
      <div class="stat"><span>Мут</span><b>${muted ? formatTime(state.mutedUntil) : "нет"}</b></div>
    </div></section>
    <section class="card"><h3>Все разделы</h3><div class="list mt">
      <article class="item"><div class="item-icon">✎</div><div><h4>Задания</h4><p>${state.tasks.length} всего · ${state.tasks.filter(t => t.done).length} закрыто</p></div><span>›</span></article>
      <article class="item"><div class="item-icon">◎</div><div><h4>Цели</h4><p>${state.goals.length} всего · ${state.goals.filter(g => g.done).length} закрыто</p></div><span>›</span></article>
      <article class="item"><div class="item-icon">♧</div><div><h4>Привычки</h4><p>${state.habits.length} всего</p></div><span>›</span></article>
      <article class="item"><div class="item-icon">∞</div><div><h4>Одержимость</h4><p>серия ${state.obsession?.streak || 0} · союзник ${escapeHtml(state.obsession?.partnerName || "не указан")}</p></div><span>›</span></article>
      <article class="item"><div class="item-icon">⚔</div><div><h4>Дуэли</h4><p>${state.duels?.length || 0} активных/созданных</p></div><span>›</span></article>
      <article class="item"><div class="item-icon">⊘</div><div><h4>Запретные пути</h4><p>${state.forbidden.filter(r => r.active).length} активно</p></div><span>›</span></article>
    </div></section>
  `;
}

function renderEnemy() {
  const e = state.enemy;
  return `
    ${pageHeader("Твой враг", "Дисциплинированная версия тебя говорит прямо.", `<button class="secondary" data-open-sheet="enemy">✎</button>`)}
    <section class="card center">
      <div class="avatar partner" style="margin:0 auto 14px"></div>
      <h3>${escapeHtml(e.name || "Алекс")}</h3>
      <p>${escapeHtml(e.character || "собранный")}</p>
      <div class="hr"></div>
      <p>“${escapeHtml(generateEnemyPhrase())}”</p>
    </section>
    <section class="card"><h3>Принципы</h3><p>${escapeHtml(e.principles || "Не сорваться. Не торговаться. Делать минимум.")}</p></section>
  `;
}

function generateEnemyPhrase() {
  const name = state.enemy.name || "Алекс";
  const phrases = [
    `${name} не стал бы объяснять слабость красивыми словами.`,
    `${name} сделал бы минимум, даже без настроения.`,
    `${name} не открыл бы выход, который сам закрыл.`,
    `${name} не сорвался бы. Он бы встал и сделал.`
  ];
  return phrases[Math.floor(Date.now() / 60000) % phrases.length];
}

function renderForbidden() {
  return `
    ${pageHeader("Запретные пути", "Закрой себе слабые выходы внутри Qwion.", `<button class="secondary" data-open-sheet="forbidden">＋</button>`)}
    <div class="list">${state.forbidden.length ? state.forbidden.map(rule => `
      <article class="item ${!rule.active ? "done" : ""}">
        <div class="item-icon">⊘</div>
        <div><h4>${escapeHtml(rule.title)}</h4><p>${rule.active ? "путь закрыт" : "выключено"}</p></div>
        <button class="mini-btn" data-toggle-forbidden="${rule.id}" type="button">${rule.active ? "−" : "+"}</button>
      </article>`).join("") : emptyHtml("Запретных путей пока нет.")}</div>
  `;
}

function renderPremium() {
  return `
    ${pageHeader("Qwion+", "Premium-покупка через рубли. Без Telegram Stars.")}
    <section class="card center">
      <div class="premium-hero"><div class="shield">Q</div></div>
      <div class="price">299₽ <small>/ месяц</small></div>
      <p class="mt">Полный доступ к греческой дисциплине, твоему врагу, запретным путям, напоминаниям и расширенной статистике.</p>
      <button class="primary mt" data-buy-premium type="button">Купить за 299₽</button>
      <button class="secondary mt" data-go="home" type="button">Позже</button>
    </section>
    <section class="card"><h3>Что входит</h3><div class="list mt">
      ${FEATURES.filter(f => ["greek","obsession","duels","future","enemy","forbidden","reminders","stats","rating"].includes(f.key)).map(f => `<article class="item"><div class="item-icon">${f.icon}</div><div><h4>${f.label}</h4><p>${f.desc}</p></div><span>✓</span></article>`).join("")}
    </div></section>
  `;
}

function renderProfile() {
  const rank = rankFor();
  const muted = state.mutedUntil && state.mutedUntil > Date.now();
  return `
    ${pageHeader("Профиль", "Центр контроля и данные Telegram.")}
    <section class="card profile-card">
      ${avatarHtml("user")}
      <div>
        <h3>${escapeHtml(TelegramUser.username)}</h3>
        <p class="copy-id">ID: ${escapeHtml(TelegramUser.id)}</p>
        <div class="quote">“Дисциплина сегодня — свобода завтра.”</div>
      </div>
    </section>
    <section class="card">
      <div class="stats-row">
        <div class="stat"><span>Очки</span><b>${state.points}</b></div>
        <div class="stat"><span>Ранг</span><b>${rank.name}</b></div>
        <div class="stat"><span>Сегодня</span><b>${state.dailyPoints}/200</b></div>
      </div>
      <div class="progress"><span style="width:${rankProgress()}%"></span></div>
    </section>
    <section class="card"><h3>Premium статус</h3><p>${state.premium ? "Активен в webapp." : "Не активен. Можно открыть покупку."}</p><button class="secondary mt" data-go="premium" type="button">Управление</button></section>
    <div class="list">
      <button class="card-btn" data-go="data" type="button">♙ Мои данные</button>
      <button class="card-btn" data-go="obsession" type="button">∞ Одержимость: ${state.obsession?.streak || 0}</button>
      <button class="card-btn" data-go="rating" type="button">♕ Топ-200</button>
      <button class="card-btn" data-go="stats" type="button">◷ История</button>
      <button class="card-btn" type="button">⌁ Мут: ${muted ? `до ${formatTime(state.mutedUntil)}` : "выкл."}</button>
      <button class="card-btn" data-go="settings" type="button">⚙ Настройки</button>
    </div>
  `;
}

function renderSettings() {
  return `
    ${pageHeader("Настройки", "Локальные настройки webapp.")}
    <section class="card"><h3>Данные</h3><p>Сейчас логика работает внутри мини-приложения и хранится на устройстве. Telegram-данные берутся из WebApp.</p></section>
    <section class="grid cols-2">
      <button class="card-btn" data-export type="button">⇧ Экспорт</button>
      <button class="card-btn" data-open-sheet="import" type="button">⇩ Импорт</button>
      <button class="card-btn" data-reset-day type="button">↺ Новый день</button>
      <button class="card-btn" data-reset-all type="button">× Сбросить всё</button>
    </section>
  `;
}

function emptyHtml(text) {
  return `<div class="empty">${escapeHtml(text)}</div>`;
}

function bindViewEvents(root) {
  $$('[data-go]', root).forEach(el => el.addEventListener('click', () => navigate(el.dataset.go)));
  $$('[data-open-sheet]', root).forEach(el => el.addEventListener('click', () => openSheet(el.dataset.openSheet)));
  $$('[data-complete-task]', root).forEach(el => el.addEventListener('click', () => completeTask(el.dataset.completeTask)));
  $$('[data-remove-task]', root).forEach(el => el.addEventListener('click', () => removeById('tasks', el.dataset.removeTask)));
  $('[data-complete-first]', root)?.addEventListener('click', completeFirstTask);
  $$('[data-toggle-goal]', root).forEach(el => el.addEventListener('click', () => toggleGoal(el.dataset.toggleGoal)));
  $$('[data-toggle-habit]', root).forEach(el => el.addEventListener('click', () => toggleHabit(el.dataset.toggleHabit)));
  $$('[data-remove-schedule]', root).forEach(el => el.addEventListener('click', () => removeById('schedule', el.dataset.removeSchedule)));
  $$('[data-toggle-reminder]', root).forEach(el => el.addEventListener('click', () => toggleReminder(el.dataset.toggleReminder)));
  $$('[data-toggle-forbidden]', root).forEach(el => el.addEventListener('click', () => toggleForbidden(el.dataset.toggleForbidden)));
  $('[data-greek-close]', root)?.addEventListener('click', closeGreekDay);
  $('[data-greek-miss]', root)?.addEventListener('click', missGreekDay);
  $('[data-obsession-me]', root)?.addEventListener('click', closeObsessionMe);
  $('[data-obsession-partner]', root)?.addEventListener('click', closeObsessionPartner);
  $('[data-obsession-miss]', root)?.addEventListener('click', missObsessionDay);
  $$('[data-duel-win]', root).forEach(el => el.addEventListener('click', () => updateDuel(el.dataset.duelWin, 1)));
  $$('[data-duel-loss]', root).forEach(el => el.addEventListener('click', () => updateDuel(el.dataset.duelLoss, -1)));
  $$('[data-remove-letter]', root).forEach(el => el.addEventListener('click', () => removeLetter(el.dataset.removeLetter)));
  $('[data-buy-premium]', root)?.addEventListener('click', buyPremium);
  $('[data-export]', root)?.addEventListener('click', exportState);
  $('[data-reset-day]', root)?.addEventListener('click', resetDay);
  $('[data-reset-all]', root)?.addEventListener('click', resetAll);
}

function openSheet(type) {
  const sheet = $('#sheet');
  const content = $('#sheetContent');
  if (!sheet || !content) return;
  content.innerHTML = sheetTemplate(type);
  sheet.style.display = 'grid';
  sheet.setAttribute('aria-hidden', 'false');
  sheet.classList.remove('is-closed');
  sheet.classList.add('is-open');
  bindSheetEvents(type, content);
  haptic('light');
}

function closeSheet() {
  const sheet = $('#sheet');
  if (!sheet) return;
  sheet.style.display = 'none';
  sheet.setAttribute('aria-hidden', 'true');
  sheet.classList.remove('is-open');
  sheet.classList.add('is-closed');
}

function sheetTemplate(type) {
  const templates = {
    quick: `
      <h2 class="page-title">Быстрое действие</h2><p class="lead">Выбери, что добавить или открыть.</p>
      <div class="grid cols-2 mt">
        <button class="card-btn" data-sheet-jump="task">＋ Задание</button>
        <button class="card-btn" data-sheet-jump="goal">◎ Цель</button>
        <button class="card-btn" data-sheet-jump="habit">♧ Привычка</button>
        <button class="card-btn" data-sheet-jump="slip">⊗ Срыв</button>
        <button class="card-btn" data-sheet-jump="schedule">□ Расписание</button>
        <button class="card-btn" data-sheet-jump="reminder">♢ Напоминание</button>
        <button class="card-btn" data-sheet-jump="obsession">∞ Одержимость</button>
        <button class="card-btn" data-sheet-jump="duel">⚔ Дуэль</button>
        <button class="card-btn" data-sheet-jump="future">✉ Письмо</button>
      </div>`,
    task: formTemplate('Новое задание', [
      inputField('title', 'Название', 'Например: 30 минут английского'),
      selectField('time', 'Рамка времени', ['15 минут', '2 часа', '24 часа']),
      inputField('category', 'Категория', 'Спорт / Учёба / Развитие')
    ], 'Создать задание'),
    goal: formTemplate('Новая цель', [inputField('title', 'Цель', 'Например: выйти на стабильный режим'), inputField('deadline', 'Срок', 'Например: 30 дней')], 'Создать цель'),
    habit: formTemplate('Новая привычка', [inputField('title', 'Привычка', 'Например: без телефона утром')], 'Добавить привычку'),
    slip: formTemplate('Срыв', [inputField('reason', 'Причина', 'Например: телефон / лень / сладкое')], 'Записать срыв'),
    schedule: formTemplate('Блок расписания', [inputField('time', 'Время', '09:00'), inputField('title', 'Что сделать', 'Первый блок работы')], 'Добавить блок'),
    reminder: formTemplate('Напоминание', [inputField('time', 'Время', '21:30'), inputField('title', 'Текст', 'Проверка дня')], 'Добавить напоминание'),
    forbidden: formTemplate('Запретный путь', [inputField('title', 'Что запретить', 'Не переносить задачи после 21:00')], 'Закрыть путь'),
    greek: formTemplate('Союзник', [inputField('partnerName', 'Имя', 'Союзник'), inputField('partnerId', 'Telegram ID', '123456789')], 'Сохранить'),
    obsession: formTemplate('Одержимость', [inputField('partnerName', 'Имя союзника', 'Союзник'), inputField('partnerId', 'Telegram ID', '123456789')], 'Сохранить'),
    duel: formTemplate('Новая дуэль', [inputField('opponent', 'Соперник', 'Старая версия себя'), selectField('days', 'Срок', ['7', '14', '30'])], 'Создать дуэль'),
    future: formTemplate('Письмо в будущее', [inputField('title', 'Название', 'Не сдайся'), textareaField('body', 'Текст', 'Напоминание самому себе...'), selectField('days', 'Через сколько дней', ['7', '30', '90'])], 'Сохранить письмо'),
    enemy: formTemplate('Твой враг', [inputField('name', 'Имя', 'Алекс'), inputField('character', 'Характер', 'холодный, собранный, без переговоров'), textareaField('principles', 'Принципы', 'Не обсуждать слабость. Делать минимум.')], 'Сохранить'),
    import: formTemplate('Импорт данных', [textareaField('json', 'JSON', '{ ... }')], 'Импортировать')
  };
  return templates[type] || templates.quick;
}

function formTemplate(title, fields, submit) {
  return `<form class="form" data-form><h2 class="page-title">${title}</h2>${fields.join('')}<div class="actions"><button class="secondary" type="button" data-close-sheet>Отмена</button><button class="primary" type="submit">${submit}</button></div></form>`;
}
function inputField(name, label, placeholder) { return `<label>${label}<input name="${name}" placeholder="${placeholder}" autocomplete="off"></label>`; }
function textareaField(name, label, placeholder) { return `<label>${label}<textarea name="${name}" placeholder="${placeholder}"></textarea></label>`; }
function selectField(name, label, options) { return `<label>${label}<select name="${name}">${options.map(o => `<option value="${o}">${o}</option>`).join('')}</select></label>`; }

function bindSheetEvents(type, root) {
  $('[data-close-sheet]', root)?.addEventListener('click', closeSheet);
  $$('[data-sheet-jump]', root).forEach(btn => btn.addEventListener('click', () => {
    $('#sheetContent').innerHTML = sheetTemplate(btn.dataset.sheetJump);
    bindSheetEvents(btn.dataset.sheetJump, $('#sheetContent'));
  }));
  $('[data-form]', root)?.addEventListener('submit', event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    handleForm(type, data);
  });
}

function handleForm(type, data) {
  const title = (data.title || '').trim();
  if (['task','goal','habit','schedule','reminder','forbidden','future'].includes(type) && !title) {
    toast('Нужно заполнить название.');
    return;
  }
  if (type === 'task') {
    state.tasks.unshift({ id: uid(), title, time: data.time || '24 часа', category: data.category || 'Действие', done: false, createdAt: Date.now() });
    pushHistory('task_create', `Создано: ${title}`, 0);
    toast('Задание создано.');
    navigate('tasks');
  }
  if (type === 'goal') {
    state.goals.unshift({ id: uid(), title, deadline: data.deadline || 'без срока', done: false, createdAt: Date.now() });
    toast('Цель создана.');
    navigate('goals');
  }
  if (type === 'habit') {
    state.habits.unshift({ id: uid(), title, streak: 0, doneToday: false, createdAt: Date.now() });
    toast('Привычка добавлена.');
    navigate('habits');
  }
  if (type === 'slip') {
    logSlip((data.reason || '').trim() || 'Срыв без причины');
    navigate('slips');
  }
  if (type === 'schedule') {
    state.schedule.push({ id: uid(), time: data.time || '--:--', title });
    toast('Блок добавлен.');
    navigate('schedule');
  }
  if (type === 'reminder') {
    state.reminders.push({ id: uid(), time: data.time || '--:--', title, active: true });
    toast('Напоминание добавлено.');
    navigate('reminders');
  }
  if (type === 'forbidden') {
    state.forbidden.unshift({ id: uid(), title, active: true });
    toast('Путь закрыт.');
    navigate('forbidden');
  }
  if (type === 'greek') {
    state.greek.partnerName = (data.partnerName || 'Союзник').trim();
    state.greek.partnerId = (data.partnerId || '').trim();
    state.greek.active = true;
    toast('Союзник сохранён.');
    navigate('greek');
  }
  if (type === 'obsession') {
    state.obsession.partnerName = (data.partnerName || 'Союзник').trim();
    state.obsession.partnerId = (data.partnerId || '').trim();
    state.obsession.active = true;
    toast('Одержимость настроена.');
    navigate('obsession');
  }
  if (type === 'duel') {
    state.duels.unshift({ id: uid(), opponent: (data.opponent || 'Соперник').trim(), days: Number(data.days) || 7, myWins: 0, opponentWins: 0, active: true, createdAt: Date.now() });
    pushHistory('duel', `Дуэль создана: ${data.opponent || 'Соперник'}`, 0);
    toast('Дуэль создана.');
    navigate('duels');
  }
  if (type === 'future') {
    state.futureLetters.push({ id: uid(), title, body: data.body || '', days: Number(data.days) || 7, ts: Date.now() });
    pushHistory('future', `Письмо сохранено: ${title}`, 0);
    toast('Письмо сохранено.');
    navigate('future');
  }
  if (type === 'enemy') {
    state.enemy.name = (data.name || 'Алекс').trim();
    state.enemy.character = (data.character || '').trim();
    state.enemy.principles = (data.principles || '').trim();
    toast('Твой враг обновлён.');
    navigate('enemy');
  }
  if (type === 'import') {
    try {
      const imported = JSON.parse(data.json || '{}');
      state = deepMerge(cloneDefaultState(), imported);
      toast('Данные импортированы.');
      navigate('settings');
    } catch (_) {
      toast('JSON не распознан.');
      return;
    }
  }
  closeSheet();
  saveState();
}

function completeFirstTask() {
  const first = state.tasks.find(task => !task.done);
  if (!first) return toast('Нет активных заданий.');
  completeTask(first.id);
}

function completeTask(id) {
  if (state.mutedUntil > Date.now()) {
    toast(`Мут активен до ${formatTime(state.mutedUntil)}. Очки не начисляются.`);
    return;
  }
  if (detectBoost()) {
    state.mutedUntil = Date.now() + 5 * 60 * 60 * 1000;
    pushHistory('mute', 'Мут за подозрительную активность', 0);
    saveState();
    render();
    toast('Слишком быстрые нажатия. Мут на 5 часов.');
    return;
  }
  const task = state.tasks.find(item => item.id === id);
  if (!task || task.done) return;
  const before = state.points;
  const rank = rankFor();
  const room = Math.max(0, 200 - state.dailyPoints);
  const reward = Math.min(rank.plus, room);
  task.done = true;
  task.completedAt = Date.now();
  state.points = Math.min(5000, state.points + reward);
  state.dailyPoints += reward;
  state.completedToday += 1;
  pushHistory('task_complete', task.title, reward);
  haptic('medium');
  saveState();
  render();
  toast(`✓ Задание выполнено. +${reward} очков · ${before} → ${state.points}. Данные обновлены.`);
}

function detectBoost() {
  const now = Date.now();
  state.completeClicks = (state.completeClicks || []).filter(ts => now - ts < 60000);
  state.completeClicks.push(now);
  return state.completeClicks.length > 15;
}

function logSlip(reason) {
  const before = state.points;
  const rank = rankFor();
  const penalty = rank.minus;
  state.points = Math.max(0, state.points - penalty);
  state.slips.push({ id: uid(), reason, penalty, pointsBefore: before, pointsAfter: state.points, ts: Date.now() });
  pushHistory('slip', reason, -penalty);
  haptic('heavy');
  toast(`Срыв записан. -${penalty} очков · ${before} → ${state.points}. Данные обновлены.`);
}

function pushHistory(type, title, delta = 0) {
  state.history.push({ id: uid(), type, title, delta, ts: Date.now() });
  if (state.history.length > 80) state.history = state.history.slice(-80);
}

function removeById(collection, id) {
  state[collection] = state[collection].filter(item => item.id !== id);
  saveState();
  render();
}

function toggleGoal(id) {
  const goal = state.goals.find(item => item.id === id);
  if (!goal) return;
  goal.done = !goal.done;
  if (goal.done) pushHistory('goal', `Цель закрыта: ${goal.title}`, 0);
  saveState();
  render();
}

function toggleHabit(id) {
  const habit = state.habits.find(item => item.id === id);
  if (!habit) return;
  habit.doneToday = !habit.doneToday;
  habit.streak = Math.max(0, (habit.streak || 0) + (habit.doneToday ? 1 : -1));
  saveState();
  render();
}

function toggleReminder(id) {
  const rem = state.reminders.find(item => item.id === id);
  if (!rem) return;
  rem.active = !rem.active;
  saveState();
  render();
}

function toggleForbidden(id) {
  const rule = state.forbidden.find(item => item.id === id);
  if (!rule) return;
  rule.active = !rule.active;
  saveState();
  render();
}

function closeGreekDay() {
  if (state.greek.lastClosedDate === todayKey()) return toast('День уже закрыт.');
  state.greek.rank = (state.greek.rank || 0) + 1;
  state.greek.lastClosedDate = todayKey();
  state.greek.active = true;
  pushHistory('greek', `Греческая дисциплина: ранг ${state.greek.rank}`, 0);
  saveState();
  render();
  toast('🏛 День закрыт. Ранг режима повышен.');
}

function missGreekDay() {
  state.greek.rank = 0;
  pushHistory('greek', 'Греческая дисциплина: пропуск, ранг 0', 0);
  saveState();
  render();
  toast('Ранг греческой дисциплины сброшен до 0.');
}

function ensureObsessionDate() {
  state.obsession = state.obsession || { streak: 0, todayMe: false, todayPartner: false, partnerName: 'Союзник', partnerId: '', lastDate: '', closedDate: '' };
  if (state.obsession.lastDate !== todayKey()) {
    state.obsession.todayMe = false;
    state.obsession.todayPartner = false;
    state.obsession.closedDate = '';
    state.obsession.lastDate = todayKey();
  }
}

function closeObsessionMe() {
  ensureObsessionDate();
  state.obsession.todayMe = true;
  finishObsessionIfBoth();
  saveState();
  render();
  toast('Ты закрыл день в Одержимости.');
}

function closeObsessionPartner() {
  ensureObsessionDate();
  state.obsession.todayPartner = true;
  finishObsessionIfBoth();
  saveState();
  render();
  toast('Союзник отмечен.');
}

function finishObsessionIfBoth() {
  if (state.obsession.todayMe && state.obsession.todayPartner && state.obsession.closedDate !== todayKey()) {
    state.obsession.streak = (state.obsession.streak || 0) + 1;
    state.obsession.closedDate = todayKey();
    pushHistory('obsession', `Одержимость: серия ${state.obsession.streak}`, 0);
  }
}

function missObsessionDay() {
  ensureObsessionDate();
  state.obsession.streak = 0;
  state.obsession.todayMe = false;
  state.obsession.todayPartner = false;
  state.obsession.closedDate = '';
  pushHistory('obsession', 'Одержимость: пропуск, серия 0', 0);
  saveState();
  render();
  toast('Серия Одержимости сброшена до 0.');
}

function updateDuel(id, result) {
  const duel = state.duels.find(item => item.id === id);
  if (!duel) return;
  if (result > 0) duel.myWins = (duel.myWins || 0) + 1;
  else duel.opponentWins = (duel.opponentWins || 0) + 1;
  pushHistory('duel', `${duel.opponent}: ${duel.myWins}:${duel.opponentWins}`, 0);
  saveState();
  render();
  toast('Дуэль обновлена.');
}

function removeLetter(id) {
  state.futureLetters = state.futureLetters.filter(letter => letter.id !== id);
  saveState();
  render();
  toast('Письмо удалено.');
}

function buyPremium() {
  const payload = {
    action: 'premium_buy_click',
    product: 'qwion_premium_month',
    title: 'Qwion+ Premium',
    price: 299,
    currency: 'RUB',
    period: 'month',
    user_id: TelegramUser.id,
    username: TelegramUser.username,
    ts: Date.now()
  };
  haptic('medium');
  if (isTelegram()) {
    tg.sendData(JSON.stringify(payload));
    return;
  }
  toast('Открой webapp внутри Telegram, чтобы отправить заявку на Premium.');
}

function exportState() {
  const json = JSON.stringify(state, null, 2);
  navigator.clipboard?.writeText(json).then(() => toast('JSON скопирован.')).catch(() => {
    openSheet('import');
    $('#sheetContent').innerHTML = `<h2 class="page-title">Экспорт</h2><textarea readonly>${escapeHtml(json)}</textarea><button class="primary mt" data-close-sheet>Закрыть</button>`;
    $('[data-close-sheet]', $('#sheetContent')).addEventListener('click', closeSheet);
  });
}

function resetDay() {
  state.dailyDate = todayKey();
  state.dailyPoints = 0;
  state.completedToday = 0;
  state.tasks = state.tasks.map(t => ({ ...t, done: false, completedAt: null }));
  state.habits = state.habits.map(h => ({ ...h, doneToday: false }));
  saveState();
  render();
  toast('День сброшен локально.');
}

function resetAll() {
  if (!confirm('Сбросить локальные данные webapp?')) return;
  state = cloneDefaultState();
  saveState();
  navigate('home');
  toast('Локальные данные сброшены.');
}

function formatDate(ts) {
  return new Date(ts).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

window.addEventListener('DOMContentLoaded', () => {
  initTelegram();
  $('#closeBtn')?.addEventListener('click', closeApp);
  $('#menuBtn')?.addEventListener('click', () => navigate('settings'));
  $$('.nav-btn').forEach(btn => btn.addEventListener('click', () => {
    if (btn.dataset.nav === 'quick') openSheet('quick');
    else navigate(btn.dataset.nav);
  }));
  $('#sheet')?.addEventListener('click', event => {
    if (event.target.id === 'sheet') closeSheet();
  });
  render();
});

// Принудительно скрываем нижнюю панель
const bottomPanel = document.querySelector('.bottom-panel');
if (bottomPanel) { bottomPanel.style.display = 'none'; }
