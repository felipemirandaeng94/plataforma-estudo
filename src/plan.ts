export const subjects = [
  "Engenharia Civil",
  "Direito Administrativo",
  "Inglês",
  "Pavimentação",
];
export const colors = ["#426fed", "#9861d6", "#0b9988", "#ee902f"];
export type Task = {
  s: number;
  title: string;
  min: number;
  guide: string;
  links: number[];
  extra?: boolean;
};
function task(
  s: number,
  title: string,
  min: number,
  guide: string,
  links: number[] = [],
  extra = false,
) {
  return { s, title, min, guide, links, extra };
}
export const plan: Task[] = [
  task(
    0,
    "Caracterização de solos",
    65,
    "Aula 43 • PDF completo\n15 min · pp. 21–27 — Origem, fases e frações dos solos.\n20 min · pp. 28–36 — Granulometria e curvas das pp. 33–34.\n15 min · pp. 37–40 — Índices físicos. Na p. 39, use 15.000 N. O resultado é 20%.\n15 min · pp. 41–44 — Atterberg e Proctor. Identifique o ponto ótimo na p. 43.",
    [0],
  ),
  task(
    0,
    "Questões e revisão de solos",
    85,
    "Aula 43 • 65 min para resolver e corrigir\nComece pelas questões 8–19 (pp. 77–81). Confira pp. 61–69 e gabarito p. 84. Se sobrar tempo, use as pp. 24, 26, 28, 31, 32, 35, 40 e 42. Até 20 itens distintos.\n20 min · Refaça erros e explique como escolher o material da jazida.",
    [0],
  ),
  task(
    1,
    "Princípios da Administração Pública",
    90,
    "Aula 00 • PDF simplificado\n40 min · Regimes (pp. 3–6) e princípios expressos (pp. 7–12).\n35 min · FGV, questões 1, 2, 3, 9, 10, 17, 20, 28, 32 e 34. Confira p. 123 e comentários a partir da p. 26. Alvo de 7/10.\n15 min · Explique LIMPE com exemplos sem consultar.",
    [1],
  ),
  task(
    2,
    "Grammar · Present simple e continuous",
    40,
    "Essential Grammar in Use • 107 unidades\n25 min · Revise as Units 3–7.\n15 min · Compare os tempos na Unit 8. Confira a partir da p. 224 e registre erros.",
  ),
  task(
    2,
    "Listening · British Council A1",
    60,
    "Duas sessões de 30 min: The first English class e Meeting other students. Por áudio: 5 min de preparação/vocabulário, 5 min de escuta sem texto, 10 min para Tasks 1 e 2 e correção, 10 min com transcrição, repetição de frases e nova escuta sem texto. Registre acertos antes da transcrição. Use pausas e trechos curtos. Mantenha A1 até obter cerca de 80% sem transcrição de forma consistente.",
    [5,6],
  ),
  task(
    2,
    "Speaking · Conversação guiada A1",
    60,
    "Quatro sessões de 15 min: apresentação pessoal; família e rotina; profissão e local de trabalho; descrição simples da obra. Comando de voz: Converse comigo em inglês A1, devagar, uma pergunta curta por vez. Espere minha resposta. Se eu não entender, repita ou reformule. Dê um modelo simples quando eu travar e corrija só os erros principais. Registre frases ditas sem ajuda e feedback.",
  ),
  task(
    2,
    "Reading & Writing · B1 (somente leitura)",
    20,
    "Leia a transcrição de Making a decision, sem obrigação de ouvir o áudio B1. Escreva 60–80 palavras sobre o problema e a decisão. Peça correção dos três erros prioritários; se o tempo acabar, finalize o parágrafo em andamento.",
    [2],
  ),
  task(
    3,
    "Engenheiro do Asfalto · Nivelamento",
    60,
    "Siga a ordem da Hotmart desde a primeira aula, pulando o que já domina. Observe camadas, misturas, emulsões e agregados. Pare em 60 min e registre a próxima aula.",
    [4],
  ),
  task(
    0,
    "Reforço de Engenharia",
    30,
    "Refaça os erros ou resolva mais 10 itens.",
    [0],
    true,
  ),
  task(1, "Prática adicional", 15, "Até cinco questões adicionais.", [1], true),
  task(
    2,
    "Conversação adicional A1",
    20,
    "Opcional: pratique perguntas curtas e frases simples no modo de voz. Registre o feedback da conversa.",
    [],
    true,
  ),
  task(3, "Avançar no curso", 30, "Registre o trecho antecipado.", [4], true),
];
