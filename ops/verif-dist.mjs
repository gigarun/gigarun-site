// Controle du site construit, lance par "npm run build" : un lien interne sans slash final (301), un lien ou une image
// internes introuvables font echouer le build, donc la publication (Coolify, webmaster Nestor, commit manuel).
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = 'dist', SITE = 'https://gigarun.re';
const pages = readdirSync(DIST, { recursive: true }).filter((f) => f.endsWith('.html'));
const existe = (p) => { const f = join(DIST, decodeURIComponent(p)); return existsSync(f) && (statSync(f).isFile() || existsSync(join(f, 'index.html'))); };
const erreurs = [];
for (const page of pages) {
  const brut = readFileSync(join(DIST, page), 'utf8');
  if (/http-equiv="refresh"/i.test(brut)) continue; // pages de redirection héritées (301 servi par Traefik)
  const html = brut.replace(/<script\b[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '');
  const base = new URL(relative('.', page).replace(/\\/g, '/').replace(/index\.html$/, ''), SITE + '/');
  for (const [, balise, valeur] of html.matchAll(/<(a|img)\b[^>]*?\s(?:href|src)="([^"]*)"/g)) {
    if (!valeur || /^(#|mailto:|tel:|data:|javascript:)/.test(valeur)) continue;
    const u = new URL(valeur.replace(/&amp;/g, '&'), base);
    if (u.host !== 'gigarun.re' || /^\/(api|cdn-cgi)\//.test(u.pathname)) continue;
    const fichier = /\.[a-z0-9]+$/i.test(u.pathname);
    if (balise === 'a' && !fichier && !u.pathname.endsWith('/')) erreurs.push(`${page} : lien sans slash final ${valeur}`);
    else if (!existe(u.pathname)) erreurs.push(`${page} : ${balise === 'img' ? 'image' : 'lien'} introuvable ${valeur}`);
  }
}
if (erreurs.length) { console.error(`verif-dist : ${erreurs.length} defaut(s)\n` + erreurs.join('\n')); process.exit(1); }
console.log(`verif-dist : ${pages.length} pages, aucun defaut`);
