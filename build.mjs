import { build } from "esbuild";
import fs from "node:fs";
const local = process.argv[2] === "local",
  dir = local ? "preview" : "dist";
fs.mkdirSync(dir, { recursive: true });
const js = (
  await build({
    entryPoints: ["main.tsx"],
    write: false,
    bundle: true,
    minify: true,
    define: {
      LOCAL: String(local),
      "process.env.NODE_ENV": '"production"',
      CONFIG: JSON.stringify(
        local
          ? {}
          : {
              url: process.env.SUPABASE_URL,
              key: process.env.SUPABASE_PUBLISHABLE_KEY,
            },
      ),
      RESOURCES:
        local && fs.existsSync("private.json")
          ? fs.readFileSync("private.json", "utf8")
          : '{"links":[],"catalog":[]}',
    },
  })
).outputFiles[0].text;
const write = (f, s) => fs.writeFileSync(dir + "/" + f, s);
const font = fs.readFileSync(
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  "base64",
);
write(
  "index.html",
  `<!doctype html><html lang="pt-BR"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Prumo • Estudos</title>${local ? "" : '<link rel="manifest" href="./manifest.webmanifest">'}<style>@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font})}${fs.readFileSync("style.css")}</style><body><div id="root"></div><script>${js.replace(/<\/script/gi, "<\\/script")}</script></body></html>`,
);
if (!local) {
  write(
    "icon.svg",
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="20" fill="#112338"/><path fill="orange" d="M15 75L45 20H61L31 75ZM40 75L62 35H78L56 75Z"/></svg>',
  );
  write(
    "manifest.webmanifest",
    JSON.stringify({
      name: "Prumo Estudos",
      short_name: "Prumo",
      start_url: "./",
      display: "standalone",
      icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml" }],
    }),
  );
  write(
    "sw.js",
    `const key='prumo-'+self.registration.scope+'-${Date.now()}';self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon.svg'])));self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('prumo-'+self.registration.scope+'-')&&k!==key).map(k=>caches.delete(k)))));self.onfetch=e=>{if(e.request.url.startsWith(self.registration.scope)&&e.request.method==='GET')e.respondWith(caches.open(key).then(async c=>await c.match(e.request)||fetch(e.request)))}`,
  );
}
