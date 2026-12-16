import { plan, Task } from "./plan";
import type { State, Entry } from "./store";
export type Activity = Task & { week: number; type: string };
export const kinds = [
  "Teoria",
  "Questões",
  "Revisão",
  "Prática",
  "Videoaula",
  "Teste",
  "Mapeamento",
  "Reforço",
  "Simulado",
  "Extra",
];
function split(
  i: number,
  title: string,
  min: number,
  type: string,
  guide: string,
) {
  return { ...plan[i], title, min, type, guide, week: 0 };
}
const eng = plan[1].guide.split("\n"),
  law = plan[2].guide.split("\n");
export const initial: Activity[] = [
  split(0, "Caracterização de solos", 65, "Teoria", plan[0].guide),
  split(1, "Materiais rodoviários", 65, "Questões", eng.slice(0, 2).join("\n")),
  split(1, "Seleção de materiais de jazida", 20, "Revisão", eng[2]),
  split(2, "Princípios administrativos", 40, "Teoria", law[0] + "\n" + law[1]),
  split(2, "Princípios administrativos · FGV", 35, "Questões", law[2]),
  split(2, "Princípios expressos · LIMPE", 15, "Revisão", law[3]),
  ...plan.slice(3).map((p, i) => ({
    ...p,
    type:
      ["Teoria", "Prática", "Prática", "Prática", "Videoaula"][i] || "Extra",
    week: 0,
  })),
];
export const pad = (n: number) => String(n).padStart(2, "0");
export const time = (m: number) =>
  m >= 60 ? Math.floor(m / 60) + "h" + (m % 60 ? pad(m % 60) : "") : m + " min";
export const clock = (s: number) =>
  [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(pad).join(":");
export const percent = (a: number, b: number) =>
  b ? Math.round((a / b) * 100) + "%" : "—";
export const first = "2026-12-14";
export function add(d: string, n: number) {
  const x = new Date(d + "T12:00:00Z");
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}
export function range(d: string) {
  const fmt = (s: string) =>
    new Date(s + "T12:00:00")
      .toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })
      .replace(" de ", " ")
      .replace(".", "");
  return fmt(d) + " – " + fmt(add(d, 6)) + " " + add(d, 6).slice(0, 4);
}
export function stats(data: State, ids: number[]) {
  const rows = data.sessions.filter((r) => ids.includes(r.i));
  const tasks = data.tasks || initial;
  const done = ids.filter((i) => rows.find((r) => r.i === i)?.done);
  const minutes = (a: number[]) => a.reduce((n, i) => n + tasks[i].min, 0);
  const sum = (k: "sec" | "h" | "q" | "ex") =>
    rows.reduce((n, r) => n + r[k], 0);
  const sec = sum("sec"),
    q = sum("q"),
    h = sum("h"),
    ex = sum("ex");
  return {
    done,
    rows,
    sec,
    q,
    h,
    ex,
    planned: minutes(ids),
    progress: percent(minutes(done), minutes(ids)),
    score: percent(h, q),
  };
}
export function valid(x: any) {
  const t = x.tasks || initial;
  return (
    x.version === 2 &&
    (x.rest === undefined ||
      (Array.isArray(x.rest) &&
        x.rest.every(
          (d: string) => typeof d === "string" && add(d, 0) === d,
        ))) &&
    Array.isArray(t) &&
    Array.isArray(x.sessions) &&
    Array.isArray(x.reviews) &&
    (!x.dates ||
      (Array.isArray(x.dates) &&
        x.dates.length &&
        x.dates.every((d: string) => add(d, 0) === d))) &&
    t.every(
      (p: Activity) =>
        Number.isInteger(p.week) &&
        p.week >= 0 &&
        p.week < (x.dates?.length || 1) &&
        [0, 1, 2, 3].includes(p.s) &&
        typeof p.title === "string" &&
        typeof p.guide === "string" &&
        kinds.includes(p.type) &&
        Number.isInteger(p.min) &&
        p.min > 0 &&
        Array.isArray(p.links) &&
        p.links.every(Number.isInteger),
    ) &&
    x.sessions.every(
      (r: Entry) =>
        t[r.i] &&
        typeof r.note === "string" &&
        typeof r.when === "string" &&
        (r.day === undefined || add(r.day, 0) === r.day) &&
        [r.corrected ?? 0, r.run ?? 0].every(
          (n) => Number.isInteger(n) && n >= 0 && n <= r.h,
        ) &&
        [r.sec, r.h, r.q, r.ex].every((n) => Number.isInteger(n) && n >= 0) &&
        r.h <= r.q &&
        r.ex * 60 <= r.sec,
    ) &&
    x.reviews.every(
      (r: any) =>
        t[r.i] &&
        typeof r.text === "string" &&
        typeof r.date === "string" &&
        add(r.date, 0) === r.date &&
        (!r.finished || add(r.finished, 0) === r.finished),
    ) &&
    (!x.timer ||
      (t[x.timer.i] &&
        Number.isFinite(x.timer.elapsed) &&
        Number.isFinite(x.timer.start))) &&
    (!x.levels ||
      (Array.isArray(x.levels) &&
        x.levels.every((l: any) => typeof l === "string"))) &&
    (!x.goal || typeof x.goal === "string")
  );
}
