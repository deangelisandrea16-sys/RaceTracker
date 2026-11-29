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
// casi limite (richiesta di Andrea, 28/11 23:42)
const prova = (nome, f, atteso) => { let r; try { r = f(); } catch (e) { r = 'ERRORE ' + e.message; } check('limite: ' + nome, r === atteso, String(r)); };
prova('numeri con lettere o simboli ("12A", "#7", " 30 ")', () => ordina({ '12A': { cat: 'B' }, '#7': { cat: 'C' }, ' 30 ': { cat: 'A' }, 5: { cat: 'D' } }), 'D > B > A > C');
prova('stesso numero piu\' basso in due categorie: decide il nome, sempre uguale', () => ordina({ 10: { cat: 'Zeta' } }, [{ cat: 'Alfa', num: 10 }]), 'ALFA > ZETA');
prova('entry list con buchi e voci rotte (null, senza categoria, categoria vuota)', () => { ctx.currentEntryList = { 1: null, 2: {}, 3: { cat: '' }, 4: { cat: 'Unica' } }; ctx.pilots = [null, {}, { cat: null, num: 9 }]; return ['UNICA'].sort(ctx.catOrdine()).join(' > '); }, 'UNICA');
prova('entry list assente e nessun pilota', () => { ctx.currentEntryList = null; ctx.pilots = null; return ['B', 'A'].sort(ctx.catOrdine()).join(' > '); }, 'A > B');
prova('entry list arrivata come elenco (chiavi 0,1,2)', () => { ctx.currentEntryList = [null, { cat: 'Uno' }, { cat: 'Due' }]; ctx.pilots = []; return ['DUE', 'UNO'].sort(ctx.catOrdine()).join(' > '); }, 'UNO > DUE');
prova('stessa categoria scritta in due modi nei miei piloti e nell\'entry list', () => ordina({ 300: { cat: 'ok junior' }, 100: { cat: 'KZ2' } }, [{ cat: 'OK JUNIOR', num: 50 }]), 'OK JUNIOR > KZ2');
prova('200 categorie: ordine giusto e stabile', () => { const el = {}; for (let i = 200; i >= 1; i--) el[i * 10] = { cat: 'C' + i }; const r = ordina(el).split(' > '); return r.length + ' ' + r[0] + ' ' + r[199]; }, '200 C1 C200');
console.log(ko ? ko + ' fallite' : 'tutte riuscite, 0 fallite'); process.exit(ko ? 1 : 0);
