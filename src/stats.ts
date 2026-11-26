import { QUESTIONS, sleepHours } from './questions';
import { CATS, CAT_LABEL, COUNT_SCORE, avg, dayScore, questionScore, sectionScore, sleepScore } from './score';
import { TIPS } from './tips';
import { daysBack, longDate } from './date';
import type { Answer, DB } from './types';

type A = Record<string, Answer>;
const num = (v: Answer | undefined) => (typeof v === 'number' ? v : null);
const answersByDate = (db: DB) => new Map(db.entries.filter((e) => !e.deletedAt).map((e) => [e.date, e.answers] as const));

// ---------- Uvidi: što utječe na raspoloženje, mir, energiju i fokus ----------
type Driver = { id: string; label: string; get: (a: A) => number | null };

const DRIVERS: Driver[] = [
  ...QUESTIONS.filter((q) => q.type === 'scale' || q.type === 'count').map((q) => ({
    id: q.id,
    label: q.label.toLowerCase(),
    get: (a: A) => num(a[q.id]),
  })),
  { id: 'sleep_hours', label: 'hours of sleep', get: (a: A) => sleepHours(a.sleep_asleep, a.sleep_wake) },
];
const OUTCOMES = DRIVERS.filter((m) => ['mood', 'calm', 'energy', 'focus'].includes(m.id));

export type Insight = { text: string; diff: number; driver: string; outcome: string };

// Dijeli dane na "više" i "manje" od medijana pa uspoređuje prosjek ishoda
function allInsights(db: DB): Insight[] {
  const rows = db.entries.filter((e) => !e.deletedAt).map((e) => e.answers);
  if (rows.length < 7) return [];
  const found: Insight[] = [];
  for (const o of OUTCOMES) {
    for (const d of DRIVERS) {
      if (d.id === o.id) continue;
      const pairs: [number, number][] = [];
      for (const a of rows) {
        const x = d.get(a);
        const y = o.get(a);
        if (x !== null && y !== null) pairs.push([x, y]);
      }
      if (pairs.length < 7) continue;
      const sorted = pairs.map((p) => p[0]).sort((x, y) => x - y);
      const med = sorted[Math.floor(sorted.length / 2)];
      // Prvo "iznad medijana" naspram ostalih; ako je skupina premala (npr. skoro uvijek isti odgovor), probaj "na medijanu ili iznad"
      let hi = pairs.filter((p) => p[0] > med).map((p) => p[1]);
      let lo = pairs.filter((p) => p[0] <= med).map((p) => p[1]);
      if (hi.length < 3 || lo.length < 3) {
        hi = pairs.filter((p) => p[0] >= med).map((p) => p[1]);
        lo = pairs.filter((p) => p[0] < med).map((p) => p[1]);
      }
      if (hi.length < 3 || lo.length < 3) continue;
      const a = avg(hi)!;
      const b = avg(lo)!;
      if (Math.abs(a - b) < 0.8) continue;
      found.push({
        diff: a - b,
        driver: d.id,
        outcome: o.id,
        text: `When your ${d.label} is higher, your ${o.label} averages ${a.toFixed(1)} instead of ${b.toFixed(1)}.`,
      });
    }
  }
  return found.sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff));
}

export const insights = (db: DB): Insight[] => allInsights(db).slice(0, 6);

// ---------- Prosjeci po pitanjima ----------
type Metric = { id: string; label: string; section: string; score: (a: A) => number | null; raw?: (a: A) => number | null; unit?: string };

const METRICS: Metric[] = [
  ...QUESTIONS.filter((q) => q.type === 'scale' || COUNT_SCORE[q.id]).map((q) => ({
    id: q.id,
    label: q.label,
    section: q.section,
    score: (a: A) => questionScore(q, a),
    raw: q.type === 'count' ? (a: A) => num(a[q.id]) : undefined,
    unit: q.type === 'count' ? 'per day' : undefined,
  })),
  {
    id: 'sleep_hours',
    label: 'Sleep duration',
    section: 'Sleep',
    score: (a: A) => { const h = sleepHours(a.sleep_asleep, a.sleep_wake); return h === null ? null : sleepScore(h); },
    raw: (a: A) => sleepHours(a.sleep_asleep, a.sleep_wake),
    unit: 'h',
  },
];

// Zadnjih n dana naspram prethodnih n dana
export function periodStats(db: DB, n: number) {
  const m = answersByDate(db);
  const days = daysBack(n * 2); // danas prvi
  const cur = days.slice(0, n);
  const prev = days.slice(n);
  const mean = (ds: string[], f: (a: A) => number | null) =>
    avg(ds.map((d) => { const a = m.get(d); return a ? f(a) : null; }));
  const count = (f: (a: A) => number | null) =>
    cur.filter((d) => { const a = m.get(d); return a ? f(a) !== null : false; }).length;
  return METRICS.map((x) => ({
    id: x.id,
    label: x.label,
    section: x.section,
    score: mean(cur, x.score),
    prev: mean(prev, x.score),
    raw: x.raw ? mean(cur, x.raw) : null,
    unit: x.unit,
    days: count(x.score),
    tip: TIPS[x.id],
  }));
}

