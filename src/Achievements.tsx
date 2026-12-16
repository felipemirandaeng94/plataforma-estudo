import {
  Award,
  Timer,
  Target,
  CheckCheck,
  Flag,
  Repeat,
  Flame,
  ClipboardCheck,
  LockKeyhole,
  Medal,
  Trophy,
  CheckCircle2,
} from "lucide-react";
import { useState } from "react";
import { add, time } from "./model";
import { Rewards, levels, limits, short, tiers } from "./rewards";
import type { State } from "./store";
const specials = [
  ["Primeiro Passo", "Concluir uma atividade"],
  ["Semana Perfeita", "Concluir uma meta no prazo"],
  ["Precisão Cirúrgica", "90% de acertos na semana com 50 questões ou mais"],
  ["Impecável", "30 acertos seguidos em uma sessão"],
  ["Resiliência", "Voltar após sete dias sem estudar"],
  ["Domínio Técnico", "85% em uma disciplina com pelo menos 200 questões"],
  [
    "Virada de Jogo",
    "Passar de menos de 60% para mais de 80% na disciplina, após 30 questões",
  ],
  ["Centurião", "Resolver 100 questões no dia"],
];
export const recordNames = [
  "Tempo diário",
  "Tempo semanal",
  "Tempo mensal",
  "Questões no dia",
  "Acertos seguidos",
  "Melhor semana · 30+ questões",
  "Maior Score",
  "Metas consecutivas",
];
function Bar({ p }: { p: number }) {
  return (
    <div className="xpTrack">
      <div style={{ width: Math.min(100, p * 100) + "%" }} />
    </div>
  );
}
export function Missions({ g }: { g: Rewards }) {
  return (
    <section className="game">
      <h2>
        <Target /> Missões da semana
      </h2>
      <p>
        De segunda a domingo · foco definido pelos 28 dias anteriores. Em caso
        de empate, a disciplina menos praticada tem prioridade.
      </p>
      <div className="missionGrid">
        {g.missions.map((m) => (
          <div key={m.label}>
            <div className="xpLine">
              <b>{m.label}</b>
              <strong>
                {m.n >= m.target ? "✓ " : ""}+{m.xp} XP
              </strong>
            </div>
            <Bar p={m.n / m.target} />
            <small>
              {m.detail || m.n + " / " + m.target}
              {m.n >= m.target ? " · Concluída" : ""}
            </small>
          </div>
        ))}
      </div>
    </section>
  );
}
export function Score({ g }: { g: Rewards }) {
  const n = g.score;
  return (
    <section className="game">
      <h2>
        <Trophy /> Score Prumo
      </h2>
      <div className="xpLine scoreLine">
        <div>
          <h3>{n === null ? "Em avaliação" : n + " / 1.000"}</h3>
          <small>
            {n === null
              ? "Mínimo de 30 questões e 4 dias de estudo em 28 dias."
              : [
                  "Inicial",
                  "Em desenvolvimento",
                  "Regular",
                  "Bom",
                  "Excelente",
                  "Elite",
                ][[400, 550, 700, 800, 900].filter((x) => n >= x).length]}
          </small>
        </div>
        <div className="xpBars">
          {g.history.slice(-8).map((x) => (
            <div key={x.d} title={short(x.d)}>
              <small>{x.value ?? "—"}</small>
              <div style={{ height: Math.max(2, (x.value || 0) * 0.055) }} />
              <small>{short(x.d).slice(0, 5)}</small>
            </div>
          ))}
        </div>
      </div>
      <details>
        <summary>Como o Score é calculado</summary>
        <p>
          Cada coluna começa na segunda indicada e considera os 28 dias até o
          encerramento da semana ou até hoje. Acertos valem 35%, atividades
          principais concluídas das metas do período 25%, constância 20% (16
          dias para a nota máxima), revisões 10% e evolução 10%. Sem revisões
          previstas, os demais pesos são normalizados. Evolução compara os 28
          dias anteriores, com valor neutro até 30 questões na base e máximo ao
          subir 20 pontos percentuais. Não estima chance de aprovação.
        </p>
      </details>
    </section>
  );
}
export function Achievements({
  g,
  v,
  put,
  now,
}: {
  g: Rewards;
  v: State;
  put: (s: State) => void;
  now: string;
}) {
  const [date, setDate] = useState(now),
    [selected, pick] = useState(now);
  const year = Array.from({ length: 365 }, (_, i) => add(now, i - 364)),
    active = year.filter((d) => g.days[d]),
    total = active.reduce((n, d) => n + g.days[d], 0);
  const next = limits[g.level + 1],
    floor = limits[g.level],
    rest = v.rest || [];
  const offset = (new Date(year[0] + "T12:00Z").getUTCDay() + 6) % 7;
  return (
    <div className="achievements">
      <section className="game xpHero">
        <div className="xpSeal">
          <Award />
          <b>{g.level + 1}</b>
        </div>
        <div>
          <small>NÍVEL {g.level + 1} DE 10</small>
          <h2>{levels[g.level]}</h2>
          <div className="xpLine">
            <b>{g.xp.toLocaleString("pt-BR")} XP</b>
            <span>
              {next
                ? next - g.xp + " XP para " + levels[g.level + 1]
                : "Nível máximo"}
            </span>
          </div>
          <Bar p={next ? (g.xp - floor) / (next - floor) : 1} />
        </div>
        <div className="xpStreak">
          <Flame />
          {g.streak}
          <small>dias em sequência</small>
        </div>
      </section>
      <section className="game">
        <details>
          <summary>Extrato de XP e próximos níveis</summary>
          <div className="xpGrid">
            {g.xpParts.map(([k, n]) => (
              <div key={k}>
                {k}
                <h2>{n} XP</h2>
              </div>
            ))}
          </div>
          <p>
            10 XP a cada 30 minutos acumulados, até 8 horas por dia. Cada
            questão vale 1 XP e cada acerto mais 1. Erros anteriores corrigidos
            valem 3 extras. Uma atividade concluída vale 20 e uma revisão
            agendada realizada vale 15. Meta completa vale 100, mais 50 no
            prazo. Semana com 85% ou mais em pelo menos 30 questões rende 50. Os
            bônus semanais são provisórios até domingo.
          </p>
          <p>
            {levels
              .map((l, i) => l + " · " + limits[i] + " XP")
              .join("   /   ")}
          </p>
        </details>
      </section>
      <section className="game">
        <h2>Consistência · últimos 365 dias</h2>
        <p>
          {active.length} dias ativos · {time(Math.floor(total / 60))} no
          período · {time(Math.round(total / 60 / 365))} por dia · melhor
          sequência de {g.best} dias
        </p>
        <div className="heatMonths">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i}>
              {new Date(year[15 + i * 30] + "T12:00Z")
                .toLocaleDateString("pt-BR", { month: "short" })
                .replace(".", "")}
            </span>
          ))}
        </div>
        <div className="heat">
          {year.map((d, i) => {
            const n = g.days[d] || 0,
              label = short(d) + " · " + time(Math.floor(n / 60));
            return (
              <button
                key={d}
                type="button"
                aria-label={label}
                title={label}
                onClick={() => pick(d)}
                style={{ gridRow: i === 0 ? offset + 1 : undefined }}
                data-color={
                  n > 7200 ? 4 : n > 3600 ? 3 : n > 1800 ? 2 : n ? 1 : 0
                }
              />
            );
          })}
        </div>
        <div className="xpLine">
          <small>
            {short(selected)} · {time(Math.floor((g.days[selected] || 0) / 60))}
          </small>
          <small>
            {["0", "≤30 min", "≤1h", "≤2h", ">2h"].map((x, i) => (
              <span key={i}>
                <i data-color={i} /> {x}
              </span>
            ))}
          </small>
        </div>
        <details>
          <summary>Programar descanso</summary>
          <p>
            Dias de descanso preservam a sequência, sem aumentar a contagem.
            Estudar nesses dias conta normalmente.
          </p>
          <div className="flex actions">
            <input
              type="date"
              min={now}
              aria-label="Dia de descanso"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <button
              className="outline"
              disabled={date < now || rest.includes(date)}
              onClick={() => put({ ...v, rest: [...rest, date].sort() })}
            >
              Adicionar descanso
            </button>
            {rest
              .filter((d) => d >= now)
              .map((d) => (
                <button
                  key={d}
                  onClick={() =>
                    put({ ...v, rest: rest.filter((x) => x !== d) })
                  }
                >
                  {short(d)} ×
                </button>
              ))}
          </div>
        </details>
      </section>
      <section className="game">
        <h2>
          Medalhas{" "}
          <small>{g.badges.reduce((n, b) => n + b.dates.length, 0)} / 28</small>
        </h2>
        <p>
          Bronze · Prata · Ouro · Diamante. Constância exige quatro dias de
          estudo por semana.
        </p>
        <div className="xpGrid">
          {g.badges.map((b, i) => {
            const Icon = [
                Timer,
                Target,
                CheckCheck,
                Flag,
                Repeat,
                Flame,
                ClipboardCheck,
              ][i],
              k = b.dates.length,
              j = Math.min(k, 3);
            const fmt = (n: number) =>
              b.unit === "h" ? Math.floor((n / 3600) * 10) / 10 + "h" : n;
            return (
              <div key={b.name}>
                <div className="xpLine">
                  <span className={"badgeArt tier" + k}>
                    <Icon />
                  </span>
                  <small>{tiers[k - 1] || "Em progresso"}</small>
                </div>
                <h3>{b.name}</h3>
                <small>
                  {fmt(b.value)} / {fmt(b.steps[j])} · {tiers[j]}
                </small>
                <Bar p={b.value / b.steps[j]} />
                <details>
                  <summary>Requisitos</summary>
                  {b.steps.map((n, i) => (
                    <p key={n}>
                      {tiers[i]} · {fmt(n)}{" "}
                      {b.dates[i] && "✓ " + short(b.dates[i])}
                    </p>
                  ))}
                </details>
              </div>
            );
          })}
        </div>
      </section>
      <section className="game">
        <h2>Conquistas especiais</h2>
        <div className="xpGrid">
          {specials.map(([name, label]) => (
            <div key={name}>
              {g.wins[name] ? (
                <CheckCircle2 color="var(--accent)" />
              ) : (
                <LockKeyhole />
              )}
              <h3>{name}</h3>
              <small>{label}</small>
              {g.wins[name] && <p>{short(g.wins[name])}</p>}
            </div>
          ))}
        </div>
      </section>
      <section className="game">
        <h2>
          <Medal /> Recordes pessoais
        </h2>
        <div className="xpGrid">
          {recordNames.map((k, i) => (
            <div key={k}>
              <small>{k}</small>
              <h2>{g.recordText[i]}</h2>
            </div>
          ))}
        </div>
      </section>
      <Missions g={g} />
    </div>
  );
}
