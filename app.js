"use strict";

/* ========== instellingen van het spel ========== */

const LEVELS = {
  Easy:   { naam: "Makkelijk", punten: 1, deel: 1, zelf: 2 },
  Medium: { naam: "Gemiddeld", punten: 2, deel: 1, zelf: 1 },
  Hard:   { naam: "Pittig",    punten: 3, deel: 2, zelf: 2 },
  Brutal: { naam: "Brutaal",   punten: 5, deel: 3, zelf: 3 }
};
const CATEGORY_ICONS = {
  "Algemene kennis": "💡", "Muziek": "🎵", "Film & Series": "🎬", "Sport": "⚽", "Geschiedenis": "🏛️",
  "Geografie": "🌍", "Wetenschap": "🔬", "Games": "🎮", "Nerd / Techniek": "🤓", "Oud & Nieuw": "🎆",
  "Het jaar 2026": "📅", "Eten & Drinken": "🍻", "Nederland": "🌷", "Raar maar waar": "🤯"
};
const CATEGORY_ORDER = Object.keys(CATEGORY_ICONS);
const OFF_BY_DEFAULT = ["Nerd / Techniek", "Games"];
const SEASONAL = ["Oud & Nieuw", "Het jaar 2026"];
const TEAM_NAMES = ["Team Paars", "Team Groen", "Team Geel", "Team Roze", "Team Blauw"];

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 20;
const MAX_NAME = 14;
const MAX_SIPS = 4;            // nooit meer dan dit in één keer
const WATER_EVERY = 14;        // na zoveel vragen volgt een waterpauze
const TAP_GUARD_MS = 350;      // voorkomt dat een dubbele tik meteen een antwoord kiest

const SETUP_KEY = "siparena-setup-v1";
const GAME_KEY = "siparena-game-v3";
const SEEN_KEY = "siparena-gezien-v1";
const PROMPT_KEY = "siparena-opdrachten-v1";
const FORECAST_KEY = "siparena-voorspellingen-v1";

/* ========== hulpjes ========== */

const $ = id => document.getElementById(id);

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") el.className = value;
    else if (key === "onclick") el.addEventListener("click", guard(value));
    else if (key in el && key !== "list") el[key] = value;
    else el.setAttribute(key, value === true ? "" : value);
  }
  el.append(...children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false));
  return el;
}

let renderedAt = 0;
const guard = fn => event => { if (performance.now() - renderedAt >= TAP_GUARD_MS) fn(event); };

const rand = n => Math.floor(Math.random() * n);
const pickOne = list => list[rand(list.length)];
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const joinNames = names => names.length < 2 ? (names[0] || "") : `${names.slice(0, -1).join(", ")} en ${names.at(-1)}`;

const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* privémodus of vol */ } },
  del(key) { try { localStorage.removeItem(key); } catch { /* idem */ } }
};

let toastTimer;
function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.hidden = false;
  // een open dialoog ligt bovenop alles, dus dan hoort de melding daarin
  (document.querySelector("dialog[open]") || document.body).append(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
}

/* ?nu=2026-12-31T23:58:50 zet de klok van het spel vooruit, handig om de jaarwisseling te testen */
const clockOffset = (() => {
  const test = Date.parse(new URLSearchParams(location.search).get("nu") || "");
  return Number.isNaN(test) ? 0 : test - Date.now();
})();
const now = () => Date.now() + clockOffset;

/* ========== geluid, trillen, scherm aan ========== */

let audio;
function tones(notes) {
  if (!setup.settings.geluid) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
    let t = audio.currentTime;
    for (const [freq, length, type = "sine"] of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(.12, t);
      gain.gain.exponentialRampToValueAtTime(.001, t + length);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + length);
      t += length * .7;
    }
  } catch { /* geen geluid is geen ramp */ }
}
const buzz = pattern => { if (setup.settings.geluid) navigator.vibrate?.(pattern); };
const sound = {
  good: () => { tones([[523, .12], [659, .12], [784, .25]]); buzz(40); },
  bad: () => { tones([[220, .18, "triangle"], [155, .35, "triangle"]]); buzz([80, 60, 160]); },
  tick: () => tones([[880, .06, "square"]]),
  event: () => { tones([[392, .1], [523, .1], [392, .1], [659, .22]]); buzz([30, 40, 30]); },
  buzzer: () => { tones([[330, .2, "square"]]); buzz(90); },
  party: () => { tones([[523, .15], [659, .15], [784, .15], [1047, .5]]); buzz([80, 40, 80, 40, 200]); }
};

let wakeLock = null;
async function keepAwake() {
  if (!game || wakeLock || document.hidden) return;
  try {
    wakeLock = await navigator.wakeLock?.request("screen") ?? null;
    wakeLock?.addEventListener("release", () => { wakeLock = null; });
  } catch { wakeLock = null; }
}
function letSleep() { wakeLock?.release(); wakeLock = null; }

/* ========== confetti ========== */

const confetti = { parts: [], raf: 0, until: 0 };
function launchConfetti(ms = 3500, count = 140) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = $("confetti");
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const W = innerWidth, H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  canvas.hidden = false;
  // boven een open dialoog tekenen kan alleen van binnenuit
  (document.querySelector("dialog[open]") || document.body).prepend(canvas);
  const colors = ["#8c75f5", "#4fc780", "#ff6b88", "#fbbf24", "#f2f4ff"];
  confetti.parts = Array.from({ length: count }, () => ({
    x: Math.random() * W, y: -20 - Math.random() * H * .6, vx: Math.random() * 2 - 1, vy: 2 + Math.random() * 3,
    w: 6 + Math.random() * 6, l: 8 + Math.random() * 10, r: Math.random() * 3, vr: Math.random() * .2 - .1, c: pickOne(colors)
  }));
  confetti.until = performance.now() + ms;
  cancelAnimationFrame(confetti.raf);
  const step = t => {
    ctx.clearRect(0, 0, W, H);
    for (const p of confetti.parts) {
      p.vy += .03; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      if (p.y > H + 30 && t < confetti.until) { p.y = -20; p.vy = 2 + Math.random() * 2; }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.l / 2, p.w, p.l); ctx.restore();
    }
    if (confetti.parts.some(p => p.y <= H + 30)) confetti.raf = requestAnimationFrame(step);
    else canvas.hidden = true;
  };
  confetti.raf = requestAnimationFrame(step);
}

/* ========== schermen ========== */

const SCREENS = ["home", "setup", "game", "end"];
let currentScreen = "home";
function show(name) {
  for (const s of SCREENS) $(`screen-${s}`).hidden = s !== name;
  currentScreen = name;
  document.body.dataset.screen = name;
  scrollTo(0, 0);
}

/* onderblad voor menu, scorebord en dergelijke; het spel staat dan stil */
function openSheet(title, ...content) {
  timer.pause();
  $("sheetTitle").textContent = title;
  $("sheetBody").replaceChildren(...content.flat());
  const sheet = $("sheet");
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  $("sheetTitle").focus();
}
const closeSheet = () => $("sheet").close();

/* ========== klok per vraag ========== */

const timer = {
  total: 0, left: 0, end: 0, id: 0, onEnd: null, lastTick: 0,
  start(seconds, onEnd) {
    this.stop();
    if (!seconds) return;
    this.total = this.left = seconds * 1000;
    this.onEnd = onEnd;
    this.lastTick = 0;
    this.run();
    if (document.hidden || document.querySelector("dialog[open]")) this.pause();
  },
  run() {
    this.end = performance.now() + this.left;
    clearInterval(this.id);
    this.id = setInterval(() => this.draw(), 100);
    this.draw();
  },
  draw() {
    this.left = Math.max(0, this.end - performance.now());
    const box = document.querySelector(".clock");
    const secs = Math.ceil(this.left / 1000);
    if (box) {
      box.style.setProperty("--part", this.left / this.total);
      box.querySelector("b").textContent = secs;
      box.classList.toggle("urgent", secs <= 5);
    }
    if (secs <= 3 && secs > 0 && secs !== this.lastTick) { this.lastTick = secs; sound.tick(); }
    if (this.left <= 0) { const done = this.onEnd; this.stop(); done?.(); }
  },
  pause() { if (this.id) { clearInterval(this.id); this.id = 0; this.left = Math.max(0, this.end - performance.now()); } },
  resume() { if (!this.id && this.onEnd && this.left > 0 && !document.hidden && !document.querySelector("dialog[open]")) this.run(); },
  stop() { clearInterval(this.id); this.id = 0; this.onEnd = null; this.left = 0; }
};
const clockEl = () => h("div", { class: "clock", role: "timer", "aria-label": "Resterende tijd" }, h("i"), h("b"));

