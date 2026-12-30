// ======================================================
//  PASAR DE PÁGINA SIN CORTAR LA MÚSICA
// ======================================================
// El reproductor (sala.js) vive afuera de las páginas. Al tocar un enlace del sitio no se carga
// todo de nuevo: se pide esa página, se cambia lo que hay entre el menú y el reproductor, y la
// música sigue. Cada dirección es igual una página de verdad: se puede recargar, compartir o
// abrir en otra pestaña. Y si algo falla, el navegador la abre como siempre.
//
// La portada se arma una sola vez y se guarda al salir: cuando se vuelve, la búsqueda y la lista
// están como quedaron.

const Rutas = (() => {
    const RAIZ = new URL('.', document.currentScript.src), html = document.documentElement;
    const prendidas = window.location.protocol !== 'file:'; // con doble clic, los enlaces andan como siempre
    // Lo que cambia en la cabeza de cada página
    const PROPIO = 'link[rel="canonical"], meta[name="description"], meta[property], meta[name^="twitter:"]';

    const pedidas = new Map();  // página → la promesa con su HTML
    let actual = null;          // la que se ve
    let portada = null;         // la portada, guardada al salir
    let viaje = 0;              // cada página que se pide deja sin efecto a la anterior
    let reloj = 0, asomo = 0;
    let sitio = {};             // lo que sabe hacer script.js con las páginas

    // Las direcciones se leen desde la raíz del sitio, sea cual sea la página que se está viendo
    if (prendidas) {
        const base = document.querySelector('base') || document.createElement('base');
        base.href = RAIZ.href;
        document.head.prepend(base);
    }

    // 'bandas/soda-stereo/', o '' para la portada. null si no es una página del sitio
    function nombre(url) {
        if (url.origin !== RAIZ.origin || !url.pathname.startsWith(RAIZ.pathname)) return null;
        const p = url.pathname.slice(RAIZ.pathname.length).replace(/index\.html$/, '');
        if (/^(bandas\/[^/]+\/([^/]+\/)?)?$/.test(p)) return p;
        return /^(detalle|album)\.html$/.test(p) ? p + url.search : null; // lo que todavía no tiene la suya
    }

    // La dirección del enlace que se tocó, si lleva a una página del sitio
    function destino(e) {
        const a = e.target.closest && e.target.closest('a[href]');
        if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
        const href = a.getAttribute('href'), url = new URL(href, href.startsWith('#') ? window.location.href : RAIZ);
        if (nombre(url) === null) return null;
        url.pathname = url.pathname.replace(/index\.html$/, '');
        return url;
    }

    // --------------------------------------------------
    //  Las páginas
    // --------------------------------------------------
    function pedir(p) {
        if (!pedidas.has(p)) {
            pedidas.set(p, fetch(new URL(p, RAIZ))
                .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
                .catch(e => { pedidas.delete(p); throw e; }));
        }
        return pedidas.get(p);
    }

    // Todo lo que hay entre el menú y los scripts
    function contenido(doc) {
        const nodos = [];
        for (let x = doc.querySelector('.navbar').nextElementSibling; x && x.tagName !== 'SCRIPT'; x = x.nextElementSibling) nodos.push(x);
        return nodos;
    }

    const leer = doc => ({
        titulo: doc.title,
        datos: ['banda', 'disco'].map(k => [k, doc.documentElement.dataset[k]]),
        cabeza: [...doc.head.querySelectorAll(PROPIO)],
        menu: [...doc.querySelectorAll('.navbar a')].map(a => a.getAttribute('href')),
        nodos: contenido(doc)
    });

    const version = doc => doc.querySelector('script[src^="rutas.js"]').getAttribute('src');

    async function traer(p) {
        if (p === '' && portada) return portada;
        const doc = new DOMParser().parseFromString(await pedir(p), 'text/html');
        // Se actualizó el sitio mientras estaba abierto: si no suena nada, mejor cargarlo entero
        if (version(doc) !== version(document) && !sitio.suena()) throw new Error('Hay una versión nueva del sitio');
        return leer(doc);
    }

    function cambiar(p, pagina) {
        const vuelve = pagina === portada;
        if (actual === '') portada = { ...leer(document), foco: document.activeElement };
        contenido(document).forEach(x => x.remove());
        document.querySelector('.navbar').after(...pagina.nodos);
        document.querySelectorAll('.navbar a').forEach((a, i) => a.setAttribute('href', pagina.menu[i]));
        document.title = pagina.titulo;
        pagina.datos.forEach(([k, v]) => { if (v) html.dataset[k] = v; else delete html.dataset[k]; });
        document.head.querySelectorAll(PROPIO).forEach(x => x.remove());
        document.head.append(...pagina.cabeza);
        actual = p;
        if (vuelve) sitio.retomar(); else sitio.armar();
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) contenido(document).forEach(x => x.animate([{ opacity: 0 }, { opacity: 1 }], 220));
    }

    // Quien usa el teclado o un lector de pantalla sigue desde el título de la página nueva
    function enfocar(foco) {
        if (document.activeElement && document.activeElement.closest('.sala')) return; // está usando el reproductor
        const donde = foco && foco.isConnected && foco !== document.body ? foco : document.querySelector('h1');
        if (!donde) return;
        if (donde.tagName === 'H1') donde.tabIndex = -1;
        donde.focus({ preventScroll: true });
    }

    // --------------------------------------------------
    //  Moverse
    // --------------------------------------------------
    // volviendo es con las flechas del navegador: la dirección ya cambió, y se vuelve a la altura
    // en que estaba
    async function abrir(url, volviendo = false) {
        const p = nombre(url), mio = ++viaje, misma = p === actual;
        const demora = setTimeout(() => html.classList.add('yendo'), 200);
        try {
            const pagina = misma ? null : await traer(p);
            if (mio !== viaje) return;
            if (!volviendo) {
                sitio.alSalir();
                anotarAltura();
                if (url.href !== window.location.href) history.pushState({}, '', url);
            }
            const { y } = (volviendo && history.state) || {}, foco = volviendo && pagina && pagina.foco;
            if (pagina) cambiar(p, pagina); else sitio.retomar();
            const ancla = y === undefined && url.hash;
            if (pagina && ancla !== '#buscar') enfocar(foco);
            if (ancla) sitio.alAncla(ancla, misma ? 'auto' : 'instant');
            else window.scrollTo({ top: y || 0, behavior: misma && !volviendo ? 'auto' : 'instant' });
        } catch (e) {
            console.warn('⚠️ La página se abre entera:', e.message);
            if (mio !== viaje) return;
            if (url.href === window.location.href) window.location.reload(); else window.location.assign(url);
        } finally {
            clearTimeout(demora);
            if (mio === viaje) html.classList.remove('yendo');
        }
    }

    // Cada entrada del historial recuerda a qué altura estaba la página, también si se recarga
    function anotarAltura() {
        clearTimeout(reloj);
        if (history.state && history.state.sala) return;
        try { history.replaceState({ ...history.state, y: Math.round(window.scrollY) }, ''); } catch (e) { /* fueron muchas seguidas */ }
    }

    return {
        // Lo que abre la sala: una entrada más, para que "atrás" la cierre
        apilar(estado) {
            anotarAltura();
            history.pushState({ ...estado, y: Math.round(window.scrollY) }, '');
        },

        // Cambiaron los datos: la página que se está viendo se arma otra vez, a la misma altura
        async rehacer() {
            if (!prendidas) { window.location.reload(); return; }
            if (actual === null) return; // la primera todavía se está armando
            const p = actual, pagina = leer(new DOMParser().parseFromString(await pedir(p), 'text/html')), top = window.scrollY;
            if (p !== actual) { portada = null; return; } // ya se fue a otra
            actual = portada = null;
            cambiar(p, pagina);
            window.scrollTo({ top, behavior: 'instant' });
        },

        // A una dirección escrita como en un enlace: 'index.html#buscar'
        ir(href) {
            const url = new URL(href, RAIZ);
            url.pathname = url.pathname.replace(/index\.html$/, '');
            if (prendidas) abrir(url); else window.location.href = href;
        },

        // Con la primera página ya armada. sitio: { armar, retomar, alSalir, alAncla, suena }
        prender(opciones) {
            sitio = opciones;
            if (!prendidas) return;
            actual = nombre(new URL(window.location.href));
            const { sala, y } = history.state || {};
            if (sala) history.replaceState({ y }, ''); // recargó adentro de la sala, que ahora está cerrada
            history.scrollRestoration = 'manual';
            if (y) window.scrollTo({ top: y, behavior: 'instant' });

            document.addEventListener('click', e => {
                if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                const url = destino(e);
                if (!url) return;
                e.preventDefault();
                abrir(url);
            });
            // Se pide apenas el mouse se apoya en el enlace: cuando hace clic, ya está
            const adelantar = e => {
                clearTimeout(asomo);
                const url = destino(e), red = navigator.connection;
                if (!url || (red && red.saveData)) return;
                const p = nombre(url);
                if (p !== actual && !(p === '' && portada)) asomo = setTimeout(() => pedir(p).catch(() => {}), 60);
            };
            document.addEventListener('pointerover', adelantar);
            document.addEventListener('focusin', adelantar);
            window.addEventListener('scroll', () => { clearTimeout(reloj); reloj = setTimeout(anotarAltura, 150); }, { passive: true });
            window.addEventListener('popstate', () => {
                clearTimeout(reloj);
                const { sala: cerrada, y: altura } = history.state || {};
                if (cerrada) history.replaceState({ y: altura }, ''); // "adelante" no la vuelve a abrir
                abrir(new URL(window.location.href), true);
            });
        }
    };
})();
