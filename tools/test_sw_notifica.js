// 28/11/2026 (Fable): il tocco su una notifica deve aprire l'app che la persona usa (sulla copia di prova NON la pagina dell'app vera).
// Carica sw.js con un telefono finto. Uso: node tools/test_sw_notifica.js [sw.js]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'sw.js'), 'utf8');
let fallite = 0; const check = (nome, ok, det) => { if (!ok) fallite++; console.log((ok ? 'OK   ' : 'FALLITO ') + nome + (det ? ' — ' + det : '')); };
async function tocco(finestre, ultima) {
  const fatto = { focus: null, aperta: null }, ORIG = 'https://prova.example';
  const cache = { match: async k => (k === '__ultima_pagina' && ultima ? { text: async () => ultima } : undefined) };
  const self = { location: { origin: ORIG }, handlers: {}, addEventListener(t, f) { this.handlers[t] = f; }, skipWaiting() {},
    clients: { matchAll: async () => finestre.map(u => ({ url: u, focus: async () => { fatto.focus = u; } })), openWindow: async u => { fatto.aperta = u; }, claim() {} }, registration: {} };
  const ctx = { self, caches: { open: async () => cache, match: async () => undefined, keys: async () => [] }, URL, Promise, setTimeout, Response: function () {}, Request: function () {}, fetch: async () => { throw new Error('rete'); } };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  let attesa; self.handlers.notificationclick({ notification: { close() {}, data: { url: 'kart_test50.html' } }, waitUntil(p) { attesa = p; } }); await attesa; return fatto;
}
(async () => {
  let r = await tocco(['https://prova.example/kart_staging?user=x'], '/kart_staging');
  check('app di prova aperta: si porta in primo piano quella, non si apre la pagina dell\'app vera', r.focus === 'https://prova.example/kart_staging?user=x' && !r.aperta, JSON.stringify(r));
  r = await tocco(['https://prova.example/kart_staging', 'https://prova.example/kart_test50.html?user=x'], '/kart_staging');
  check('due finestre: vince quella della pagina dell\'avviso', r.focus === 'https://prova.example/kart_test50.html?user=x' && !r.aperta, JSON.stringify(r));
  r = await tocco([], '/kart_staging');
  check('nessuna finestra: si apre l\'ultima pagina usata su questo telefono', r.aperta === '/kart_staging' && !r.focus, JSON.stringify(r));
  r = await tocco([], null);
  check('nessuna finestra e nessuna pagina ricordata: pagina dell\'avviso', r.aperta === 'kart_test50.html', JSON.stringify(r));
  r = await tocco(['https://altro.example/kart_test50.html'], '/kart_staging');
  check('finestra di un altro sito: non si tocca', !r.focus && r.aperta === '/kart_staging', JSON.stringify(r));
  console.log('prove: 5 | fallite: ' + fallite); process.exit(fallite ? 1 : 0);
})().catch(e => { console.log('FALLITO errore: ' + e.message); process.exit(1); });