/* ========== vragen ========== */

let questions = [];
let seen = new Set(store.get(SEEN_KEY, []));

async function loadQuestions() {
  const res = await fetch("questions.json");
  if (!res.ok) throw new Error(`Vragen laden mislukt (${res.status})`);
  const data = await res.json();
  questions = data.filter(q => q && q.question && q.category && LEVELS[q.difficulty] &&
    Array.isArray(q.options) && q.options.length >= 2 && q.options[q.correctIndex] !== undefined);
  if (!questions.length) throw new Error("Er zijn geen geldige vragen gevonden.");
}

const allCategories = () => {
  const rank = c => { const i = CATEGORY_ORDER.indexOf(c); return i < 0 ? 99 : i; };
  return [...new Set(questions.map(q => q.category))].sort((a, b) => rank(a) - rank(b));
};

function drawQuestion(levels, category) {
  const cats = category ? [category] : game.settings.cats;
  const fits = q => levels.includes(q.difficulty) && cats.includes(q.category);
  let pool = questions.filter(q => fits(q) && !seen.has(q.id));
  if (!pool.length) {
    // alles van dit niveau is geweest: begin dit stapeltje opnieuw
    questions.filter(fits).forEach(q => seen.delete(q.id));
    pool = questions.filter(fits);
  }
  if (!pool.length) pool = questions.filter(q => cats.includes(q.category));
  const available = [...new Set(pool.map(q => q.category))];
  const fresh = available.filter(c => c !== game.lastCat);
  const cat = pickOne(fresh.length ? fresh : available);
  const q = pickOne(pool.filter(x => x.category === cat));
  game.lastCat = cat;
  seen.add(q.id);
  store.set(SEEN_KEY, [...seen]);
  const options = shuffle(q.options.map((text, i) => ({ text, ok: i === q.correctIndex })));
  return { ...q, options };
}

let seenPrompts = store.get(PROMPT_KEY, {});
function drawPrompt(list) {
  const all = PROMPTS[list];
  let used = seenPrompts[list] || [];
  if (used.length >= all.length) used = used.slice(-1);
  const free = all.map((_, i) => i).filter(i => !used.includes(i));
  const index = pickOne(free);
  seenPrompts[list] = [...used, index];
  store.set(PROMPT_KEY, seenPrompts);
  return all[index];
}

/* ========== spelers en opties ========== */

function isPartySeason() {
  const d = new Date(now());
  return (d.getMonth() === 11 && d.getDate() >= 26) || (d.getMonth() === 0 && d.getDate() <= 2);
}

const setup = Object.assign({ names: [], mode: "solo", teamCount: 2, teams: [], settings: {} }, store.get(SETUP_KEY, {}));
setup.settings = Object.assign(
  { duur: "20", tijd: "20", niveau: "kies", events: "soms", straf: "sips", opdracht: "", geluid: true, cats: null },
  setup.settings
);
const saveSetup = () => store.set(SETUP_KEY, setup);

function defaultCategories() {
  return allCategories().filter(c => !OFF_BY_DEFAULT.includes(c) && (!SEASONAL.includes(c) || isPartySeason()));
}

function addNames(text) {
  let added = 0;
  for (const raw of text.split(/[,;\n]+/)) {
    const name = raw.trim().replace(/\s+/g, " ").slice(0, MAX_NAME);
    if (!name) continue;
    if (setup.names.some(n => n.toLowerCase() === name.toLowerCase())) { toast(`${name} staat er al bij.`); continue; }
    if (setup.names.length >= MAX_PLAYERS) { toast(`Er passen maximaal ${MAX_PLAYERS} spelers in één spel.`); break; }
    setup.names.push(name);
    if (setup.teams.length) [...setup.teams].sort((a, b) => a.length - b.length)[0].push(name);
    added++;
  }
  return added;
}

function makeTeams() {
  const count = Math.max(2, Math.min(setup.teamCount, Math.floor(setup.names.length / 2) || 2));
  setup.teamCount = count;
  setup.teams = Array.from({ length: count }, () => []);
  shuffle(setup.names).forEach((n, i) => setup.teams[i % count].push(n));
}

function plannedRounds(entities, target) { return target ? Math.max(2, Math.round(target / entities)) : 0; }

function renderSetup() {
  const s = setup.settings;
  if (!s.cats) s.cats = defaultCategories();
  s.cats = s.cats.filter(c => allCategories().includes(c));

  $("playerList").replaceChildren(...setup.names.map(name =>
    h("li", {}, h("button", {
      class: "chip removable", type: "button", "aria-label": `Verwijder ${name}`,
      onclick: () => {
        setup.names = setup.names.filter(n => n !== name);
        setup.teams = setup.teams.map(t => t.filter(n => n !== name));
        renderSetup();
      }
    }, name, h("span", { "aria-hidden": "true" }, "×")))));

  const n = setup.names.length;
  const teamPossible = n >= 4;
  if (setup.mode === "team" && !teamPossible) setup.teams = [];
  $("playerHint").textContent =
    n === 0 ? "Vul namen in. Meerdere tegelijk kan ook, met komma's ertussen."
    : n === 1 ? "Nog minstens één speler."
    : setup.mode === "team" && !teamPossible ? "Voor teams heb je minstens vier spelers nodig."
    : setup.mode === "solo" && n > 9 ? `${n} spelers. Met zo'n grote groep speelt het vlotter in teams.`
    : `${n} spelers`;

  for (const b of $("modeSeg").children) b.setAttribute("aria-pressed", b.dataset.v === setup.mode);

  const showTeams = setup.mode === "team" && teamPossible;
  $("teamBlock").hidden = !showTeams;
  if (showTeams) {
    const max = Math.min(TEAM_NAMES.length, Math.floor(n / 2));
    if (setup.teamCount > max) setup.teamCount = max;
    if (setup.teams.length !== setup.teamCount || setup.teams.flat().length !== n) makeTeams();
    $("teamCountSeg").hidden = max < 3;
    $("teamCountSeg").replaceChildren(...Array.from({ length: max - 1 }, (_, i) => i + 2).map(c =>
      h("button", { type: "button", "aria-pressed": String(c === setup.teamCount), "aria-label": `${c} teams`,
        onclick: () => { setup.teamCount = c; makeTeams(); renderSetup(); } }, `${c}`)));
    $("teamCards").replaceChildren(...setup.teams.map((team, i) =>
      h("div", { class: `team-card t${i}` }, h("h3", {}, TEAM_NAMES[i]),
        h("div", { class: "chips" }, team.map(name => h("button", {
          class: "chip", type: "button", "aria-label": `Zet ${name} in ${TEAM_NAMES[(i + 1) % setup.teams.length]}`,
          onclick: () => {
            setup.teams[i] = team.filter(x => x !== name);
            setup.teams[(i + 1) % setup.teams.length].push(name);
            renderSetup();
          }
        }, name))))));
  }

  for (const seg of document.querySelectorAll("[data-setting]")) {
    for (const b of seg.children) b.setAttribute("aria-pressed", b.dataset.v === String(s[seg.dataset.setting]));
  }
  $("customWrap").hidden = s.straf !== "custom";
  if ($("customInput").value !== s.opdracht) $("customInput").value = s.opdracht;
  $("soundToggle").checked = s.geluid;

  const all = allCategories();
  $("allCatsBtn").textContent = s.cats.length === all.length ? "Alles uit" : "Alles aan";
  $("catList").replaceChildren(...all.map(c => h("button", {
    class: "chip", type: "button", "aria-pressed": String(s.cats.includes(c)),
    onclick: () => { s.cats = s.cats.includes(c) ? s.cats.filter(x => x !== c) : [...s.cats, c]; renderSetup(); }
  }, `${CATEGORY_ICONS[c] || "❓"} ${c}`)));

  const entities = showTeams ? setup.teams.length : Math.max(2, n);
  const rounds = plannedRounds(entities, Number(s.duur));
  const total = rounds * entities;
  const minutes = Math.max(5, Math.round(total * .8 / 5) * 5);
  $("lengthHint").textContent = rounds
    ? `${rounds} rondes, ${total} vragen, ongeveer ${minutes} minuten. Iedereen krijgt evenveel beurten.`
    : "Speel tot je stopt. De uitslag krijg je dan alsnog.";
  $("optionSummary").textContent = [
    rounds ? `± ${minutes} min` : "eindeloos",
    s.tijd === "0" ? "geen klok" : `${s.tijd} sec`,
    { sips: "slokken", points: "strafpunten", custom: "opdracht" }[s.straf],
    `${s.cats.length} categorieën`
  ].join(" · ");

  const ready = showTeams ? setup.teams.every(t => t.length) : setup.mode === "solo" && n >= MIN_PLAYERS;
  $("startBtn").disabled = !ready;
  saveSetup();
}

