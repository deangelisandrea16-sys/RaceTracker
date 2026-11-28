/* Service worker Race Tracker.
   13/11/2026 — modalità senza rete: RETE PRIMA, copia salvata solo se la rete manca.
   Con la rete si riceve sempre l'ultima versione (niente versioni vecchie); la copia serve solo offline. */
var CACHE='rt-offline-v2';
var SHELL=['kart_test50.html','manifest.webmanifest','favicon.ico','icons/rt2-180.png','icons/rt2-192.png','icons/rt2-512.png',
  'vendor/firebase-app-compat.js','vendor/firebase-database-compat.js'];
self.addEventListener('install', function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){return Promise.all(SHELL.map(function(u){return c.add(new Request(u,{cache:'reload'})).catch(function(){});}));}));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n.indexOf('rt-offline-')===0&&n!==CACHE;}).map(function(n){return caches.delete(n);}));}).then(function(){return self.clients.claim();}));
});
/* Rete prima, ma se entro LIMITE non risponde si usa la copia salvata (la rete continua e aggiorna la copia).
   Quando la rete ha appena perso, per LENTA_PER le richieste seguenti usano subito la copia: una pagina sola non paga il limite piu' volte. */
var LIMITE=1200,LENTA_PER=15000,lentaFino=0;
function conLimite(net,m,pagina){
  if(!pagina&&Date.now()<lentaFino)return Promise.resolve(m);         // la pagina riprova sempre la rete: e' lei che dice se la rete e' tornata buona
  var arrivata=false;
  return Promise.race([net.then(function(r){arrivata=true;if(pagina)lentaFino=0;return r;},function(){arrivata=true;return m;}),
    new Promise(function(res){setTimeout(function(){if(!arrivata)lentaFino=Date.now()+LENTA_PER;res(m);},LIMITE);})]);
}
var ULTIMA='__ultima_pagina';
/* versione scritta nell'indirizzo di uno script o stile dell'app: '' se non c'e' */
function versione(u){
  if(u.origin!==self.location.origin||!/\/(prova|app)\/[^\/]+\.(js|css)$/.test(u.pathname))return '';
  var m=/^\?v=([\w.\-]+)$/.exec(u.search);return m?m[1]:'';
}
function cacheable(req){
  if(req.method!=='GET')return false;
  var u=new URL(req.url);
  if(u.origin===self.location.origin)return u.search==='';            // pagine/icone senza parametri (il controllo versione ?build= resta solo in rete)
  return u.hostname==='www.gstatic.com'&&u.pathname.indexOf('/firebasejs/')===0;
}
self.addEventListener('fetch', function(e){
  var req=e.request;
  /* 14/11/2026 (app vera e prova): rete prima ma con limite 1,2 s. Se la rete e' lenta (hotspot in pista)
     si apre subito la copia salvata e la rete continua ad aggiornarla in background; il controllo versione
     dell'app (APP_BUILD ogni minuto) ricarica da solo se nel frattempo e' uscita una versione nuova. */
  if(req.mode==='navigate'&&new URL(req.url).origin===self.location.origin){
    /* 28/11/2026 (Fable): la copia si salva anche entrando con ?user=... (prima no: chi apriva dal link non aveva mai la copia
       per la rete lenta). La pagina e' la stessa con qualsiasi parametro: si salva sotto l'indirizzo senza parametri.
       Si ricorda anche l'ultima pagina aperta: serve al tocco sulla notifica. */
    var pu=new URL(req.url),pulita=pu.origin+pu.pathname;
    var net=fetch(req).then(function(r){if(r.ok&&!r.redirected){var c=r.clone();caches.open(CACHE).then(function(ca){ca.put(pulita,c);ca.put(ULTIMA,new Response(pu.pathname));});}return r;});
    e.waitUntil(net.catch(function(){}));
    e.respondWith(caches.match(req,{ignoreSearch:true}).then(function(m){
      if(!m)return net;
      return conLimite(net,m,true);
    }));
    return;
  }
  /* 28/11/2026 (Fable): script e stile con la versione nell'indirizzo (prova/app.js?v=<build>) non cambiano mai:
     copia salvata PRIMA, rete solo se manca. In pista con rete lenta l'app si apre subito e pagina, script e stile
     restano della stessa versione. Si salva solo se il file contiene davvero quella versione (mai una copia sbagliata fissata).
     La richiesta di ricarica forzata della pagina (cache:'reload') va sempre in rete e sostituisce la copia. */
  var vu=new URL(req.url),vv=versione(vu);
  if(req.method==='GET'&&vv){
    var dallaRete=function(ca){return fetch(new Request(req.url,{cache:'no-cache'})).then(function(r){
      if(!r||!r.ok)return r;
      var c=r.clone();
      e.waitUntil(c.text().then(function(t){
        if(t.indexOf(/\.css$/.test(vu.pathname)?'rt-build:'+vv:"RT_JS_BUILD='"+vv+"'")<0)return;   // file di un'altra versione: non si fissa
        return ca.keys().then(function(ks){return Promise.all(ks.filter(function(k){var x=new URL(k.url);return x.pathname===vu.pathname&&x.search!==vu.search;}).map(function(k){return ca.delete(k);}));})
          .then(function(){return ca.put(req.url,new Response(t,{status:200,headers:{'Content-Type':r.headers.get('Content-Type')||''}}));});
      }).catch(function(){}));
      return r;});};
    e.respondWith(caches.open(CACHE).then(function(ca){
      if(req.cache==='reload')return dallaRete(ca);
      return ca.match(req.url).then(function(m){return m||dallaRete(ca).catch(function(){return Response.error();});});
    }));
    return;
  }
  if(!cacheable(req))return;   // tutto il resto (Firebase, Apex, ecc.) va in rete normalmente
  /* 14/11/2026: script e stile della copia divisa in file (prova/, app/) senza cache del browser, cosi' pagina e script restano della stessa versione.
     Senza versione nell'indirizzo restano "rete prima" senza limite (pagina, script e stile devono essere della stessa versione). */
  if(/\/(prova|app)\/[^\/]+\.(js|css)$/.test(vu.pathname)){
    e.respondWith(fetch(new Request(req,{cache:'no-cache'})).then(function(r){if(r&&(r.ok||r.type==='opaque')){var c=r.clone();caches.open(CACHE).then(function(ca){ca.put(req,c);});}return r;})
      .catch(function(){return caches.match(req).then(function(m){return m||Response.error();});}));
    return;
  }
  /* 28/11/2026 (Fable): librerie, caratteri, icone: rete prima con lo stesso limite della pagina. Prima non c'era limite:
     con la rete lenta la pagina usciva dalla copia in 1,2 s ma poi restava ferma sulle librerie (prova: 7 s con risposte a 6 s). */
  var net2=fetch(req).then(function(r){if(r&&(r.ok||r.type==='opaque')){var c=r.clone();caches.open(CACHE).then(function(ca){ca.put(req,c);});}return r;});
  e.waitUntil(net2.catch(function(){}));
  e.respondWith(caches.match(req).then(function(m){return m?conLimite(net2,m):net2;}));
});

