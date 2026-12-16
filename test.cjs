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
    res.end(require("fs").readFileSync("dist/" + f));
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
    await click("Ver demonstração");
    await p.waitForTimeout(400);
    await shot("Desempenho");
    await p.click(".notice button");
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
    await p.goto("http://127.0.0.1:8291/dist/");
    await p.waitForSelector(".row");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForSelector(".row");
    console.log("PASS");
  } finally {
    server.close();
    await b.close();
  }
})();