/* ========== het spel ========== */

let game = null;

function newGame() {
  const s = setup.settings;
  if (!s.cats.length) { $("options").open = true; return toast("Kies minstens één categorie."); }
  if (s.straf === "custom" && !s.opdracht.trim()) {
    $("options").open = true; $("customInput").focus();
    return toast("Bedenk eerst wat de klos moet doen.");
  }
  const isTeam = setup.mode === "team" && setup.teams.length > 1;
  let id = 0;
  const players = setup.names.map(name => ({ id: ++id, name }));
  const pid = name => players.find(p => p.name === name).id;
  const units = isTeam
    ? setup.teams.map((t, i) => ({ name: TEAM_NAMES[i], members: t.map(pid) }))
    : shuffle(players).map(p => ({ name: p.name, members: [p.id] }));
  game = {
    v: 3, nextId: 1000, isTeam, players,
    units: units.map((u, i) => ({ id: i + 1, points: 0, correct: 0, wrong: 0, easyWrong: 0, dealt: 0, streak: 0, badStreak: 0, joker: true, ...u })),
    got: Object.fromEntries(players.map(p => [p.id, 0])),
    settings: { ...s, cats: [...s.cats] },
    rounds: plannedRounds(units.length, Number(s.duur)),
    round: 0, turn: 0, answered: 0, quiet: 0, sinceWater: 0, mod: null, rule: null, tie: null, used: [], lastEvent: "", lastCat: ""
  };
  startPlaying();
}

function startPlaying() {
  show("game");
  if (!history.state?.game) history.pushState({ game: true }, "");
  keepAwake();
  // was de laatste beurt al beantwoord, dan gaan we verder met de volgende
  if (game.klaar) nextTurn(); else handover();
}

const saveGame = () => store.set(GAME_KEY, { ...game, savedAt: Date.now() });

/* de laatste ronde telt dubbel, zodat iedereen nog kan winnen */
const isFinale = () => game.rounds > 1 && !game.tie && game.round === game.rounds - 1;

const player = id => game.players.find(p => p.id === id);
const unitOf = id => game.units.find(u => u.members.includes(id));
const currentUnit = () => game.tie ? game.units.find(u => u.id === game.tie.queue[game.tie.i]) : game.units[game.turn];
const ranking = () => [...game.units].sort((a, b) => b.points - a.points || b.correct - a.correct);
const others = unit => game.players.filter(p => !unit.members.includes(p.id));

/* hoeveel, afgetopt; bij een eigen opdracht telt alleen dát je de klos bent */
const amount = n => game.settings.straf === "custom" ? 1 : Math.min(MAX_SIPS, n);
const unitText = n => ({
  sips: `${n} ${n === 1 ? "slok" : "slokken"}`,
  points: `${n} ${n === 1 ? "strafpunt" : "strafpunten"}`,
  custom: "de opdracht"
})[game.settings.straf];

/* de uitleg staat meteen in beeld; een los weetje komt pas als je erom vraagt */
function explain(q) {
  const block = (title, text) => h("p", { class: "fact" }, h("strong", {}, title), text);
  if (!q.explanation) return q.fact ? block("💡 Weetje", q.fact) : null;
  const more = q.fact && h("button", { class: "link more", type: "button", onclick: () => {
    const text = block("💡 Weetje", q.fact);
    more.replaceWith(text);
    text.scrollIntoView({ block: "nearest" });
  } }, "💡 Nog een weetje");
  return [block("Uitleg", q.explanation), more];
}

/* wie pakt hoeveel, groot in beeld; gelijke aantallen staan samen op één kaart */
function drinkCards(entries) {
  const custom = game.settings.straf === "custom", groups = new Map();
  for (const { name, n } of entries) groups.set(n, [...(groups.get(n) || []), name]);
  return h("ul", { class: "drinks" }, [...groups].sort((a, b) => b[0] - a[0]).map(([n, names]) => {
    const who = names.length > 2 && names.length === game.players.length ? "Iedereen" : joinNames(names);
    const each = names.length > 1 ? " per persoon" : "";
    return h("li", {}, h("strong", { class: "drink-who" }, who),
      custom ? h("span", { class: "drink-task" }, game.settings.opdracht)
        : h("span", { class: "drink-n" }, h("b", {}, `${n}`), ` ${unitText(n).replace(/^\d+ /, "")}${each}`));
  }));
}
/* blijft staan tot iedereen gedronken heeft */
function drinkScreen(entries, onDone) {
  saveGame();
  const sips = game.settings.straf === "sips";
  stage("drink", h("h2", {}, sips ? "Drinken!" : game.settings.straf === "points" ? "Strafpunten" : "Aan de bak!"), drinkCards(entries),
    dock(primary(sips ? "Gedronken, verder" : "Verder", onDone)));
}
const named = (ids, n) => ids.map(id => ({ name: player(id).name, n }));

function punishPlayers(ids, n) {
  for (const id of ids) {
    game.got[id] += n;
    if (game.settings.straf === "points") unitOf(id).points -= n;
  }
}
function punishUnit(unit, n) {
  if (game.settings.straf === "points") { unit.points -= n; unit.members.forEach(id => { game.got[id] += n; }); }
  else punishPlayers(unit.members, n);
}

/* --- weergave --- */

function stage(kind, ...nodes) {
  timer.stop();
  const el = $("stage");
  el.dataset.kind = kind;
  el.replaceChildren(...nodes.flat(Infinity).filter(Boolean));
  renderedAt = performance.now();
  scrollTo(0, 0);
  const title = el.querySelector("h1, h2");
  if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
  updateTop();
}

function updateTop() {
  const total = game.rounds * game.units.length;
  $("progressText").textContent = game.tie ? "Beslissingsvraag" : isFinale() ? "Finaleronde"
    : game.rounds ? `Ronde ${Math.min(game.round + 1, game.rounds)} van ${game.rounds}` : `Ronde ${game.round + 1}`;
  $("progressFill").style.width = game.tie ? "100%" : game.rounds ? `${(game.round * game.units.length + game.turn) / total * 100}%` : "0%";
  const chip = $("ruleChip");
  chip.hidden = !game.rule;
  if (game.rule) chip.textContent = `📜 ${game.rule.tekst} Betrapt? Tik hier.`;
}

const dock = (...children) => h("div", { class: "dock" }, children);
const primary = (label, onclick, props = {}) => h("button", { class: "btn primary big", type: "button", onclick, ...props }, label);

/* --- beurt: telefoon doorgeven en niveau kiezen --- */

