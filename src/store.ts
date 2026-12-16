import { initial, first, valid } from "./model";
import { parsePlan, Draft } from "./strategy";
import Dexie from "dexie";
import { createClient } from "@supabase/supabase-js";
declare const LOCAL: boolean, CONFIG: { url?: string; key?: string };
export type Entry = {
  corrected?: number;
  run?: number;
  day?: string;
  id: string;
  i: number;
  when: string;
  sec: number;
  q: number;
  h: number;
  ex: number;
  note: string;
  done: boolean;
};
export type Review = {
  finished?: string;
  id: string;
  i: number;
  date: string;
  text: string;
  ok: boolean;
};
export type State = {
  rest?: string[];
  draft?: Draft;
  seen?: string[];
  tasks?: import("./model").Activity[];
  dates?: string[];
  levels?: string[];
  light?: boolean;
  goal?: string;
  sessions: Entry[];
  reviews: Review[];
  timer?: { i: number; start: number; elapsed: number };
};
export const empty: State = { sessions: [], reviews: [] };
const db = new Dexie(LOCAL ? "prumo-v2-preview" : "prumo-v2");
db.version(1).stores({ state: "", queue: "", meta: "" });
export const read = async (): Promise<State> =>
  (await db.table("state").get("portfolio")) || empty;
export const save = (v: State) =>
  db.transaction("rw", db.tables, async () => {
    await db.table("state").put(v, "portfolio");
    await db.table("queue").put(crypto.randomUUID(), "portfolio");
  });
export const cloud =
  CONFIG.url && CONFIG.key
    ? createClient(CONFIG.url, CONFIG.key, {
        auth: { storageKey: "prumo-v3-session", detectSessionInUrl: false },
      })
    : null;
export async function sync(expected: string) {
  if (!cloud) throw Error();
  const {
    data: { user },
  } = await cloud.auth.getUser();
  if (!user || user.id !== expected) throw Error("Entre na conta primeiro.");
  const meta = db.table("meta"),
    queue = db.table("queue");
  const owner = await meta.get("owner");
  if (owner && owner !== user.id)
    throw Error("Este navegador pertence a outra conta.");
  const token = await queue.get("portfolio"),
    rev = (await meta.get("rev")) || 0;
  const { data, error } = await cloud
    .from("study_portfolio")
    .select()
    .eq("owner", user.id)
    .maybeSingle();
  if (error) throw error;
  if (data && (!valid({ ...data.payload, version: 2 }) || data.payload.timer))
    throw Error("Dados remotos inválidos.");
  if (data?.payload?.draft) parsePlan(data.payload.draft, data.payload);
  if (token && (data?.rev || 0) !== rev)
    throw Error(
      "Conflito entre dispositivos. Exporte o registro local antes de reconciliar.",
    );
  const local = await read();
  if (local.timer) throw Error("Salve a sessão antes de sincronizar.");
  if (token || !data) {
    const row = {
      owner: user.id,
      rev: rev + 1,
      payload: {
        ...local,
        tasks: local.tasks || initial,
        dates: local.dates || [first],
      },
    };
    const result = await (
      data
        ? cloud
            .from("study_portfolio")
            .update(row)
            .eq("owner", user.id)
            .eq("rev", rev)
        : cloud.from("study_portfolio").insert(row)
    )
      .select()
      .single();
    if (result.error) throw result.error;
  }
  await db.transaction("rw", db.tables, async () => {
    if (!token && data && (await queue.get("portfolio")) !== token)
      throw Error("Conflito local");
    await meta.put(user.id, "owner");
    await meta.put(token || !data ? rev + 1 : data?.rev || 0, "rev");
    if ((await queue.get("portfolio")) !== token) return;
    if (!token && data) await db.table("state").put(data.payload, "portfolio");
    await queue.delete("portfolio");
  });
  return read();
}
