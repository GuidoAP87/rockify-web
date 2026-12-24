// ======================================================
//  EL SONIDO
// ======================================================
// De dónde sale la música de la sala. Un tema puede tener:
//   - su video oficial de YouTube, anotado en data/audio/<id de la banda>.json
//   - un mp3 propio en audio/ (con "file" en data/artists.json), que le gana al video
//
// El video se ve en la pantalla del reproductor. YouTube pide que, mientras suena, se vea
// entero, sin nada encima y de 200 x 200 píxeles como mínimo: no hay que esconderlo, taparlo
// ni achicarlo más. Y no hay que cambiar la pantalla de lugar en el documento: se corta.

const Sonido = (() => {
    const API = 'https://www.youtube.com/iframe_api';
    const PACIENCIA = 7000;     // cuánto se espera a que arranque un video antes de avisar

    const mp3 = new Audio();
    const pedidas = new Map();  // id de la banda → la promesa con sus videos
    const leidas = new Map();   // id de la banda → sus videos, cuando ya llegaron

    let api = null;             // la promesa del programa de YouTube
    let prendida = null;        // la promesa del reproductor listo
    let yt = null;              // el reproductor
    let puesto = null;          // el video que tiene puesto
    let recien = false;         // se lo está cambiando: lo que diga todavía es del anterior
    let fuente = null;          // lo que suena: { mp3 }, { video, otra } o null si no hay nada
    let pedido = 0;             // cada tema nuevo deja sin efecto al anterior
    let quiere = false;         // la púa está apoyada: tiene que sonar
    let frenado = 0;            // cuándo se lo frenó desde la sala
    let espera = 0, corte = 0, reloj = 0;
    let avisar = () => {};

    // La pantalla: el video, o un cartel si no hay nada para ver
    const pantalla = document.createElement('div');
    pantalla.className = 'pantalla';
    pantalla.innerHTML = `
        <div class="pantalla-cartel" role="status"></div>
        <div class="pantalla-video"><div></div></div>`;
    const cartel = pantalla.querySelector('.pantalla-cartel');

    // --------------------------------------------------
    //  Qué tiene cada tema
    // --------------------------------------------------
    // Los videos de una banda: { disco: { tema: 'código' } }. Si falla la conexión, la próxima
    // vez se vuelven a pedir.
    function deLaBanda(id) {
        if (!pedidas.has(id)) {
            pedidas.set(id, fetch(`data/audio/${id}.json`)
                .then(r => r.ok ? r.json() : {})
                .then(d => { leidas.set(id, d); return d; })
                .catch(() => { pedidas.delete(id); return {}; }));
        }
        return pedidas.get(id);
    }

    // Se busca por nombre, para que no importe el orden de los temas. Si hay dos discos
    // iguales el nombre lleva el año, y si un tema se repite en el disco, el segundo lleva (2).
    // Devuelve undefined si los videos de la banda todavía no llegaron.
    function buscar(disco, i) {
        const { titulo, archivo } = disco.temas[i];
        if (archivo) return { mp3: `audio/${archivo}` };
        const banda = leidas.get(disco.artistId);
        if (!banda) return undefined;
        const anotados = banda[`${disco.titulo} (${disco.anio})`] || banda[disco.titulo] || {};
        const antes = disco.temas.slice(0, i).filter(t => t.titulo === titulo).length;
        const [video, otra] = (anotados[antes ? `${titulo} (${antes + 1})` : titulo] || '').split(' ');
        return video ? { video, otra: Boolean(otra) } : null;
    }

    // --------------------------------------------------
    //  El reproductor de YouTube
    // --------------------------------------------------
    function cargarApi() {
        if (!api) api = new Promise((listo, mal) => {
            window.onYouTubeIframeAPIReady = () => listo(window.YT);
            const s = document.createElement('script');
            s.src = API;
            s.onerror = () => { api = null; s.remove(); mal(new Error('No se pudo cargar YouTube')); };
            document.head.appendChild(s);
        });
        return api;
    }

    // Se arma una sola vez, con el primer video; los demás se van cambiando
    function prender(video) {
        if (!prendida) {
            prendida = cargarApi().then(YT => new Promise((listo, mal) => {
                const tarde = setTimeout(() => mal(new Error('YouTube no contesta')), 15000);
                puesto = video;
                new YT.Player(pantalla.querySelector('.pantalla-video > div'), {
                    host: 'https://www.youtube-nocookie.com',
                    videoId: video,
                    playerVars: { playsinline: 1, rel: 0, hl: 'es', origin: window.location.origin },
                    events: {
                        onReady: e => { clearTimeout(tarde); yt = e.target; listo(yt); },
                        onStateChange: alCambiar,
                        // El 5 es un tropiezo del reproductor; los demás, que ese video no se deja ver acá
                        onError: e => { if (fuente && fuente.video === puesto) fallo(e.data === 5 ? 'conexion' : 'bloqueado'); }
                    }
                });
            })).catch(e => {
                prendida = yt = puesto = null;
                pantalla.querySelector('.pantalla-video').innerHTML = '<div></div>';
                throw e;
            });
        }
        return prendida;
    }

    // YouTube avisa todo lo que pasa, también lo que se toca en el propio video
    function alCambiar({ data }) {
        const { ENDED, PLAYING, PAUSED, CUED } = window.YT.PlayerState;
        if (data === CUED) recien = false;
        clearTimeout(corte);
        clearInterval(reloj);
        if (recien || !fuente || fuente.video !== puesto) return;
        if (data === CUED && quiere) yt.playVideo(); // la púa bajó mientras lo cambiaba
        if (data === PLAYING) {
            clearTimeout(espera);
            reloj = setInterval(() => avisar('avanza'), 400);
            if (!quiere && performance.now() - frenado < 700) return; // venía de antes de frenarlo
            const desdeElVideo = !quiere;
            quiere = true;
            avisar(desdeElVideo ? 'sigue' : 'suena');
        } else if (data === PAUSED) {
            // Al mover la barra del video hay una pausa de un instante: esa no cuenta
            corte = setTimeout(() => { if (quiere) { quiere = false; avisar('pausa'); } }, 450);
        } else if (data === ENDED) {
            quiere = false;
            avisar('termina');
        } else avisar('avanza');
    }

    function fallo(motivo) {
        clearTimeout(espera);
        fuente = { ...fuente, falla: motivo };
        avisar('falla');
    }

    function arrancar() {
        clearTimeout(espera);
        if (!recien) {
            if (yt.getPlayerState() === window.YT.PlayerState.PLAYING) return; // ya le dieron play en el video
            yt.playVideo();
        } // si lo está cambiando, arranca solo cuando avise que lo tiene
        espera = setTimeout(() => { if (recien) { recien = false; yt.playVideo(); } avisar('tarda'); }, PACIENCIA);
    }

    // --------------------------------------------------
    //  El mp3
    // --------------------------------------------------
    mp3.addEventListener('ended', () => { quiere = false; avisar('termina'); });
    ['timeupdate', 'loadedmetadata'].forEach(e => mp3.addEventListener(e, () => avisar('avanza')));
    mp3.addEventListener('error', () => { if (fuente && fuente.mp3) fallo('archivo'); });

    // --------------------------------------------------
    //  Lo que usa la sala
    // --------------------------------------------------
    // Deja listo un tema. Hay que llamarla dentro del clic: así el navegador deja que suene
    // unos segundos después, cuando baja la púa.
    async function preparar(disco, i) {
        const mio = ++pedido;
        frenar();
        fuente = buscar(disco, i);
        if (fuente === undefined) {
            await deLaBanda(disco.artistId);
            if (mio !== pedido) return;
            fuente = buscar(disco, i) || null;
            avisar('listo'); // ya se sabe qué va en la pantalla, aunque el video tarde
        }
        if (fuente && fuente.mp3) {
            mp3.src = fuente.mp3;
            mp3.muted = true;
            mp3.play().then(() => { if (!quiere) { mp3.pause(); mp3.currentTime = 0; } mp3.muted = false; })
                .catch(() => { mp3.muted = false; });
        } else if (fuente) {
            const { video } = fuente;
            try {
                await prender(video);
            } catch (e) {
                if (mio === pedido) fallo('conexion');
                return;
            }
            if (mio !== pedido) return;
            if (puesto !== video || yt.getCurrentTime() > 0) {
                puesto = video;
                recien = true;
                yt.cueVideoById(video);
            }
            if (quiere) arrancar(); // la púa bajó antes de que estuviera listo
        }
        avisar('listo');
    }

    // La púa se apoyó: tiene que sonar, ahora o apenas esté listo
    function tocar() {
        quiere = true;
        if (!fuente || fuente.falla) return;
        if (fuente.mp3) {
            mp3.muted = false;
            mp3.play().catch(() => avisar('tarda'));
        } else if (yt && puesto === fuente.video) arrancar();
    }

    function frenar() {
        quiere = false;
        frenado = performance.now();
        clearTimeout(espera);
        mp3.pause();
        if (yt && [1, 3].includes(yt.getPlayerState())) yt.pauseVideo();
    }

    const conVideo = () => Boolean(fuente && fuente.video && !fuente.falla);
    const alDia = () => conVideo() && yt && puesto === fuente.video && !recien;

    return {
        pantalla, cartel, deLaBanda, buscar, preparar, tocar, frenar, conVideo,
        fuente: () => fuente,
        tiempo: () => (fuente && fuente.mp3 ? mp3.currentTime : alDia() ? yt.getCurrentTime() : 0) || 0,
        duracion: () => (fuente && fuente.mp3 ? mp3.duration : alDia() ? yt.getDuration() : 0) || 0,
        // soltando es false mientras se arrastra la barra
        irA(segundos, soltando = true) {
            if (fuente && fuente.mp3) mp3.currentTime = segundos;
            else if (conVideo() && yt) yt.seekTo(segundos, soltando);
        },
        escuchar(f) { avisar = f; }
    };
})();