function handover() {
  game.klaar = false;
  saveGame();
  const unit = currentUnit();
  const reader = game.isTeam ? player(unit.members[game.round % unit.members.length]) : null;
  const comeback = !game.tie && unit.badStreak >= 3;
  const mod = game.mod;

  const badges = [
    isFinale() && "🏁 Finale: dubbele punten",
    mod?.dubbel && "✖️2 Telt dubbel", mod?.tijd && "⚡ 8 seconden", mod?.buddy && `🤝 Samen met ${player(mod.buddy)?.name}`,
    mod?.publiek && "📣 Het publiek mag helpen", !game.tie && unit.streak === 2 && "🔥 Nog één goed voor een extra slok"
  ].filter(Boolean);

  const head = h("div", { class: "pass" },
    h("p", { class: "pass-label" }, "Geef de telefoon aan"),
    h("h1", { class: "pass-name" }, unit.name),
    reader && h("p", { class: "pass-sub" }, `${reader.name} leest voor`),
    badges.length > 0 && h("ul", { class: "badges" }, badges.map(b => h("li", {}, b))));

  if (game.tie) {
    return stage("pass", head, h("p", { class: "lead" }, "Gelijke stand. Eén vraag, wie het weet wint."),
      dock(primary("Toon de vraag", () => askQuestion("Hard"))));
  }
  if (game.settings.niveau === "verras") {
    const level = risingLevel();
    return stage("pass", head, h("p", { class: "lead" }, comeback ? "Drie keer mis. Kies zelf je categorie." : `De volgende vraag is ${LEVELS[level].naam.toLowerCase()}.`),
      dock(primary(comeback ? "Kies een categorie" : "Toon de vraag", () => comeback ? chooseCategory(level) : askQuestion(level))));
  }
  const f = mod?.dubbel ? 2 : 1, p = f * (isFinale() ? 2 : 1);
  stage("pass", head,
    h("div", { class: "levels", role: "group", "aria-label": "Kies hoe moeilijk" },
      h("p", { class: "lead" }, comeback ? "Drie keer mis, dus je mag straks je categorie kiezen. Hoeveel durf je?" : "Hoeveel durf je?"),
      Object.entries(LEVELS).map(([key, l]) => h("button", {
        class: `level ${key.toLowerCase()}`, type: "button", onclick: () => comeback ? chooseCategory(key) : askQuestion(key)
      },
        h("strong", {}, l.naam),
        h("span", { class: "level-points" }, `+${l.punten * p}`),
        h("small", {}, game.settings.straf === "custom" ? "goed: jij wijst iemand aan" : [`Goed: deel er ${amount(l.deel * f + (mod?.extra || 0))} uit`, h("br"), `Fout: pak er zelf ${amount(l.zelf * f)}`])))));
}

function risingLevel() {
  const p = game.rounds ? game.round / game.rounds : Math.random();
  return pickOne(p < .3 ? ["Easy", "Medium"] : p < .7 ? ["Medium", "Hard"] : ["Hard", "Hard", "Brutal"]);
}

function chooseCategory(level) {
  stage("choose", h("h2", {}, "Kies je categorie"),
    h("div", { class: "options two" }, game.settings.cats.map(c =>
      h("button", { class: "option", type: "button", onclick: () => askQuestion(level, c) }, `${CATEGORY_ICONS[c] || ""} ${c}`))));
}

/* --- de vraag --- */

function askQuestion(level, category) {
  const unit = currentUnit();
  const q = drawQuestion([level], category);
  let answered = false;

  const buttons = q.options.map((o, i) => h("button", { class: "option", type: "button", onclick: () => finish(i) },
    h("span", { class: "mark", "aria-hidden": "true" }, "ABCDEF"[i]), h("span", {}, o.text)));
  const joker = h("button", {
    class: "btn small joker", type: "button",
    onclick: () => {
      if (answered) return;
      unit.joker = false;
      joker.remove();
      shuffle(q.options.map((o, i) => i).filter(i => !q.options[i].ok)).slice(0, q.options.length - 2)
        .forEach(i => { buttons[i].disabled = true; buttons[i].classList.add("gone"); });
    }
  }, "🃏 Joker: 50/50");

  const seconds = game.mod?.tijd || Number(game.settings.tijd);
  const finish = index => {
    if (answered) return;
    answered = true;
    timer.stop();
    resolve(unit, q, level, index);
  };

  stage("question",
    h("div", { class: "q-head" },
      h("p", { class: "q-meta" }, h("strong", {}, unit.name), ` ${CATEGORY_ICONS[q.category] || ""} ${q.category}`, h("br"), LEVELS[level].naam),
      seconds > 0 && clockEl()),
    h("h2", { class: "q-text" }, q.question),
    h("div", { class: "options" }, buttons),
    unit.joker && !game.tie && q.options.length > 2 && h("div", { class: "center" }, joker));
  // lange vragen krijgen wat leestijd extra
  if (seconds) timer.start(seconds + Math.floor(q.question.length / 40), () => finish(-1));
}

function resolve(unit, q, level, index) {
  const l = LEVELS[level], mod = game.mod || {}, tie = !!game.tie;
  const right = index >= 0 && q.options[index].ok;
  const answer = q.options.find(o => o.ok).text;
  const f = mod.dubbel ? 2 : 1;
  const nodes = [];
  let deal = 0;

  if (right) {
    const points = tie ? 1 : l.punten * f * (isFinale() ? 2 : 1);
    unit.points += points;
    unit.correct++;
    unit.streak++;
    unit.badStreak = 0;
    const onFire = !tie && unit.streak % 3 === 0;
    if (!tie) deal = amount(l.deel * f + (mod.extra || 0) + (onFire ? 1 : 0));
    sound.good();
    nodes.push(h("h2", {}, pickOne(["Goed!", "Klopt!", "Raak!", "Netjes!"])),
      h("p", { class: "gain" }, `+${points} ${points === 1 ? "punt" : "punten"}`),
      onFire && h("p", { class: "note" }, "🔥 Drie op rij! Eén extra om uit te delen."));
  } else {
    const n = amount(tie ? 1 : l.zelf * f);
    unit.wrong++;
    unit.badStreak = unit.badStreak >= 3 ? 1 : unit.badStreak + 1;
    unit.streak = 0;
    if (level === "Easy") unit.easyWrong++;
    const names = game.isTeam ? (game.settings.straf === "points" ? [unit.name] : unit.members.map(id => player(id).name)) : [unit.name];
    punishUnit(unit, n);
    const buddy = mod.buddy && player(mod.buddy);
    if (buddy) { punishPlayers([buddy.id], n); names.push(buddy.name); }
    sound.bad();
    nodes.push(h("h2", {}, index < 0 ? "Tijd is op!" : level === "Easy" ? "En dat was een makkelijke…" : pickOne(["Fout!", "Helaas!", "Mis!", "Nee, joh!"])),
      drinkCards(names.map(name => ({ name, n }))));
  }
  game.mod = null;
  game.klaar = true;
  saveGame();

  const recap = h("div", { class: "recap" }, h("p", { class: "recap-q" }, q.question),
    h("p", { class: "recap-a" }, h("span", { "aria-hidden": "true" }, "✓ "), answer),
    !right && index >= 0 && h("p", { class: "recap-x" }, h("span", { "aria-hidden": "true" }, "✗ "), q.options[index].text),
    explain(q));

  const targets = others(unit);
  if (deal && targets.length) {
    const box = dealer(deal, targets, unit);
    stage("result good", nodes, recap, box.el, dock(box.button));
  } else stage(right ? "result good" : "result bad", nodes, recap, dock(primary("Volgende", nextTurn)));
}

