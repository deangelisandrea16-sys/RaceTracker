// 30/11/2026 (Andrea): "Chi parte adesso non deve essere visto dagli utenti normali, solo dal super admin (io)".
// Prima un utente normale, con il live assente, toccava la barra e scriveva partenza e ritardo per tutti.
// Le funzioni si leggono dal file dell'app. Uso: node tools/test_partito.js [cartella]   (predefinito: prova)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = process.argv[2] || 'prova', src = fs.readFileSync(path.join(__dirname, '..', dir, 'app.js'), 'utf8');
let ok = 0, ko = 0; const prova = (n, c, x) => { if (c) ok++; else ko++; console.log((c ? '  ok  ' : '  NO  ') + n + (x ? '  → ' + x : '')); };
const riga = n => { const m = src.match(new RegExp('^(?:const|let) ' + n + '=.*$', 'm')) || src.match(new RegExp('^function ' + n + '\\(.*\\}$', 'm')); return m ? m[0] : ''; };
const blocco = n => { const m = src.match(new RegExp('^function ' + n + '\\([^)]*\\)\\{\\n[\\s\\S]*?\\n\\}\\n', 'm')); return m ? m[0] : ''; };
const pezzi = [riga('DELAY_ADMIN'), riga('isDelayAdmin'), riga('liveAlive'), riga('delayManualOn'), blocco('partitoLabel'), blocco('partitoBar'), blocco('partitoAdesso'), blocco('partitoAnnulla')];
if (pezzi.some(p => !p)) { prova('funzioni della barra trovate nel file', false, pezzi.map((p, i) => p ? '' : i).join(' ')); console.log(ok + ' riuscite, ' + ko + ' fallite'); process.exit(1); }
const scritture = [];
const nuovo = (utente, liveVivo) => {
  scritture.length = 0;
  const ctx = vm.createContext({
    console, Date, Set, Math, String, Array, Object, parseInt,
    navigator: {}, slotFilterLabel: () => 'ODD', pilotsForSlot: () => [{ num: 12 }], lunchOf: () => null,
    slotMins: t => { const m = String(t).split(/[.:]/); return (+m[0]) * 60 + (+m[1] || 0); }, catClass: () => 'c',
    saveSharedField: (k, v) => scritture.push([k, v]), setDelay: (v) => scritture.push(['schedDelay', v]),
  });
  vm.runInContext('var currentUserId=' + JSON.stringify(utente) + ',apexWsKey=' + (liveVivo ? '"k"' : '""') + ',apexLastMsgAt=' + (liveVivo ? 'Date.now()' : '0') +
    ',activeRaceId="race_x",activeDay="lun",scheduleDelay=0,currentPartito=null,_partito=null,currentSchedule={lun:[]};' + pezzi.join('\n'), ctx);
  return ctx;
};
const d = new Date(), hm = m => { const t = d.getHours() * 60 + d.getMinutes() + m; return String(Math.floor(t / 60) % 24).padStart(2, '0') + '.' + String(((t % 60) + 60) % 60).padStart(2, '0'); };
const turni = [-20, -10, 0, 10, 20].map((m, i) => ({ time: hm(m), cat: 'OKJ', label: 'OKJ ' + i }));
const barra = (u, live, giorno) => { const c = nuovo(u, live); c.T = turni; return vm.runInContext('partitoBar(T,2,' + JSON.stringify(giorno || 'today') + ')', c); };
const tocco = (u, live) => { const c = nuovo(u, live); c.T = turni; vm.runInContext('partitoAdesso(T[2].time)', c); return scritture.slice(); };

prova('admin, live assente: la barra c\'e\'', /chi parte adesso/.test(barra('andrea', false)) && /partitoAdesso\(/.test(barra('andrea', false)));
prova('admin scritto in altro modo (Andrea): la barra c\'e\'', /chi parte adesso/.test(barra('Andrea', false)));
for (const u of ['riki', 'ricki', 'ciancio', 'print', 'utente prova', '', null, undefined, 'andrea2', ' andrea'])
  prova('utente ' + JSON.stringify(u) + ', live assente: nessuna barra', barra(u, false) === '', barra(u, false).slice(0, 60));
prova('admin, live vivo: nessuna barra (il ritardo e\' automatico)', barra('andrea', true) === '');
prova('admin, giorno diverso da oggi: nessuna barra', barra('andrea', false, 'other') === '');
const sa = tocco('andrea', false);
prova('admin, live assente: il tocco scrive partenza e ritardo', sa.some(x => x[0] === 'partito') && sa.some(x => x[0] === 'schedDelay'), JSON.stringify(sa).slice(0, 120));
for (const u of ['riki', 'ciancio', 'print', 'utente prova', '', null])
  prova('utente ' + JSON.stringify(u) + ': il comando chiamato a mano non scrive niente', tocco(u, false).length === 0, JSON.stringify(tocco(u, false)).slice(0, 100));
prova('admin, live vivo: il comando non scrive niente', tocco('andrea', true).length === 0);
{ const c = nuovo('riki', false); vm.runInContext('_partito={time:"10.00",prev:7,v:3,at:Date.now(),lab:"x"};partitoAnnulla()', c);
  prova('utente normale: nemmeno l\'annulla scrive', scritture.length === 0 && vm.runInContext('_partito&&_partito.prev', c) === 7, JSON.stringify(scritture)); }
{ const c = nuovo('andrea', false); vm.runInContext('_partito={time:"10.00",prev:7,v:3,at:Date.now(),lab:"x"};partitoAnnulla()', c);
  prova('admin: l\'annulla rimette il ritardo di prima', scritture.length === 1 && scritture[0][1] === 7, JSON.stringify(scritture)); }
prova('la barra non dipende piu\' solo dal live', !/if\(ds!=='today'\|\|liveAlive\(\)\)return'';/.test(src));
console.log(ok + ' riuscite, ' + ko + ' fallite'); process.exit(ko ? 1 : 0);
