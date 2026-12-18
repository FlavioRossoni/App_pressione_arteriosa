// Service worker: permette all'app di funzionare anche senza Internet.
// Strategia: risponde subito con la copia salvata e, in background, scarica la versione
// più recente dal sito. Così un aggiornamento pubblicato arriva al successivo avvio dell'app.
// Se aggiungi nuovi file all'app, elencali qui sotto e aumenta il numero di versione.
const CACHE = 'pressione-v1';
const FILE_APP = [
    './',
    './index.html',
    './manifest.webmanifest',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './icons/apple-touch-icon.png'
];

self.addEventListener('install', evento => {
    evento.waitUntil(
        caches.open(CACHE)
            .then(cache => cache.addAll(FILE_APP))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', evento => {
    evento.waitUntil(
        caches.keys()
            .then(nomi => Promise.all(nomi.filter(n => n !== CACHE).map(n => caches.delete(n))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', evento => {
    const richiesta = evento.request;
    if (richiesta.method !== 'GET' || new URL(richiesta.url).origin !== self.location.origin) return;

    // Versione aggiornata dal sito (se c'è connessione), salvata per la prossima volta
    const daRete = fetch(richiesta)
        .then(risposta => {
            if (risposta && risposta.ok) {
                const copia = risposta.clone();
                caches.open(CACHE).then(cache => cache.put(richiesta, copia));
            }
            return risposta;
        })
        .catch(() => null);
    evento.waitUntil(daRete);

    evento.respondWith(
        caches.match(richiesta, { ignoreSearch: true }).then(inCache => {
            if (inCache) return inCache;
            return daRete.then(risposta => {
                if (risposta) return risposta;
                if (richiesta.mode === 'navigate') return caches.match('./index.html');
                return Response.error();
            });
        })
    );
});
