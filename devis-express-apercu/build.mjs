import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const esbuild = require("/home/user/ArzaUI/phare-tempete/node_modules/esbuild");
const REPO = "/home/user/devis-artisans", ICI = new URL(".", import.meta.url).pathname;
const r = await esbuild.build({
  entryPoints: [ICI + "main.tsx"], bundle: true, write: false, format: "iife", minify: true, platform: "browser", target: "es2020",
  jsx: "automatic", nodePaths: [REPO + "/node_modules"], logLevel: "error", legalComments: "none",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.url": "document.baseURI", "process.env.NEXT_PUBLIC_SUPABASE_URL": '""', "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": '""' },
  banner: { js: "var process=globalThis.process||{env:{}};" },
  plugins: [{ name: "next-link", setup(b) { b.onResolve({ filter: /^next\/link$/ }, () => ({ path: ICI + "lien.tsx" })); } }],
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script").replaceAll("/accueil/", "accueil/"); // images servies à côté de la page
const dir = REPO + "/.next/static/chunks/";
const css = fs.readFileSync(dir + fs.readdirSync(dir).find((f) => f.endsWith(".css")), "utf8").replace(/@font-face\{[^}]*\}/g, "");
const html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Aperçu Aplomb</title>
<meta name="claude:search" content="Aperçu cliquable d'Aplomb, logiciel de devis pour artisans et indépendants. On y parcourt la page d'accueil, on crée un devis par métier, on fait signer le client au doigt et on suit les relances. Ressemble à une application mobile de devis et facturation, avec des données d'exemple d'une carrosserie.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400..900&display=swap">
<style>:root{--font-schibsted:"Schibsted Grotesk"}${css}
body{margin:0;min-height:100vh;background:#fff;color:#12211c;font-family:var(--font-sans);font-size:16px;line-height:1.5;-webkit-font-smoothing:antialiased}
.apercu{background:#ffc53d;color:#12211c;font:600 12px/1.4 var(--font-sans);padding:7px 16px;text-align:center}
.toast{position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:60;width:max-content;max-width:min(92vw,420px);background:#12211c;color:#fff;padding:10px 14px;border-radius:12px;font:600 14px/1.4 var(--font-sans);box-shadow:0 6px 24px rgba(0,0,0,.25)}</style>
</head><body><div class="apercu">Aperçu d'Aplomb : chiffrage de démonstration. IA, paiement, micro et téléchargement marchent dans la vraie app.</div>
<div id="root"></div>
<script>${js}</script>
</body></html>
`;
fs.writeFileSync(ICI + "devis-express-apercu.html", html);
console.log((html.length / 1e6).toFixed(2), "Mo");