/* uitdelen: tik op namen tot alles op is */
function dealer(n, targets, unit, onDone = nextTurn) {
  let picks = [];
  const label = h("p", { class: "lead", "aria-live": "polite" });
  const chips = targets.map(p => h("button", {
    class: "chip big", type: "button",
    onclick: () => { if (picks.length >= n) picks = []; picks.push(p.id); draw(); }
  }));
  const single = targets.length === 1;
  const button = primary(single ? "Verder" : "Deel uit", () => {
    const totals = new Map();
    picks.forEach(id => totals.set(id, (totals.get(id) || 0) + 1));
    totals.forEach((c, id) => punishPlayers([id], c));
    unit.dealt += n;
    if (single) return onDone();
    drinkScreen([...totals].map(([id, c]) => ({ name: player(id).name, n: c })), onDone);
  });
  const draw = () => {
    const left = n - picks.length;
    chips.forEach((c, i) => {
      const count = picks.filter(id => id === targets[i].id).length;
      c.replaceChildren(targets[i].name, count ? h("b", { class: "count" }, String(count)) : "");
      c.setAttribute("aria-pressed", String(count > 0));
    });
    label.textContent = game.settings.straf === "custom"
      ? (left ? `Wie is de klos? ${game.settings.opdracht}` : "Sterkte ermee.")
      : left ? `Deel ${picks.length ? "nog " : ""}${unitText(left)} uit` : "Verdeeld. Klopt het zo?";
    button.disabled = left > 0;
  };
  if (single) {
    picks = Array(n).fill(targets[0].id);
    return { button, el: drinkCards([{ name: targets[0].name, n }]) };
  }
  draw();
  return {
    button,
    el: h("div", { class: "deal" }, label, h("div", { class: "chips" }, chips),
      h("button", { class: "link", type: "button", onclick: () => { picks = Array.from({ length: n }, () => pickOne(targets).id); draw(); } }, "🎲 Laat het lot beslissen"))
  };
}

/* --- beurtverloop --- */

function nextTurn() {
  game.klaar = false;
  game.answered++;
  game.quiet++;
  game.sinceWater++;
  if (game.rule && --game.rule.over <= 0) { game.rule = null; toast("De huisregel is vervallen."); }

  if (game.tie) {
    if (++game.tie.i >= game.tie.queue.length) return settle();
    return handover();
  }
  if (++game.turn >= game.units.length) {
    game.turn = 0;
    game.round++;
    if (game.rounds && game.round >= game.rounds) return settle();
    if (isFinale()) return showFinale();
  }
  const event = chooseEvent();
  if (event) showEvent(event); else handover();
}

function showFinale() {
  game.quiet = 0;
  sound.event();
  stage("event", h("div", { class: "ev-icon", "aria-hidden": "true" }, "🏁"), h("h2", {}, "Finaleronde"),
    h("p", { class: "ev-text" }, "Laatste ronde, en alle punten tellen dubbel. De slokken blijven gelijk."), scoreTable(),
    dock(primary("Op naar de finale", handover)));
}

/* einde: bij gelijke stand maximaal drie beslissingsrondes */
function settle() {
  const pool = game.tie ? game.units.filter(u => game.tie.queue.includes(u.id)) : game.units;
  const best = Math.max(...pool.map(u => u.points));
  const leaders = pool.filter(u => u.points === best);
  const n = game.tie?.n || 0;
  if (leaders.length > 1 && n < 3) {
    game.tie = { queue: leaders.map(u => u.id), i: 0, n: n + 1 };
    return handover();
  }
  finishGame();
}

function finishGame() {
  timer.stop();
  game.done = true;
  saveGame();
  letSleep();
  const rank = ranking(), top = rank[0], shared = rank.filter(u => u.points === top.points);
  $("endContent").replaceChildren(
    h("p", { class: "pass-label" }, shared.length > 1 ? "Gedeelde winst voor" : "De winnaar is"),
    h("h1", { class: "pass-name", tabIndex: -1 }, joinNames(shared.map(u => u.name))),
    scoreTable(), awards(), forecastButton() || "");
  show("end");
  $("endContent").querySelector("h1").focus({ preventScroll: true });
  launchConfetti();
  sound.party();
}

function scoreTable() {
  const s = game.settings.straf, gotOf = u => u.members.reduce((t, id) => t + game.got[id], 0);
  return h("table", { class: "scores" },
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, game.isTeam ? "Team" : "Speler"), h("th", { scope: "col" }, "Punten"), h("th", { scope: "col" }, "Goed"),
      h("th", { scope: "col" }, s === "sips" ? "Slokken" : s === "points" ? "Straf" : "De klos"))),
    h("tbody", {}, ranking().map((u, i) => h("tr", {}, h("th", { scope: "row" }, h("i", {}, `${i + 1}`), u.name),
      h("td", { class: "strong" }, `${u.points}`), h("td", {}, `${u.correct}`), h("td", {}, `${gotOf(u)}`)))));
}

function awards() {
  const best = (list, value) => {
    const max = Math.max(...list.map(value));
    return max > 0 ? { max, names: joinNames(list.filter(x => value(x) === max).slice(0, 3).map(x => x.name)) } : null;
  };
  const tried = game.units.filter(u => u.correct + u.wrong >= 2);
  const rows = [
    ["🎯", "Scherpschutter", tried.length ? best(tried, u => Math.round(u.correct / (u.correct + u.wrong) * 100)) : null, n => `${n}% goed`],
    ["😇", "Gulste gever", best(game.units, u => u.dealt), n => ({ sips: `deelde ${n} ${n === 1 ? "slok" : "slokken"} uit`, points: `deelde ${n} strafpunten uit`, custom: `wees ${n} keer iemand aan` })[game.settings.straf]],
    ["🧽", "Grootste spons", best(game.players, p => game.got[p.id]), n => ({ sips: `${n} ${n === 1 ? "slok" : "slokken"}`, points: `${n} strafpunten`, custom: `${n} keer de klos` })[game.settings.straf]],
    ["🙃", "Koning blunder", best(game.units, u => u.easyWrong), n => `miste ${n} makkelijke ${n === 1 ? "vraag" : "vragen"}`]
  ].filter(r => r[2]);
  return h("ul", { class: "awards" }, rows.map(([icon, title, b, text]) =>
    h("li", {}, h("span", { "aria-hidden": "true" }, icon), h("div", {}, h("strong", {}, title), h("p", {}, `${b.names}, ${text(b.max)}`)))));
}

/* ========== groepsmomenten ========== */

function chooseEvent() {
  const freq = game.settings.events;
  if (freq === "uit") return null;
  if (game.settings.straf === "sips" && game.sinceWater >= WATER_EVERY) { game.sinceWater = 0; game.quiet = 0; return WATER; }
  const [wait, step] = freq === "vaak" ? [1, .45] : [2, .3];
  if (Math.random() > (game.quiet - wait) * step) return null;
  const spread = new Set(game.units.map(u => u.points)).size > 1;
  const pool = EVENTS.filter(e => e.id !== game.lastEvent && !(e.eenmalig && game.used.includes(e.id)) &&
    !(e.soort === "regel" && game.rule) && !(e.wie && !spread) && !(e.id === "dubbel" && isFinale()) &&
    !(e.soort === "voorspel" && !forecastSeason()) && !(e.id === "buddy" && game.players.length < 3));
  // wat al vaker langskwam krijgt steeds minder kans
  const weight = e => e.gewicht / (1 + game.used.filter(id => id === e.id).length * 1.5);
  let r = Math.random() * pool.reduce((t, e) => t + weight(e), 0);
  const event = pool.find(e => (r -= weight(e)) <= 0) || pool[0];
  game.quiet = 0;
  game.lastEvent = event.id;
  game.used.push(event.id);
  return event;
}

