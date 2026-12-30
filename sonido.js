// ======================================================
//  EL SONIDO
// ======================================================
// De dónde sale la música de la sala. Un tema puede tener:
//   - su video oficial de YouTube, anotado en data/audio/<id de la banda>.json
//   - un mp3 propio en audio/ (con "file" en data/artists.json), que le gana al video
//   - un archivo en la carpeta de quien escucha (ver propios.js), que les gana a los dos
//
// El video se ve en la pantalla del reproductor. YouTube pide que, mientras suena, se vea
// entero, sin nada encima y de 200 x 200 píxeles como mínimo: no hay que esconderlo, taparlo
// ni achicarlo más. Y no hay que cambiar la pantalla de lugar en el documento: se corta.
//
// Acá están también el volumen, lo que se hace si falla la conexión y las teclas multimedia.

const Sonido = (() => {
    const API = 'https://www.youtube.com/iframe_api';
    const PACIENCIA = 7000;     // cuánto se espera a que arranque un tema antes de avisar
    const CORTE = 16000;        // y cuánto a que termine de cargar, antes de pedirlo otra vez
    const INTENTOS = 2;         // cuántas veces se lo vuelve a pedir sin que haga falta tocar nada
    const RELEVO = 15;          // segundos antes del final en que se carga el mp3 que sigue

    let mp3 = new Audio(), otro = new Audio(); // suena uno, y en el otro se carga el que sigue
    const pedidas = new Map();  // id de la banda → la promesa con sus videos
    const leidas = new Map();   // id de la banda → sus videos, cuando ya llegaron

    let api = null;             // la promesa del programa de YouTube
    let prendida = null;        // la promesa del reproductor listo
    let yt = null;              // el reproductor
    let puesto = null;          // el video que tiene puesto
    let cambio = '';            // se lo está cambiando, y lo que diga es todavía del anterior: 'ya' si arranca solo, 'quieto' si espera la púa
    let arrancando = false;     // se le pidió que suene y todavía no empezó
    let enCurso = null;         // [disco, i] del tema que se pidió
    let abriendo = false;       // se está abriendo un archivo de la carpeta propia: puede que el navegador pregunte
    let fuente = null;          // lo que suena: { mp3 }, { video, otra } o null si no hay nada
    let segundo = 0;            // por dónde va: ahí se retoma si hay que pedirlo de nuevo
    let pedido = 0;             // cada tema nuevo deja sin efecto al anterior
    let quiere = false;         // la púa está apoyada: tiene que sonar
    let frenado = 0;            // cuándo se lo frenó desde la sala
    let intentos = 0;
    let cargando = false;       // tiene que sonar y todavía no llegó
    let cebando = false;        // el mp3 arranca mudo dentro del clic, para que el navegador después lo deje sonar
    let alistado = null;        // el mp3 que ya está cargado en el otro
    let deAUno = false;         // el navegador solo deja sonar al que se tocó: no se pueden turnar
    let largada = 0;            // el reloj que lo hace arrancar
    let demora = 0;             // segundos que pasan desde que se pide un mp3 listo hasta que se lo escucha
    let medida = null;          // para medirla: cuándo se lo pidió, desde qué segundo y a cuál de los dos
    let queSigue = () => null;  // [disco, i] del tema que va a seguir de corrido; lo sabe sala.js
    let espera = 0, lento = 0, corte = 0, reloj = 0;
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
            // De 1000 para arriba son las bandas que solo están en la música propia (ver propios.js): no tienen videos
            pedidas.set(id, (id < 1000 ? fetch(`data/audio/${id}.json`).then(r => r.ok ? r.json() : {}) : Promise.resolve({}))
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
        if (archivo && Propios.anda(archivo)) return { mp3: Propios.es(archivo) || /^https?:\/\//i.test(archivo) ? archivo : `audio/${archivo}` };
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
                        onReady: e => { clearTimeout(tarde); yt = e.target; aplicarVolumen(); listo(yt); },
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
        const { UNSTARTED, ENDED, PLAYING, PAUSED, BUFFERING, CUED } = window.YT.PlayerState;
        if (cambio === 'quieto' ? data === CUED : data === UNSTARTED || (fuente && (yt.getVideoUrl() || '').includes(fuente.video))) cambio = '';
        clearTimeout(corte);
        clearInterval(reloj);
        if (cambio || !fuente || fuente.video !== puesto) return;
        if (data === CUED && quiere) yt.playVideo(); // la púa bajó mientras lo cambiaba
        if (data === PLAYING) {
            const pedida = arrancando;
            arrancando = false;
            calmar();
            // Lo frenaron cuando todavía estaba por arrancar
            if (!quiere && (pedida || performance.now() - frenado < 700)) { yt.pauseVideo(); return; }
            const desdeElVideo = !quiere;
            quiere = true;
            intentos = 0;
            reloj = setInterval(seguir, 400);
            acompañar(true);
            avisar(desdeElVideo ? 'sigue' : 'suena');
        } else if (data === PAUSED) {
            // Al mover la barra del video hay una pausa de un instante: esa no cuenta
            corte = setTimeout(() => { if (quiere) { quiere = false; calmar(); descansar(); avisar('pausa'); } }, 450);
        } else if (data === ENDED) {
            quiere = false;
            calmar();
            descansar();
            avisar('termina');
        } else {
            if (data === BUFFERING && quiere) vigilar();
            avisar('avanza');
        }
    }

    let vueltas = 0;
    function seguir() {
        segundo = yt.getCurrentTime() || segundo;
        mirarVolumen();
        if (++vueltas % 12 === 0) marcarPosicion();
        avisar('avanza');
    }

    function arrancar() {
        if (cambio !== 'quieto') { // si lo está preparando, arranca solo cuando avise que lo tiene
            if (yt.getPlayerState() === window.YT.PlayerState.PLAYING && !cambio) return; // ya le dieron play en el video
            arrancando = true;
            yt.playVideo();
        }
        vigilar();
    }

    // --------------------------------------------------
    //  Cuando tarda o falla
    // --------------------------------------------------
    function ponerCarga(si) {
        if (cargando === si) return;
        cargando = si;
        avisar('carga');
    }

    // Tiene que sonar y todavía no suena. Enseguida se avisa que está cargando, y si pasa mucho
    // tiempo se hace algo
    function vigilar() {
        clearTimeout(lento);
        clearTimeout(espera);
        lento = setTimeout(() => ponerCarga(true), 700);
        espera = setTimeout(impacientarse, PACIENCIA);
    }

    function calmar() {
        clearTimeout(lento);
        clearTimeout(espera);
        ponerCarga(false);
    }

    // Puede ser la conexión. Si no, es que YouTube está pasando un aviso o que el navegador pide
    // que se toque el video
    function impacientarse() {
        if (cambio) { cambio = ''; yt.playVideo(); }
        const leyendo = fuente.mp3 ? mp3.readyState < 3 : !yt || yt.getPlayerState() === window.YT.PlayerState.BUFFERING;
        if (leyendo || !navigator.onLine) { espera = setTimeout(() => fallo('conexion'), CORTE - PACIENCIA); return; }
        ponerCarga(false);
        avisar('tarda');
    }

    // Si fue la conexión se vuelve a pedir desde donde iba. Sin internet no tiene sentido insistir:
    // se espera a que vuelva
    function fallo(motivo) {
        const mio = pedido;
        clearTimeout(lento);
        clearTimeout(espera);
        puesto = null; // la próxima vez se carga de nuevo
        if (motivo === 'conexion' && !navigator.onLine) { ponerCarga(true); return; }
        if (motivo === 'conexion' && intentos < INTENTOS) {
            intentos++;
            ponerCarga(true);
            espera = setTimeout(() => { if (mio === pedido) cargar(segundo); }, 1200 * intentos);
            return;
        }
        ponerCarga(false);
        fuente = { ...fuente, falla: motivo };
        descansar();
        avisar('falla');
    }

    window.addEventListener('online', () => {
        if (!fuente || !(cargando || fuente.falla === 'conexion')) return;
        intentos = 0;
        const { falla, ...entera } = fuente;
        fuente = entera;
        cargar(segundo);
    });

    // --------------------------------------------------
    //  El mp3
    // --------------------------------------------------
    const suenaElMp3 = a => Boolean(a === mp3 && fuente && fuente.mp3 && !cebando);
    [mp3, otro].forEach(a => {
        a.addEventListener('playing', () => { if (suenaElMp3(a) && quiere) empezo(); });
        a.addEventListener('waiting', () => { if (suenaElMp3(a) && quiere) vigilar(); });
        // Lo frenó el sistema: una llamada, o que se desenchufaron los auriculares
        a.addEventListener('pause', () => { if (suenaElMp3(a) && quiere && a.paused && !a.ended) { quiere = false; calmar(); soltar(); descansar(); avisar('pausa'); } });
        a.addEventListener('ended', () => { if (a === mp3) { quiere = false; calmar(); descansar(); avisar('termina'); } });
        ['timeupdate', 'loadedmetadata'].forEach(e => a.addEventListener(e, () => { if (suenaElMp3(a)) { segundo = a.currentTime; medir(); alistar(); avisar('avanza'); } }));
        a.addEventListener('error', () => {
            if (a !== mp3 || !fuente || !fuente.mp3) return;
            if (!Propios.es(fuente.mp3)) { fallo(a.error && a.error.code === 2 ? 'conexion' : 'archivo'); return; }
            Propios.soltar(fuente.mp3); // puede que el archivo haya cambiado: se lo abre otra vez
            if (!intentos++) { cargar(segundo); return; }
            Propios.descartar(fuente.mp3);
            preparar(...enCurso, { ya: quiere, desde: segundo });
        });
    });

    function empezo() {
        calmar();
        intentos = 0;
        acompañar(true);
        avisar('suena');
    }

    function sonarMp3() {
        const mio = pedido;
        cebando = false;
        mp3.muted = mudo;
        if (!mp3.paused && mp3.readyState > 2) { empezo(); return; } // había arrancado un instante antes
        vigilar();
        medida = mp3.readyState > 3 ? [performance.now(), mp3.currentTime, mp3] : null;
        mp3.play().catch(() => { if (mio === pedido && quiere && !fuente.falla) { calmar(); avisar('tarda'); } });
    }

    // En algunos discos un tema está pegado al otro, y no tiene que haber ningún silencio entre los
    // dos. Cuando falta poco se carga el que sigue, y se lo pide un instante antes de que termine el
    // que suena: justo lo que tarda en escucharse. Eso depende de la compu y de los auriculares, así
    // que se mide con cada tema que arranca.
    function medir() {
        if (!medida || medida[2] !== mp3 || mp3.currentTime - medida[1] < .5) return;
        const tardo = (performance.now() - medida[0]) / 1000 - (mp3.currentTime - medida[1]);
        if (Math.abs(tardo) < .5) demora = demora ? demora + (tardo - demora) / 3 : tardo; // cada medida puede fallar por una centésima
        medida = null;
    }

    function alistar() {
        const falta = mp3.duration - mp3.currentTime;
        if (!quiere || deAUno || !(falta < RELEVO)) return;
        const sigue = queSigue(), proxima = sigue && buscar(...sigue), cual = (proxima && proxima.mp3) || null;
        if (cual !== alistado) {
            const url = cual && Propios.abrir(cual);
            if (url && url.then) { url.catch(() => {}); return; } // en el próximo aviso ya está abierto
            soltar();
            alistado = cual;
            if (cual) otro.src = url;
        }
        if (!cual || falta > 1 || largada) return;
        largada = setTimeout(() => {
            if (!quiere || mp3.paused || mp3.duration - mp3.currentTime > .3) { largada = 0; return; } // lo movieron
            otro.muted = mudo;
            medida = [performance.now(), 0, otro];
            otro.play().catch(e => { deAUno = e.name === 'NotAllowedError'; });
        }, Math.max(0, falta - (demora || .06)) * 1000);
    }

    function soltar() {
        clearTimeout(largada);
        largada = 0;
        medida = null;
        if (otro.paused) return;
        otro.pause();
        otro.currentTime = 0;
    }

    // El que sigue pasa a ser el que suena
    function relevar() {
        clearTimeout(largada);
        largada = 0;
        alistado = null;
        [mp3, otro] = [otro, mp3];
        otro.pause();
    }

    // --------------------------------------------------
    //  El volumen
    // --------------------------------------------------
    // Vale para la música y para el ruido de la púa, y queda guardado. En el celular no se toca:
    // para eso están los botones del aparato, y el iPhone ni siquiera deja cambiarlo desde acá.
    const prueba = new Audio();
    prueba.volume = .5;
    const esIphone = prueba.volume !== .5;
    const conVolumen = !esIphone && window.matchMedia('(hover: hover)').matches;
    let nivel = 1, mudo = false, tocado = 0;
    try {
        const v = localStorage.getItem('rockify.volumen');
        if (conVolumen && v !== null && v >= 0 && v <= 1) nivel = Number(v);
        mudo = conVolumen && localStorage.getItem('rockify.mudo') === 'si';
    } catch (e) { /* sin permiso para guardar */ }

    function aplicarVolumen() {
        if (!conVolumen) return;
        tocado = performance.now();
        mp3.volume = otro.volume = nivel;
        mp3.muted = mudo || cebando;
        otro.muted = mudo;
        Pua.nivel(mudo ? 0 : nivel);
        if (!yt) return;
        yt.setVolume(Math.round(nivel * 100));
        if (mudo) yt.mute(); else yt.unMute();
    }
    aplicarVolumen();

    function ponerVolumen(v, callado = false) {
        nivel = Math.max(0, Math.min(1, v));
        mudo = callado;
        try {
            localStorage.setItem('rockify.volumen', nivel);
            localStorage.setItem('rockify.mudo', mudo ? 'si' : 'no');
        } catch (e) { /* idem */ }
        aplicarVolumen();
        avisar('volumen');
    }

    // También se lo puede cambiar en el propio video
    function mirarVolumen() {
        if (!conVolumen || performance.now() - tocado < 1500) return;
        const v = yt.getVolume() / 100, callado = Boolean(yt.isMuted());
        if (v >= 0 && (Math.abs(v - nivel) > .015 || callado !== mudo)) ponerVolumen(v, callado); // recién puesto, todavía no lo dice
    }

    // --------------------------------------------------
    //  Las teclas multimedia y la pantalla de bloqueo
    // --------------------------------------------------
    // El sistema muestra el tema y obedece a sus teclas según quién está sonando, y acá suena el
    // recuadro de YouTube, que no sabe de discos. Por eso la página acompaña con un audio en
    // silencio: así se ven el tema, la banda y la tapa, y andan "siguiente" y "anterior".
    // En el celular, con la página escondida, no: YouTube no permite escuchar un video que no se ve.
    const sesion = 'mediaSession' in navigator && !esIphone ? navigator.mediaSession : null;
    const conDedo = window.matchMedia('(pointer: coarse)');
    const fondo = new Audio();
    fondo.loop = true;
    let ficha = null, teclas = {};

    // Diez segundos de nada: en un wav de 8 bits, el silencio es 128
    function silencio() {
        const f = 8000, largo = f * 10, b = new ArrayBuffer(44 + largo), v = new DataView(b);
        const texto = (donde, t) => [...t].forEach((c, i) => v.setUint8(donde + i, c.charCodeAt(0)));
        texto(0, 'RIFF'); v.setUint32(4, 36 + largo, true); texto(8, 'WAVEfmt '); v.setUint32(16, 16, true);
        [[20, 1], [22, 1], [32, 1], [34, 8]].forEach(([donde, x]) => v.setUint16(donde, x, true));
        v.setUint32(24, f, true); v.setUint32(28, f, true); texto(36, 'data'); v.setUint32(40, largo, true);
        new Uint8Array(b, 44).fill(128);
        return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
    }

    const apartado = () => document.hidden && conDedo.matches && conVideo();

    function acompañar(si) {
        if (!sesion) return;
        if (si && fuente && fuente.video && !apartado()) {
            if (!fondo.src) fondo.src = silencio();
            fondo.play().catch(() => {});
        } else fondo.pause();
        sesion.playbackState = si ? 'playing' : 'paused';
        marcarPosicion();
    }

    // Recién después de que frena el video: si no, el sistema se queda mostrando a YouTube
    const descansar = () => setTimeout(() => { if (!quiere) acompañar(false); }, 700);

    function marcarPosicion() {
        const largo = duracion();
        if (!sesion || !sesion.setPositionState || !largo || !isFinite(largo)) return;
        sesion.setPositionState({ duration: largo, playbackRate: 1, position: Math.min(largo, tiempo()) });
    }

    function presentar() {
        if (!sesion) return;
        const fuera = apartado();
        sesion.metadata = ficha && !fuera ? new MediaMetadata({
            title: ficha.titulo, artist: ficha.artista, album: ficha.disco,
            artwork: [{ src: new URL(ficha.tapa, document.baseURI).href }]
        }) : null;
        Object.entries(teclas).forEach(([tecla, f]) => {
            try { sesion.setActionHandler(tecla, fuera ? null : f); } catch (e) { /* este navegador no la conoce */ }
        });
    }

    document.addEventListener('visibilitychange', () => {
        if (!sesion || !conDedo.matches || !fuente) return;
        if (document.hidden && conVideo()) { fondo.removeAttribute('src'); fondo.load(); } else if (quiere) acompañar(true);
        presentar();
    });

    // --------------------------------------------------
    //  Lo que usa la sala
    // --------------------------------------------------
    // Deja listo un tema. Hay que llamarla dentro del clic: así el navegador deja que suene
    // unos segundos después, cuando baja la púa. Con ya no hay púa que esperar: suena apenas llega.
    async function preparar(disco, i, { ya = false, desde = 0 } = {}) {
        const mio = ++pedido;
        enCurso = [disco, i];
        abriendo = false;
        intentos = 0;
        clearTimeout(corte); // la pausa del tema anterior no frena a este
        segundo = desde;
        if (sesion && !fondo.src) { // para que después lo dejen acompañar
            fondo.src = silencio();
            fondo.play().then(() => { if (!quiere) fondo.pause(); }).catch(() => {});
        }
        fuente = buscar(disco, i);
        const listo = Boolean(ya && !desde && alistado && fuente && fuente.mp3 === alistado && !otro.error && !deAUno);
        // De un video a otro no se frena: se cambia, y así no queda silencio en el medio
        if (listo) { calmar(); relevar(); } else if (ya && fuente && fuente.video) { calmar(); soltar(); mp3.pause(); } else frenar();
        quiere = ya;
        if (fuente === undefined) {
            await deLaBanda(disco.artistId);
            if (mio !== pedido) return;
            fuente = buscar(disco, i) || null;
            avisar('listo'); // ya se sabe qué va en la pantalla, aunque el video tarde
        }
        if (fuente) await cargar(desde, listo);
        else if (Propios.es(disco.temas[i].archivo)) { fuente = { mp3: disco.temas[i].archivo }; fallo('archivo'); }
        else avisar('listo');
    }

    // Pone el video o el mp3 desde un segundo, salvo que ya esté listo. Si la púa ya bajó, además lo hace sonar
    async function cargar(desde, listo = false) {
        const mio = pedido, { video } = fuente;
        if (quiere) vigilar();
        if (!video) {
            const url = listo || Propios.abrir(fuente.mp3);
            if (url.then) {
                abriendo = true;
                calmar();
                mp3.removeAttribute('src');
                mp3.load();
                const demorada = setTimeout(() => { if (Propios.preguntando()) avisar('pregunta'); else ponerCarga(true); }, 700);
                const abierta = await url.catch(() => null);
                clearTimeout(demorada);
                if (mio !== pedido) return;
                calmar();
                if (!abierta) return preparar(...enCurso, { ya: quiere, desde }); // queda el video, si lo tiene
                abriendo = false;
                mp3.src = abierta;
            } else if (!listo) mp3.src = url;
            if (desde) mp3.currentTime = desde;
            if (quiere) sonarMp3();
            else {
                cebando = mp3.muted = true;
                const cebado = () => { if (mio !== pedido || !cebando) return; cebando = false; mp3.pause(); mp3.currentTime = desde; mp3.muted = mudo; };
                mp3.play().then(cebado, cebado);
            }
            avisar('listo');
            return;
        }
        try {
            await prender(video);
        } catch (e) {
            if (mio === pedido) fallo('conexion');
            return;
        }
        if (mio !== pedido) return;
        const mismo = puesto === video, moverlo = desde || yt.getCurrentTime() > 0;
        if (quiere && mismo) {
            if (moverlo) yt.seekTo(desde, true);
            arrancando = true;
            yt.playVideo();
        } else if (quiere) {
            [puesto, cambio, arrancando] = [video, 'ya', true];
            yt.loadVideoById({ videoId: video, startSeconds: desde });
        } else if (!mismo || moverlo) {
            [puesto, cambio] = [video, 'quieto'];
            yt.cueVideoById({ videoId: video, startSeconds: desde });
        }
        avisar('listo');
    }

    // La púa se apoyó: tiene que sonar, ahora o apenas esté listo
    function tocar() {
        quiere = true;
        clearTimeout(corte); // si era una pausa, ya se arrepintió
        if (!fuente || fuente.falla || abriendo) return;
        if (fuente.mp3) sonarMp3();
        else if (yt && puesto === fuente.video) arrancar();
        else vigilar();
    }

    function frenar() {
        quiere = false;
        frenado = performance.now();
        calmar();
        soltar();
        mp3.pause();
        if (yt && (arrancando || [1, 3].includes(yt.getPlayerState()))) yt.pauseVideo();
        descansar();
    }

    const conVideo = () => Boolean(fuente && fuente.video && !fuente.falla);
    const alDia = () => conVideo() && yt && puesto === fuente.video && !cambio;
    const tiempo = () => (fuente && fuente.mp3 ? mp3.currentTime : alDia() ? yt.getCurrentTime() : 0) || 0;
    const duracion = () => (fuente && fuente.mp3 ? mp3.duration : alDia() ? yt.getDuration() : 0) || 0;

    return {
        pantalla, cartel, deLaBanda, buscar, preparar, tocar, frenar, conVideo, tiempo, duracion,
        fuente: () => fuente,
        cargando: () => cargando,
        // soltando es false mientras se arrastra la barra
        irA(s, soltando = true) {
            if (fuente && fuente.mp3) { soltar(); mp3.currentTime = s; }
            else if (alDia()) yt.seekTo(s, soltando);
            else return;
            segundo = s;
            if (soltando) setTimeout(marcarPosicion, 300);
        },

        conVolumen, ponerVolumen,
        nivel: () => (mudo ? 0 : nivel),
        // El silencio guarda el volumen que había. Si estaba en cero, vuelve a la mitad
        silenciar() { ponerVolumen(mudo || nivel ? nivel : .5, !mudo && nivel > 0); },

        // Para que el tema que sigue de corrido no haga ningún silencio
        alSeguir(f) { queSigue = f; },
        // Lo que se ve en el sistema, y qué hacen sus teclas: { play, pause, nexttrack… }
        presentar(nueva) { ficha = nueva; presentar(); },
        obedecer(nuevas) { teclas = nuevas; },
        escuchar(f) { avisar = f; }
    };
})();
