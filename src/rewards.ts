import type { State } from "./store";
import { initial, first, add, time, percent } from "./model";
import { subjects } from "./plan";
export const levels = [
  "Iniciante",
  "Aspirante",
  "Aprendiz",
  "Disciplinado",
  "Estrategista",
  "Especialista",
  "Veterano",
  "Mestre",
  "Elite",
  "Referência",
];
export const limits = [
  0, 500, 1500, 3000, 5000, 8000, 12000, 18000, 25000, 35000,
];
export const tiers = ["Bronze", "Prata", "Ouro", "Diamante"];
const monday = (d: string) =>
  add(d, -((new Date(d + "T12:00Z").getUTCDay() + 6) % 7));
const sum = (n: number[]) => n.reduce((a, b) => a + b, 0);
const max = (n: number[]) => n.reduce((a, b) => Math.max(a, b), 0);
const cap = (n: number) => Math.min(1, Math.max(0, n));
export const short = (d: string) => d.split("-").reverse().join("/");
export function rewards(v: State, now: string) {
  const tasks = v.tasks || initial,
    dates = v.dates || [first],
    rest = new Set(v.rest || []);
  const seen = new Set<string>();
  const rows = v.sessions
    .filter((r) => !seen.has(r.id) && seen.add(r.id))
    .reverse()
    .map((r) => ({
      ...r,
      d: r.day || r.when.replace(/^(\d\d)\/(\d\d)\/(\d{4}).*/, "$3-$2-$1"),
      s: tasks[r.i].s,
    }))
    .filter((r) => /^\d{4}-\d\d-\d\d$/.test(r.d) && r.d <= now)
    .sort((a, b) => a.d.localeCompare(b.d));
  type Rows = typeof rows;
  function totals(a: Rows) {
    const q = sum(a.map((r) => r.q)),
      h = sum(a.map((r) => r.h));
    return {
      q,
      h,
      rate: q ? h / q : 0,
      sec: sum(a.map((r) => r.sec)),
      days: new Set(a.map((r) => r.d)).size,
    };
  }
  const days: Record<string, number> = {},
    months: Record<string, number> = {},
    dailyQ: Record<string, number> = {};
  const done = new Map<number, string>(),
    errors = subjects.map(() => 0),
    wins: Record<string, string> = {};
  const win = (k: string, d: string) => {
    if (d && (!wins[k] || wins[k] > d)) wins[k] = d;
  };
  const fixes = new Map<string, number>();
  let corrections = 0,
    run = 0,
    previous = "";
  const base = subjects.map(() => ({ h: 0, q: 0, low: false }));
  for (const r of rows) {
    days[r.d] = (days[r.d] || 0) + r.sec;
    const month = r.d.slice(0, 7);
    months[month] = (months[month] || 0) + r.sec;
    dailyQ[r.d] = (dailyQ[r.d] || 0) + r.q;
    if (dailyQ[r.d] >= 100) win("Centurião", r.d);
    if (previous && r.d > add(previous, 7)) win("Resiliência", r.d);
    previous = r.d;
    if (r.done) {
      if (!done.has(r.i)) done.set(r.i, r.d);
      win("Primeiro Passo", r.d);
    } else done.delete(r.i);
    const n = Math.min(r.corrected || 0, errors[r.s], r.h);
    fixes.set(r.id, n);
    corrections += n;
    errors[r.s] += r.q - r.h - n;
    run = Math.max(run, r.run || 0, r.q === r.h ? r.h : r.h ? 1 : 0);
    if (run >= 30) win("Impecável", r.d);
    const b = base[r.s];
    b.h += r.h;
    b.q += r.q;
    if (b.q >= 200 && b.h / b.q >= 0.85) win("Domínio Técnico", r.d);
    if (b.q >= 30 && b.h / b.q < 0.6) b.low = true;
    if (b.low && b.h / b.q > 0.8) win("Virada de Jogo", r.d);
  }
  const studied = Object.keys(days);
  let streak = 0,
    best = 0,
    prev = "";
  for (const d of studied) {
    let p = add(d, -1);
    while (rest.has(p) && !days[p]) p = add(p, -1);
    streak = p === prev ? streak + 1 : 1;
    best = Math.max(best, streak);
    prev = d;
  }
  let yesterday = add(now, -1);
  while (rest.has(yesterday) && !days[yesterday])
    yesterday = add(yesterday, -1);
  if (prev < yesterday) streak = 0;
  const goals = dates.map((start, i) => {
    const ids = tasks.flatMap((t, j) => (t.week === i && !t.extra ? [j] : []));
    const date =
      ids.length && ids.every((j) => done.has(j))
        ? ids
            .map((j) => done.get(j)!)
            .sort()
            .at(-1)!
        : "";
    const timely = !!date && date <= add(start, 6);
    if (timely) win("Semana Perfeita", date);
    return { date, timely, start, ids };
  });
  let chain = 0,
    topChain = 0;
  for (const g of goals) {
    chain = g.date ? chain + 1 : 0;
    topChain = Math.max(chain, topChain);
  }
  const complete = v.reviews
    .filter((r) => r.ok)
    .map((r) => r.finished || r.date)
    .sort();
  const weeks = [
    ...new Set([
      monday(now),
      ...studied.map(monday),
      ...v.reviews.map((r) => monday(r.date)),
    ]),
  ]
    .filter((d) => d <= now)
    .sort();
  let active = 0,
    prior = "",
    high = 0,
    bonus = 0,
    missionsXP = 0;
  const consistent: string[] = [];
  const weekly = weeks.map((start) => {
    const end = add(start, 6),
      inWeek = (d: string) => d >= start && d <= end;
    const a = rows.filter((r) => inWeek(r.d)),
      t = totals(a);
    if (t.days >= 4) {
      active = prior === add(start, -7) ? active + 1 : 1;
      prior = start;
      if (active > high) {
        high = active;
        consistent.push([...new Set(a.map((r) => r.d))][3]);
      }
    }
    if (t.q >= 30 && t.rate >= 0.85) bonus += 50;
    if (t.q >= 50 && t.rate >= 0.9) win("Precisão Cirúrgica", a.at(-1)!.d);
    const history = rows.filter((r) => r.d < start && r.d >= add(start, -28));
    const candidates = subjects
      .map((name, s) => ({
        name,
        s,
        ...totals(history.filter((r) => r.s === s)),
      }))
      .filter((x) =>
        tasks.some(
          (t) =>
            !t.extra &&
            t.s === x.s &&
            t.week === Math.max(0, dates.filter((d) => d <= end).length - 1),
        ),
      );
    const focus = candidates.sort(
      (a, b) => (a.q ? a.rate : 0) - (b.q ? b.rate : 0) || a.q - b.q,
    )[0] || { name: subjects[0], s: 0 };
    const f = totals(a.filter((r) => r.s === focus.s));
    const due = v.reviews.filter((r) => inWeek(r.date));
    const fixed = sum(a.map((r) => fixes.get(r.id) || 0));
    const available = subjects.reduce((n, _, s) => {
      const older = rows.filter((r) => r.s === s && r.d < start);
      return n + sum(older.map((r) => r.q - r.h - (fixes.get(r.id) || 0)));
    }, 0);
    const missions = [
      {
        label: "Resolver 30 questões de " + focus.name,
        n: f.q,
        target: 30,
        xp: 40,
      },
      {
        label: "Estudar em quatro dias diferentes",
        n: t.days,
        target: 4,
        xp: 50,
      },
      {
        label: "Acertar 80% em " + focus.name + " · mínimo de 30 questões",
        n: f.q >= 30 ? Math.floor(f.rate * 100) : 0,
        target: 80,
        xp: 60,
        detail: percent(f.h, f.q) + " · " + f.q + " questões",
      },
      ...(available >= 10
        ? [
            {
              label: "Corrigir 10 erros anteriores",
              n: fixed,
              target: 10,
              xp: 30,
            },
          ]
        : []),
      ...(due.length
        ? [
            {
              label: "Concluir as revisões da semana",
              n: due.filter((r) => r.ok && (r.finished || r.date) <= end)
                .length,
              target: due.length,
              xp: 40,
            },
          ]
        : []),
    ];
    missionsXP += sum(missions.filter((m) => m.n >= m.target).map((m) => m.xp));
    return { ...t, start, missions };
  });
  const totalsAll = totals(rows);
  const xpParts = [
    [
      "Tempo",
      Math.floor(
        sum(Object.values(days).map((s) => Math.min(28800, s))) / 1800,
      ) * 10,
    ],
    ["Questões e acertos", totalsAll.q + totalsAll.h],
    ["Erros corrigidos", 3 * corrections],
    ["Atividades", 20 * done.size],
    ["Revisões", 15 * complete.length],
    ["Metas", sum(goals.map((g) => (g.timely ? 150 : g.date ? 100 : 0)))],
    ["Aproveitamento", bonus],
    ["Missões", missionsXP],
  ] as const;
  const xp = sum(xpParts.map((x) => x[1])),
    level = limits.filter((n) => xp >= n).length - 1;
  const badges: {
    name: string;
    value: number;
    unit: string;
    steps: number[];
    dates: string[];
  }[] = [];
  function medal(
    name: string,
    unit: string,
    steps: number[],
    events: string[],
    amounts?: number[],
  ) {
    let value = 0;
    const dates: string[] = [];
    events.forEach((d, i) => {
      value += amounts ? amounts[i] : 1;
      while (dates.length < 4 && value >= steps[dates.length]) dates.push(d);
    });
    badges.push({ name, unit, steps, dates, value });
  }
  const ds = rows.map((r) => r.d);
  medal(
    "Dedicação",
    "h",
    [25, 100, 300, 1000].map((x) => x * 3600),
    ds,
    rows.map((r) => r.sec),
  );
  medal(
    "Questões",
    "questões",
    [500, 2000, 5000, 15000],
    ds,
    rows.map((r) => r.q),
  );
  medal(
    "Acertos",
    "acertos",
    [400, 1600, 4000, 12000],
    ds,
    rows.map((r) => r.h),
  );
  medal(
    "Metas",
    "metas",
    [4, 12, 26, 52],
    goals
      .map((g) => g.date)
      .filter(Boolean)
      .sort(),
  );
  medal("Revisões", "revisões", [20, 100, 300, 800], complete);
  medal("Constância", "semanas", [2, 4, 12, 26], consistent);
  medal(
    "Simulados",
    "simulados",
    [3, 10, 25, 50],
    [...done]
      .filter(([i]) => tasks[i].type === "Simulado")
      .map((x) => x[1])
      .sort(),
  );
  function scoreAt(end: string) {
    const start = add(end, -27),
      a = rows.filter((r) => r.d >= start && r.d <= end),
      t = totals(a);
    if (t.q < 30 || t.days < 4) return null;
    const prev = totals(
      rows.filter((r) => r.d >= add(start, -28) && r.d < start),
    );
    const due = v.reviews.filter((r) => r.date >= start && r.date <= end);
    const ids = goals
      .filter((g) => g.start <= end && add(g.start, 6) >= start)
      .flatMap((g) => g.ids);
    const m = ids.length
      ? ids.filter(
          (i) => rows.filter((r) => r.d <= end && r.i === i).at(-1)?.done,
        ).length / ids.length
      : 0;
    const c = cap(t.days / 16),
      rev = due.length
        ? due.filter((r) => r.ok && (r.finished || r.date) <= end).length /
          due.length
        : null;
    const evolution =
      prev.q >= 30 ? cap(0.5 + (t.rate - prev.rate) * 2.5) : 0.5;
    return Math.round(
      (1000 *
        (0.35 * t.rate +
          0.25 * m +
          0.2 * c +
          0.1 * (rev ?? 0) +
          0.1 * evolution)) /
        (rev === null ? 0.9 : 1),
    );
  }
  const history = [
    ...new Set([
      ...weeks,
      ...Array.from({ length: 8 }, (_, i) => add(monday(now), -7 * i)).filter(
        (d) => d >= weeks[0],
      ),
    ]),
  ]
    .sort()
    .map((d) => ({ d, value: scoreAt(add(d, 6) > now ? now : add(d, 6)) }));
  const score = history.at(-1)!.value;
  const records = [
    max(Object.values(days)),
    max(weekly.map((w) => w.sec)),
    max(Object.values(months)),
    max(Object.values(dailyQ)),
    run,
    max(weekly.filter((w) => w.q >= 30).map((w) => Math.round(w.rate * 100))),
    max(history.map((w) => w.value || 0)),
    topChain,
  ];
  return {
    days,
    streak,
    best,
    xp,
    xpParts,
    level,
    badges,
    wins,
    score,
    history,
    records,
    errors,
    missions: weekly.at(-1)!.missions,
    goals,
    recordText: records.map((n, i) =>
      !n
        ? "—"
        : i < 3
          ? time(Math.floor(n / 60))
          : i === 5
            ? n + "%"
            : String(n),
    ),
  };
}
export type Rewards = ReturnType<typeof rewards>;