/* Notifiche push (13/11/2026): mostra gli avvisi inviati dal server notifiche del Race Tracker.
   Il tag uguale a quello degli avvisi in app evita doppioni. */
self.addEventListener('push', function(e){
  var d={};try{d=e.data?e.data.json():{};}catch(err){d={title:'Race Tracker',body:e.data?e.data.text():''};}
  e.waitUntil(self.registration.showNotification(d.title||'Race Tracker',{body:d.body||'',tag:d.tag||undefined,renotify:true,vibrate:[300,150,300],data:{url:'kart_test50.html'}}));
});
/* 28/11/2026 (Fable): il tocco apre l'app che la persona usa davvero. Prima apriva sempre kart_test50.html: sulla copia
   di prova online portava alla pagina dell'app vera. Ordine: finestra gia' aperta sulla pagina dell'avviso, poi qualsiasi
   finestra dell'app, poi l'ultima pagina aperta su questo telefono; solo se non c'e' nulla, la pagina dell'avviso. */
self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var url=(e.notification.data&&e.notification.data.url)||'kart_test50.html';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
    var mie=list.filter(function(w){try{return new URL(w.url).origin===self.location.origin&&'focus' in w;}catch(x){return false;}});
    var giusta=mie.filter(function(w){return w.url.indexOf(url.replace(/\.html$/,''))>=0;})[0]||mie[0];
    if(giusta)return giusta.focus();
    return caches.open(CACHE).then(function(ca){return ca.match(ULTIMA);}).then(function(r){return r?r.text():'';}).catch(function(){return '';})
      .then(function(p){return self.clients.openWindow(p||url);});
  }));
});
