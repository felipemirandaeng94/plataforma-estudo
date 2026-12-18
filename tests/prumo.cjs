const { chromium } = require("playwright"),
  assert = require("node:assert");
const server = require("node:http")
  .createServer((req, res) => {
    const f = req.url.split("/").pop() || "index.html";
    if (
      !["index.html", "manifest.webmanifest", "icon.svg", "sw.js"].includes(f)
    ) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader(
      "Content-Type",
      f === "sw.js"
        ? "application/javascript"
        : f === "index.html"
          ? "text/html"
          : "application/octet-stream",
    );
    res.end(require("fs").readFileSync("docs/" + f));
  })
  .listen(8291, "127.0.0.1");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ["--no-sandbox"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 990 } });
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => console.error(e.stack));
    await p.goto("file://" + process.cwd() + "/preview/index.html");
    const click = (text) => p.getByText(text, { exact: true }).first().click();
    await p.waitForSelector(".row");
    await p.evaluate(() => document.fonts.ready);
    const shot = async (n) =>
      p.screenshot({ path: "/tmp/" + n + ".png", fullPage: true });
    assert.equal(await p.locator("button.row").count(), 11);
    await shot("Painel");
    await p.setViewportSize({ width: 390, height: 844 });
    await shot("Celular");
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= 390));
    await p.setViewportSize({ width: 1440, height: 990 });
    assert.equal(await p.locator("aside .bottom").count(), 0);
    await p.locator("button.row").first().click();
    await shot("Atividade");
    await click("Iniciar cronômetro");
    await p.waitForTimeout(1300);
    await p.reload();
    await click("Retomar sessão");
    await click("Pausar");
    assert.notEqual(await p.innerText(".counter"), "00:00:00");
    for (const [k, n] of Object.entries({ min: 65, q: 10, h: 11, ex: 20 }))
      await p.fill("[name=" + k + "]", String(n));
    await click("Concluir atividade");
    await click("Salvar sessão");
    await p.waitForSelector(".toast");
    await p.click(".toast");
    await p.fill("[name=h]", "7");
    await click("Salvar sessão");
    await p.waitForTimeout(300);
    await p.reload();
    await p.waitForSelector(".ring");
    assert.equal(await p.innerText(".ring"), "14%");
    assert((await p.innerText(".hero")).includes("70%"));
    await p.locator("button.row").first().click();
    await p.waitForSelector("text=Atividade concluída");
    assert.equal(await p.locator(".counter").count(), 0);
    assert.equal(await p.locator('[name="done"]').count(), 0);
    assert((await p.innerText(".completionMetrics")).includes("01:05:00"));
    assert((await p.innerText(".completionMetrics")).includes("7/10"));
    await shot("AtividadeConcluida");
    await p.setViewportSize({ width: 390, height: 844 });
    await shot("AtividadeConcluidaCelular");
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= 390));
    await p.setViewportSize({ width: 1440, height: 990 });
    await click("Registrar estudo complementar");
    assert.equal(await p.locator(".counter").count(), 1);
    await click("Cancelar");
    assert.equal(await p.locator(".counter").count(), 0);
    await click("Registrar estudo complementar");
    await p.fill("[name=min]", "5");
    assert.equal(await p.locator('[name="done"]').count(), 0);
    await click("Salvar estudo complementar");
    assert.equal(await p.innerText(".ring"), "14%");
    await p.locator("button.row").first().click();
    assert((await p.innerText(".completionMetrics")).includes("01:10:00"));
    assert.equal(await p.locator(".counter").count(), 0);
    await click("Voltar à Meta 01");
    await p.locator(".tabs button").nth(1).click();
    await p.locator("button.row").first().click();
    await p.fill("[name=min]", "30");
    await click("Concluir atividade");
    await click("Salvar sessão");
    assert.equal(await p.innerText(".ring"), "14%");
    await click("Configurações");
    const down = p.waitForEvent("download");
    await click("Exportar backup");
    const backup = await (await down).path();
    await click("Todas as metas");
    await click("Nova meta");
    await p.check("[name=copy]");
    await click("Salvar");
    assert.equal(await p.innerText("h1"), "Meta 02");
    assert.equal(await p.innerText(".ring"), "0%");
    await click("Adicionar");
    await p.fill("[name=title]", "Teste");
    await p.fill("[name=min]", "10");
    await p.fill("textarea", "Teste");
    await click("Salvar");
    assert.equal(await p.locator("button.row").count(), 12);
    await click("Configurações");
    p.once("dialog", (d) => d.accept());
    await p.setInputFiles("[type=file]", backup);
    await p.waitForSelector(".ring");
    assert.equal(await p.innerText(".ring"), "14%");
    await click("Revisões e erros");
    await p.fill("textarea", "Teste");
    await click("Agendar revisão");
    await click("Marcar como revisada");
    await p.click('[aria-label="Alternar tema"]');
    await p.waitForSelector(".light");
    await click("Orientador");
    await click("Gerar proposta local");
    await p.waitForSelector("text=Aguardando aprovação");
    await click("Aprovar e liberar");
    assert.equal(await p.innerText("h1"), "Meta 02");
    assert.equal(await p.locator("button.row").count(), 11);
    await click("Orientador");
    await p.fill(
      '[aria-label="Proposta JSON"]',
      JSON.stringify({
        start: "2026-12-21",
        minutes: 45,
        activities: [
          {
            subject: "Inglês",
            type: "Prática",
            title: "Duplicada",
            guide: "Teste",
            minutes: 45,
          },
        ],
      }),
    );
    await click("Validar e revisar");
    await p.waitForSelector("text=semana já cadastrada");
    await p.fill(
      '[aria-label="Proposta JSON"]',
      JSON.stringify({
        start: "2026-12-28",
        minutes: 45,
        activities: [
          {
            subject: "Inglês",
            type: "Prática",
            title: "Speaking",
            guide: "Teste",
            minutes: 45,
          },
        ],
      }),
    );
    await click("Validar e revisar");
    await click("Aprovar e liberar");
    assert.equal(await p.innerText("h1"), "Meta 03");
    await p.goto("http://127.0.0.1:8291/docs/");
    const activation =
      "https://felipemirandaeng94.github.io/plataforma-estudo/#" +
      "a".repeat(43) +
      "~" +
      btoa("test@example.invalid");
    await p.fill("[name=activation]", "https://example.com/");
    await click("Continuar");
    await p.waitForSelector("text=Copie o endereço completo");
    await p.fill("[name=activation]", activation);
    await click("Continuar");
    assert.equal(await p.inputValue("[name=pin]"), "");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    const user = {
      id: "11111111-1111-1111-1111-111111111111",
      aud: "authenticated",
      email: "test@example.invalid",
    };
    let remote = null;
    await p.route("https://*.supabase.co/**", async (route) => {
      const req = route.request(),
        url = req.url();
      let json = null;
      if (url.includes("/token"))
        json = {
          access_token: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0ZXN0In0.test",
          refresh_token: "mock",
          expires_in: 3600,
          user,
          token_type: "bearer",
        };
      if (url.includes("/user")) json = user;
      if (url.includes("prumo_materials"))
        json = {
          body: {
            links: ["https://example.org/43"],
            catalog: Array.from({ length: 101 }, (_, i) => [
              "Aula " + i,
              "https://example.org/" + i,
            ]),
            pdf: Buffer.from("%PDF-1.4\n%%EOF").toString("base64"),
          },
        };
      if (url.includes("study_portfolio")) {
        if (req.method() === "GET") json = remote ? [remote] : [];
        else {
          remote = req.postDataJSON();
          json = remote;
        }
      }
      if (url.includes("plan_inbox"))
        json = [
          {
            id: "draft1",
            plan: {
              start: "2026-12-21",
              minutes: 45,
              activities: [
                {
                  subject: "Inglês",
                  type: "Prática",
                  title: "Speaking",
                  guide: "Teste",
                  minutes: 45,
                },
              ],
            },
          },
        ];
      await route.fulfill({
        json: json || {},
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    });
    await p.fill("[name=pin]", "1234");
    await click("Entrar");
    await p.waitForSelector("text=Sincronizado");
    assert.equal(remote.payload.tasks.length, 15);
    await p.locator("button.row").first().click();
    assert.equal(
      await p.locator(".materialLink[href]").first().getAttribute("href"),
      "https://example.org/43",
    );
    await click("Conteúdo");
    assert.equal(await p.locator(".catalogLink").count(), 101);
    await click("Todas as metas");
    const pdfDownload = p.waitForEvent("download");
    await click("Baixar PDF da Meta 01");
    const file = await pdfDownload;
    assert.equal(file.suggestedFilename(), "Meta_01.pdf");
    assert.equal(
      require("fs").readFileSync(await file.path(), "utf8"),
      "%PDF-1.4\n%%EOF",
    );
    await p.reload();
    await p.waitForSelector("text=Sincronizado");
    assert(await p.evaluate(() => !!localStorage.getItem("prumo-device-v4")));
    await p.locator("aside button").filter({ hasText: "Orientador" }).click();
    await click("Abrir para aprovação");
    await click("Aprovar e liberar");
    assert.equal(await p.innerText("h1"), "Meta 02");
    await p.waitForTimeout(2200);
    assert.equal(remote.payload.dates.length, 2);
    await click("Todas as metas");
    const generated = p.waitForEvent("download");
    await click("Baixar PDF da Meta 02");
    const result = await generated;
    assert.equal(result.suggestedFilename(), "Meta_02.pdf");
    assert.equal(
      require("fs")
        .readFileSync(await result.path())
        .subarray(0, 5)
        .toString(),
      "%PDF-",
    );
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForSelector(".row");
    console.log("PASS");
  } finally {
    server.close();
    await b.close();
  }
})();
