// 28/11/2026 (Fable): ogni lettura del database fatta fuori dall'ascolto protetto (.once, richiesta diretta) deve passare da
// _rtNeutroVal, oppure essere in elenco qui con il motivo. Uso: node tools/test_letture.js [prova/app.js]
'use strict';
const fs = require('fs'), path = require('path');
const righe = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'prova', 'app.js'), 'utf8').split('\n');
// letture che non portano testo sullo schermo: [pezzo della riga, motivo]
const ESENTI = [["r.once('value',cb)", 'dentro l\'ascolto protetto'], [".info/connected", 'vero o falso'], ['?shallow=true', 'solo i nomi dei nodi, per la diagnosi'], ["RT_DB_URL+'/races_index.json'", 'diagnosi: conta le gare'],
  ["/entryList').once('value')", 'conta i piloti dopo il caricamento'], ['serverStatus/pc.json', 'numeri e vero/falso'], ['appAssets/mapBg/img', 'immagine controllata da spBgSafe'], ["base.child('d').orderByKey().startAfter(pad(mySeq)).once('value')", "novita' arretrate del live dal nostro server (29/11): le legge apexParse, come liveRelay che e' gia' fra i percorsi esenti"]];
let ko = 0, viste = 0;
righe.forEach((r, i) => { if (!/\.once\(|fetch\(RT_DB_URL/.test(r)) return; viste++;
  if (ESENTI.some(([p]) => r.indexOf(p) >= 0)) return;
  const blocco = righe.slice(i, i + 3).join('\n');                       // la lettura del valore sta sulla riga o subito sotto
  if (!/_rtNeutroVal/.test(blocco)) { ko++; console.log('FALLITO riga ' + (i + 1) + ': lettura senza protezione — ' + r.trim().slice(0, 110)); } });
console.log(ko ? ko + ' fallite su ' + viste + ' letture' : 'OK ' + viste + ' letture, tutte protette o esenti con motivo'); process.exit(ko ? 1 : 0);
