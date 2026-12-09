import {modules as catalog} from './catalog.js';

// Баллы за модуль считаем по лучшей завершённой попытке.
const KEY = 'cybertrainer.progress.v1';
const previousCounts = {mail:10, password:5, links:10, scam:10, final:20};
export const counts = Object.fromEntries(catalog.filter(m => m.id !== 'terminal').map(m => [m.id, m.count]));
const missionTotal = catalog.find(m => m.id === 'terminal').count;
const empty = () => ({ quizzes: {}, missions: {}, history: [] });
const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const strings = value => Array.isArray(value)
  ? [...new Set(value.filter(x => typeof x === 'string').map(x => x.slice(0, 1000)))].slice(0, 128)
  : [];
let temporary = empty();
let unavailable = false;

function restore(raw) {
  const clean = empty();
  for (const [id, total] of Object.entries(counts)) {
    const row = raw?.quizzes?.[id];
    const minimum = previousCounts[id] ?? total;
    if (!row || ![minimum, total].includes(row.total) || !integer(row.best, 0, row.total) ||
        !integer(row.correct, 0, row.best) || !integer(row.attempts, 1, 1000000000) ||
        !integer(row.answered, minimum * (row.attempts - 1) + row.total, row.total * row.attempts) || !integer(row.right, row.best, row.answered)) continue;
    clean.quizzes[id] = { best: row.best, correct: row.correct, total: row.total, attempts: row.attempts,
      answered: row.answered, right: row.right, errors: strings(row.errors) };
  }
  for (let i = 0; i < missionTotal; i++) {
    const row = raw?.missions?.[i];
    if (!row || !integer(row.score, 0, 100)) continue;
    clean.missions[i] = { score: row.score, hints: integer(row.hints, 0, Number.MAX_SAFE_INTEGER) ? row.hints : 0,
      commands: strings(row.commands), found: strings(row.found) };
  }
  if (Array.isArray(raw?.history)) {
    clean.history = raw.history.filter(row => row && (Object.hasOwn(counts, row.id) || row.id === 'terminal') &&
      integer(row.percent, 0, 100)).slice(-10).map(({id, percent}) => ({id, percent}));
  }
  return clean;
}

export function getState() {
  if (unavailable) return restore(temporary);
  let serialized;
  try { serialized = localStorage.getItem(KEY); }
  catch { unavailable = true; return restore(temporary); }
  try { return restore(JSON.parse(serialized)); }
  catch { return empty(); }
}

function persist(state) {
  temporary = state;
  try { localStorage.setItem(KEY, JSON.stringify(state)); unavailable = false; }
  catch { unavailable = true; }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('cybertrainer-progress'));
}

function addHistory(state, id, percent) {
  state.history.push({id, percent});
  state.history = state.history.slice(-10);
  persist(state);
}

export function saveQuiz(id, {correct, total, errors}) {
  if (!Object.hasOwn(counts, id) || total !== counts[id] || !integer(correct, 0, total)) return;
  const state = getState();
  const old = state.quizzes[id];
  state.quizzes[id] = { best: Math.max(old?.best ?? 0, correct), correct, total,
    attempts: (old?.attempts ?? 0) + 1, answered: (old?.answered ?? 0) + total,
    right: (old?.right ?? 0) + correct, errors: strings(errors) };
  addHistory(state, id, Math.round(100 * correct / total));
}

export function saveMission(index, {score, hints, commands, found}) {
  if (!integer(index, 0, missionTotal - 1) || !integer(score, 0, 100) || !integer(hints, 0, 3)) return;
  const state = getState();
  const old = state.missions[index];
  state.missions[index] = { score: Math.max(old?.score ?? 0, score), hints: (old?.hints ?? 0) + hints,
    commands: strings([...(old?.commands ?? []), ...strings(commands)]),
    found: strings([...(old?.found ?? []), ...strings(found)]) };
  addHistory(state, 'terminal', score);
}

export function resetProgress() { persist(empty()); }
export function storageAvailable() { return !unavailable; }

export function summary(state = getState()) {
  const modules = {};
  let answered = 0, right = 0;
  for (const [id, count] of Object.entries(counts)) {
    const row = state.quizzes[id];
    const score = (row?.best ?? 0) * 10;
    modules[id] = {score, max: count * 10, percent: Math.round(score * 10 / count), completed: row?.total === count, covered: row?.total ?? 0, count};
    answered += row?.answered ?? 0;
    right += row?.right ?? 0;
  }
  const missions = Object.values(state.missions);
  const terminalPoints = missions.reduce((sum, row) => sum + row.score, 0);
  modules.terminal = {score: terminalPoints, max: missionTotal * 100, percent: Math.round(terminalPoints / missionTotal),
    completed: missions.length === missionTotal, count: missionTotal};
  const all = Object.values(modules);
  const completed = all.filter(item => item.completed).length;
  const performance = Math.round(all.reduce((sum, item) => sum + item.score / item.max, 0) * 100 / all.length);
  const level = performance >= 90 ? 'Высокий результат' : performance >= 70 ? 'Продвинутый' :
    performance >= 40 ? 'Базовый' : 'Начинающий';
  return {points: all.reduce((sum, row) => sum + row.score, 0), completed, progress: Math.round(100 * completed / all.length),
    accuracy: answered ? Math.round(100 * right / answered) : 0, performance, level, modules,
    terminalPoints, missionCount: missions.length, hints: missions.reduce((sum, row) => sum + row.hints, 0),
    commands: strings(missions.flatMap(row => row.commands)), found: missions.reduce((sum, row) => sum + row.found.length, 0),
    right, answered};
}
