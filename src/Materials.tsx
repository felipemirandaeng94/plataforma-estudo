import { useEffect, useState } from "react";
import { PDFDocument, StandardFonts, rgb, PDFName, PDFString } from "pdf-lib";
import { Download, ArrowUpRight } from "lucide-react";
import { cloud } from "./store";
import { Activity, pad, range } from "./model";
import { subjects } from "./plan";
type Materials = { links: string[]; catalog: string[][]; pdf?: string };
declare const RESOURCES: Materials;
export function useMaterials(user: string) {
  const [data, set] = useState<Materials>(RESOURCES);
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!user || !cloud) return;
    let alive = true;
    const client = cloud;
    async function load() {
      try {
        const r = await client
          .from("prumo_materials")
          .select("body")
          .eq("owner", user)
          .eq("resource", "core")
          .single();
        if (r.error || !r.data?.body?.catalog) throw Error();
        if (alive) {
          set(r.data.body);
          fail(false);
        }
      } catch {
        if (alive) fail(true);
      }
    }
    void load();
    window.addEventListener("online", load);
    return () => {
      alive = false;
      window.removeEventListener("online", load);
    };
  }, [user, attempt]);
  return { data, error, retry: () => retry((x) => x + 1) };
}
const names = [
  "Aula 43 · PDF completo no Estratégia",
  "Aula 00 · PDF simplificado no Estratégia",
  "Making a decision",
  "Arriving late to class",
  "Engenheiro do Asfalto · Hotmart",
  "The first English class · A1",
  "Meeting other students · A1",
];
export function lessonLinks(p: Activity, data: Materials) {
  const urls = new Map<string, string>();
  const add = (url: string, label: string) => {
    if (url?.startsWith("https://") && !urls.has(url)) urls.set(url, label);
  };
  for (const l of p.links) add(data.links[l], names[l]);
  if (p.s < 2) {
    const text = p.title + " " + p.guide;
    for (const group of text.matchAll(
      /\baulas?\s+(\d{1,2}(?:(?:\s*(?:[-–—,]|e|a)\s*)\d{1,2})*)/gi,
    )) {
      for (const match of group[1].matchAll(/(\d+)(?:\s*[-–—a]\s*(\d+))?/g)) {
        for (
          let n = +match[1];
          n <= +(match[2] || match[1]) && n < (p.s ? 18 : 83);
          n++
        ) {
          const item = data.catalog[n + (p.s ? 83 : 0)];
          if (item) add(item[1], item[0]);
        }
      }
    }
  }
  if (p.s === 2 && /present simple/i.test(p.title)) {
    for (const tense of ["present-simple", "present-continuous"])
      add(
        "https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/" +
          tense,
        "Apoio · British Council · " + tense.replace("-", " "),
      );
  }
  if (p.s === 3) add(data.links[4], names[4]);
  if (p.s === 2 && /conversa|speaking/i.test(p.title))
    add("https://chatgpt.com/", "Praticar conversação no ChatGPT");
  return [...urls];
}
export function Sources({
  task,
  data,
}: {
  task: Activity | Activity[];
  data: Materials;
}) {
  const list = Array.isArray(task) ? task : [task];
  return (
    <>
      {[...new Map(list.flatMap((t) => lessonLinks(t, data)))].map(
        ([url, name]) => (
          <a
            className="materialLink"
            key={url}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {name}
            <ArrowUpRight />
          </a>
        ),
      )}
    </>
  );
}
export async function generatePdf(
  tasks: Activity[],
  i: number,
  date: string,
  data: Materials,
) {
  const pdf = await PDFDocument.create(),
    font = await pdf.embedFont(StandardFonts.Helvetica),
    bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const title = "Prumo  /  Meta " + pad(i + 1);
  pdf.setTitle(title);
  let page = pdf.addPage([595, 842]),
    y = 0;
  function header() {
    y = 780;
    page.drawText(title, {
      x: 42,
      y,
      font: bold,
      size: 20,
      color: rgb(0.05, 0.3, 0.26),
    });
    y -= 24;
    page.drawText(range(date), { x: 42, y, size: 11, font });
    y -= 35;
  }
  header();
  function line(text: string, strong = false, url = "") {
    const f = strong ? bold : font,
      size = strong ? 13 : 10.5;
    const clean = Array.from(text)
      .map((c) => {
        try {
          f.encodeText(c);
          return c;
        } catch {
          return " ";
        }
      })
      .join("");
    let current = "";
    function flush() {
      if (y < 48) {
        page = pdf.addPage([595, 842]);
        header();
      }
      page.drawText(current, {
        x: 42,
        y,
        font: f,
        size,
        color: url ? rgb(0.02, 0.42, 0.35) : rgb(0.11, 0.15, 0.2),
      });
      if (url)
        page.node.addAnnot(
          pdf.context.register(
            pdf.context.obj({
              Type: "Annot",
              Subtype: "Link",
              Rect: [42, y - 3, 552, y + 13],
              Border: [0, 0, 0],
              A: { S: PDFName.of("URI"), URI: PDFString.of(url) },
            }),
          ),
        );
      y -= strong ? 21 : 16;
      current = "";
    }
    for (const word of clean.split(/\s+/)) {
      if (current && f.widthOfTextAtSize(current + " " + word, size) > 505)
        flush();
      if (current) current += " ";
      for (const c of word) {
        if (f.widthOfTextAtSize(current + c, size) > 505) flush();
        current += c;
      }
    }
    if (current) flush();
  }
  for (const t of tasks.filter((t) => t.week === i)) {
    line(subjects[t.s] + " / " + t.type + " / " + t.min + " min", true);
    line(t.title, true);
    for (const s of t.guide.split("\n")) line(s);
    for (const [url, name] of lessonLinks(t, data))
      line("Abrir: " + name, false, url);
    y -= 14;
  }
  return pdf.save();
}
export function GoalPDF({
  i,
  date,
  tasks,
  data,
  notify,
}: {
  i: number;
  date: string;
  tasks: Activity[];
  data: Materials;
  notify: (s: string) => void;
}) {
  const [busy, set] = useState(false);
  async function download() {
    set(true);
    try {
      const bytes =
        i === 0 && data.pdf
          ? Uint8Array.from(atob(data.pdf), (c) => c.charCodeAt(0))
          : await generatePdf(tasks, i, date, data);
      const url = URL.createObjectURL(
        new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "Meta_" + pad(i + 1) + ".pdf";
      a.target = "_blank";
      a.rel = "noopener";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 120000);
    } catch {
      notify("Não foi possível preparar o PDF. Tente novamente.");
    } finally {
      set(false);
    }
  }
  return (
    <button
      type="button"
      disabled={busy}
      className="materialLink"
      onClick={download}
    >
      <Download />
      {busy ? "Preparando PDF…" : "Baixar PDF da Meta " + pad(i + 1)}
    </button>
  );
}
