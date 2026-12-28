// Maakt licht.js: de lichte tv-versie in één bestand dat ook oude tv-browsers snappen (gebouwd voor Chromium 56 en nieuwer, getest vanaf 63).
// Nodig na een wijziging in stip/: tv-licht.js, tv-licht.css, tv.css, tv-lijn.js, samen.js, qr.js, tv-quiz.js, tv-trivia.js, tv-show.js, tv-teken.js, plein-vragen.js of plein-woorden.js.
// Eenmalig ergens buiten deze map: npm i esbuild. Dan hier: NODE_PATH=<die map>/node_modules node tv/licht/bouw.mjs
import { createRequire } from 'module'; import { readFileSync } from 'fs'; import { fileURLToPath } from 'url'; import path from 'path';
const { build, transform } = createRequire(import.meta.url)('esbuild'), hier = path.dirname(fileURLToPath(import.meta.url)), stip = path.join(hier, '../../stip'), DOEL = ['chrome56'];
// de spellen laden elkaar met 'await import(...)'. Dat snapt een oude tv niet, dus hier worden het gewone imports
const gewoon = (code, naam) => {
  const kop = []; code = code.replace(/(const |, )(\{[^{}]*\}) = await import\(new URL\('(\.\/[\w-]+\.js)' \+ (?:V|new URL\(import\.meta\.url\)\.search), import\.meta\.url\)\)/g, (_, voor, namen, f) => { kop.push(`import ${namen} from '${f === './tv.js' ? './tv-licht.js' : f}';`); return voor === ', ' ? '' : 'const _los' + kop.length + ' = 0'; }).replace(/new URL\(import\.meta\.url\)\.search/g, "''");
  if (/await import|import\.meta/.test(code)) throw new Error(naam + ': een import die ik niet kan omzetten'); return kop.join('\n') + '\n' + code;
};
await build({ stdin: { contents: "import { start } from './tv-licht.js'; window.tvLicht = start;", resolveDir: stip }, bundle: true, minify: true, charset: 'utf8', format: 'iife', target: DOEL, outfile: path.join(hier, 'licht.js'), legalComments: 'none', banner: { js: '/* Gemaakt met tv/licht/bouw.mjs, niet met de hand aanpassen */' },
  plugins: [{ name: 'stip', setup(b) {
    b.onLoad({ filter: /\.js$/ }, (a) => ({ contents: gewoon(readFileSync(a.path, 'utf8'), a.path), loader: 'js' }));
    b.onLoad({ filter: /\.css$/ }, async (a) => { let c = readFileSync(a.path, 'utf8'); if (a.path.endsWith('tv.css')) c = c.split('\n').filter((r) => !/^\.(mee|s-|fl|st-)|^@media \(m/.test(r)).join('\n'); return { contents: (await transform(c, { loader: 'css', minify: true, target: DOEL })).code, loader: 'text' }; });
  } }] });
console.log('klaar', Math.round(readFileSync(path.join(hier, 'licht.js')).length / 1024) + ' kB');
