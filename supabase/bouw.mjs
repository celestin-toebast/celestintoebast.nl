// node supabase/bouw.mjs: zet de agenda-code uit stip/ics.js in de serverfunctie (die is één bestand, want hij gaat via het codevenster van Supabase).
import { readFileSync, writeFileSync } from 'node:fs';
const op = (p) => new URL(p, import.meta.url), VAK = /\/\/ <ics>\n[\s\S]*?\/\/ <\/ics>/;
const doel = op('functions/mijn/index.ts'), bron = VAK.exec(readFileSync(op('../stip/ics.js'), 'utf8'))[0];
writeFileSync(doel, readFileSync(doel, 'utf8').replace(VAK, () => bron));
console.log('functie bijgewerkt: ' + bron.length + ' tekens agenda-code');
