// 30/11/2026 (regia): testo dell'avviso di qualifica con qualsiasi numero di serie (R3: MINI U10 con tre serie, "Classifica
// combinata S1+S2" due volte; categorie senza serie: "manca l'altra serie"). La funzione si legge dal file dell'app.
// Uso: node tools/test_serie.js [cartella]   (predefinito: prova)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = process.argv[2] || 'prova', src = fs.readFileSync(path.join(__dirname, '..', dir, 'app.js'), 'utf8');
let ok = 0, ko = 0; const prova = (n, c, x) => { if (c) ok++; else ko++; console.log((c ? '  ok  ' : '  NO  ') + n + (x ? '  → ' + x : '')); };
const m = src.match(/^function ltSerieTxt\(cat,fatte\)\{[\s\S]*?\n\}\n/m);
if (!m) { prova('l\'app conta le serie dall\'entry list', false, /Classifica combinata S1\+S2/.test(src) ? 'testo fisso "S1+S2"' : 'funzione non trovata'); console.log(ok + ' riuscite, ' + ko + ' fallite'); process.exit(1); }
const ctx = vm.createContext({ apexCat: t => String(t || '').toUpperCase().replace(/\s+JUNIOR/, 'J').trim() }); vm.runInContext('var currentEntryList={};' + m[0], ctx);
const con = (el, cat, k) => { ctx.currentEntryList = el; return ctx.ltSerieTxt(cat, k); };
const E = (cat, serie, n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [String(100 + i), { cat, num: 100 + i, serie: serie[i % serie.length] }]));
const tre = E('MINI U10', [1, 2, 3], 30), due = E('OKJ', ['1', '2'], 20), senza = E('OKN', [undefined], 10);
prova('tre serie: i tre testi', con(tre, 'MINI U10', 1) === 'Dopo 1 serie su 3' && con(tre, 'MINI U10', 2) === 'Dopo 2 serie su 3' && con(tre, 'MINI U10', 3) === 'Classifica combinata delle 3 serie', [1, 2, 3].map(k => con(tre, 'MINI U10', k)).join(' / '));
prova('due serie', con(due, 'OKJ', 1) === 'Dopo 1 serie su 2' && con(due, 'OKJ', 2) === 'Classifica combinata delle 2 serie');
prova('categoria senza serie', con(senza, 'OKN', 1) === 'Classifica della qualifica', con(senza, 'OKN', 1));
prova('limite: categoria scritta in altro modo (minuscole, trattino, spazi)', con(tre, 'mini-u10', 2) === 'Dopo 2 serie su 3' && con(E('OK Junior', [1, 2], 20), 'OKJ', 1) === 'Dopo 1 serie su 2', con(tre, 'mini-u10', 2) + ' / ' + con(E('OK Junior', [1, 2], 20), 'OKJ', 1));
prova('limite: piu\' serie corse di quelle in entry list', con(due, 'OKJ', 3) === 'Classifica combinata delle 3 serie');
let err = ''; try { for (const el of [null, undefined, {}, [], 'x', 7, { a: null, b: 'x', c: { cat: 'OK', serie: {} }, d: { serie: 1 } }]) for (const c of ['OK', '', null, undefined]) for (const k of [0, 1, -1, NaN, '2', undefined]) { const t = con(el, c, k); if (typeof t !== 'string' || !t) throw new Error('testo vuoto'); } } catch (e) { err = e.message; }
prova('limite: entry list assente o rotta, categoria vuota, numeri strani: sempre un testo, nessun errore', !err, err);
vm.runInContext('currentEntryList=undefined', ctx); prova('limite: entry list non ancora caricata', ctx.ltSerieTxt('OK', 1) === 'Classifica della qualifica');
prova('la funzione legge l\'entry list globale dell\'app (currentEntryList)', /currentEntryList/.test(m[0]) && !/sharedData/.test(m[0]));
prova('il vecchio testo fisso non c\'e\' piu\'', !/Classifica combinata S1\+S2/.test(src));
console.log(ok + ' riuscite, ' + ko + ' fallite'); process.exit(ko ? 1 : 0);
