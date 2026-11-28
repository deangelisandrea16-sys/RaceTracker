// 28/11/2026 (Fable): colori delle categorie non note (gare non WSK): tutte diverse fino a 8. Uso: node tools/test_colori.js [prova/app.js]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'prova', 'app.js'), 'utf8');
const i = src.indexOf('function catClass(cat){'), j = src.indexOf('// Normalizza i nomi categoria', i);
const ctx = { window: {}, currentEntryList: {} }; vm.createContext(ctx); vm.runInContext(src.slice(i, j) + '\nthis.catClass = catClass;', ctx);
let ko = 0; const check = (nome, ok, det) => { if (!ok) ko++; console.log((ok ? 'OK   ' : 'FALLITO ') + nome + (det ? ' — ' + det : '')); };
const gara = cats => { const el = {}; cats.forEach((c, n) => { el[100 + n] = { cat: c }; el[200 + n] = { cat: c }; }); ctx.currentEntryList = el; ctx.window._rtElSig = cats.join('|'); return cats.map(c => ctx.catClass(c)); };
const rok = ['MINI ROK', 'MINI ROK U10', 'JUNIOR ROK', 'SENIOR ROK', 'SUPER ROK', 'SHIFTER ROK', 'ROK VLR', 'ROK VLR JUNIOR'];
let c = gara(rok); check('gara con 8 categorie nuove: 8 colori diversi', new Set(c).size === 8 && c.every(x => /^cat-dyn[0-7]$/.test(x)), c.join(' '));
const c2 = gara(rok.slice().reverse()).reverse(); check('stesso colore qualunque sia l\'ordine dell\'entry list', c.join() === c2.join(), c2.join(' '));
c = gara(['KZ2', 'OK', 'X30 JUNIOR', 'X30 SENIOR']); check('categorie note: colore fisso di sempre; le nuove diverse fra loro', c[0] === 'cat-kz2' && c[1] === 'cat-ok' && c[2] !== c[3] && /dyn/.test(c[2] + c[3]), c.join(' '));
check('categoria che non e\' nell\'entry list: un colore lo ha comunque', /^cat-dyn[0-7]$/.test(ctx.catClass('SCONOSCIUTA 99')), ctx.catClass('SCONOSCIUTA 99'));
check('categoria vuota: nessuna classe', ctx.catClass('') === '' && ctx.catClass(null) === '');
console.log(ko ? ko + ' fallite' : '5 riuscite, 0 fallite'); process.exit(ko ? 1 : 0);
