import { useState } from "react";
import {
  Sparkles,
  Inbox,
  Check,
  ArrowRight,
  Clipboard,
  FileUp,
} from "lucide-react";
import { subjects } from "./plan";
import { first, add, pad, time, range } from "./model";
import {
  Draft,
  approve,
  parsePlan,
  diagnose,
  propose,
  promptFor,
} from "./strategy";
import type { State } from "./store";
export function Planner({
  v,
  put,
  go,
  notify,
  received,
}: {
  v: State;
  put: (s: State) => void;
  go: (w: number) => void;
  notify: (s: string) => void;
  received: Draft[];
}) {
  const dates = v.dates || [first],
    from = add(dates.at(-1)!, 7),
    d = v.draft;
  const [start, date] = useState(from),
    [minutes, hours] = useState(480),
    [focus, F] = useState(-1),
    [raw, rawSet] = useState(""),
    [edit, E] = useState(false),
    [prompt, show] = useState("");
  function run(fn: () => void) {
    try {
      fn();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Confira a proposta.");
    }
  }
  function saveDraft(x: Draft) {
    const next = parsePlan(x, v);
    if (d && !edit && !confirm("Substituir a proposta atual?")) return;
    put({ ...v, draft: { ...next, id: x.id, source: x.source } });
    E(false);
    rawSet("");
    window.scrollTo(0, 0);
  }
  function loadJSON(s: string) {
    run(() => {
      const p = parsePlan(
        JSON.parse(
          s
            .trim()
            .replace(/^```(?:json)?/, "")
            .replace(/```$/, ""),
        ),
        v,
      );
      saveDraft({
        ...p,
        source: edit ? "Editada" : "Importação",
        id: edit ? d?.id : undefined,
      });
    });
  }
  const incoming = received.filter(
    (x) => x.start >= from && x.id !== d?.id && !v.seen?.includes(x.id!),
  );
  return (
    <>
      {incoming.map((x) => (
        <section key={x.id}>
          <h2>
            <Inbox />
            Proposta recebida · {range(x.start)}
          </h2>
          <p>
            {x.activities.length} atividades · {time(x.minutes)}
          </p>
          <button className="primary" onClick={() => run(() => saveDraft(x))}>
            Abrir para aprovação
          </button>
        </section>
      ))}
      {d && (
        <section>
          <header>
            <h2>Meta {pad(dates.length + 1)} · Aguardando aprovação</h2>
            <em>{d.source}</em>
          </header>
          <p>
            {range(d.start)} · {time(d.minutes)} · {d.activities.length}{" "}
            atividades
          </p>
          {d.activities.map((a, i) => (
            <details key={i}>
              <summary>
                {pad(i + 1)} · {a.title} · {a.minutes} min
              </summary>
              <p>
                {a.subject} · {a.type}
              </p>
              <p>{a.guide}</p>
            </details>
          ))}
          <div className="flex actions">
            <button
              className="primary"
              onClick={() =>
                run(() => {
                  put(approve(v, d));
                  go(dates.length);
                  notify("Meta liberada.");
                })
              }
            >
              <Check />
              Aprovar e liberar
            </button>
            <button
              onClick={() => {
                E(true);
                rawSet(
                  JSON.stringify(
                    {
                      start: d.start,
                      minutes: d.minutes,
                      activities: d.activities,
                    },
                    null,
                    2,
                  ),
                );
              }}
            >
              Editar JSON
            </button>
            <button
              onClick={() => {
                if (confirm("Descartar somente esta proposta?")) {
                  put({
                    ...v,
                    draft: undefined,
                    seen: d.id ? [...(v.seen || []), d.id] : v.seen,
                  });
                  E(false);
                  rawSet("");
                }
              }}
            >
              Descartar
            </button>
          </div>
        </section>
      )}
      <div className="stats">
        <section>
          <h2>
            <Sparkles />
            Planejar a Meta {pad(dates.length + 1)}
          </h2>
          <p>
            O planejador local usa regras para ajustar a carga e retomar
            pendências. Para uma análise por IA, envie o resumo ao ChatGPT.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(() => saveDraft(propose(v, start, minutes, focus)));
            }}
          >
            <div className="fields">
              <label>
                Início
                <input
                  type="date"
                  required
                  min={from}
                  value={start}
                  onChange={(e) => date(e.target.value)}
                />
              </label>
              <label>
                Carga em minutos
                <input
                  type="number"
                  step="5"
                  min="240"
                  max="1440"
                  required
                  value={minutes || ""}
                  onChange={(e) => hours(+e.target.value)}
                />
              </label>
            </div>
            <label>
              Prioridade
              <select value={focus} onChange={(e) => F(+e.target.value)}>
                <option value={-1}>Distribuição equilibrada</option>
                {subjects.map((s, i) => (
                  <option value={i} key={i}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <button className="primary wide">
              Gerar proposta local <ArrowRight />
            </button>
            <button
              type="button"
              className="outline wide"
              onClick={(e) => {
                if (e.currentTarget.form?.reportValidity())
                  show(promptFor(v, start, minutes, focus));
              }}
            >
              Preparar resumo para o ChatGPT
            </button>
          </form>
          {prompt && (
            <>
              <p>
                Revise antes de compartilhar. O resumo inclui objetivo, assuntos
                e resultados, sem notas de sessão.
              </p>
              <textarea
                readOnly
                value={prompt}
                onFocus={(e) => e.target.select()}
              />
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(prompt);
                    notify("Resumo copiado.");
                  } catch {
                    notify("Selecione o texto e copie manualmente.");
                  }
                }}
              >
                <Clipboard />
                Copiar resumo
              </button>
            </>
          )}
        </section>
        <section>
          <h2>Diagnóstico · até quatro metas</h2>
          <p>
            Menos de 10 questões indica amostra pequena. Abaixo de 70% sugerimos
            reforço e a partir de 85%, avanço.
          </p>
          {diagnose(v).map((x) => (
            <div className="item" key={x.subject}>
              <header>
                <strong>{x.subject}</strong>
                <em>{x.action}</em>
              </header>
              <small>
                {x.hits}/{x.questions} acertos · {x.score} · {x.pending.length}{" "}
                pendências · {x.reviews} revisões abertas
              </small>
            </div>
          ))}
        </section>
      </div>
      <section>
        <h2>
          <FileUp />
          {edit ? "Editar proposta" : "Importar do ChatGPT"}
        </h2>
        <p>
          Cole o JSON ou carregue um arquivo. A proposta só entra no roteiro
          após aprovação.
        </p>
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) {
              if (file.size > 120000)
                return notify("Arquivo maior que 120 KB.");
              const s = await file.text();
              rawSet(s);
              loadJSON(s);
            }
          }}
        />
        <textarea
          aria-label="Proposta JSON"
          value={raw}
          onChange={(e) => rawSet(e.target.value)}
          rows={edit ? 15 : 5}
          placeholder="Cole o JSON da próxima meta"
        />
        <button className="outline" onClick={() => loadJSON(raw)}>
          Validar e revisar
        </button>
      </section>
    </>
  );
}