function showEvent(e, revealed) {
  const prompt = revealed ? revealed.prompt : e.lijst ? drawPrompt(e.lijst) : "";
  const n = amount(e.n || 1);
  const rank = ranking();
  let a, b;
  if (e.soort === "mod") { a = { name: currentUnit().name }; b = pickOne(others(currentUnit())); }
  else if (revealed) a = revealed.a;
  else if (e.wie) a = e.wie === "eerste" ? rank[0] : rank.at(-1);
  else { a = pickOne(game.players); b = pickOne(others(unitOf(a.id))); }
  const fill = t => t.replaceAll("{a}", a?.name ?? "").replaceAll("{b}", b?.name ?? "").replaceAll("{x}", typeof prompt === "string" ? prompt : "");

  const cost = e.n && ["kies", "tweestrijd", "schat"].includes(e.soort) ? `De klos: ${unitText(n)}.` : "";
  const head = [
    h("div", { class: "ev-icon", "aria-hidden": "true" }, e.icoon),
    h("h2", {}, e.titel),
    h("p", { class: "ev-text" }, fill(e.tekst)),
  ];
  const skip = h("button", { class: "link", type: "button", onclick: handover }, "Overslaan");
  const punish = ids => { punishPlayers(ids, n); drinkScreen(named(ids, n), handover); };
  const picker = (people, multi, none) => {
    const chosen = new Set();
    const ok = primary("Kies iemand", () => punish([...chosen]), { disabled: true });
    const chips = people.map(p => h("button", {
      class: "chip big", type: "button", "aria-pressed": "false",
      onclick: () => {
        if (chosen.has(p.id)) chosen.delete(p.id);
        else { if (!multi) chosen.clear(); chosen.add(p.id); }
        chips.forEach((c, i) => c.setAttribute("aria-pressed", String(chosen.has(people[i].id))));
        ok.disabled = !chosen.size;
        ok.textContent = chosen.size ? (game.settings.straf === "custom" ? "Voer de opdracht uit" : `${chosen.size > 1 ? "Elk " : ""}${unitText(n)}`) : "Kies iemand";
      }
    }, p.name));
    return [h("div", { class: "chips" }, chips), dock(ok, none ? h("button", { class: "btn", type: "button", onclick: handover }, none) : skip)];
  };
  if (!revealed) sound.event();

  switch (e.soort) {
    case "mod": {
      game.mod = { ...e.mod, ...(e.mod.buddy ? { buddy: b.id } : {}) };
      return stage("event", head, dock(primary("Kom maar op", handover)));
    }
    case "alle":
{
      const all = e.n && game.settings.straf === "sips" ? game.players.map(p => p.id) : [];
      return stage("event", head, all.length > 0 && drinkCards(named(all, 1)),
        dock(primary(e.knop || (game.settings.straf === "custom" ? "Gedaan" : "Proost!"), () => { punishPlayers(all, 1); handover(); }), e.n ? skip : null));
    }
    case "kies":
      return stage("event", head, h("p", { class: "hint" }, [e.hint, cost].filter(Boolean).join(". ").replace("..", ".")), picker(game.players, e.meer, e.geen));
    case "tweestrijd":
      return stage("event", head, h("p", { class: "hint" }, `Tik de verliezer aan. ${cost}`), picker([a, b], false));
    case "proef":
      if (e.geheim && !revealed) return stage("event", head.slice(0, 2), h("p", { class: "ev-text" }, `Geef de telefoon aan ${a.name}. De rest kijkt even weg.`),
        dock(primary(`Ik ben ${a.name}, laat zien`, () => showEvent(e, { a, prompt })), skip));
      return stage("event", head, dock(
        primary(e.goed, handover),
        h("button", { class: "btn", type: "button", onclick: () => punish([a.id]) }, `${e.fout}: ${unitText(n)}`)));
    case "ken": {
      const [one, two] = prompt, guessers = game.players.filter(p => p.id !== a.id);
      const ask = `${one}, of ${two.charAt(0).toLowerCase()}${two.slice(1)}?`;
      const reveal = choice => stage("event", h("h2", {}, `${a.name} koos`), h("p", { class: "reveal" }, choice),
        h("p", { class: "hint" }, `Tik iedereen aan die het fout had. Kost ${unitText(n)}.`), picker(guessers, true, "Iedereen had het goed"));
      const guess = choice => stage("event", h("h2", {}, `Wat koos ${a.name}?`), h("p", { class: "q-text" }, ask),
        h("p", { class: "ev-text" }, "Tel tot drie en roep allemaal tegelijk je antwoord."), dock(primary("Geroepen? Onthul", () => reveal(choice))));
      const choose = () => stage("event", h("h2", {}, "Kies stiekem"), h("p", { class: "hint" }, "Niets laten merken. Na je keuze mag iedereen weer kijken."),
        h("div", { class: "options" }, prompt.map(o => h("button", { class: "option", type: "button", onclick: () => guess(o) }, o))));
      return stage("event", head, h("p", { class: "ev-text" }, `Geef de telefoon aan ${a.name}. De rest kijkt even weg.`),
        dock(primary(`Ik ben ${a.name}, laat zien`, choose), skip));
    }
    case "voorspel": {
      const year = newYearInfo().year;
      return stage("event", h("div", { class: "ev-icon", "aria-hidden": "true" }, e.icoon), h("h2", {}, `${e.titel} voor ${year}`), h("p", { class: "ev-text" }, fill(e.tekst)),
        h("p", { class: "hint" }, "Tik wie de meeste vingers kreeg. Jullie zien de hele lijst na middernacht terug."),
        h("div", { class: "chips" }, game.players.map(p => h("button", { class: "chip big", type: "button", onclick: () => {
          addForecast(year, `Wie ${prompt}`, p.name);
          toast("Vastgelegd. Hier komen we op terug.");
          handover();
        } }, p.name))), dock(skip));
    }
    case "schat":
      return stage("event", head, h("p", { class: "q-text" }, prompt.v), h("p", { class: "hint" }, cost), dock(primary("Iedereen gegokt? Onthul", () =>
        stage("event", h("h2", {}, "Het antwoord"), h("p", { class: "reveal" }, prompt.a), h("p", { class: "hint" }, `${prompt.v} Wie zat er het verst naast?`), picker(game.players, true))), skip));
    case "regel":
      return stage("event", head, h("p", { class: "hint" }, "Geldt de komende rondes. Overtreders tik je bovenin het scherm aan."),
        dock(primary("Afgesproken", () => { game.rule = { tekst: prompt, over: Math.max(6, Math.min(14, game.units.length * 2)) }; handover(); }), skip));
    case "uitdeel": {
      const box = dealer(n, others(a), a, handover);
      return stage("event", head, box.el, dock(box.button));
    }
    case "auto":
      return stage("event", head, drinkCards([{ name: a.name, n }]), dock(primary("Zo hoort het", () => { punishUnit(a, n); handover(); })));
    case "duel":
      return stage("event", head, h("p", { class: "hint" }, `De verliezer pakt ${unitText(amount(2))}. Te vroeg slaan en het fout hebben is ook verliezen.`),
        dock(primary("Start het duel", () => duel(a, b)), skip));
  }
}

function duel(a, b) {
  const q = drawQuestion(["Easy", "Medium"]);
  const n = amount(2);
  let done = false;
  const end = (title, losers, amt, winner) => {
    done = true;
    timer.stop();
    if (winner) { unitOf(winner.id).points += 1; sound.good(); } else sound.bad();
    punishPlayers(losers.map(p => p.id), amt);
    stage("event", h("h2", {}, title), winner && h("p", { class: "gain" }, "+1 punt"),
      drinkCards(losers.map(p => ({ name: p.name, n: amt }))),
      h("div", { class: "recap" }, h("p", { class: "recap-q" }, q.question), h("p", { class: "recap-a" }, `✓ ${q.options.find(o => o.ok).text}`), explain(q)),
      dock(primary("Verder", handover)));
  };
  const hit = (who, other) => {
    if (done) return;
    sound.buzzer();
    stage("question", h("div", { class: "q-head" }, h("p", { class: "q-meta" }, h("strong", {}, who.name), " was het snelst"), clockEl()),
      h("h2", { class: "q-text" }, q.question),
      h("div", { class: "options" }, q.options.map((o, i) => h("button", { class: "option", type: "button",
        onclick: () => o.ok ? end(`${who.name} wint!`, [other], n, who) : end("Fout!", [who], n) },
        h("span", { class: "mark", "aria-hidden": "true" }, "ABCDEF"[i]), h("span", {}, o.text)))));
    timer.start(8, () => end("Te laat!", [who], n));
  };
  stage("duel", h("div", { class: "q-head" }, h("p", { class: "q-meta" }, h("strong", {}, "Duel"), " Weet je het? Sla toe."), clockEl()),
    h("h2", { class: "q-text" }, q.question),
    h("div", { class: "buzzers" },
      h("button", { class: "buzzer one", type: "button", onclick: () => hit(a, b) }, a.name),
      h("button", { class: "buzzer two", type: "button", onclick: () => hit(b, a) }, b.name)));
  timer.start(25, () => end("Niemand?", [a, b], amount(1)));
}

