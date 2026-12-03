/**
 * École de la Chance, service worker de l'application de scan.
 *
 * Il ne sert qu'à une chose : que l'application s'ouvre quand le téléphone n'a
 * pas de réseau. Sans lui, la file d'attente des scans différés ne protège que
 * l'onglet déjà ouvert ; une responsable qui ferme l'application dans un atelier
 * sans couverture ne peut plus rien enregistrer de la journée.
 *
 * Règles :
 *   - la page et ses fichiers sont servis depuis le cache, puis rafraîchis en
 *     arrière-plan : l'ouverture est immédiate et la version suit ;
 *   - les échanges avec Apps Script ne sont JAMAIS mis en cache ; hors ligne,
 *     la requête échoue et c'est la file d'attente de la page qui prend le relais.
 *
 * À chaque mise en ligne d'une nouvelle version de index.html, changer VERSION :
 * c'est ce qui déclenche le remplacement du cache sur les téléphones.
 */
var VERSION = 'edc-scan-2026-12-02d';
var COQUILLE = ['./', 'index.html', 'manifest.webmanifest'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(COQUILLE);
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (noms) {
    return Promise.all(noms.map(function (n) {
      return n === VERSION ? null : caches.delete(n);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;                        // les envois passent au réseau
  if (r.url.indexOf('script.google.com') >= 0) return;   // jamais de réponse en cache

  e.respondWith(
    caches.match(r).then(function (enCache) {
      var reseau = fetch(r).then(function (rep) {
        if (rep && rep.status === 200 && rep.type === 'basic')
          caches.open(VERSION).then(function (c) { c.put(r, rep.clone()); });
        return rep;
      }).catch(function () { return enCache; });
      return enCache || reseau;
    })
  );
});
