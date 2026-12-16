import { build } from "esbuild";
import fs from "node:fs";
const local = process.argv[2] === "local",
  dir = local ? "preview" : "docs";
fs.mkdirSync(dir, { recursive: true });
const js = (
  await build({
    entryPoints: ["src/main.tsx"],
    write: false,
    bundle: true,
    minify: true,
    define: {
      LOCAL: String(local),
      "process.env.NODE_ENV": '"production"',
      CONFIG: JSON.stringify(
        local
          ? {}
          : JSON.parse(fs.readFileSync("src/public-config.json", "utf8")),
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
  `<!doctype html><html lang="pt-BR"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Prumo • Estudos</title>${local ? "" : '<link rel="manifest" href="./manifest.webmanifest">'}<style>@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font})}${fs.readFileSync("src/style.css")}${fs.readFileSync("src/rewards.css")}</style><body><div id="root"></div><script>${js.replace(/<\/script/gi, "<\\/script")}</script></body></html>`,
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
    `const key='prumo-'+self.registration.scope+'-${Date.now()}';self.skipWaiting();self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon.svg'])));self.onactivate=e=>e.waitUntil(self.clients.claim().then(()=>caches.keys()).then(keys=>Promise.all(keys.filter(k=>k.startsWith('prumo-'+self.registration.scope+'-')&&k!==key).map(k=>caches.delete(k)))));self.onfetch=e=>{
 const req=e.request;
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(key).then(async cache=>{
 if(req.mode!=='navigate')return await cache.match(req)||fetch(req);
 try{
 const response=await fetch(req,{cache:'no-store'});
 if(response.ok&&response.headers.get('content-type')?.includes('text/html')){
 await cache.put('./',response.clone()).catch(()=>{});
 return response;
 }
 return await cache.match('./')||response;
 }catch{return await cache.match('./')||Response.error()}
 }))
}`,
  );
}
