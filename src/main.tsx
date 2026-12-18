import { useMaterials, GoalPDF, Sources, lessonLinks } from "./Materials";
import { useMemo } from "react";
import { Trophy } from "lucide-react";
import { rewards, levels, tiers } from "./rewards";
import { Achievements, Score, Missions, recordNames } from "./Achievements";
import { Planner } from "./Planner";
import { Account, useAccount, Login } from "./Account";
import { Sparkles } from "lucide-react";
import { useState as use, useEffect, FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Layers,
  BookOpen,
  History,
  ChartNoAxesCombined,
  NotebookPen,
  Settings,
  Clock3,
  Target,
  ChevronRight,
  Play,
  Pause,
  X,
  CalendarDays,
  HardHat,
  Landmark,
  Languages,
  Route,
  Menu,
  Check,
  Timer,
  Plus,
  ArrowRight,
  Sun,
  Moon,
  ChevronLeft,
  SlidersHorizontal,
  Compass,
  ArrowLeft,
  ListChecks,
  Download,
  RotateCcw,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { subjects } from "./plan";
import {
  initial,
  first,
  add,
  range,
  stats,
  time,
  clock,
  pad,
  kinds,
  valid,
} from "./model";
import { read, save, State, empty, cloud } from "./store";
declare const LOCAL: boolean;
const labels = [
  "Meta atual",
  "Todas as metas",
  "Conteúdo",
  "Revisões e erros",
  "Desempenho",
  "Histórico",
  "Perfil estratégico",
  "Configurações",
  "Orientador",
  "Conquistas",
];
const icons = [
  LayoutDashboard,
  Layers,
  BookOpen,
  NotebookPen,
  ChartNoAxesCombined,
  History,
  Compass,
  Settings,
  Sparkles,
  Trophy,
];
const colors = ["#839fff", "#bf99ff", "#44d7bd", "#ffad68"];
const today = () => new Date().toLocaleDateString("sv-SE");
const uid = () => crypto.randomUUID();
function Subject({ s }: { s: number }) {
  const Icon = [HardHat, Landmark, Languages, Route][s];
  return (
    <span
      className="symbol"
      style={{ background: colors[s] + "1b", color: colors[s] }}
    >
      <Icon size={19} />
    </span>
  );
}
function App() {
  const [real, S] = use<State>(empty),
    [ready, R] = use(false),
    [page, P] = use(0),
    [w, W] = use(0),
    [idx, I] = use(-1),
    [tab, T] = use(0),
    [subject, F] = use(-1),
    [kind, K] = use(""),
    [menu, M] = use(false),
    [now, N] = use(Date.now()),
    [msg, B] = use(""),
    [query, Q] = use(""),
    [create, C] = use(""),
    [supplement, setSupplement] = use(-1);
  const account = useAccount(
    real,
    (x) => {
      S(x);
      {
        W(0);
        I(-1);
        C("");
        setSupplement(-1);
      }
    },
    ready,
  );
  const v = real,
    tasks = v.tasks || initial,
    dates = v.dates || [first],
    t = v.timer,
    task = tasks[idx],
    light = real.light;
  const current = (ds: string[]) =>
    Math.max(
      0,
      ds.reduce((a, d, i) => (d <= today() ? i : a), 0),
    );
  useEffect(() => {
    read()
      .then((x) => {
        S(x);
        W(current(x.dates || [first]));
        R(true);
      })
      .catch(() =>
        B("Abra no Chrome ou Edge com armazenamento local habilitado."),
      );
  }, []);
  useEffect(() => {
    if (!t?.start) return;
    N(Date.now());
    const id = setInterval(() => N(Date.now()), 400);
    return () => clearInterval(id);
  }, [t?.start]);
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => B(""), 4500);
    return () => clearTimeout(id);
  }, [msg]);
  const elapsed = t
    ? Math.max(
        0,
        t.elapsed + (t.start ? Math.floor((now - t.start) / 1000) : 0),
      )
    : 0;
  useEffect(() => {
    const id = setInterval(() => N(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  const dateKey = today();
  const g = useMemo(() => rewards(v, dateKey), [v, dateKey]);
  function put(x: State) {
    if (
      x.sessions.length > v.sessions.length ||
      x.reviews.some((r, i) => r.ok && !v.reviews[i]?.ok)
    ) {
      const after = rewards(x, dateKey);
      const won = Object.keys(after.wins).find((k) => !g.wins[k]);
      const medal = after.badges.find(
        (b, i) => b.dates.length > g.badges[i].dates.length,
      );
      const record = after.records.findIndex(
        (n, i) => g.records[i] > 0 && n > g.records[i],
      );
      const reward =
        after.level > g.level
          ? "Novo nível · " + levels[after.level]
          : medal
            ? medal.name + " · " + tiers[medal.dates.length - 1]
            : won
              ? "Conquista · " + won
              : record >= 0
                ? "Recorde · " + recordNames[record]
                : x.sessions.length > v.sessions.length
                  ? "Sessão registrada"
                  : "Revisão concluída";
      B(reward + (after.xp > g.xp ? " · +" + (after.xp - g.xp) + " XP" : ""));
    }
    S(x);
    save(x).catch(() => B("Erro ao salvar. Exporte um backup."));
  }
  const ids = (week: number, extra = false) =>
    tasks.flatMap((a, i) =>
      a.week === week && !!a.extra === extra ? [i] : [],
    );
  const core = ids(w),
    all = ids(w, tab === 1),
    a = stats(v, core),
    last = (i: number) => v.sessions.find((x) => x.i === i),
    next = t?.i ?? core.find((i) => !last(i)?.done);
  const parts = subjects.map((name, s) => ({
    name,
    s,
    ...stats(
      v,
      core.filter((i) => tasks[i].s === s),
    ),
  }));
  const pending = v.reviews.filter((r) => !r.ok && r.date <= today()).length;
  const weeks = dates.map((d, i) => ({
    name: "Meta " + pad(i + 1),
    date: range(d),
    ...stats(v, ids(i)),
  }));
  function nav(p: number, week = w) {
    P(p);
    W(week);
    I(-1);
    setSupplement(-1);
    M(false);
    T(0);
    K("");
    F(-1);
    C("");
    Q("");
    window.scrollTo(0, 0);
  }
  function open(i: number) {
    I(i);
    setSupplement(-1);
    M(false);
    window.scrollTo(0, 0);
  }
  function start(i: number) {
    if (t && t.i !== i) return open(t.i);
    const start = Date.now();
    N(start);
    put({ ...v, timer: { i, start, elapsed } });
    open(i);
  }
  function form(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
  }
  function download(report = false) {
    const body = report
      ? [
          weeks[w].name + " • " + range(dates[w]),
          a.progress +
            " concluído • " +
            clock(a.sec) +
            " • " +
            a.h +
            "/" +
            a.q +
            " acertos",
          ...parts.map((p) => p.name + " · " + clock(p.sec) + " · " + p.score),
          ...v.sessions
            .filter((r) => tasks[r.i].week === w)
            .map((r) =>
              [
                r.when,
                tasks[r.i].title,
                clock(r.sec),
                r.h + "/" + r.q,
                r.note,
              ].join(" | "),
            ),
        ].join("\n")
      : JSON.stringify({ ...v, version: 2 });
    const el = document.createElement("a");
    el.href = URL.createObjectURL(new Blob([body], { type: "text/plain" }));
    el.download = report ? "Meta-" + pad(w + 1) + ".txt" : "Prumo-v2.json";
    el.click();
    setTimeout(() => URL.revokeObjectURL(el.href), 5000);
  }
  const materials = useMaterials(account.user);
  const data = materials.data;
  const pdfButton = (i: number) =>
    materials.error ? (
      <button className="link" onClick={materials.retry}>
        Recarregar materiais
      </button>
    ) : cloud && !data.pdf ? (
      <small>Carregando materiais…</small>
    ) : (
      <GoalPDF i={i} tasks={tasks} date={dates[i]} data={data} notify={B} />
    );
  if (!ready) return <p>{msg || "Abrindo o Prumo…"}</p>;
  if (cloud && !account.user) return <Login />;
  const visible = all.filter(
    (i) =>
      (subject < 0 || tasks[i].s === subject) &&
      (!kind || tasks[i].type === kind) &&
      (tab !== 2 || last(i)?.done),
  );
  const switcher = (
    <div className="switch">
      <button
        disabled={!w}
        aria-label="Meta anterior"
        onClick={() => nav(page, w - 1)}
      >
        <ChevronLeft />
      </button>
      <select
        aria-label="Escolher meta"
        value={w}
        onChange={(e) => nav(page, +e.target.value)}
      >
        {weeks.map((x, i) => (
          <option key={i} value={i}>
            {x.name}
          </option>
        ))}
      </select>
      <button
        aria-label="Próxima meta"
        disabled={w === dates.length - 1}
        onClick={() => nav(page, w + 1)}
      >
        <ChevronRight />
      </button>
    </div>
  );
  const completed = !!last(idx)?.done;
  const recordingSupplement = completed && (supplement === idx || t?.i === idx);
  const activityTotals = task ? stats(v, [idx]) : null;
  const entry = task && activityTotals && (
    <>
      <button className="back" onClick={() => nav(0, task.week)}>
        <ArrowLeft />
        Voltar à Meta {pad(task.week + 1)}
      </button>
      <div className="study">
        <section>
          <div className="flex">
            <Subject s={task.s} />
            {subjects[task.s]}
            <em>{task.type}</em>
          </div>
          <h1>{task.title}</h1>
          <small>
            <Clock3 />
            {task.min} minutos previstos
            {completed && <span className="ok">· Concluída</span>}
          </small>
          <hr />
          <div className="materials">
            <Sources task={task} data={data} />
            {pdfButton(task.week)}
          </div>
          <h2>Roteiro da atividade</h2>
          {task.guide.split("\n").map((g, j) => (
            <p className="guide" key={j}>
              {/^Aula \d/i.test(g) && lessonLinks(task, data).length === 1 ? (
                <a
                  href={lessonLinks(task, data)[0][0]}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {g} ↗
                </a>
              ) : (
                g
              )}
            </p>
          ))}
          {last(idx) && (!completed || recordingSupplement) && (
            <>
              <hr />
              <h2>Última sessão</h2>
              <p>
                {last(idx)?.when} · {clock(last(idx)!.sec)}
                <br />
                {last(idx)?.note}
              </p>
            </>
          )}
          {
            <details>
              <summary>Registrar erro ou agendar revisão</summary>
              <form
                onSubmit={(e) => {
                  const d = form(e);
                  put({
                    ...v,
                    reviews: [
                      ...v.reviews,
                      {
                        id: uid(),
                        i: idx,
                        text: d.text,
                        date: d.date,
                        ok: false,
                      },
                    ],
                  });
                  e.currentTarget.reset();
                  B("Revisão adicionada ao caderno.");
                }}
              >
                <textarea
                  name="text"
                  placeholder="Questão, motivo do erro e correção"
                  required
                />
                <input
                  type="date"
                  name="date"
                  required
                  defaultValue={add(today(), 1)}
                />
                <button className="outline">Agendar revisão</button>
              </form>
            </details>
          }
        </section>
        <section>
          {completed && !recordingSupplement ? (
            <div className="completedActivity">
              <h2 className="ok">
                <Check />
                Atividade concluída
              </h2>
              <p>
                Seu estudo já está registrado. Você não precisa repetir esta
                atividade.
              </p>
              <div className="completionMetrics">
                <div>
                  <small>Tempo registrado</small>
                  <strong>{clock(activityTotals.sec)}</strong>
                </div>
                <div>
                  <small>Sessões realizadas</small>
                  <strong>{activityTotals.rows.length}</strong>
                </div>
                <div>
                  <small>Questões acertadas</small>
                  <strong>
                    {activityTotals.q
                      ? activityTotals.h + "/" + activityTotals.q
                      : "—"}
                  </strong>
                </div>
                <div>
                  <small>Aproveitamento</small>
                  <strong>{activityTotals.score}</strong>
                </div>
              </div>
              <hr />
              <h2>Última sessão</h2>
              <p>
                {last(idx)?.when}
                {last(idx)?.note ? " · " + last(idx)?.note : ""}
              </p>
              <button
                className="outline wide"
                onClick={() => (t ? open(t.i) : setSupplement(idx))}
              >
                {t ? "Retomar sessão aberta" : "Registrar estudo complementar"}
              </button>
              <small className="completionNote">
                Opcional. O registro mantém a atividade concluída.
              </small>
            </div>
          ) : t && t.i !== idx ? (
            <button className="primary" onClick={() => open(t.i)}>
              Retomar sessão aberta
            </button>
          ) : (
            <>
              <h2>
                <Timer />
                {completed ? "Estudo complementar" : "Sessão de estudo"}
              </h2>
              {completed && (
                <p className="ok">A atividade permanece concluída.</p>
              )}
              <div className="counter">{clock(elapsed)}</div>
              <div className="flex">
                <button
                  className="outline grow"
                  onClick={() =>
                    t?.start
                      ? put({ ...v, timer: { i: idx, start: 0, elapsed } })
                      : start(idx)
                  }
                >
                  {t?.start ? (
                    <>
                      <Pause />
                      Pausar
                    </>
                  ) : (
                    <>
                      <Play />
                      {t ? "Retomar" : "Iniciar cronômetro"}
                    </>
                  )}
                </button>
                {t && (
                  <button
                    aria-label="Zerar cronômetro"
                    onClick={() =>
                      confirm("Descartar o tempo atual?") &&
                      put({ ...v, timer: undefined })
                    }
                  >
                    <RotateCcw />
                  </button>
                )}
              </div>
              <hr />
              <form
                key={idx}
                onSubmit={(e) => {
                  const d = form(e),
                    sec = +d.min * 60 || elapsed,
                    q = +d.q,
                    h = +d.h,
                    ex = +d.ex;
                  if (
                    +d.corrected > Math.min(h, g.errors[task.s]) ||
                    +d.run > h
                  )
                    return B(
                      "Confira os erros corrigidos e a sequência de acertos.",
                    );
                  if (!sec || h > q || ex * 60 > sec || (q && !d.h))
                    return B(
                      "Confira o tempo total, o tempo de exercícios e os acertos.",
                    );
                  put({
                    ...v,
                    timer: undefined,
                    sessions: [
                      {
                        id: uid(),
                        i: idx,
                        day: today(),
                        corrected: Number(d.corrected) || 0,
                        run: Number(d.run) || 0,
                        when: new Date().toLocaleString("pt-BR"),
                        sec,
                        q,
                        h,
                        ex,
                        note: [d.level, d.note].filter(Boolean).join(" · "),
                        done: completed || !!d.done,
                      },
                      ...v.sessions,
                    ],
                  });
                  nav(0, task.week);
                }}
              >
                <div className="fields">
                  {[
                    "Total manual (min)",
                    "Exercícios (min)",
                    "Questões feitas",
                    "Acertos",
                  ].map((n, i) => (
                    <label key={n}>
                      {n}
                      <input
                        name={["min", "ex", "q", "h"][i]}
                        type="number"
                        min={0}
                        max={i < 2 ? 1440 : 9999}
                        placeholder={i ? "0" : "Cronômetro"}
                      />
                    </label>
                  ))}
                </div>
                <details>
                  <summary>Acertos consecutivos e correções (opcional)</summary>
                  <div className="fields">
                    <label>
                      Maior sequência nesta sessão
                      <input type="number" name="run" min={0} placeholder="0" />
                    </label>
                    <label>
                      Erros anteriores corrigidos · {g.errors[task.s]}{" "}
                      disponíveis
                      <input
                        type="number"
                        name="corrected"
                        min={0}
                        max={g.errors[task.s]}
                        placeholder="0"
                      />
                    </label>
                  </div>
                  <p>
                    Inclua as correções no total de acertos. Cada erro anterior
                    corrigido na disciplina vale mais 3 XP.
                  </p>
                </details>
                <small className="xpHint">
                  10 XP por 30 min · 1 por questão · 1 por acerto
                  {!last(idx)?.done ? " · 20 ao concluir" : ""}
                </small>
                <label>
                  Dificuldade
                  <select name="level">
                    <option value="">Sem avaliação</option>
                    <option>Fácil</option>
                    <option>Moderada</option>
                    <option>Difícil</option>
                  </select>
                </label>
                <textarea
                  placeholder="Ponto de parada, dúvidas e observações"
                  name="note"
                />
                {!completed && (
                  <label className="flex">
                    <input type="checkbox" name="done" />
                    Concluir atividade
                  </label>
                )}
                <button className="primary wide">
                  <Check />
                  {completed ? "Salvar estudo complementar" : "Salvar sessão"}
                </button>
                {completed && !t && (
                  <button
                    type="button"
                    className="outline wide"
                    onClick={() => setSupplement(-1)}
                  >
                    Cancelar
                  </button>
                )}
              </form>
            </>
          )}
        </section>
      </div>
    </>
  );
  return (
    <div className={light ? "light shell" : "shell"}>
      {menu && <div className="mask" onClick={() => M(false)} />}
      <aside className={menu ? "show" : ""}>
        <div className="brand">
          <svg viewBox="0 0 40 40">
            <path
              fill="currentColor"
              d="M1 34L17 4H26L10 34ZM15 34L27 12H36L24 34Z"
            />
            <path fill="var(--fg)" d="M29 34L35 23L40 34Z" />
          </svg>
          Prumo
        </div>
        {[0, 1, 8, 2, 3, 4, 9, 5, 6, 7].map((i) => {
          const name = labels[i];

          const Icon = icons[i];
          return (
            <div key={i}>
              {[0, 3, 6].includes(i) && (
                <b className="cap">
                  {i === 0
                    ? "Planejamento"
                    : i === 3
                      ? "Acompanhamento"
                      : "Preferências"}
                </b>
              )}
              <button
                className={page === i ? "active" : ""}
                onClick={() => nav(i, i === 0 ? current(dates) : w)}
              >
                <Icon />
                {name}
                {i === 8 && (v.draft || account.received.length > 0) && (
                  <em>1</em>
                )}
                {i === 3 && pending > 0 && <em>{pending}</em>}
              </button>
            </div>
          );
        })}
      </aside>
      <main>
        <nav>
          <button className="mobile" onClick={() => M(true)}>
            <Menu />
          </button>
          <span>Estudos</span>
          <ChevronRight />
          {task ? "Atividade" : page === 0 && w ? weeks[w].name : labels[page]}
          <div className="grow" />
          <button
            className="xpNav"
            aria-label="Ver nível e experiência"
            onClick={() => nav(9)}
          >
            Nív. {g.level + 1} · {g.xp} XP · {g.streak}d
          </button>
          {t && (
            <button onClick={() => open(t.i)}>
              <Timer />
              {clock(elapsed)}
            </button>
          )}
          <small>
            <i />
            <button className="cloudStatus" onClick={() => nav(7)}>
              {account.status}
            </button>
          </small>
          <button
            aria-label="Alternar tema"
            onClick={() => {
              const x = { ...real, light: !light };
              S(x);
              save(x).catch(() => B("Tema não salvo"));
            }}
          >
            {light ? <Moon /> : <Sun />}
          </button>
        </nav>
        <article>
          {task ? (
            entry
          ) : (
            <>
              <header className="title">
                <div>
                  <h1>{page ? labels[page] : "Meta " + pad(w + 1)}</h1>
                  {[0, 4].includes(page) && (
                    <small>
                      <CalendarDays />
                      {range(dates[w])}
                    </small>
                  )}
                </div>
                {page === 0 ? (
                  next !== undefined ? (
                    <button
                      className="primary"
                      onClick={() => (t ? open(next) : start(next))}
                    >
                      <Play fill="currentColor" />
                      {t ? "Retomar sessão" : "Iniciar estudo"}
                    </button>
                  ) : (
                    <button
                      className="primary"
                      onClick={() => (core.length ? nav(4) : C("task"))}
                    >
                      {core.length ? "Ver resultado" : "Criar atividade"}
                    </button>
                  )
                ) : page === 1 ? (
                  <button className="primary" onClick={() => C("week")}>
                    <Plus />
                    Nova meta
                  </button>
                ) : [0, 4].includes(page) ? (
                  switcher
                ) : null}
              </header>
              {create && (
                <section>
                  <header>
                    <h2>
                      {create === "week"
                        ? "Planejar nova meta"
                        : "Adicionar atividade"}
                    </h2>
                    <button onClick={() => C("")}>
                      <X />
                    </button>
                  </header>
                  <form
                    onSubmit={(e) => {
                      const d = form(e);
                      if (create === "week") {
                        if (v.draft)
                          return B(
                            "Aprove ou descarte a proposta no Orientador primeiro.",
                          );
                        const i = dates.length;
                        put({
                          ...v,
                          dates: [...dates, d.date],
                          tasks: d.copy
                            ? [
                                ...tasks,
                                ...tasks
                                  .filter((x) => x.week === w)
                                  .map((x) => ({ ...x, week: i })),
                              ]
                            : tasks,
                        });
                        nav(0, i);
                      } else {
                        put({
                          ...v,
                          tasks: [
                            ...tasks,
                            {
                              s: +d.s,
                              week: w,
                              title: d.title,
                              min: +d.min,
                              guide: d.guide,
                              type: d.type,
                              links: [],
                              extra: d.type === "Extra",
                            },
                          ],
                        });
                        T(d.type === "Extra" ? 1 : 0);
                        C("");
                        F(-1);
                        K("");
                      }
                    }}
                  >
                    {create === "week" ? (
                      <>
                        <label>
                          Início da semana
                          <input
                            type="date"
                            name="date"
                            required
                            min={add(dates.at(-1)!, 7)}
                            defaultValue={add(dates.at(-1)!, 7)}
                          />
                        </label>
                        <label className="flex">
                          <input type="checkbox" name="copy" />
                          Copiar atividades da Meta {pad(w + 1)} sem resultados
                        </label>
                      </>
                    ) : (
                      <>
                        <div className="fields">
                          <select name="s">
                            {subjects.map((s, i) => (
                              <option value={i} key={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          <select
                            name="type"
                            defaultValue={tab === 1 ? "Extra" : "Teoria"}
                          >
                            {kinds.map((k) => (
                              <option key={k}>{k}</option>
                            ))}
                          </select>
                        </div>
                        <input name="title" placeholder="Assunto" required />
                        <input
                          type="number"
                          min="1"
                          max="1440"
                          name="min"
                          required
                          placeholder="Minutos previstos"
                        />
                        <textarea
                          name="guide"
                          required
                          placeholder="Instruções de estudo"
                        />
                      </>
                    )}
                    <button className="primary">Salvar</button>
                  </form>
                </section>
              )}
              {page === 9 && (
                <Achievements g={g} v={v} now={dateKey} put={put} />
              )}
              {page === 0 && (
                <>
                  <button className="xpHint" onClick={() => nav(9)}>
                    <Trophy /> {levels[g.level]} · {g.xp} XP ·{" "}
                    {g.goals[w]?.date
                      ? "Meta concluída · +" +
                        (g.goals[w]?.timely ? 150 : 100) +
                        " XP"
                      : "100 XP ao concluir a meta · +50 no prazo"}
                  </button>
                  {(v.draft || account.received.length > 0) && (
                    <header className="notice">
                      <Sparkles />
                      Nova proposta para revisar
                      <button onClick={() => nav(8)}>
                        Abrir <ArrowRight />
                      </button>
                    </header>
                  )}
                  <div className="materials">{pdfButton(w)}</div>
                  <section className="hero">
                    <svg
                      className="terrain"
                      viewBox="0 0 520 180"
                      preserveAspectRatio="none"
                    >
                      {Array.from({ length: 42 }, (_, j) => (
                        <path
                          key={j}
                          d={`M0 ${205 + j * 4} Q100 ${190 - j * 2} 180 ${129 + j * 2} T340 ${49 + j * 4} Q400 ${-44 + j * 5} 530 ${-32 + j * 4}`}
                          stroke="currentColor"
                          strokeWidth=".85"
                          fill="none"
                        />
                      ))}
                    </svg>
                    <div className="overview">
                      <div
                        className="ring"
                        style={{
                          background:
                            "conic-gradient(var(--lime) " +
                            (a.progress === "—" ? "0%" : a.progress) +
                            ",var(--line) 0)",
                        }}
                      >
                        <b>{a.progress}</b>
                      </div>
                      <div>
                        <strong>Progresso da meta</strong>
                        <small>
                          {a.done.length} de {core.length} concluídas
                        </small>
                      </div>
                    </div>
                    {[
                      [
                        Clock3,
                        "Tempo estudado",
                        a.sec ? time(Math.floor(a.sec / 60)) : "0h00",
                        "de " + time(a.planned),
                      ],
                      [ListChecks, "Questões", a.q, a.h + " acertos"],
                      [
                        Target,
                        "Aproveitamento",
                        a.score,
                        a.q ? a.q - a.h + " erros" : "Sem registros",
                      ],
                    ].map(([Icon, n, val, sub]: any) => (
                      <div className="metric" key={n}>
                        <small>
                          <Icon />
                          {n}
                        </small>
                        <strong>{val}</strong>
                        <span>{sub}</span>
                      </div>
                    ))}
                  </section>
                  <div className="grid">
                    <section className="table">
                      <header>
                        <h2>Atividades</h2>
                        {
                          <button
                            className="outline"
                            onClick={() => {
                              C("task");
                              window.scrollTo(0, 0);
                            }}
                          >
                            <Plus />
                            Adicionar
                          </button>
                        }
                      </header>
                      <div className="tabs">
                        {["Principais", "Extras", "Concluídas"].map((n, j) => (
                          <button
                            key={j}
                            className={tab === j ? "selected" : ""}
                            onClick={() => {
                              T(j);
                              K("");
                              F(-1);
                            }}
                          >
                            {n}{" "}
                            <span>
                              {
                                [
                                  core.length,
                                  ids(w, true).length,
                                  a.done.length,
                                ][j]
                              }
                            </span>
                          </button>
                        ))}
                      </div>
                      <div className="filters">
                        <SlidersHorizontal />
                        <select
                          aria-label="Disciplina"
                          value={subject}
                          onChange={(e) => F(+e.target.value)}
                        >
                          <option value={-1}>Todas as disciplinas</option>
                          {subjects.map((s, i) => (
                            <option key={i} value={i}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Tipo"
                          value={kind}
                          onChange={(e) => K(e.target.value)}
                        >
                          <option value="">Todos os tipos</option>
                          {[...new Set(all.map((i) => tasks[i].type))].map(
                            (k) => (
                              <option key={k}>{k}</option>
                            ),
                          )}
                        </select>
                      </div>
                      <div className="row head">
                        <span>#</span>
                        <span>Disciplina e assunto</span>
                        <span>Tipo</span>
                        <span>Tempo</span>
                        <span>Status</span>
                        <span />
                      </div>
                      {visible.map((i) => {
                        const p = tasks[i],
                          finished = last(i)?.done,
                          started = t?.i === i || !!last(i);
                        return (
                          <button
                            className="row"
                            key={i}
                            onClick={() => open(i)}
                          >
                            <span>{pad(all.indexOf(i) + 1)}</span>
                            <div className="flex">
                              <Subject s={p.s} />
                              <div>
                                <strong>{subjects[p.s]}</strong>
                                <small>{p.title}</small>
                              </div>
                            </div>
                            <em className={"k" + kinds.indexOf(p.type)}>
                              {p.type}
                            </em>
                            <span>{p.min} min</span>
                            <small
                              className={
                                finished ? "ok" : started ? "started" : ""
                              }
                            >
                              <i />
                              {finished
                                ? "Concluída"
                                : started
                                  ? "Em curso"
                                  : "Pendente"}
                            </small>
                            <ChevronRight />
                          </button>
                        );
                      })}
                      {!visible.length && (
                        <p className="empty">
                          {tab === 2
                            ? "As atividades concluídas aparecerão aqui."
                            : "Nenhuma atividade nesta seleção."}
                        </p>
                      )}
                    </section>
                    <div>
                      <section>
                        <h2>Carga por disciplina</h2>
                        <div className="pie">
                          <PieChart width={188} height={188}>
                            <Pie
                              data={parts}
                              dataKey="planned"
                              innerRadius={68}
                              outerRadius={84}
                              paddingAngle={3}
                              stroke="none"
                              startAngle={90}
                              endAngle={-270}
                              isAnimationActive={false}
                            >
                              {colors.map((c) => (
                                <Cell key={c} fill={c} />
                              ))}
                            </Pie>
                          </PieChart>
                          <div>
                            <b>{time(a.planned)}</b>
                            <small>Planejadas</small>
                          </div>
                        </div>
                        {parts.map((p, i) => (
                          <button
                            key={i}
                            className="legend"
                            onClick={() => {
                              F(subject === i ? -1 : i);
                              K("");
                              T(0);
                            }}
                          >
                            <i style={{ background: colors[i] }} />
                            {p.name}
                            <strong>{time(p.planned)}</strong>
                          </button>
                        ))}
                      </section>
                      <section>
                        <header>
                          <h2>Revisões</h2>
                          <NotebookPen />
                        </header>
                        <p>
                          {pending
                            ? pending + " revisões pendentes"
                            : "Tudo em dia por aqui."}
                        </p>
                        <button className="link" onClick={() => nav(3)}>
                          Abrir caderno <ArrowRight />
                        </button>
                      </section>
                      <section>
                        <h2>Próxima meta</h2>
                        <p>
                          {weeks[w + 1]?.date ||
                            "A próxima semana ainda não foi planejada."}
                        </p>
                        <button
                          className="link"
                          onClick={() =>
                            weeks[w + 1] ? nav(0, w + 1) : nav(1)
                          }
                        >
                          Ver metas <ArrowRight />
                        </button>
                      </section>
                    </div>
                  </div>
                </>
              )}
              {page === 8 && <Missions g={g} />}
              {page === 8 && (
                <Planner
                  v={v}
                  put={put}
                  go={(week) => nav(0, week)}
                  notify={B}
                  received={account.received}
                />
              )}
              {page === 1 && (
                <section>
                  <header>
                    <h2>
                      <Sparkles />
                      Orientador
                    </h2>
                    <button className="link" onClick={() => nav(8)}>
                      {v.draft ? "Revisar proposta" : "Planejar próxima meta"}
                      <ArrowRight />
                    </button>
                  </header>
                </section>
              )}
              {page === 1 &&
                weeks.map((x, i) => (
                  <section key={i}>
                    <header>
                      <h2>
                        {x.name}
                        <em>
                          {x.progress === "100%"
                            ? "Finalizada"
                            : ids(i).length
                              ? "Liberada"
                              : "Rascunho"}
                        </em>
                      </h2>
                      <button className="link" onClick={() => nav(0, i)}>
                        Abrir meta <ArrowRight />
                      </button>
                    </header>
                    <p>
                      {x.date} · {time(x.planned)} previstos · {x.done.length}/
                      {ids(i).length} atividades · {x.progress}
                    </p>
                    <div className="materials">{pdfButton(i)}</div>
                    <progress value={parseInt(x.progress) || 0} max={100} />
                  </section>
                ))}
              {page === 2 && (
                <section>
                  <h2>Conteúdo por disciplina</h2>
                  {materials.error && (
                    <button className="link" onClick={materials.retry}>
                      Recarregar materiais
                    </button>
                  )}
                  <input
                    placeholder="Pesquisar assunto ou aula"
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                  />
                  {subjects.map((s, i) => (
                    <details key={s} open={!!query || i === 0}>
                      <summary>{s}</summary>
                      {tasks.map(
                        (p, j) =>
                          p.s === i &&
                          !p.extra &&
                          p.title
                            .toLowerCase()
                            .includes(query.toLowerCase()) && (
                            <button key={j} onClick={() => open(j)}>
                              {weeks[p.week].name} · {p.title}
                              <ChevronRight />
                            </button>
                          ),
                      )}
                      {i >= 2 && (
                        <Sources
                          task={tasks.filter((p) => p.s === i && !p.extra)}
                          data={data}
                        />
                      )}
                      {data.catalog.map(
                        ([title, url], j) =>
                          i === +(j >= 83) &&
                          title.toLowerCase().includes(query.toLowerCase()) && (
                            <a
                              key={j}
                              className="catalogLink"
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {title} ↗
                            </a>
                          ),
                      )}
                    </details>
                  ))}
                </section>
              )}
              {page === 3 && (
                <section>
                  <h2>Caderno de erros</h2>
                  {
                    <form
                      onSubmit={(e) => {
                        const d = form(e);
                        put({
                          ...v,
                          reviews: [
                            ...v.reviews,
                            {
                              id: uid(),
                              i: +d.task,
                              date: d.date,
                              text: d.text,
                              ok: false,
                            },
                          ],
                        });
                        e.currentTarget.reset();
                      }}
                    >
                      <select name="task">
                        {tasks.map((x, i) => (
                          <option key={i} value={i}>
                            {weeks[x.week].name} · {x.title}
                          </option>
                        ))}
                      </select>
                      <textarea
                        name="text"
                        required
                        placeholder="Questão, causa do erro e correção"
                      />
                      <label>
                        Revisar em
                        <input
                          type="date"
                          name="date"
                          defaultValue={today()}
                          required
                        />
                      </label>
                      <button className="primary">
                        <Plus />
                        Agendar revisão
                      </button>
                    </form>
                  }
                  {!v.reviews.length && <p>Nenhuma revisão agendada.</p>}
                  {[...v.reviews]
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .map((r) => (
                      <div className="item" key={r.id}>
                        <small>
                          {r.date.split("-").reverse().join("/")} ·{" "}
                          {tasks[r.i].title}
                        </small>
                        <p>{r.text}</p>
                        <button
                          className="outline"
                          onClick={() =>
                            put({
                              ...v,
                              reviews: v.reviews.map((x) =>
                                x === r
                                  ? {
                                      ...r,
                                      ok: !r.ok,
                                      finished: r.ok ? undefined : today(),
                                    }
                                  : x,
                              ),
                            })
                          }
                        >
                          {r.ok ? "Reabrir" : "Marcar como revisada"}
                        </button>
                      </div>
                    ))}
                </section>
              )}
              {page === 4 && (
                <>
                  <Score g={g} />
                  <div className="cards">
                    {[
                      ["Progresso", a.progress],
                      ["Tempo estudado", clock(a.sec)],
                      ["Acertos", a.h + " / " + a.q],
                      ["Aproveitamento", a.score],
                    ].map(([l, n]) => (
                      <section key={l}>
                        <small>{l}</small>
                        <b>{n}</b>
                      </section>
                    ))}
                  </div>
                  <div className="stats">
                    <section>
                      <h2>Evolução entre metas</h2>
                      <p>Aproveitamento em questões (%)</p>
                      <ResponsiveContainer width="100%" height={213}>
                        <BarChart
                          data={weeks.map((x) => ({
                            ...x,
                            valor: x.q ? parseInt(x.score) : null,
                          }))}
                        >
                          <CartesianGrid
                            vertical={false}
                            stroke="var(--line)"
                          />
                          <XAxis
                            dataKey="name"
                            tick={{ fill: "var(--sub)", fontSize: 11 }}
                          />
                          <YAxis
                            domain={[0, 100]}
                            width={32}
                            tick={{ fill: "var(--sub)", fontSize: 11 }}
                          />
                          <Tooltip
                            contentStyle={{ background: "var(--panel)" }}
                          />
                          <Bar
                            dataKey="valor"
                            name="Acertos (%)"
                            fill="var(--lime)"
                            radius={[6, 6, 0, 0]}
                            maxBarSize={45}
                            isAnimationActive={false}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </section>
                    <section>
                      <h2>Planejado × realizado</h2>
                      {parts.map((p) => (
                        <div key={p.name} className="bars">
                          <header>
                            {p.name}
                            <small>
                              {time(Math.floor(p.sec / 60))} / {time(p.planned)}
                            </small>
                          </header>
                          <progress
                            value={p.sec}
                            max={p.planned * 60 || 1}
                            style={{ accentColor: colors[p.s] }}
                          />
                        </div>
                      ))}
                    </section>
                  </div>
                  <section>
                    <header>
                      <h2>Desempenho por assunto</h2>
                      {
                        <button onClick={() => download(true)}>
                          <Download />
                          Relatório
                        </button>
                      }
                    </header>
                    <p>
                      As atividades sem questões ficam sem percentual. Extras
                      não entram nos indicadores.
                    </p>
                    {core.map((i) => {
                      const x = stats(v, [i]);
                      return (
                        <button
                          key={i}
                          className="result"
                          onClick={() => open(i)}
                        >
                          <Subject s={tasks[i].s} />
                          <div className="grow">
                            {tasks[i].title}
                            <small>
                              {tasks[i].type} · {clock(x.sec)}
                              {x.q && x.ex
                                ? " · " +
                                  Math.round((x.ex * 60) / x.q) +
                                  " s/questão"
                                : ""}
                            </small>
                          </div>
                          <span>
                            {x.h}/{x.q}
                          </span>
                          <b>{x.score}</b>
                        </button>
                      );
                    })}
                  </section>
                </>
              )}
              {page === 5 && (
                <section>
                  <h2>Histórico de sessões</h2>
                  {!v.sessions.length && <p>Suas sessões aparecerão aqui.</p>}
                  {v.sessions.map((r) => (
                    <div className="item" key={r.id}>
                      <small>
                        {weeks[tasks[r.i].week].name} · {r.when} ·{" "}
                        {r.done ? "Concluída" : "Parcial"}
                      </small>
                      <h3>{tasks[r.i].title}</h3>
                      {clock(r.sec)} · {r.h}/{r.q} acertos · {r.ex} min de
                      exercícios<p>{r.note}</p>
                      {
                        <button
                          className="outline"
                          onClick={() =>
                            confirm(
                              "Remover esta sessão e recalcular resultados?",
                            ) &&
                            put({
                              ...v,
                              sessions: v.sessions.filter((x) => x !== r),
                            })
                          }
                        >
                          Excluir sessão
                        </button>
                      }
                    </div>
                  ))}
                </section>
              )}
              {page === 6 && (
                <section>
                  <h2>Diagnóstico inicial</h2>
                  <p>
                    Registre sua autoavaliação para orientar o planejamento das
                    próximas semanas.
                  </p>
                  <form
                    onSubmit={(e) => {
                      const d = form(e);
                      put({
                        ...v,
                        goal: d.goal,
                        levels: subjects.map((_, i) => d["s" + i]),
                      });
                      B("Perfil salvo.");
                    }}
                  >
                    <label>
                      Objetivo
                      <input
                        name="goal"
                        defaultValue={
                          v.goal || "Desenvolvimento profissional e concursos"
                        }
                      />
                    </label>
                    {subjects.map((s, i) => (
                      <label key={i}>
                        {s}
                        <select name={"s" + i} defaultValue={v.levels?.[i]}>
                          {[
                            "A diagnosticar",
                            "Iniciante",
                            "Intermediário",
                            "Avançado",
                          ].map((l) => (
                            <option key={l}>{l}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                    <button className="primary">Salvar perfil</button>
                  </form>
                </section>
              )}
              {page === 7 && (
                <section>
                  {<Account account={account} />}
                  <h2>Dados no dispositivo</h2>
                  <p>
                    Os registros ficam neste navegador. Guarde um backup antes
                    de mudar de dispositivo ou limpar os dados.
                  </p>
                  {
                    <>
                      <button className="primary" onClick={() => download()}>
                        Exportar backup
                      </button>
                      <br />
                      <label>
                        Restaurar backup das versões 0.2 e 0.3
                        <input
                          type="file"
                          accept=".json"
                          onChange={async (e) => {
                            try {
                              const x = JSON.parse(
                                await e.target.files![0].text(),
                              );
                              if (!valid(x)) throw Error();
                              if (
                                confirm(
                                  "Substituir os registros locais pelo backup?",
                                )
                              ) {
                                put(x);
                                nav(0, 0);
                              }
                            } catch {
                              B("Arquivo inválido ou de outra versão.");
                            }
                          }}
                        />
                      </label>
                    </>
                  }
                </section>
              )}
            </>
          )}
        </article>
      </main>
      {msg && (
        <button className="toast" onClick={() => B("")}>
          {msg}
          <X />
        </button>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (!LOCAL && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });
