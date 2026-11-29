// 29/11/2026 (Fable): colori delle categorie per organizzatore, assegnati una volta e tenuti sempre. Casi normali e casi limite.
// Uso: node tools/test_colori.js [prova/app.js] [--server=<cartella del server>]   (con --server confronta anche la regola
// dell'app con quella del server, monitor/colori.js, su 400 casi a caso: devono dare lo stesso risultato)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2), srvDir = (args.find(a => a.startsWith('--server=')) || '').slice(9), file = args.find(a => !a.startsWith('--')) || path.join(__dirname, '..', 'prova', 'app.js');
const src = fs.readFileSync(file, 'utf8');
let ko = 0, n = 0; const check = (nome, ok, det) => { n++; if (!ok) ko++; console.log((ok ? 'OK   ' : 'FALLITO ') + nome + (det ? ' — ' + det : '')); };
const i = src.indexOf('const CAT_PAL='), j = src.indexOf('// Normalizza i nomi categoria', i);
if (i < 0 || j < 0) { check('colori dal catalogo dell\'organizzatore', false, 'nel codice ci sono ancora colori legati a nomi di categoria fissi'); process.exit(1); }
function nuova() { const ascolti = []; const ctx = { window: {}, currentEntryList: {}, races: {}, activeRaceId: 'g', ridisegni: 0, canonCat: c => c, db: {}, ref: (d, p) => ({ p }), onValue: (r, cb) => ascolti.push({ p: r.p, cb }), off: () => {}, renderAll: () => { ctx.ridisegni++; }, ascolti };
  vm.createContext(ctx); vm.runInContext(src.slice(i, j) + '\nthis.catClass = catClass; this.catColoriCategorie = catColoriCategorie; this.catColoriAssegna = catColoriAssegna; this.CAT_PAL = CAT_PAL;', ctx); return ctx; }
const el = cats => { const o = {}; cats.forEach(([c, nums]) => nums.forEach(x => { o[x] = { cat: c }; })); return o; };
const A = nuova(), PAL = A.CAT_PAL, ass = (cat, e) => A.catColoriAssegna(cat, A.catColoriCategorie(e), PAL.length);
const WSK = el([['OKN', [801, 805]], ['KZ2', [1, 5]], ['OKJ', [301]], ['OK', [201]], ['OK-NJ', [702]], ['MINI U10', [503]], ['MINI GR3', [504]]]);

// ── regola ──
let r = ass(null, WSK);
check('gara WSK senza catalogo: i colori di sempre, senza nomi scritti nel codice', ['KZ2', 'OK', 'OKJ', 'MINIU10', 'MINIGR3', 'OKNJ', 'OKN'].map(k => PAL[r.colori[k]]).join(' ') === 'cat-kz2 cat-ok cat-okj cat-u10 cat-gr3 cat-nj cat-okn', JSON.stringify(r.colori));
const cat1 = r.colori; r = ass(cat1, el([['Baby 60', [2]], ['OK', [201]], ['KZ2', [9]]]));
check('gara dopo, stesso organizzatore: chi aveva un colore lo tiene, la categoria nuova prende il primo libero', r.colori.KZ2 === 0 && r.colori.OK === 1 && r.colori.BABY60 === 7 && r.aggiunti.join() === 'BABY60' && r.colori.OKN === 6, JSON.stringify(r.colori));
const cat2 = r.colori; r = ass(cat2, el([['OKN', [3]], ['Baby 60', [1]]]));
check('categoria che salta una gara e poi torna: stesso colore', r.colori.OKN === 6 && r.colori.BABY60 === 7 && !r.aggiunti.length, JSON.stringify(r.aggiunti));
check('altro organizzatore: catalogo suo, parte da capo', ass(null, el([['Senior', [10]], ['Mini', [100]]])).colori.SENIOR === 0);

// ── casi limite ──
const venti = el(Array.from({ length: 20 }, (_, k) => ['Cat ' + (k + 1), [(k + 1) * 10]])); r = ass(null, venti);
const usi = {}; Object.values(r.colori).forEach(v => { usi[v] = (usi[v] || 0) + 1; });
check('limite: 20 categorie con 15 colori: le prime 15 diverse, poi si riusa il meno usato (mai un colore 3 volte)', new Set(Array.from({ length: 15 }, (_, k) => r.colori['CAT' + (k + 1)])).size === 15 && Math.max(...Object.values(usi)) === 2 && Object.values(r.colori).every(v => Number.isInteger(v) && v >= 0 && v < 15), JSON.stringify(usi));
r = ass({ KZ2: 'rosso', OK: -1, OKJ: 99, OKN: 1.5, MINIU10: null, MINIGR3: {}, OKNJ: 4, VECCHIA: 'x' }, WSK);
check('limite: catalogo con valori rotti: quello valido resta, i rotti di questa gara riassegnati, tutti dichiarati', r.colori.OKNJ === 4 && ['KZ2', 'OK', 'OKJ', 'OKN', 'MINIU10', 'MINIGR3'].every(k => Number.isInteger(r.colori[k]) && r.colori[k] !== 4) && new Set(Object.values(r.colori)).size === 7 && r.rotti.length === 7 && r.colori.VECCHIA === undefined, JSON.stringify(r.colori) + ' rotti ' + r.rotti.join(','));
check('limite: catalogo che non e\' un elenco (testo, numero, vuoto)', ['testo', 42, undefined, null, ''].every(c => { try { return ass(c, WSK).colori.KZ2 === 0; } catch (e) { return false; } }));
r = ass(null, { 10: { cat: 'ok-n junior' }, 20: { cat: 'OK N JUNIOR' }, 30: { cat: ' Ok-N  Junior ' }, 40: { cat: 'Élite 125' }, 50: { cat: 'ELITE 125' } });
check('limite: stessa categoria scritta in piu\' modi (spazi, trattini, accenti, maiuscole): un solo colore', Object.keys(r.colori).sort().join() === 'ELITE125,OKNJUNIOR', Object.keys(r.colori).join());
check('limite: entry list con voci rotte, senza categoria, numeri non numerici, categoria fatta solo di simboli', (() => { try { const x = ass(null, { 1: null, 2: {}, 3: { cat: '' }, 4: { cat: '—' }, 5: 'testo', 'T1': { cat: 'B' }, '#9': { cat: 'A' }, 7: { cat: 'C' } }); return JSON.stringify(x.colori) === '{"C":0,"A":1,"B":2}'; } catch (e) { return false; } })());
check('limite: entry list vuota o assente: nessun colore, nessun errore', [null, undefined, {}, [], 'x'].every(e => { try { return ass(null, e).aggiunti.length === 0; } catch (x) { return false; } }));
const rimescola = o => { const ks = Object.keys(o).reverse(), x = {}; ks.forEach(k => { x[k] = o[k]; }); return x; };
check('limite: entry list in ordine diverso: stesso risultato', JSON.stringify(ass(null, { a: { cat: 'Z' }, 90: { cat: 'Y' }, 5: { cat: 'X' }, b: { cat: 'A' } }).colori) === JSON.stringify(ass(null, rimescola({ a: { cat: 'Z' }, 90: { cat: 'Y' }, 5: { cat: 'X' }, b: { cat: 'A' } })).colori));
check('limite: numero di colori non valido (0, negativo, non intero): nessun errore', [0, -3, 2.5, NaN, undefined].every(q => { try { return Number.isInteger(A.catColoriAssegna(null, ['A', 'B'], q).colori.B); } catch (e) { return false; } }));
check('limite: stesso numero piu\' basso in due categorie: decide il nome', JSON.stringify(ass(null, { 10: { cat: 'Zeta' }, '10 ': { cat: 'Alfa' } }).colori) === '{"ALFA":0,"ZETA":1}');

// ── nell'app: catalogo che arriva dal database ──
const B = nuova(); B.currentEntryList = WSK; B.races = { g: { org: 'WSK' } }; B.window._rtElSig = 1;
const prima = ['KZ2', 'OK', 'MINI U10', 'OKN'].map(c => B.catClass(c)).join(' ');
check('app: prima che arrivi il catalogo calcola da sola gli stessi colori', prima === 'cat-kz2 cat-ok cat-u10 cat-okn' && B.ascolti.length === 1 && B.ascolti[0].p === 'catalogo/WSK', prima + ' · ascolto ' + (B.ascolti[0] || {}).p);
B.ascolti[0].cb({ val: () => ({ colori: { KZ2: 0, OK: 1, OKJ: 2, MINIU10: 3, MINIGR3: 4, OKNJ: 5, OKN: 6 } }) });
check('app: il catalogo arriva uguale al calcolo: nessun colore cambia, nessun ridisegno', B.ridisegni === 0 && ['KZ2', 'OK', 'MINI U10', 'OKN'].map(c => B.catClass(c)).join(' ') === prima, 'ridisegni ' + B.ridisegni);
B.ascolti[0].cb({ val: () => ({ colori: { KZ2: 9, OK: 1 } }) });
check('app: il catalogo dice un colore diverso: vale il catalogo, un solo ridisegno', B.catClass('KZ2') === PAL[9] && B.ridisegni === 1 && B.catClass('OK') === 'cat-ok', B.catClass('KZ2') + ' ridisegni ' + B.ridisegni);
check('app: nome del live non ancora riconosciuto: colore provvisorio dal nome', PAL.indexOf(B.catClass('OK-N Junior')) >= 0);
B.canonCat = c => (/OK-?N\s*JUNIOR/i.test(c) ? 'OK-NJ' : c); B.window._rtCatMap = { OKNJUNIOR: 'OK-NJ' };   // il server ha riconosciuto il nome dai numeri (catMap)
check('app: appena il nome viene riconosciuto (catMap): colore della categoria dell\'entry list, senza ricaricare', B.catClass('OK-N Junior') === B.catClass('OK-NJ') && B.catClass('OK-NJ') !== '', B.catClass('OK-N Junior') + ' / ' + B.catClass('OK-NJ'));
check('app: categoria che non e\' in gara: un colore lo ha comunque; vuota o solo simboli: nessuna classe', PAL.indexOf(B.catClass('Mai vista')) >= 0 && B.catClass('') === '' && B.catClass(null) === '' && B.catClass('—') === '');
{ const r0 = B.ridisegni; let err = ''; try { ['testo', 7, null, [], { colori: 'x', nomi: 5 }, { colori: null }].forEach(v => B.ascolti[0].cb({ val: () => v })); } catch (e) { err = e.message; }
  check('app limite: catalogo dal database in forme rotte (testo, numero, vuoto, elenco): nessun errore, un colore c\'e\' sempre', !err && PAL.indexOf(B.catClass('KZ2')) >= 0, err + ' ridisegni ' + (B.ridisegni - r0)); }
B.races = { g: { org: 'Rok Cup' } }; B.currentEntryList = el([['Mini', [10]], ['Senior', [200]]]); B.window._rtElSig = 2;
check('app: cambio gara con un altro organizzatore: ascolta il suo catalogo e riparte dai suoi colori', B.catClass('Mini') === PAL[0] && B.ascolti[B.ascolti.length - 1].p === 'catalogo/ROKCUP', B.catClass('Mini') + ' · ' + B.ascolti[B.ascolti.length - 1].p);
const C = nuova(); C.currentEntryList = el([['X', [1]], ['Y', [2]]]); C.races = { g: {} };
check('app: gara senza organizzatore: colori calcolati in ordine di numero, nessun ascolto', C.catClass('X') === PAL[0] && C.catClass('Y') === PAL[1] && C.ascolti.length === 0);
const D = nuova(); D.ref = () => { throw new Error('database non pronto'); }; D.currentEntryList = el([['X', [1]]]); D.races = { g: { org: 'WSK' } };
check('app: database non pronto: nessun errore, colore calcolato lo stesso', (() => { try { return D.catClass('X') === PAL[0]; } catch (e) { return false; } })());

// ── stessa regola del server ──
if (srvDir) { const S = require(path.join(path.resolve(srvDir), 'monitor', 'colori.js')); let seme = 12345; const rnd = m => { seme = (seme * 1103515245 + 12345) % 2147483648; return seme % m; };
  const nomi = ['KZ2', 'ok', 'OK-N', 'Mini Gr.3', 'MINI U10', 'Élite', 'X30 Junior', '', '—', 'Baby 60', 'ok n', 'Senior', 'JUNIOR', 'Shifter', 'Entry Level', 'Gentleman', 'Rookie', 'DD2', 'DD2 Masters', 'Mini ROK'], sporchi = [0, 3, 14, 15, -1, 'a', null, 2.5, 7, 1];
  let diversi = 0, esempio = '';
  for (let t = 0; t < 400; t++) { const e = {}, c = {}; for (let k = rnd(40); k > 0; k--) e[rnd(5) ? String(rnd(900)) : 'T' + rnd(9)] = rnd(12) ? { cat: nomi[rnd(nomi.length)] } : null;
    for (let k = rnd(8); k > 0; k--) c[S.K(nomi[rnd(nomi.length)]) || 'VUOTA'] = sporchi[rnd(sporchi.length)];
    const a = JSON.stringify([A.catColoriCategorie(e), A.catColoriAssegna(c, A.catColoriCategorie(e), 15)]), b = JSON.stringify([S.categorie(e), S.assegna(c, S.categorie(e), 15)]);
    if (a !== b) { diversi++; if (!esempio) esempio = a.slice(0, 120) + ' ≠ ' + b.slice(0, 120); } }
  check('regola dell\'app = regola del server su 400 casi a caso (cataloghi sporchi compresi)', diversi === 0, diversi ? diversi + ' diversi, es. ' + esempio : ''); }
console.log(ko ? ko + ' fallite su ' + n : n + ' riuscite, 0 fallite'); process.exit(ko ? 1 : 0);
