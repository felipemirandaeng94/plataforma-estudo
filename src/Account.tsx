import { useEffect, useState, useRef } from "react";
import { cloud, sync, State } from "./store";
import { parsePlan, Draft } from "./strategy";
import { Cloud } from "lucide-react";
export function useAccount(
  v: State,
  apply: (v: State) => void,
  ready: boolean,
) {
  const [user, U] = useState(""),
    [enabled, E] = useState(false),
    [status, S] = useState("Modo local"),
    [received, A] = useState<Draft[]>([]),
    busy = useRef(false),
    active = useRef(""),
    latest = useRef(v);
  latest.current = v;
  useEffect(() => {
    if (!cloud) return;
    const { data } = cloud.auth.onAuthStateChange((_, s) => {
      const id = s?.user.id || "";
      if (active.current === id) return;
      active.current = id;
      U(id);
      A([]);
      E(!!id);
      S(id ? "Conta conectada" : "Modo local");
    });
    return () => data.subscription.unsubscribe();
  }, []);
  async function update() {
    if (!cloud || !ready || !user || busy.current || active.current !== user)
      return;
    if (!navigator.onLine) {
      S("Offline");
      return;
    }
    if (v.timer) {
      S("Sessão local");
      return;
    }
    const captured = v;
    busy.current = true;
    S("Sincronizando");
    try {
      const x = await sync(user);
      if (active.current !== user) return;
      if (
        latest.current === captured &&
        JSON.stringify(captured) !== JSON.stringify(x)
      )
        apply(x);
      const r = await cloud
        .from("plan_inbox")
        .select("id,plan")
        .eq("owner", user)
        .order("created_at", { ascending: false })
        .limit(30);
      if (active.current !== user) return;
      if (r.error) throw Error("Falha ao consultar propostas.");
      const draftList: Draft[] = [];
      for (const row of r.data)
        try {
          if (!x.seen?.includes(row.id) && x.draft?.id !== row.id)
            draftList.push({
              ...parsePlan(row.plan, x),
              id: row.id,
              source: "ChatGPT",
            });
        } catch {}
      A(draftList);
      E(true);
      S("Sincronizado");
    } catch (e) {
      if (active.current !== user) return;
      const msg = e instanceof Error ? e.message : "";
      S(
        msg.startsWith("Conflito")
          ? "Conflito"
          : msg.includes("outra conta")
            ? "Outro perfil"
            : "Falha ao sincronizar",
      );
      if (msg.startsWith("Conflito") || msg.includes("outra conta")) E(false);
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    if (!user || !enabled || !ready) return;
    const go = () => {
      if (!document.hidden) void update();
    };
    const id = setTimeout(go, 450);
    const next = setInterval(go, 60000);
    window.addEventListener("online", go);
    window.addEventListener("focus", go);
    return () => {
      clearTimeout(id);
      clearInterval(next);
      window.removeEventListener("online", go);
      window.removeEventListener("focus", go);
    };
  }, [user, enabled, v, ready]);
  return { user, enabled, status, update, received };
}