export function overall(db: DB, n: number) {
  const m = answersByDate(db);
  const days = daysBack(n * 2);
  const cur = days.slice(0, n);
  const prev = days.slice(n);
  const mean = (ds: string[], f: (a: A) => number | null) =>
    avg(ds.map((d) => { const a = m.get(d); return a ? f(a) : null; }));
  return {
    count: cur.filter((d) => m.has(d)).length,
    now: mean(cur, dayScore),
    prev: mean(prev, dayScore),
    cats: CATS.map((c) => ({
      cat: c,
      label: CAT_LABEL[c],
      now: mean(cur, (a) => sectionScore(c, a)),
      prev: mean(prev, (a) => sectionScore(c, a)),
    })),
  };
}

// ---------- Savjeti: najslabije stvari + veza s tvojim podacima ----------
export type Advice = { id: string; label: string; score: number; tip: string; link?: string };

export function advice(db: DB, n: number): Advice[] {
  const links = allInsights(db);
  return periodStats(db, n)
    .filter((x): x is typeof x & { score: number } => x.score !== null && x.days >= 3 && x.score < 6.5 && !!x.tip)
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .map((x) => ({
      id: x.id,
      label: x.label,
      score: x.score,
      tip: x.tip!,
      link: links.find((i) => i.driver === x.id)?.text,
    }));
}

export function bestWorst(db: DB) {
  const m = answersByDate(db);
  const list = daysBack(30)
    .map((d) => { const a = m.get(d); return { d, v: a ? dayScore(a) : null }; })
    .filter((x): x is { d: string; v: number } => x.v !== null);
  if (!list.length) return null;
  list.sort((x, y) => y.v - x.v);
  return { best: list[0], worst: list[list.length - 1], label: longDate };
}

// ---------- Kilaža ----------
export function weightInfo(db: DB) {
  const m = answersByDate(db);
  const days = daysBack(14).reverse(); // najstariji lijevo
  const series = days.map((d) => num(m.get(d)?.weight));
  const avg7 = avg(series.slice(7));
  const prev7 = avg(series.slice(0, 7));
  let li = -1;
  series.forEach((v, i) => { if (v !== null) li = i; });
  return {
    days,
    series,
    latest: li >= 0 ? series[li] : null,
    latestDay: li >= 0 ? days[li] : null,
    avg7,
    delta: avg7 !== null && prev7 !== null ? avg7 - prev7 : null,
  };
}

// Zadnja poznata kilaža prije zadanog dana (da se unos može početi od nje)
export function lastWeight(db: DB, before?: string): number | null {
  const list = db.entries
    .filter((e) => !e.deletedAt && typeof e.answers.weight === 'number' && (!before || e.date < before))
    .sort((a, b) => b.date.localeCompare(a.date));
  return list.length ? (list[0].answers.weight as number) : null;
}

// ---------- Mala nagrada nakon spremanja ----------
export function nugget(db: DB, day: string): string[] {
  const m = answersByDate(db);
  const a = m.get(day);
  const out: string[] = [];
  const sc = a ? dayScore(a) : null;
  if (sc !== null) {
    const prev = daysBack(21)
      .filter((d) => d < day)
      .map((d) => { const x = m.get(d); return x ? dayScore(x) : null; })
      .filter((v): v is number => v !== null);
    const mean = avg(prev);
    if (prev.length >= 3 && mean !== null) {
      if (sc >= Math.max(...prev)) out.push(`Your best day in the last ${prev.length} entries: ${sc.toFixed(1)}.`);
      else if (sc >= mean + 0.5) out.push(`Day score ${sc.toFixed(1)}, above your recent average of ${mean.toFixed(1)}.`);
      else if (sc <= mean - 0.5) out.push(`Day score ${sc.toFixed(1)}, a bit under your usual ${mean.toFixed(1)}. Honest entries are what make the patterns useful.`);
      else out.push(`Day score ${sc.toFixed(1)}, right around your usual ${mean.toFixed(1)}.`);
    } else {
      out.push(`Day score ${sc.toFixed(1)}.`);
    }
  }
  const list = insights(db);
  const total = db.entries.filter((e) => !e.deletedAt).length;
  if (list.length) out.push(list[parseInt(day.slice(8), 10) % list.length].text);
  else if (total < 7) out.push(`Patterns appear after 7 entries. You have ${total}.`);
  return out;
}
