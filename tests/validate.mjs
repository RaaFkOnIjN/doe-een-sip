import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync("index.html", "utf8");
const js = fs.readFileSync("app.js", "utf8");
const questions = JSON.parse(fs.readFileSync("questions.json", "utf8"));
const { PROMPTS, EVENTS } = vm.runInNewContext(`${fs.readFileSync("events.js", "utf8")};({ PROMPTS, EVENTS })`);
const errors = [];

// HTML en JavaScript moeten bij elkaar passen
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
if (new Set(ids).size !== ids.length) errors.push("Dubbele HTML-id gevonden");
for (const ref of new Set([...js.matchAll(/\$\("([^"]+)"\)/g)].map(m => m[1]))) {
  if (!ids.includes(ref)) errors.push(`Ontbrekend HTML-element: ${ref}`);
}

// vragen
const levels = ["Easy", "Medium", "Hard", "Brutal"];
const texts = new Set(), numbers = new Set(), perCategory = {};
for (const q of questions) {
  const name = `Vraag ${q.id}`;
  if (!q.id || numbers.has(q.id)) errors.push(`${name}: nummer ontbreekt of is dubbel`);
  numbers.add(q.id);
  if (!q.category || !q.question) errors.push(`${name}: categorie of vraag ontbreekt`);
  if (!levels.includes(q.difficulty)) errors.push(`${name}: onbekend niveau ${q.difficulty}`);
  if (!Array.isArray(q.options) || q.options.length !== 4 || new Set(q.options).size !== 4) errors.push(`${name}: heeft geen vier verschillende antwoorden`);
  if (!Number.isInteger(q.correctIndex) || !q.options?.[q.correctIndex]) errors.push(`${name}: ongeldige correctIndex`);
  for (const key of ["explanation", "fact"]) if (q[key] !== undefined && (!q[key].trim() || q[key].length > 140)) errors.push(`${name}: ${key} is leeg of te lang`);
  const text = q.question.trim().toLowerCase();
  if (texts.has(text)) errors.push(`${name}: deze vraag staat er al in (${q.question})`);
  texts.add(text);
  (perCategory[q.category] ??= new Set()).add(q.difficulty);
}
for (const [category, set] of Object.entries(perCategory)) {
  for (const level of levels) if (!set.has(level)) errors.push(`Categorie ${category} heeft geen vragen op niveau ${level}`);
}

// groepsmomenten
for (const e of EVENTS) {
  if (!e.id || !e.titel || !e.tekst || !e.gewicht) errors.push(`Groepsmoment ${e.id}: onvolledig`);
  if (e.lijst && !PROMPTS[e.lijst]?.length) errors.push(`Groepsmoment ${e.id}: lijst ${e.lijst} ontbreekt`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`SipArena-controle geslaagd: ${questions.length} unieke vragen, ${questions.filter(q => q.explanation).length} met uitleg, ${questions.filter(q => q.fact).length} met weetje, ${EVENTS.length} groepsmomenten, ${Object.values(PROMPTS).flat().length} opdrachten.`);
