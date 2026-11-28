// 28/11/2026 (Fable): ordine delle categorie nei filtri = numero di gara piu' basso, senza elenchi fissi. Uso: node tools/test_ordine.js [prova/app.js]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'prova', 'app.js'), 'utf8');
let ko = 0; const check = (nome, ok, det) => { if (!ok) ko++; console.log((ok ? 'OK   ' : 'FALLITO ') + nome + (det ? ' — ' + det : '')); };
const i = src.indexOf('function catOrdine(){');
if (i < 0) { check('ordine dai numeri di gara', false, 'c\'e\' ancora un elenco fisso di categorie'); process.exit(1); }
const j = src.indexOf('\n}\n', i) + 3, ctx = { currentEntryList: {}, pilots: [], canonCat: c => String(c || '').toUpperCase().trim() }; vm.createContext(ctx); vm.runInContext(src.slice(i, j) + '\nthis.catOrdine = catOrdine;', ctx);
const ordina = (el, piloti) => { ctx.currentEntryList = el; ctx.pilots = piloti || []; const cats = [...new Set(Object.values(el).map(e => ctx.canonCat(e.cat)).concat((piloti || []).map(p => ctx.canonCat(p.cat))))]; return cats.sort(ctx.catOrdine()).join(' > '); };
let r = ordina({ 801: { cat: 'OKN' }, 5: { cat: 'KZ2' }, 301: { cat: 'OKJ' }, 201: { cat: 'OK' }, 702: { cat: 'OK-NJ' }, 503: { cat: 'MINI U10' }, 504: { cat: 'MINI GR3' }, 1: { cat: 'KZ2' } });
check('gara WSK: ordine dei numeri', r === 'KZ2 > OK > OKJ > MINI U10 > MINI GR3 > OK-NJ > OKN', r);
r = ordina({ 12: { cat: 'Senior Rok' }, 110: { cat: 'Mini Rok' }, 430: { cat: 'Shifter' }, 301: { cat: 'Junior Rok' } });
check('gara di un altro organizzatore: stesso criterio, nessun nome da conoscere', r === 'SENIOR ROK > MINI ROK > JUNIOR ROK > SHIFTER', r);
r = ordina({ 20: { cat: 'B' }, 10: { cat: 'A' } }, [{ cat: 'Z senza numero', num: '' }]);
check('categoria senza numeri: in fondo', r === 'A > B > Z SENZA NUMERO', r);
console.log(ko ? ko + ' fallite' : '3 riuscite, 0 fallite'); process.exit(ko ? 1 : 0);