/* ========== voorspellingen ========== */

const forecastSeason = () => { const d = new Date(now()); return d.getMonth() === 11 && d.getDate() >= 26; };
function addForecast(year, text, name) {
  const all = store.get(FORECAST_KEY, {});
  all[year] = [...(all[year] || []).filter(f => f.text !== text), { text, name }];
  store.set(FORECAST_KEY, all);
}
/* de nieuwste lijst; open zodra dat jaar begonnen is */
function latestForecast() {
  const all = store.get(FORECAST_KEY, {});
  const year = Math.max(...Object.keys(all).map(Number).filter(y => all[y]?.length), 0);
  return year ? { year, list: all[year], open: new Date(now()).getFullYear() >= year } : null;
}
function forecastButton() {
  const f = latestForecast();
  if (!f) return null;
  return h("button", { class: "btn", type: "button", onclick: showForecast }, f.open ? `🔮 Voorspellingen voor ${f.year}` : `🔒 ${f.list.length} ${f.list.length === 1 ? "voorspelling" : "voorspellingen"} voor ${f.year}`);
}
function showForecast() {
  const f = latestForecast();
  if (!f) return;
  if (!f.open) return toast("Nog even geduld: deze lijst gaat om middernacht open.");
  openSheet(`Voorspellingen voor ${f.year}`,
    h("ul", { class: "forecast" }, f.list.map(x => h("li", {}, h("p", {}, x.text), h("strong", {}, x.name)))),
    h("p", { class: "hint" }, "Deel de lijst in jullie groepsapp. Dan heb je hem volgend jaar zeker nog."),
    h("button", { class: "btn primary big", type: "button", onclick: () => share(`Onze voorspellingen voor ${f.year}:\n${f.list.map(x => `🔮 ${x.text} ${x.name}`).join("\n")}`, "De voorspellingen staan op je klembord.") }, "Deel de voorspellingen"));
}
async function share(text, copied) {
  const url = "https://siparena.io/";
  try {
    if (navigator.share) await navigator.share({ title: "SipArena", text, url });
    else { await navigator.clipboard.writeText(`${text}\n${url}`); toast(copied); }
  } catch (error) { if (error.name !== "AbortError") toast("Delen lukte niet."); }
}

/* ========== menu tijdens het spel ========== */

function openMenu() {
  openSheet("Menu",
    h("div", { class: "stack" },
      h("button", { class: "btn", type: "button", onclick: () => openSheet("Tussenstand", scoreTable()) }, "Tussenstand"),
      h("button", { class: "btn", type: "button", onclick: managePlayers }, "Speler erbij of eraf"),
      forecastButton(),
      h("button", { class: "btn", type: "button", onclick: showRules }, "Spelregels"),
      h("button", { class: "btn", type: "button", onclick: () => { setup.settings.geluid = !setup.settings.geluid; saveSetup(); openMenu(); } },
        `Geluid en trillen: ${setup.settings.geluid ? "aan" : "uit"}`),
      h("button", { class: "btn danger", type: "button", onclick: confirmStop }, "Stop en toon de uitslag")));
}
const showRules = () => openSheet("Zo werkt het", $("rulesTemplate").content.cloneNode(true));

function confirmStop() {
  openSheet("Nu stoppen?", h("p", {}, "Het spel is dan afgelopen en je ziet meteen de uitslag."),
    h("div", { class: "stack" },
      h("button", { class: "btn danger big", type: "button", onclick: () => { closeSheet(); game.answered ? finishGame() : leaveGame(); } }, "Ja, stoppen"),
      h("button", { class: "btn", type: "button", onclick: closeSheet }, "Nee, doorspelen")));
}
function leaveGame() { timer.stop(); store.del(GAME_KEY); letSleep(); goHome(); }

function managePlayers() {
  const input = h("input", { type: "text", maxLength: MAX_NAME, placeholder: "Naam", "aria-label": "Naam van de nieuwe speler", autocomplete: "off" });
  const form = h("form", { class: "add-row" }, input, h("button", { class: "btn", type: "submit" }, "Voeg toe"));
  form.addEventListener("submit", ev => { ev.preventDefault(); if (joinGame(input.value)) managePlayers(); });
  const min = game.isTeam ? 1 : 0;
  openSheet("Speler erbij of eraf", form,
    h("p", { class: "hint" }, game.isTeam ? "Nieuwe spelers komen in het kleinste team." : "Wie later instapt, begint met de punten van de nummer laatst."),
    h("ul", { class: "chips" }, game.players.map(p => h("li", {}, h("button", {
      class: "chip removable", type: "button", "aria-label": `Verwijder ${p.name}`,
      onclick: () => {
        if (game.players.length <= MIN_PLAYERS || (min && unitOf(p.id).members.length <= 1)) return toast("Dan blijven er te weinig spelers over.");
        quitGame(p.id);
        managePlayers();
      }
    }, p.name, h("span", { "aria-hidden": "true" }, "×"))))));
}

function joinGame(raw) {
  const name = raw.trim().replace(/\s+/g, " ").slice(0, MAX_NAME);
  if (!name) return false;
  if (game.players.some(p => p.name.toLowerCase() === name.toLowerCase())) { toast(`${name} doet al mee.`); return false; }
  if (game.players.length >= MAX_PLAYERS) { toast(`Er passen maximaal ${MAX_PLAYERS} spelers in één spel.`); return false; }
  const id = game.nextId++;
  game.players.push({ id, name });
  game.got[id] = 0;
  if (game.isTeam) [...game.units].sort((a, b) => a.members.length - b.members.length)[0].members.push(id);
  else game.units.push({ id: game.nextId++, name, members: [id], points: Math.min(...game.units.map(u => u.points)), correct: 0, wrong: 0, easyWrong: 0, dealt: 0, streak: 0, badStreak: 0, joker: true });
  if (!setup.names.some(n => n.toLowerCase() === name.toLowerCase())) { setup.names.push(name); if (setup.teams.length) setup.teams = []; }
  saveSetup();
  rosterChanged = true;
  toast(`${name} doet mee.`);
  return true;
}

function quitGame(id) {
  const p = player(id), unit = unitOf(id);
  game.players = game.players.filter(x => x.id !== id);
  delete game.got[id];
  if (game.isTeam) unit.members = unit.members.filter(x => x !== id);
  else {
    const index = game.units.indexOf(unit);
    game.units.splice(index, 1);
    if (index < game.turn) game.turn--;
    if (game.turn >= game.units.length) { game.turn = 0; game.round++; }
    if (game.tie) game.tie.queue = game.tie.queue.filter(x => x !== unit.id);
  }
  if (game.mod?.buddy === id) game.mod = null;
  setup.names = setup.names.filter(n => n !== p.name);
  setup.teams = [];
  saveSetup();
  rosterChanged = true;
}
let rosterChanged = false;

/* ========== naar het nieuwe jaar ========== */