const key = "prumo-device-v4";
function parseActivation(value: string) {
  const raw = value.trim();
  const token = raw.startsWith(
    "https://felipemirandaeng94.github.io/plataforma-estudo/",
  )
    ? raw.split("#")[1]
    : raw;
  if (!token || !/^[-_a-zA-Z0-9]{43}~[a-zA-Z0-9+/]+={0,2}$/.test(token))
    return null;
  const [secret, encoded] = token.split("~");
  try {
    const email = atob(encoded);
    return /^[^@\s]+@[^@\s]+$/.test(email) ? { secret, email, token } : null;
  } catch {
    return null;
  }
}
function device() {
  const incoming = parseActivation(location.hash.slice(1));
  if (incoming) history.replaceState(null, "", location.pathname);
  try {
    return incoming || parseActivation(localStorage.getItem(key) || "");
  } catch {
    return incoming;
  }
}
export function Login() {
  const [deviceInfo, setDevice] = useState(device);
  const [msg, B] = useState(""),
    [wait, W] = useState(false);
  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        background: "#0e2237",
        padding: 18,
        fontFamily: "Inter, sans-serif",
      }}
    >
      <form
        style={{
          width: "min(380px,100%)",
          padding: 32,
          background: "#fff",
          color: "#132c42",
          borderRadius: 20,
          display: "grid",
          gap: 18,
        }}
        onSubmit={async (e) => {
          e.preventDefault();
          const pin = String(new FormData(e.currentTarget).get("pin"));
          if (!deviceInfo) {
            const activation = parseActivation(
              String(new FormData(e.currentTarget).get("activation")),
            );
            if (!activation) {
              B(
                "Copie o endereço completo do arquivo Prumo-ativacao.txt, incluindo a parte depois de #.",
              );
              return;
            }
            setDevice(activation);
            B("");
            return;
          }
          W(true);
          try {
            const r = await cloud!.auth.signInWithPassword({
              email: deviceInfo.email,
              password: deviceInfo.secret + pin,
            });
            if (!r.error) {
              localStorage.setItem(key, deviceInfo.token);
              return;
            }
            if (r.error)
              B(
                r.error.status === 429
                  ? "Aguarde antes de tentar novamente."
                  : "Não foi possível entrar. Confira o PIN e a conexão.",
              );
          } catch {
            B("Confira sua conexão.");
          } finally {
            W(false);
          }
        }}
      >
        <strong style={{ fontSize: 30 }}>
          Prumo<span style={{ color: "#dc7925" }}>.</span>
        </strong>
        {deviceInfo ? (
          <>
            <span>{deviceInfo.email}</span>
            <label>
              PIN de acesso
              <input
                style={{
                  width: "100%",
                  marginTop: 10,
                  padding: 14,
                  background: "#f2f5fa",
                  color: "#142b41",
                  letterSpacing: 8,
                  fontSize: 20,
                }}
                name="pin"
                type="password"
                inputMode="numeric"
                pattern="[0-9]{4}"
                maxLength={4}
                autoComplete="current-password"
                required
              />
            </label>
            <button
              style={{
                padding: 14,
                background: "#145b55",
                color: "white",
                borderRadius: 10,
              }}
              disabled={wait}
            >
              {wait ? "Entrando…" : "Entrar"}
            </button>
            <button
              type="button"
              disabled={wait}
              style={{ color: "#145b55" }}
              onClick={() => {
                setDevice(null);
                B("");
              }}
            >
              Usar outro link de ativação
            </button>
          </>
        ) : (
          <>
            <h2>Ativar neste aparelho</h2>
            <p style={{ color: "#43546a", lineHeight: 1.5 }}>
              Copie o link completo de Prumo-ativacao.txt e cole abaixo. No
              iPhone, faça isso aqui no app aberto pela Tela de Início.
            </p>
            <label>
              Link de ativação
              <input
                style={{
                  width: "100%",
                  marginTop: 8,
                  padding: 14,
                  background: "#f2f5fa",
                  color: "#142b41",
                  fontSize: 16,
                }}
                placeholder="Cole o link privado"
                name="activation"
                type="password"
                autoComplete="off"
                autoCapitalize="none"
                required
              />
            </label>
            <button
              className="primary"
              style={{
                padding: 14,
                background: "#145b55",
                color: "white",
                borderRadius: 10,
              }}
            >
              Continuar
            </button>
          </>
        )}
        {msg && <p role="status">{msg}</p>}
      </form>
    </div>
  );
}
export function Account({
  account,
}: {
  account: ReturnType<typeof useAccount>;
}) {
  if (!cloud) return null;
  return (
    <>
      <h2>
        <Cloud /> Sincronização automática
      </h2>
      <p>{account.status}</p>
      <p>
        O Prumo salva as alterações após encerrar a sessão de estudo e verifica
        novas metas a cada minuto. Sair mantém os dados locais.
      </p>
      {account.status === "Conflito" && (
        <p>
          As duas cópias mudaram. Exporte um backup de cada dispositivo antes de
          reconciliar.
        </p>
      )}
      <div className="flex actions">
        <button className="primary" onClick={() => account.update()}>
          Sincronizar agora
        </button>
        <button onClick={() => cloud!.auth.signOut({ scope: "local" })}>
          Sair da conta
        </button>
      </div>
      <hr />
    </>
  );
}
