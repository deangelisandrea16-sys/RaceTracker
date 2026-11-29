// 28/11/2026 (Fable): la versione deve essere la stessa in tutti i punti, altrimenti la pagina ricarica a vuoto o il
// service worker non salva i file. Uso: node tools/test_build.js [pagina] [cartella]   (predefinito: kart_staging.html prova)
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const pagina = process.argv[2] || 'kart_staging.html', dir = process.argv[3] || 'prova';
const html = fs.readFileSync(path.join(root, pagina), 'utf8'), js = fs.readFileSync(path.join(root, dir, 'app.js'), 'utf8'), css = fs.readFileSync(path.join(root, dir, 'app.css'), 'utf8');
const uno = (t, re) => { const m = t.match(re); return m ? m[1] : null; };
const punti = {
  'pagina APP_BUILD': uno(html, /const APP_BUILD='([^']+)'/),
  'script RT_JS_BUILD': uno(js, /var RT_JS_BUILD='([^']+)'/),
};
const vjs = uno(html, new RegExp('<script src="' + dir + '/app\\.js\\?v=([^"]+)"')), vcss = uno(html, new RegExp('<link rel="stylesheet" href="' + dir + '/app\\.css\\?v=([^"]+)"'));
if (vjs !== null || vcss !== null) { punti['pagina indirizzo dello script'] = vjs; punti['pagina indirizzo dello stile'] = vcss; punti['stile rt-build'] = uno(css, /rt-build:([\w.\-]+)/); }   // pagina con la versione negli indirizzi
const valori = [...new Set(Object.values(punti))];
for (const [k, v] of Object.entries(punti)) console.log((v ? '   ' : 'MANCA ') + k + ': ' + v);
const ok = valori.length === 1 && valori[0] && /^[\w.\-]+$/.test(valori[0]);
console.log(ok ? 'OK versione unica ' + valori[0] : 'FALLITO versioni diverse o mancanti'); process.exit(ok ? 0 : 1);