const newYear = { done: false, hiddenUntil: 0, wasBefore: false };
function newYearInfo() {
  const d = new Date(now());
  const target = new Date(d.getFullYear() + 1, 0, 1).getTime();
  const left = target - d.getTime();
  return { year: d.getFullYear() + 1, left, active: left <= 12 * 3600e3 };
}
function newYearTick() {
  const { year, left, active } = newYearInfo();
  const s = Math.ceil(left / 1000);
  const text = active ? `🎆 ${year} over ${s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, "0")}` : Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "";
  for (const id of ["countdownChip", "gameClock"]) { $(id).hidden = !active; $(id).textContent = text; }

  const dialog = $("newYear");
  if (active) {
    newYear.wasBefore = true;
    if (left <= 60e3 && left > 0 && !(newYear.hiddenUntil > left)) {
      if (!dialog.open) { timer.pause(); dialog.showModal(); $("nyBtn").textContent = "Nog even doorspelen"; }
      $("nyKicker").textContent = `Pak je glas. ${year} begint over`;
      if ($("nyText").textContent !== String(s)) { $("nyText").textContent = s; if (s <= 10) sound.tick(); }
      $("nySub").textContent = "";
      dialog.classList.toggle("final", s <= 10);
    }
  } else if (newYear.wasBefore && !newYear.done) {
    newYear.done = true;
    if (!dialog.open) { timer.pause(); dialog.showModal(); }
    dialog.classList.remove("final");
    dialog.classList.add("party");
    $("nyKicker").textContent = "Gelukkig nieuwjaar!";
    $("nyText").textContent = new Date(now()).getFullYear();
    $("nySub").textContent = "Leg de telefoon neer. Eerst iedereen een zoen, een hand of een knuffel.";
    $("nyBtn").textContent = currentScreen === "game" ? "Verder spelen" : "Sluiten";
    $("nyForecast").hidden = !latestForecast()?.open;
    launchConfetti(9000, 220);
    sound.party();
  }
}
$("nyBtn").addEventListener("click", () => {
  const { left, active } = newYearInfo();
  if (active) newYear.hiddenUntil = left > 11e3 ? 60e3 : 0;
  $("newYear").close();
});
$("nyForecast").addEventListener("click", () => { $("newYear").close(); showForecast(); });
$("newYear").addEventListener("close", () => {
  document.body.prepend($("confetti"));
  // de laatste tien seconden komt het aftellen sowieso terug
  const { left, active } = newYearInfo();
  if (active && left > 11e3) { newYear.hiddenUntil = 60e3; setTimeout(() => { newYear.hiddenUntil = 0; }, left - 10e3); }
  timer.resume();
});

/* ========== knoppen buiten het spel ========== */

function goHome() {
  game = null;
  const saved = savedGame();
  $("resumeBtn").hidden = !saved;
  if (saved) $("resumeBtn").textContent = saved.done ? "Bekijk de laatste uitslag" : `Verder spelen in ronde ${saved.round + 1}`;
  $("homeForecast").replaceChildren(forecastButton() || "");
  $("resumeBtn").classList.toggle("primary", !saved?.done);
  $("homeStartBtn").classList.toggle("primary", !saved || !!saved.done);
  show("home");
}
function savedGame() {
  const g = store.get(GAME_KEY, null);
  return g?.v === 3 && g.players?.length >= 2 && g.units?.length >= 2 ? g : null;
}
function openSetup() { show("setup"); renderSetup(); if (!setup.names.length) $("playerInput").focus(); }

$("homeStartBtn").addEventListener("click", openSetup);
$("homeRulesBtn").addEventListener("click", showRules);
$("resumeBtn").addEventListener("click", () => { game = savedGame(); if (!game) goHome(); else if (game.done) finishGame(); else startPlaying(); });
$("setupBackBtn").addEventListener("click", goHome);
$("startBtn").addEventListener("click", () => {
  const saved = savedGame();
  if (!saved || saved.done) return newGame();
  openSheet("Er loopt nog een spel", h("p", {}, `Jullie waren in ronde ${saved.round + 1}, met ${joinNames(saved.players.map(p => p.name))}.`),
    h("div", { class: "stack" },
      h("button", { class: "btn primary big", type: "button", onclick: () => { closeSheet(); game = saved; startPlaying(); } }, "Verder met dat spel"),
      h("button", { class: "btn", type: "button", onclick: () => { closeSheet(); newGame(); } }, "Toch een nieuw spel")));
});
$("menuBtn").addEventListener("click", openMenu);
$("rematchBtn").addEventListener("click", newGame);
$("endSetupBtn").addEventListener("click", openSetup);
$("privacyBtn").addEventListener("click", () => openSheet("Privacy",
  h("p", {}, "SipArena gebruikt geen advertenties of trackers en verstuurt geen namen of scores. Spelers, opties en een lopend spel worden alleen in jouw eigen browser bewaard.")));

$("playerForm").addEventListener("submit", ev => {
  ev.preventDefault();
  if (addNames($("playerInput").value)) $("playerInput").value = "";
  $("playerInput").focus();
  renderSetup();
});
$("modeSeg").addEventListener("click", ev => { const v = ev.target.dataset.v; if (v) { setup.mode = v; renderSetup(); } });
$("shuffleTeamsBtn").addEventListener("click", () => { makeTeams(); renderSetup(); });
$("options").addEventListener("click", ev => {
  const seg = ev.target.closest("[data-setting]");
  if (!seg || !ev.target.dataset.v) return;
  setup.settings[seg.dataset.setting] = ev.target.dataset.v;
  renderSetup();
  if (ev.target.dataset.v === "custom") $("customInput").focus();
});
$("customInput").addEventListener("input", ev => { setup.settings.opdracht = ev.target.value; saveSetup(); });
$("soundToggle").addEventListener("change", ev => { setup.settings.geluid = ev.target.checked; saveSetup(); if (ev.target.checked) sound.good(); });
$("allCatsBtn").addEventListener("click", () => {
  const all = allCategories();
  setup.settings.cats = setup.settings.cats.length === all.length ? [] : all;
  renderSetup();
});

$("shareBtn").addEventListener("click", async () => {
  const medals = ["🥇", "🥈", "🥉"];
  await share(`SipArena, de uitslag:\n${ranking().slice(0, 3).map((u, i) => `${medals[i]} ${u.name}: ${u.points}`).join("\n")}`, "De uitslag staat op je klembord.");
});

$("ruleChip").addEventListener("click", () => {
  if (!game?.rule) return;
  openSheet("Wie overtrad de regel?", h("p", {}, game.rule.tekst), h("div", { class: "chips" }, game.players.map(p =>
    h("button", { class: "chip big", type: "button", onclick: () => { 
      punishPlayers([p.id], 1);
      saveGame();
      openSheet("Betrapt!", drinkCards(named([p.id], 1)), h("button", { class: "btn primary big", type: "button", onclick: closeSheet }, "Verder spelen"));
    } }, p.name))),
    h("p", { class: "hint" }, `Kost ${unitText(1)}.`));
});

$("sheetClose").addEventListener("click", closeSheet);
$("sheet").addEventListener("click", ev => { if (ev.target === $("sheet")) closeSheet(); });
$("sheet").addEventListener("close", () => {
  document.body.append($("toast"));
  if (rosterChanged && game && currentScreen === "game") {
    rosterChanged = false;
    // een andere bezetting: deze beurt begint gewoon opnieuw
    if (game.tie && !game.tie.queue.length) return finishGame();
    if (game.tie && game.tie.i >= game.tie.queue.length) game.tie.i = 0;
    if (game.rounds && !game.tie && game.round >= game.rounds) return settle();
    // na een antwoord is de beurt al gespeeld, anders begint hij opnieuw
    return game.klaar ? nextTurn() : handover();
  }
  timer.resume();
});

addEventListener("popstate", () => {
  if (currentScreen === "game" && game) { history.pushState({ game: true }, ""); openMenu(); }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) timer.pause();
  else { timer.resume(); keepAwake(); }
});

/* ========== start ========== */

(async function init() {
  show("home");
  newYearTick();
  setInterval(newYearTick, 200);
  try {
    await loadQuestions();
    goHome();
  } catch (error) {
    console.error(error);
    $("homeStartBtn").disabled = true;
    toast("De vragen konden niet worden geladen. Vernieuw de pagina.");
  }
})();

if ("serviceWorker" in navigator && location.protocol === "https:") {
  addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(console.error));
}
