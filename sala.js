// ======================================================
//  LA SALA DE ESCUCHA
// ======================================================
// El reproductor del sitio. Al poner un disco se abre un lugar en 3D: el vinilo
// sale de la funda, vuela al tocadiscos y baja la púa. El lugar lo elige quien
// escucha y queda guardado en el navegador. Los lugares están en escenas.js; los
// surcos, la etiqueta y el ruido de la púa, en vinilo.js; el brazo, en brazo.js; la música y
// la pantalla donde se ven los videos, en sonido.js; qué tema sigue, en cola.js.
//
// Vive afuera de las páginas: al pasar de una a otra (ver rutas.js) la música no se corta.
//
// Tiene dos formas. Abierta ocupa toda la ventana: el video se ve en una tele chica apoyada en
// la mesa, y los temas están escritos a mano en una hoja pegada en la pared, que se puede traer
// adelante. Al salir queda solo el reproductor, como una ventanita en la esquina.
// La pantalla de la tele es siempre el mismo nodo, y lo que cambia es dónde la pone el CSS: si
// se moviera de lugar en el documento, se cortaría la música.
// Un tema que tiene su archivo no necesita pantalla: no hay tele, y en ese lugar de la mesa hay
// cosas del cuarto (adornar, en escenas.js). Lo demás está donde siempre.
//
// El cuarto, la mesa, la tele y lo que va en su lugar son fotos. Lo que se mueve (la funda, el
// disco, el plato y el brazo) está en 3D, visto con la misma cámara con que se sacaron esas fotos.
//
// Un "disco" es { clave, artistId, albumIndex, artista, titulo, anio, tapa, temas }.
// clave lo identifica (sirve para saber si ya está puesto) y temas es
// [{ titulo, archivo }], con archivo en null si no hay mp3.

const Sala = (() => {
    const CLAVE = 'rockify.lugar', ULTIMO = 'rockify.ultimo';
    const POR_DEFECTO = 'pieza';
    const movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Medidas del tocadiscos, en unidades del mundo 3D. El centro del plato y el
    // eje del brazo se miden desde el centro de la tapa del equipo.
    const EQUIPO = { alto: 46, plato: 14, centro: { x: -58, z: 0 }, eje: { x: 166, z: -118 }, brazo: 240 };
    const VUELTA = 1800; // 33 1/3 rpm
    const ALZADO = 4, APOYADO = -2.8; // grados del brazo en el aire y sobre el surco

    // Las cámaras de las fotos de la mesa: son las VISTAS de tools/estudio/fotos.js, y si
    // cambia una hay que cambiar la otra. ojo es la altura desde donde se mira; foto, lo
    // que abarca la imagen; borde, dónde termina la mesa atrás. Donde la funda no entra al
    // lado del tocadiscos, presenta es dónde se la ve mientras sale el disco. adorno es lo que
    // abarca la foto de las cosas que van donde estaría la tele, y atril, dónde queda la funda
    // cuando la tele no la esconde (FUNDA_A_LA_VISTA, en tools/estudio/adornos.js).
    const VISTAS = {
        ancha: { inclinacion: 32, ojo: 221, foto: { x: -960, y: -340, w: 1920, h: 710 }, borde: -133,
            adorno: { x: 200, y: -420 }, funda: { x: -400, y: -162, z: -70, ry: 6 }, equipo: { x: 0, z: 4 }, salida: { x: 222, y: -34 } },
        alta: { inclinacion: 34, ojo: 300, foto: { x: -400, y: -400, w: 800, h: 850 }, borde: -275,
            adorno: { x: -330, y: -430 }, atril: { x: -125, y: -162, z: -372, ry: 0 }, presenta: { x: 0, y: -160, z: -150, ry: 0 }, equipo: { x: 0, z: 8 }, salida: { x: 0, y: -206 } }
    };
    const ACOSTADO = { presenta: { x: 6, y: -165, z: -50, ry: 4 }, salida: { x: 130, y: -120 } };
    // El frente del atril, que tapa el pie de la funda
    const ATRIL = { x: -496, y: -66, w: 216, h: 40 };
    // La foto de la tele (tools/estudio/teles.js): el video mide 272 x 204, y alrededor están
    // la tele y su sombra. YouTube pide 200 px de alto como mínimo: por eso no baja de .985
    const TELE = { w: 272, h: 204, izq: 84, sup: 106, ancho: 440, alto: 414, minimo: .985 };
    const HOJA = ESCENAS.HOJA;                          // la hoja de la pared: dónde está y cuánto mide
    const MEDIO = { x: 565, y: 102, w: 470, h: 276 };  // la parte de la pared que tiene que quedar a la vista

    let caja = null;           // todo el reproductor
    let abierta = false;       // está en la sala; si no, queda en la esquina
    const n = {};              // nodos internos
    let disco = null;          // el disco cargado
    let vestido = null;        // el disco y el lado que muestran la funda y el vinilo
    let ladoPuesto = 'A';      // el que está hacia arriba
    let vuelta = null;         // la promesa del disco dándose vuelta
    let ambiente = null;       // lo que muestra el fondo: lugar, disco y tamaño
    let sinTele = false;       // el tema tiene su archivo: donde estaría la tele hay otras cosas
    let pedido = 0;            // el último cambio de fondo pedido
    let tema = 0;
    let lugar = leerLugar();
    let turno = 0;             // cada acción nueva invalida las animaciones viejas
    let sonando = false;       // el plato gira y la púa está apoyada
    let puesto = false;        // el vinilo está en el plato
    let enPausa = false;       // lo frenó quien escucha
    let terminado = false;     // sonó hasta el final y el brazo volvió solo
    let guardada = false;      // afuera de la sala, con la música en pausa, la pantalla se va
    let mostrada = false;      // la funda está adelante, donde se la ve bien
    let prendida = false;      // la tele: desde que baja la púa hasta que se cambia o termina el tema
    let listado = null;        // el disco que muestran las listas
    let cartelPuesto = '';     // lo que dice la pantalla cuando no hay video
    let arrastra = false;      // están moviendo la barra de avance
    let solo = false;          // el tema empezó solo, después del anterior
    let volviendo = false;     // o tocaron "anterior"
    let fallidos = 0;          // cuántos seguidos no se pudieron escuchar
    let deAntes = null;        // lo que quedó de otra visita: { va, largo }, hasta que vuelve a sonar
    let anotado = 0;           // cuándo se guardó por última vez por dónde va
    let otras = null;          // las otras pestañas del sitio
    let giros = [];
    let velocidad = 0;
    let rampa = 0;
    let vecinos = () => [];    // los otros discos de la banda; lo define script.js
    let alElegirVecino = () => {};

    // --------------------------------------------------
    //  Lugar elegido
    // --------------------------------------------------
    function leerLugar() {
        try {
            const guardado = localStorage.getItem(CLAVE);
            if (guardado && ESCENAS[guardado]) return guardado;
        } catch (e) { /* sin permiso para guardar: se usa el de siempre */ }
        return POR_DEFECTO;
    }

    function guardarLugar() {
        try { localStorage.setItem(CLAVE, lugar); } catch (e) { /* idem */ }
        document.dispatchEvent(new CustomEvent('lugar-elegido', { detail: lugar }));
    }

    // --------------------------------------------------
    //  Armado
    // --------------------------------------------------
    function crear() {
        caja = document.createElement('section');
        caja.className = 'sala';
        caja.hidden = true;
        caja.innerHTML = `
            <div class="sala-vista">
            <div class="sala-fondo"></div>
            <div class="sala-escenario" aria-hidden="true">
                <img class="mesa-foto" alt="" decoding="sync">
                <div class="mundo"></div>
                <div class="adorno"></div>
                <i class="tele-luz"></i>
                <img class="tele-foto" alt="" decoding="sync">
                <div class="mundo">
                    <div class="despertador"></div>
                    <div class="funda">
                        <div class="funda-atras"></div>
                        <div class="funda-interior"></div>
                        <div class="funda-canto"></div>
                        <div class="funda-frente"><img alt=""></div>
                    </div>
                    <div class="equipo">
                        <div class="equipo-tapa">
                            <div class="plato"><div class="plato-cara"></div><i class="eje"></i><i class="eje"></i></div>
                            <div class="disco-sombra"></div>
                            <div class="estrobo"></div>
                            <div class="brazo-sombra"></div>
                            <div class="brazo"><div class="brazo-foto"></div></div>
                        </div>
                    </div>
                    <div class="disco">
                        <div class="disco-brillo reverso"></div>
                        <canvas class="disco-reverso"></canvas>
                        <div class="disco-canto"></div>
                        <div class="disco-giro"><canvas></canvas></div>
                        <div class="disco-brillo"></div>
                    </div>
                </div>
                <div class="atril-frente"></div>
            </div>
            <div class="sala-luz"></div>
            </div>

            <div class="sala-arriba">
                <button type="button" class="sala-boton con-texto sala-cerrar" aria-label="Volver a la página" title="Volver a la página. La música sigue"><i class="fas fa-chevron-left"></i><span>Volver</span></button>
                <div class="lugares" role="radiogroup" aria-label="Dónde lo escuchás"></div>
                <button type="button" class="sala-boton con-texto sala-pua" data-hacer="pua" aria-pressed="true" title="El ruido de la púa sobre el vinilo"><i class="fas fa-record-vinyl"></i><span>Púa</span></button>
            </div>

            <span class="sala-girando" aria-hidden="true"><img alt=""></span>
            <div class="sala-abajo">
            <div class="sala-datos">
                <strong class="sala-tema"><span></span></strong>
                <span class="sala-aviso" role="status"></span>
                <span class="sala-de"><span></span><small hidden title="La del disco no está en YouTube">Otra versión</small></span>
            </div>
            <div class="sala-avance"><input type="range" min="0" max="1000" value="0" aria-label="Avance del tema"><time>0:00</time><time>0:00</time></div>
            <div class="sala-controles">
                <button type="button" class="sala-boton sala-modo" data-hacer="aleatorio" aria-label="Aleatorio" title="Aleatorio"><i class="fas fa-random"></i></button>
                <button type="button" class="sala-boton" data-hacer="anterior" aria-label="Tema anterior"><i class="fas fa-step-backward"></i></button>
                <button type="button" class="sala-boton sala-play" data-hacer="alternar" aria-label="Pausar"><i class="fas fa-pause"></i></button>
                <button type="button" class="sala-boton sala-siguiente" data-hacer="siguiente" aria-label="Tema siguiente"><i class="fas fa-step-forward"></i></button>
                <button type="button" class="sala-boton sala-modo" data-hacer="repetir"><i class="fas fa-repeat"></i></button>
            </div>
            <div class="sala-derecha">
                <div class="sala-volumen">
                    <button type="button" class="sala-boton" data-hacer="silenciar"><i class="fas fa-volume-up"></i></button>
                    <span><input type="range" min="0" max="100" aria-label="Volumen"></span>
                </div>
                <button type="button" class="sala-nota" data-hacer="lista" aria-label="Ver los temas y los otros discos" aria-expanded="false" aria-controls="sala-panel"><b>Temas</b><span></span></button>
            </div>
            </div>

            <div class="sala-panel" id="sala-panel" data-ver="temas">
                <div class="sala-solapas" role="tablist">
                    <button type="button" role="tab" data-solapa="temas">Temas <small></small></button>
                    <button type="button" role="tab" data-solapa="discos">Otros discos <small></small></button>
                    <button type="button" class="panel-cerrar" data-hacer="lista" aria-label="Dejar la hoja en su lugar"><i class="fas fa-times"></i></button>
                </div>
                <div class="sala-mezcla">
                    <button type="button" data-hacer="aleatorio"><i class="fas fa-random"></i><span>Mezclar</span></button>
                    <button type="button" data-hacer="repetir"><i class="fas fa-repeat"></i><span></span></button>
                </div>
                <ol class="sala-temas"></ol>
                <div class="sala-discos"></div>
            </div>

            <button type="button" class="sala-boton sala-volver" data-hacer="volver" aria-label="Volver a la sala" title="Volver a la sala"><i class="fas fa-expand-alt"></i></button>
            <button type="button" class="sala-boton sala-sacar" data-hacer="sacar" aria-label="Sacar el disco" title="Sacar el disco"><i class="fas fa-times"></i></button>`;
        caja.append(Sonido.pantalla);
        document.body.append(caja);

        const q = s => caja.querySelector(s);
        Object.assign(n, {
            vista: q('.sala-vista'), fondo: q('.sala-fondo'), escenario: q('.sala-escenario'), mesa: q('.mesa-foto'), tele: q('.tele-foto'), luzDeTele: q('.tele-luz'), adorno: q('.adorno'), trastienda: q('.mundo'), mundo: q('.tele-foto + .mundo'), atril: q('.atril-frente'),
            despertador: q('.despertador'), funda: q('.funda'), tapa: q('.funda-frente img'), interior: q('.funda-interior'), equipo: q('.equipo'),
            brazo: q('.brazo'), brazoSombra: q('.brazo-sombra'), disco: q('.disco'), giro: q('.disco-giro'), lienzo: q('.disco-giro canvas'),
            reverso: q('.disco-reverso'), sombra: q('.disco-sombra'), plato: q('.plato-cara'), pua: q('.sala-pua'),
            lugares: q('.lugares'), nota: q('.sala-nota'), renglones: q('.sala-nota span'), panel: q('.sala-panel'), temas: q('.sala-temas'), discos: q('.sala-discos'), girando: q('.sala-girando img'),
            tema: q('.sala-tema'), titulo: q('.sala-tema span'), de: q('.sala-de span'), otra: q('.sala-de small'), aviso: q('.sala-aviso'), play: q('.sala-play'),
            barra: q('.sala-avance input'), va: q('.sala-avance time'), largo: q('.sala-avance time + time'), volver: q('.sala-volver'),
            aleatorio: caja.querySelectorAll('[data-hacer="aleatorio"]'), repetir: caja.querySelectorAll('[data-hacer="repetir"]'), repite: q('.sala-mezcla [data-hacer="repetir"] span'), siguiente: q('.sala-siguiente'), silenciar: q('[data-hacer="silenciar"]'), volumen: q('.sala-volumen input')
        });
        caja.classList.toggle('sin-volumen', !Sonido.conVolumen);

        n.lugares.innerHTML = Object.entries(ESCENAS).map(([id, e]) =>
            `<button type="button" role="radio" data-lugar="${id}" aria-checked="false">${e.nombre}</button>`).join('');

        // El plato y el disco giran juntos; la velocidad sube y baja de a poco. El disco
        // está apenas alabeado, como cualquiera que tenga sus años
        giros = [[n.giro, ' rotateX(.35deg)'], [n.plato, '']].map(([nodo, alabeo]) => {
            const a = nodo.animate([{ transform: `rotate(0deg)${alabeo}` }, { transform: `rotate(360deg)${alabeo}` }], { duration: VUELTA, iterations: Infinity });
            a.pause();
            return a;
        });

        conectar();
        marcarPua();
        pintarVolumen();
    }

    function conectar() {
        caja.addEventListener('click', e => {
            const lug = e.target.closest('button[data-lugar]'); // la sala también tiene data-lugar
            const hacer = e.target.closest('[data-hacer]');
            const solapa = e.target.closest('[data-solapa]');
            const fila = e.target.closest('[data-tema]');
            const otro = e.target.closest('[data-vecino]');
            if (lug) elegirLugar(lug.dataset.lugar);
            else if (hacer) acciones[hacer.dataset.hacer]();
            else if (solapa) mostrarSolapa(solapa.dataset.solapa);
            else if (fila) elegirTema(Number(fila.dataset.tema));
            else if (otro) {
                cerrarLista(); // el cambio de disco se tiene que ver
                alElegirVecino(disco.artistId, Number(otro.dataset.vecino));
            } else if (e.target.closest('.sala-cerrar')) salir();
            else if (caja.classList.contains('con-lista') && !e.target.closest('.sala-panel, .sala-abajo, .sala-arriba')) cerrarLista(); // tocó el cuarto
            else if (!abierta && e.target.closest('.sala-datos, .sala-girando')) acciones.volver();
            else if (e.detail && e.target.matches('input')) e.target.blur(); // movida con el mouse: las flechas vuelven a cambiar de tema
        });

        // Flechas dentro del selector de lugares, como en cualquier grupo de opciones
        n.lugares.addEventListener('keydown', e => {
            const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            if (!paso) return;
            e.preventDefault();
            e.stopPropagation();
            const ids = Object.keys(ESCENAS);
            elegirLugar(ids[(ids.indexOf(lugar) + paso + ids.length) % ids.length]);
            n.lugares.querySelector('[aria-checked="true"]').focus();
        });

        document.addEventListener('keydown', e => {
            if (!abierta) return;
            if (e.key === 'Escape') { e.preventDefault(); if (!cerrarLista()) salir(); return; }
            if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); alternar(); }
            else if (e.ctrlKey || e.metaKey || e.altKey) return;
            else if ((e.key === 'm' || e.key === 'M') && Sonido.conVolumen) Sonido.silenciar();
            else if (e.target.matches('input')) return; // las flechas mueven esa barra
            else if (e.key === 'ArrowRight') siguiente();
            else if (e.key === 'ArrowLeft') anterior();
            else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && Sonido.conVolumen && !e.target.closest('.sala-panel')) {
                e.preventDefault();
                Sonido.ponerVolumen(Sonido.nivel() + (e.key === 'ArrowUp' ? .05 : -.05));
            }
        });

        window.addEventListener('popstate', () => { if (abierta) ocultar(); });
        let espera;
        new ResizeObserver(() => {
            if (!abierta || !n.vista.clientHeight) return;
            acomodar();
            clearTimeout(espera);
            espera = setTimeout(() => { if (abierta) ambientar(); }, 200); // puede hacer falta otra foto
        }).observe(n.vista);
        window.addEventListener('resize', () => { if (disco && !abierta) medirTitulo(); });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) { Pua.levantar(); terminarTodas(); } else if (abierta && sonando) Pua.apoyar(tieneAudio());
        });
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) caja.addEventListener('pointermove', mirar);
        setInterval(() => { if (abierta) ponerHora(); }, 5000);

        Sonido.escuchar(suceso => { if (disco) sucesos[suceso](); });
        Sonido.alSeguir(() => {
            const proximo = disco && Cola.repetir() !== 'tema' ? Cola.proximo() : undefined;
            return proximo !== undefined && (!abierta || deCorrido(proximo)) ? [disco, proximo] : null;
        });
        Sonido.cartel.addEventListener('click', e => { if (e.target.closest('button')) irA(tema); });
        const correr = soltando => {
            const parte = n.barra.value / 1000;
            if (deAntes && !Sonido.duracion()) { deAntes.va = deAntes.largo * parte; pintarAvance(); return; }
            arrastra = !soltando;
            Sonido.irA(Sonido.duracion() * parte, soltando);
        };
        n.barra.addEventListener('input', () => correr(false));
        n.barra.addEventListener('change', () => correr(true));
        n.volumen.addEventListener('input', () => Sonido.ponerVolumen(n.volumen.value / 100));

        // Las teclas del teclado, los auriculares y la pantalla de bloqueo
        const frenar = () => { if (sonando) alternar(); }, saltar = s => Sonido.irA(entre(0, Sonido.tiempo() + s, Sonido.duracion()));
        Sonido.obedecer({
            play: () => { if (!sonando) alternar(); }, pause: frenar, stop: frenar, nexttrack: siguiente, previoustrack: anterior,
            seekto: d => Sonido.irA(d.seekTime), seekbackward: d => saltar(-(d.seekOffset || 10)), seekforward: d => saltar(d.seekOffset || 10)
        });
        window.addEventListener('pagehide', anotarUltimo);

        // Si empieza a sonar en otra pestaña, acá se frena
        if ('BroadcastChannel' in window) {
            otras = new BroadcastChannel('rockify');
            otras.onmessage = frenar;
        }
    }

    // Lo que va pasando con la música, también cuando la manejan desde el propio video
    const sucesos = {
        listo: () => { pintarSonido(); pintarEstado(); pintarAvance(); },
        avanza: () => { pintarAvance(); if (sonando && performance.now() - anotado > 5000) anotarUltimo(); },
        suena: () => {
            fallidos = 0;
            deAntes = null;
            avisarAudio();
            pintarAvance();
            anotarUltimo();
            if (otras) otras.postMessage('suena');
        },
        carga: () => pintarCarga(),
        volumen: () => pintarVolumen(),
        tarda: () => avisar(Sonido.conVideo() ? 'Tocá play en el video' : 'Tocá play otra vez'), // los avisos, cortos: tienen que entrar en la esquina
        falla: () => { pintarEstado(); pintarAvance(); pasarDeLargo(); },
        pausa: () => { if (sonando) alternar(); },
        sigue: () => { if (enPausa) alternar(); },
        termina: () => seguirSolo()
    };

    // Ángulo del brazo para que la púa caiga a cierta distancia del centro
    function anguloPara(radio) {
        const dx = EQUIPO.centro.x - EQUIPO.eje.x, dz = EQUIPO.centro.z - EQUIPO.eje.z;
        const d = Math.hypot(dx, dz), L = EQUIPO.brazo;
        const alCentro = Math.atan2(-dx, dz);
        const abertura = Math.acos((L * L + d * d - radio * radio) / (2 * L * d));
        return (alCentro - abertura) * 180 / Math.PI;
    }

    function anguloActual() {
        const total = disco ? disco.temas.length : 1, { va, largo } = porDonde();
        const avance = largo ? Math.min(.999, va / largo) : 0.06;
        return anguloPara(Vinilo.radioDelTema(total, tema + avance));
    }

    // --------------------------------------------------
    //  Posiciones en el espacio
    // --------------------------------------------------
    // La ventana puede ser ancha, alta (el celular parado) o baja (el celular acostado)
    const formaDe = (w, h) => w / h < 1.05 ? 'alta' : h < 440 || w < 860 ? 'baja' : 'ancha';
    const entre = (minimo, x, maximo) => Math.max(minimo, Math.min(maximo, x));

    // Dónde va cada cosa. Todo sale del tamaño de la ventana, así que se calcula una sola vez
    let medido = { clave: '' };
    function medidas() {
        const w = n.vista.clientWidth, h = n.vista.clientHeight, clave = [w, h, lugar, sinTele].join();
        if (medido.clave !== clave) medido = { clave, w, h, ...calcular(w, h, formaDe(w, h)) };
        return medido;
    }

    // s es la escala de la mesa y t la de la tele, que no puede ser más chica que lo que pide
    // YouTube. centro y cy, el punto de la mesa donde está parado el tocadiscos. De la tele, x e
    // y son el centro de la pantalla, y desde ahí hasta donde se apoya hay 156 t.
    function calcular(w, h, forma) {
        const arriba = forma === 'baja' ? 48 : 56;
        const abajo = forma === 'ancha' ? 84 : forma === 'baja' ? 64 : h > 700 ? 150 : h > 600 ? 92 : 72;
        const comun = { forma, arriba, abajo }, aire = Math.min(28, w * .02), alto = h - arriba - abajo;

        if (lugar === 'tapa') { // la tapa con el vinilo asomado, y la tele al lado (o arriba, en el celular)
            const plano = { ...comun, inclinacion: 0, ojo: 0, funda: { x: -78, y: 0, z: 0, ry: 0 }, salida: { x: 158, y: 0 } };
            if (forma === 'alta') {
                const t = Math.max(TELE.minimo, Math.min((w - 10) / 320, (alto - 250) / 311, 1.5)), pie = arriba - 6 + 311 * t, libre = h - abajo - pie - 18;
                const s = Math.min((w - 28) / 456, libre / 300);
                return { ...plano, s, centro: w / 2, cy: pie + 14 + libre / 2, tele: { x: w / 2, y: pie - 156 * t, t }, piso: pie - 40 * t };
            }
            const t = forma === 'baja' ? Math.max(TELE.minimo, Math.min(1.3, (h - 14) / 330)) : Math.max(1, Math.min(1.7, alto / 400, w / 1100));
            const s = Math.min((w - 2 * aire - 320 * t - 34) / 456, (alto - 16) / 300, 1.12 * t), ancho = 456 * s + 34 + 320 * t, izq = (w - ancho) / 2;
            const pie = forma === 'baja' ? h - 12 : arriba + alto / 2 + 150 * s;
            const cy = forma === 'baja' ? arriba + alto / 2 : pie - 150 * s;
            return { ...plano, s, centro: izq + 228 * s, cy, tele: { x: izq + 456 * s + 34 + 160 * t, y: Math.max(pie - 156 * t, 102 * t + 3), t }, piso: (forma === 'baja' ? cy + 150 * s : pie) - 40 * t };
        }

        if (forma === 'alta') { // la tele atrás del tocadiscos y, atrás de la tele, la funda
            const v = VISTAS.alta, libre = alto + 8, s0 = Math.min((w - 8) / 490, 1.6);
            const t = Math.max(TELE.minimo, Math.min((w - 10) / 320, (libre - 222 * s0) / 311, w > 600 ? s0 : 1.4 * s0));
            const s = Math.max(.42, Math.min(s0, (libre - 311 * t) / 222)), cy = h - abajo - 72 * s, centro = w / 2;
            const pie = Math.max(cy - 150 * s, arriba - 8 + 311 * t), x = Math.min(w - 8 - 160 * t, centro + 44 * s);
            const apretada = pie > cy - 130 * s; // no entran los dos: la tele queda por delante del tocadiscos
            // La funda asoma por la izquierda de la tele. Sin la tele está entera a la vista, en su atril
            const f = .87 * s, funda = sinTele ? v.atril : { x: (Math.max(8, x - 158 * t - 130 * s) - centro) / f + 150, y: -162, z: -372, ry: 0 };
            // De la pared se ve lo que está arriba de la tele
            const g = Math.max(w / 1600, h / 900) * 1.02, borde = cy + v.borde * s;
            return { ...comun, ...v, s, cy, centro, funda, apretada: apretada && !sinTele, afuera: sinTele ? undefined : -(centro / s) - 190, tele: { x, y: pie - 156 * t, t }, pared: { g, x: centro - 800 * g, y: entre(borde + 4 - 520 * g, pie - 311 * t - 225 * g, 0) } };
        }

        const v = VISTAS.ancha, tope = w - aire;
        if (forma === 'baja') { // la tele, de arriba abajo; el tocadiscos, en lo que queda
            const t = Math.max(TELE.minimo, Math.min(1.3, (h - 14) / 330, w * .45 / 320));
            const tele = { x: w - 10 - 160 * t, y: Math.max(h - 12 - 156 * t, 102 * t + 3), t }, zona = tele.x - 164 * t;
            const s = Math.min((zona - 8) / 500, alto / 211, 1.5), cy = h - abajo - 69 * s;
            // De la pared se ve lo que está a la izquierda de la hoja, que queda atrás de la tele
            const g = Math.max(zona / (MEDIO.x - 20), (cy + v.borde * s + 8) / 520, (w + 10) / 1600);
            return { ...comun, ...v, ...ACOSTADO, s, cy, centro: Math.min(zona / 2, 8 + 256 * s), tele, pared: { g, x: -5, y: -3 } };
        }

        // La funda, el tocadiscos y la tele, de lado a lado
        let s, t = 1;
        for (let i = 0; i < 4; i++) {
            s = Math.min((w - 2 * aire - 320 * t) / 825, (alto + 10) / 377, (alto + 4 - 257 * t) / 74);
            t = entre(1, .8 * s, 1.9);
        }
        const cy = Math.min(h - abajo - 69 * s, .56 * h + 100 * s);
        const centro = entre(aire + 591 * s, w / 2, tope - 234 * s - 320 * t);
        const tele = { x: Math.max(centro + 234 * s + 162 * t, Math.min(centro + 400 * s, tope - 160 * t)), y: cy - 5 * s - 155 * t, t };

        // El medio de la pared va en el hueco que dejan la funda, la tele y el tocadiscos. La pared se agranda y
        // se corre lo necesario para eso, sin dejar de cubrir la ventana
        const izquierda = centro - 243 * s, derecha = tele.x - 158 * t, techo = arriba + 3, suelo = cy - 145 * s, fondo = cy + v.borde * s + 6;
        const mx = MEDIO.x + MEDIO.w / 2, my = MEDIO.y + MEDIO.h / 2, hx = (izquierda + derecha) / 2;
        const cubre = Math.max(Math.max(hx / mx, (w - hx) / (1600 - mx)) * 1.012 + .006, (fondo + 6) / 520, (techo + 6) / (my - MEDIO.h / 2));
        const g = Math.max(cubre, Math.min(1.15, (derecha - izquierda - 10) / MEDIO.w, (suelo - techo) / MEDIO.h)), media = MEDIO.h / 2 * g;
        const hy = entre(Math.max(fondo - (520 - my) * g, techo + media), (techo + suelo) / 2, Math.min(my * g - 6, suelo - media));
        return {
            ...comun, ...v, s, cy, centro, tele, pared: { g, x: hx - mx * g, y: hy - my * g },
            // Si se lee bien, los temas se eligen ahí mismo; si no, hay una nota al lado de los controles
            legible: HOJA.renglon * g >= 12.5 && derecha - izquierda > (MEDIO.w - 40) * g
        };
    }

    const forma = (x, y, z, ry, kx, ky, rx) =>
        `translate3d(${x}px, ${y}px, ${z}px) rotateY(${ry}deg) translate(${kx}px, ${ky}px) rotateX(${rx}deg)`;

    function poses() {
        const m = medidas(), f = m.presenta || m.funda, p = {};
        p.guardado = forma(f.x, f.y, f.z, f.ry, 0, 0, 0);
        p.afuera = forma(f.x, f.y, f.z, f.ry, m.salida.x, m.salida.y, 0);
        if (lugar === 'tapa') { p.final = p.afuera; return p; }
        const px = m.equipo.x + EQUIPO.centro.x, pz = m.equipo.z + EQUIPO.centro.z;
        const py = -(EQUIPO.alto + EQUIPO.plato + 4);
        p.arriba = forma((f.x + m.salida.x + px) / 2, f.y + m.salida.y - 120, f.z + 60, f.ry / 2, 0, 0, 28);
        p.encima = forma(px, py - 96, pz, 0, 0, 0, 84);
        p.final = forma(px, py, pz, 0, 0, 0, 90);
        Object.assign(p, { x: px, y: py, z: pz });
        return p;
    }

    // La hoja del cuarto que está a la vista. Se puede tocar si se lee, y si es la de este disco:
    // mientras el anterior vuelve a su funda, en la pared siguen escritos sus temas
    const hojaColgada = () => n.fondo.lastElementChild && n.fondo.lastElementChild.querySelector('.hoja');
    const soltarHojas = () => n.fondo.querySelectorAll('.hoja').forEach(h => {
        h.inert = !(medidas().legible && disco && h.dataset.disco === disco.clave) || caja.classList.contains('con-lista'); // o la tienen en la mano
    });

    const parada = f => `translate3d(${f.x.toFixed(1)}px, ${f.y}px, ${f.z}px) rotateY(${f.ry}deg)`;

    function acomodar() {
        const m = medidas(), { s, cy } = m, px = k => `${k.toFixed(2)}px`;
        apaisada = m.forma !== 'alta';
        caja.dataset.forma = m.forma;
        caja.classList.toggle('con-hoja', Boolean(m.legible));
        caja.classList.toggle('compacta', m.forma !== 'ancha' && m.abajo < 100);
        caja.classList.toggle('apretada', Boolean(m.apretada));
        soltarHojas();
        n.escenario.style.perspective = `${1500 * s}px`;
        n.escenario.style.perspectiveOrigin = `${m.centro}px ${cy - m.ojo * s}px`;
        [n.trastienda, n.mundo].forEach(x => Object.assign(x.style, { left: `${m.centro}px`, top: `${cy}px`, transform: `scale3d(${s}, ${s}, ${s}) rotateX(${-m.inclinacion}deg)` }));
        if (!paseando) asentarFunda();
        if (m.equipo) n.equipo.style.transform = `translate3d(${m.equipo.x}px, 0, ${m.equipo.z}px)`;
        encuadrarBrazo(m);
        if (m.foto) {
            const f = m.foto, a = ATRIL;
            const poner = (nodo, c) => Object.assign(nodo.style, { left: `${m.centro + c.x * s}px`, top: `${cy + c.y * s}px`, width: px(c.w * s), height: px(c.h * s) });
            poner(n.mesa, f);
            poner(n.atril, a);
            n.atril.style.backgroundSize = `${px(f.w * s)} ${px(f.h * s)}`;
            n.atril.style.backgroundPosition = `${px((f.x - a.x) * s)} ${px((f.y - a.y) * s)}`;
        }
        ubicarTele(m);
        if (puesto) n.disco.style.transform = poses().final;
        ubicarCuarto(m);
        if (disco) medirTitulo();
    }

    // Con un tema que tiene su archivo la tele se va, y vuelve en el acto con uno que tiene video:
    // YouTube pide que se lo vea desde que empieza. Si el cuarto todavía es el del disco anterior,
    // el cambio espera a que lleguen las fotos del nuevo (colgarLugar)
    function elegirMueble() {
        const si = Boolean(disco.temas[tema].archivo), colgado = ambiente && ambiente.split('|')[1];
        if (si === sinTele || (abierta && colgado !== disco.clave)) return;
        sinTele = si;
        caja.classList.toggle('sin-tele', si);
        if (abierta) acomodar();
    }

    // La foto de la tele y, justo en su vidrio, el video. En la esquina la ubica el CSS
    function ubicarTele(m) {
        const { x, y, t } = m.tele, w = Math.round(TELE.w * t), h = Math.round(TELE.h * t), izq = Math.round(x - w / 2), sup = Math.round(y - h / 2);
        Object.assign(n.tele.style, { left: `${izq - TELE.izq * t}px`, top: `${sup - TELE.sup * t}px`, width: `${TELE.ancho * t}px`, height: `${TELE.alto * t}px` });
        // Lo que va en su lugar está sobre la mesa. En "Solo la tapa" no hay mesa: ocupa el mismo recuadro
        const [ax, ay, k] = m.adorno ? [m.centro + m.adorno.x * m.s, m.cy + m.adorno.y * m.s, m.s] : [izq - TELE.izq * t, sup - TELE.sup * t, t];
        n.adorno.style.transform = `translate(${ax.toFixed(2)}px, ${ay.toFixed(2)}px) scale(${k.toFixed(5)})`;
        Object.assign(n.luzDeTele.style, { left: `${x - 330 * t}px`, top: `${y - 260 * t}px`, width: `${660 * t}px`, height: `${520 * t}px` });
        const pieDeLaHoja = m.forma === 'ancha' ? m.abajo + 6 : 8, corre = m.forma === 'alta' ? Math.max(0, sup - 62 * t - m.arriba + 10) : 0; // con la hoja abierta la tele sube
        Object.entries({
            'tele-x': izq, 'tele-y': sup, 'tele-w': w, 'tele-h': h, arriba: m.arriba, abajo: m.abajo, piso: m.piso || 0, corre,
            'tele-izq': x - 162 * t, 'tele-pie': y + 160 * t - corre, 'panel-abajo': pieDeLaHoja
        }).forEach(([k, v]) => caja.style.setProperty(`--${k}`, `${Math.round(v)}px`));
    }

    // El cuarto cubre la pantalla de punta a punta, y se corre apenas cuando se mueve el mouse
    const mira = { x: 0, y: 0, ax: 0, ay: 0, cuadro: 0 };
    function ubicarCuarto({ pared } = medidas()) {
        const cuarto = n.fondo.lastElementChild;
        if (!pared || !cuarto || !cuarto.matches('.cuarto')) return;
        cuarto.style.transform = `translate3d(${(pared.x + mira.x).toFixed(2)}px, ${(pared.y + mira.y).toFixed(2)}px, 0) scale(${pared.g})`;
    }

    function mirar(e) {
        if (!abierta || movimientoReducido.matches) return;
        mira.ax = (.5 - e.clientX / n.vista.clientWidth) * 9;
        mira.ay = (.5 - e.clientY / n.vista.clientHeight) * 5;
        if (mira.cuadro) return;
        const paso = () => {
            mira.x += (mira.ax - mira.x) * .07;
            mira.y += (mira.ay - mira.y) * .07;
            ubicarCuarto();
            mira.cuadro = abierta && Math.abs(mira.ax - mira.x) + Math.abs(mira.ay - mira.y) > .06 ? requestAnimationFrame(paso) : 0;
        };
        mira.cuadro = requestAnimationFrame(paso);
    }

    // --------------------------------------------------
    //  Animaciones
    // --------------------------------------------------
    // Afuera de la sala no hay nada para ver: ahí todo pasa en el acto
    const quieto = () => movimientoReducido.matches || !abierta;
    const esperar = ms => new Promise(r => setTimeout(r, quieto() ? 0 : ms));

    // El navegador congela las animaciones de una pestaña que no se ve, y el tema siguiente nunca
    // arrancaría: ahí se las da por terminadas
    const terminar = a => { if (document.hidden) a.finish(); return a.finished; };
    const terminarTodas = () => caja.getAnimations({ subtree: true }).forEach(a => {
        if (a.effect && a.effect.getComputedTiming().endTime !== Infinity) a.finish();
    });

    // Anima y deja fija la última pose
    async function mover(nodo, cuadros, duracion, opciones = {}) {
        const ultimo = cuadros[cuadros.length - 1];
        nodo.getAnimations().forEach(a => a.cancel());
        if (quieto()) { nodo.style.transform = ultimo.transform; return; }
        const a = nodo.animate(cuadros, { duration: duracion, fill: 'both', easing: 'linear', ...opciones });
        try { await terminar(a); } catch (e) { return; }
        nodo.style.transform = ultimo.transform;
        a.cancel();
    }

    const brazo = (angulo, alzado) => `rotateZ(${angulo.toFixed(2)}deg) rotateX(${alzado}deg)`;
    let pose = { angulo: 0, alzado: 0 };

    async function moverBrazo(angulo, alzado, duracion) {
        // Si venía moviéndose, sigue desde donde está y no desde donde iba a llegar
        const enCurso = n.brazo.getAnimations().length;
        const desde = enCurso ? getComputedStyle(n.brazo).transform : brazo(pose.angulo, pose.alzado);
        const hasta = brazo(angulo, alzado);
        pose = { angulo, alzado };
        const e = { easing: 'cubic-bezier(.45,.05,.3,1)' };
        await Promise.all([
            mover(n.brazo, [{ transform: desde }, { transform: hasta }], duracion, e),
            mover(n.brazoSombra, [{ transform: n.brazoSombra.style.transform || 'rotateZ(0deg)' }, { transform: `rotateZ(${angulo.toFixed(2)}deg)` }], duracion, e),
            seguirBrazo()
        ]);
    }

    // El brazo que se ve (brazo.js) copia la pose del nodo .brazo, que es el que lleva las animaciones:
    // cuadro a cuadro mientras se mueve, y una sola vez si ya está quieto
    let brazoVivo = null, brazoListo = null, siguiendo = 0;
    function seguirBrazo() {
        if (!brazoVivo || siguiendo || !abierta) return;
        const copiar = () => {
            const m = new DOMMatrixReadOnly(getComputedStyle(n.brazo).transform), grados = 180 / Math.PI;
            brazoVivo.pintar(Math.atan2(m.m12, m.m11) * grados, Math.asin(m.m23) * grados);
            siguiendo = n.brazo.getAnimations().length ? requestAnimationFrame(copiar) : 0;
        };
        copiar();
    }

    // Se arma una sola vez. Hasta que está, o si el navegador no puede, queda la foto del brazo
    function prepararBrazo() {
        if (brazoListo) return brazoListo;
        brazoVivo = typeof Brazo === 'undefined' ? null : Brazo.crear(); // una página guardada de antes no lo trae
        if (brazoVivo) n.brazo.before(brazoVivo.nodo);
        return brazoListo = brazoVivo ? brazoVivo.armar(si => caja.classList.toggle('con-brazo', si)) : Promise.resolve();
    }

    // Desde dónde se lo mira: la cámara de la sala, medida desde la tapa del equipo
    function encuadrarBrazo(m) {
        if (!brazoVivo || !m.equipo) return;
        const a = m.inclinacion * Math.PI / 180, [c, s] = [Math.cos(a), Math.sin(a)];
        brazoVivo.acomodar([-m.equipo.x, m.ojo * -s + 1500 * c - m.equipo.z, m.ojo * c + 1500 * s - EQUIPO.alto], m.s * Math.min(3, window.devicePixelRatio || 1));
    }

    function girar(objetivo, ms) {
        cancelAnimationFrame(rampa);
        if (movimientoReducido.matches) { velocidad = 0; giros.forEach(g => g.pause()); return; }
        if (document.hidden) {
            velocidad = objetivo;
            giros.forEach(g => { g.playbackRate = Math.max(0.0001, objetivo); if (objetivo) g.play(); else g.pause(); });
            return;
        }
        const inicio = performance.now(), desde = velocidad;
        giros.forEach(g => { if (g.playState !== 'running') g.play(); });
        const paso = ahora => {
            const t = Math.min(1, (ahora - inicio) / ms);
            velocidad = desde + (objetivo - desde) * (1 - Math.pow(1 - t, 2));
            giros.forEach(g => { g.playbackRate = Math.max(0.0001, velocidad); });
            if (t < 1) rampa = requestAnimationFrame(paso);
            else if (!objetivo) giros.forEach(g => g.pause());
        };
        rampa = requestAnimationFrame(paso);
    }

    const cuadro = () => Promise.race([new Promise(requestAnimationFrame), new Promise(r => setTimeout(r, 250))]);

    // La primera vez, la placa de video tarda en preparar la sala y la página se frena.
    // Se la dibuja a oscuras, con la tapa quieta, y la función empieza cuando ya va pareja.
    async function prepararSala(lista) {
        caja.classList.remove('dibujada', 'prendida');
        const demora = setTimeout(() => avisar('Prendiendo las luces…'), 900);
        await lista;
        if (lugar !== 'tapa') await Promise.race([prepararBrazo(), new Promise(r => setTimeout(r, 1500))]);
        clearTimeout(demora);
        avisarAudio();
        await cuadro();
        await cuadro();
        caja.classList.add('dibujada');
        n.disco.style.visibility = 'visible';
        n.disco.style.opacity = .01;
        const inicio = performance.now();
        let antes = inicio, parejo = inicio;
        while (antes - parejo < 150 && antes - inicio < 2500) {
            await cuadro();
            const ahora = performance.now();
            if (ahora - antes > 45) parejo = ahora;
            antes = ahora;
        }
        n.disco.style.opacity = '';
    }

    // La copia de la tapa que viaja, quieta todavía en el lugar de la página donde estaba
    function presentarTapa(origen) {
        const r = origen && origen.getBoundingClientRect();
        if (!r || !r.width || movimientoReducido.matches) return null;
        n.funda.style.opacity = 0;
        const d = n.tapa.getBoundingClientRect();
        const viajera = document.createElement('img');
        viajera.src = disco.tapa;
        viajera.alt = '';
        viajera.className = 'tapa-viajera';
        Object.assign(viajera.style, { left: `${d.left}px`, top: `${d.top}px`, width: `${d.width}px`, height: `${d.height}px` });
        caja.appendChild(viajera);
        const dx = r.left + r.width / 2 - (d.left + d.width / 2), dy = r.top + r.height / 2 - (d.top + d.height / 2);
        viajera.style.transform = `translate(${dx}px, ${dy}px) scale(${r.width / d.width}, ${r.height / d.height})`;
        return { viajera, dx, dy };
    }

    // La tapa sale de donde estaba en la página y entra en la habitación
    async function traerTapa(copia) {
        if (copia) {
            const { viajera, dx, dy } = copia;
            const a = viajera.animate([
                { transform: viajera.style.transform },
                { transform: `translate(${dx * .4}px, ${dy * .4 - 40}px) scale(1.12) rotate(-3deg)`, offset: .55 },
                { transform: 'none' }
            ], { duration: 850, easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'both' });
            await terminar(a).catch(() => {});
            n.funda.style.opacity = 1;
            await terminar(viajera.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'both' })).catch(() => {});
            viajera.remove();
        }
        n.funda.style.opacity = 1;
    }

    // Donde la funda no entra al lado del tocadiscos, se la ve adelante mientras el disco sale o
    // vuelve, y después se guarda. En el celular parado va atrás de la tele: sale por el costado
    // y, cuando no se la ve, cambia de capa. Si no hay tele, va y vuelve de su atril
    let paseo = 0, paseando = false;
    const llevarFunda = capa => { if (n.funda.parentNode !== capa) capa.prepend(n.funda); };
    function asentarFunda() {
        const m = medidas(), adelante = Boolean(mostrada && m.presenta);
        llevarFunda(m.afuera === undefined || adelante ? n.mundo : n.trastienda);
        n.funda.style.transform = parada(adelante ? m.presenta : m.funda);
        caja.classList.toggle('vuela', adelante); // va por delante de la tele, que se apaga
    }

    async function moverFunda(adelante) {
        if (mostrada === adelante) return;
        const m = medidas(), mio = ++paseo;
        mostrada = adelante;
        if (!m.presenta) return;
        paseando = true;
        const [desde, hasta] = [adelante ? m.funda : m.presenta, adelante ? m.presenta : m.funda].map(parada);
        if (m.afuera === undefined) {
            caja.classList.toggle('vuela', adelante);
            await mover(n.funda, [{ transform: desde }, { transform: hasta }], 520, { easing: 'cubic-bezier(.4,0,.2,1)' });
        } else {
            const [atras, delante] = [m.funda, m.presenta].map(({ y, z }) => parada({ x: m.afuera, y, z, ry: 0 }));
            await mover(n.funda, [{ transform: desde }, { transform: adelante ? atras : delante }], adelante ? 240 : 380, { easing: 'cubic-bezier(.5,0,.9,.6)' });
            if (mio !== paseo) return;
            llevarFunda(adelante ? n.mundo : n.trastienda);
            caja.classList.toggle('vuela', adelante);
            await mover(n.funda, [{ transform: adelante ? delante : atras }, { transform: hasta }], adelante ? 420 : 360, { easing: 'cubic-bezier(.1,.5,.3,1)' });
        }
        if (mio !== paseo) return;
        paseando = false;
        asentarFunda(); // por si cambió la ventana
    }

    // La deja quieta en su lugar, sin animar
    function plantarFunda(adelante) {
        ++paseo;
        paseando = false;
        mostrada = adelante;
        n.funda.getAnimations().forEach(a => a.cancel());
        asentarFunda();
    }

    async function sacarDisco(mio) {
        const p = poses();
        n.disco.style.visibility = 'visible';
        acompañar(true, lugar === 'tapa' ? 1100 : 2300);
        if (lugar === 'tapa') {
            await mover(n.disco, [{ transform: p.guardado }, { transform: p.final }], 1100, { easing: 'cubic-bezier(.3,.05,.15,1)' });
            if (mio !== turno) return;
            puesto = true;
            girar(1, 900);
            await esperar(300);
            return;
        }
        await mover(n.disco, [
            { transform: p.guardado, easing: 'cubic-bezier(.4,0,.3,1)' },
            { transform: p.afuera, offset: .34, easing: 'cubic-bezier(.4,0,.6,.9)' },
            { transform: p.arriba, offset: .6, easing: 'cubic-bezier(.3,.3,.4,1)' },
            { transform: p.encima, offset: .84, easing: 'cubic-bezier(.5,0,.9,.6)' },
            { transform: p.final }
        ], 2300);
        if (mio !== turno) return;
        puesto = true;
        girar(1, 1100);
        await esperar(180);
    }

    // Lo que acompaña al disco cuando sale (o, al revés, cuando vuelve): el sobre de papel
    // se asoma de la funda y la sombra se cierra sobre el plato
    function acompañar(sale, duracion) {
        const papel = [{ transform: 'translateX(0)' }, { transform: 'translateX(13px)', offset: .34 }, { transform: 'translateX(9px)' }];
        const sombra = [{ opacity: 0, transform: 'translateZ(15px) scale(1.5)' }, { opacity: 0, transform: 'translateZ(15px) scale(1.5)', offset: .5 }, { opacity: .5, transform: 'translateZ(15px) scale(1.16)', offset: .84 }, { opacity: .85, transform: 'translateZ(15px) scale(1)' }];
        [[n.interior, papel], [n.sombra, sombra]].forEach(([nodo, cuadros]) => {
            nodo.getAnimations().forEach(a => a.cancel());
            nodo.animate(cuadros, { duration: movimientoReducido.matches ? 0 : duracion, fill: 'both', direction: sale ? 'normal' : 'reverse' });
        });
    }

    // El disco se levanta, se da vuelta en el aire y cae del otro lado
    async function darVuelta() {
        const lado = Vinilo.ladoDe(disco.temas.length, tema);
        if (!movimientoReducido.matches) {
            await moverBrazo(pose.angulo, ALZADO, 200);
            const p = poses();
            if (lugar === 'tapa') await mover(n.disco, [{ transform: p.final }, { transform: p.guardado }], 520, { easing: 'cubic-bezier(.5,0,.7,.4)' });
            else {
                girar(0, 500);
                caja.classList.add('vuela'); // en el celular, la tele está justo atrás
                dibujarLado(n.reverso, disco, lado, await Fotos.cargar(disco.tapa));
                await moverBrazo(0, ALZADO, 480);
                const aire = grados => forma(p.x, p.y - 172, p.z, 0, 0, 0, grados);
                const lejos = { opacity: .5, transform: 'translateZ(15px) scale(1.12)' }, cerca = { opacity: .85, transform: 'translateZ(15px) scale(1)' };
                n.sombra.animate([cerca, { ...lejos, offset: .36 }, { ...lejos, offset: .64 }, cerca], 1500);
                await mover(n.disco, [
                    { transform: p.final, easing: 'cubic-bezier(.4,0,.5,1)' },
                    { transform: aire(122), offset: .36, easing: 'linear' },
                    { transform: aire(238), offset: .64, easing: 'cubic-bezier(.5,0,.6,1)' },
                    { transform: forma(p.x, p.y, p.z, 0, 0, 0, 270) }
                ], 1500);
                caja.classList.remove('vuela');
            }
        }
        await vestir();
        giros.forEach(g => { g.currentTime = 0; }); // el dibujo queda como estaba en el reverso
        n.disco.style.transform = poses()[lugar === 'tapa' && !movimientoReducido.matches ? 'guardado' : 'final'];
        if (lugar === 'tapa') await mover(n.disco, [{ transform: poses().guardado }, { transform: poses().final }], 700, { easing: 'cubic-bezier(.3,.05,.15,1)' });
        girar(1, 800);
    }

    // Se asegura de que el tema elegido esté del lado de arriba. La vuelta no se corta por la mitad
    async function ponerLado(mio) {
        if (vuelta) await vuelta;
        if (mio !== turno || Vinilo.ladoDe(disco.temas.length, tema) === ladoPuesto) return;
        vuelta = darVuelta();
        await vuelta;
        vuelta = null;
    }

    async function guardarDisco(mio) {
        const p = poses(), asoma = moverFunda(true);
        await moverBrazo(pose.angulo, ALZADO, 220);
        await asoma;
        if (mio !== turno) return;
        const vuelve = moverBrazo(0, 0, 650);
        girar(0, 500);
        acompañar(false, lugar === 'tapa' ? 600 : 1350);
        const cuadros = lugar === 'tapa'
            ? [{ transform: p.final }, { transform: p.guardado }]
            : [
                { transform: p.final, easing: 'cubic-bezier(.3,0,.6,1)' },
                { transform: p.encima, offset: .2 },
                { transform: p.arriba, offset: .45, easing: 'cubic-bezier(.4,.2,.5,1)' },
                { transform: p.afuera, offset: .7, easing: 'cubic-bezier(.4,0,.3,1)' },
                { transform: p.guardado }
            ];
        await Promise.all([vuelve, mover(n.disco, cuadros, lugar === 'tapa' ? 600 : 1350)]);
    }

    async function bajarPua(mio) {
        await ponerLado(mio);
        if (mio !== turno) return;
        if (lugar !== 'tapa') {
            const destino = anguloActual();
            await moverBrazo(pose.angulo, ALZADO, 200);
            if (mio !== turno) return;
            await moverBrazo(destino, ALZADO, 760);
            if (mio !== turno) return;
            await moverBrazo(destino, APOYADO, 480);
        }
        if (mio !== turno) return;
        sonar();
    }

    // --------------------------------------------------
    //  Sonido
    // --------------------------------------------------
    const tieneAudio = () => { const f = Sonido.fuente(); return Boolean(f && !f.falla); };

    // Los temas que se pueden escuchar. Si no hay ninguno, el disco igual se puede recorrer
    function queSuenan() {
        const todos = disco.temas.map((_, i) => i), suenan = todos.filter(i => Sonido.buscar(disco, i));
        return suenan.length ? suenan : todos;
    }

    // La lista es el disco, desde el tema elegido. Sin elegir (null) empieza por donde diga la cola.
    // Mientras no llegan los videos de la banda no se sabe cuáles suenan, y cuentan todos.
    function armarCola(indice) {
        const puesta = disco, mio = turno, sinSaber = disco.temas.some((_, i) => Sonido.buscar(disco, i) === undefined);
        tema = Cola.armar(queSuenan(), indice);
        if (sinSaber) Sonido.deLaBanda(disco.artistId).then(() => {
            if (disco !== puesta) return;
            const primero = Cola.armar(queSuenan(), indice === null && mio === turno && !Sonido.buscar(disco, tema) ? null : tema);
            if (primero !== tema) { tema = primero; Sonido.preparar(disco, tema); pintarTodo(); }
            pintarModos();
        });
    }

    // Se llama dentro del clic: así el navegador deja que suene unos segundos después. Con ya
    // no hay púa que esperar, y desde es el segundo en que arranca
    function prepararAudio({ ya = false, desde = 0 } = {}) {
        enPausa = terminado = guardada = arrastra = false;
        if (!ya) prendida = false;
        if (!desde) deAntes = null;
        Pua.preparar();
        Sonido.preparar(disco, tema, { ya, desde });
    }

    function sonar() {
        sonando = prendida = true;
        enPausa = false;
        if (abierta && !document.hidden) Pua.apoyar(tieneAudio());
        pintarEstado(); // la pantalla tiene que estar a la vista antes de que arranque
        Sonido.tocar();
    }

    // El que viene en el mismo lado: la púa ni se levanta
    const deCorrido = proximo => proximo === tema + 1 && Vinilo.ladoDe(disco.temas.length, proximo) === ladoPuesto;

    // Cuando termina un tema sigue el próximo de la cola. Cuando no queda ninguno, el brazo vuelve
    // solo y el plato se frena.
    async function seguirSolo() {
        const proximo = Cola.siguiente();
        if (proximo !== null) {
            irA(proximo, { deCorrido: deCorrido(proximo) });
            solo = true;
            return;
        }
        const mio = ++turno;
        callar();
        anotarUltimo();
        enPausa = terminado = guardada = true;
        prendida = false;
        pintarEstado();
        girar(0, 1800);
        if (lugar === 'tapa') return;
        await moverBrazo(pose.angulo, ALZADO, 260);
        if (mio === turno) await moverBrazo(0, 0, 900);
    }

    // Un tema que llegó solo y no se puede escuchar no deja todo en silencio: pasa al que sigue. Si
    // lo eligieron queda el cartel que lo explica, y si fallan varios seguidos no se insiste.
    function pasarDeLargo() {
        if (!(solo || !abierta) || !sonando || Cola.repetir() === 'tema' || ++fallidos > 3) return;
        const mio = turno, previo = volviendo ? Cola.anterior() : null;
        avisar('No suena: va otro');
        setTimeout(() => {
            if (mio !== turno || !disco) return;
            if (previo === null) { seguirSolo(); return; }
            irA(previo);
            solo = volviendo = true;
        }, 2200);
    }

    // La púa se levanta: para la música y para la fritura
    function callar() {
        sonando = false;
        Pua.levantar();
    }

    let relojAviso = 0;
    function avisar(texto) { clearTimeout(relojAviso); n.aviso.textContent = texto; }
    const avisarAudio = () => { avisar(''); n.otra.hidden = !(tieneAudio() && Sonido.fuente().otra); };
    const avisarCarga = () => avisar(navigator.onLine ? 'Cargando…' : 'Esperando la conexión');
    const cargando = () => sonando && Sonido.cargando();
    function avisarUnRato(texto) { avisar(texto); relojAviso = setTimeout(() => { if (cargando()) avisarCarga(); else avisarAudio(); }, 1700); }

    // Por dónde va el tema. Lo que quedó de otra visita todavía no se pidió, pero se sabe
    function porDonde() {
        const largo = Sonido.duracion();
        return largo ? { va: Math.min(largo, Sonido.tiempo()), largo } : deAntes || { va: 0, largo: 0 };
    }

    // --------------------------------------------------
    //  Lo último que se escuchó
    // --------------------------------------------------
    // Queda guardado en el navegador, y en la próxima visita está en la esquina, en pausa
    function loUltimo() {
        try { return JSON.parse(localStorage.getItem(ULTIMO)); } catch (e) { return null; }
    }

    function anotarUltimo() {
        anotado = performance.now();
        if (!disco || disco.albumIndex === null || deAntes) return; // "las más pedidas" no es un disco
        const { va, largo } = porDonde();
        const u = { banda: disco.artistId, disco: disco.titulo, anio: disco.anio, tema: disco.temas[tema].titulo, i: tema, va: Math.floor(va), largo: Math.floor(largo) };
        try { localStorage.setItem(ULTIMO, JSON.stringify(u)); } catch (e) { /* sin permiso para guardar */ }
    }

    function recordar(nuevo, indice, { va = 0, largo = 0 }) {
        if (disco) return; // ya puso otro
        if (!caja) crear();
        disco = nuevo;
        deAntes = { va: largo - va < 10 ? 0 : va, largo };
        puesto = enPausa = guardada = true;
        armarCola(indice);
        pintarTodo();
    }

    // --------------------------------------------------
    //  Lo que puede hacer quien escucha
    // --------------------------------------------------
    // Sin indice se pone el disco entero
    async function poner(nuevo, indice = null, origen = null) {
        if (!caja) crear();
        const mio = ++turno;
        const yaEstaba = abierta;
        const mismo = disco && puesto && !deAntes && disco.clave === nuevo.clave;
        solo = volviendo = false;
        fallidos = 0;

        if (mismo) {
            if (indice === null) armarCola(null);
            else Cola.elegir(tema = indice);
            callar();
            prepararAudio();
            pintarTodo();
            if (yaEstaba) acomodar(); else volver(); // el lugar pudo cambiar con la sala cerrada
            if (velocidad < 1) girar(1, 700);
            await bajarPua(mio);
            return;
        }

        const cambia = yaEstaba && puesto;
        if (vuelta) await vuelta;
        if (mio !== turno) return;
        callar();
        disco = nuevo;
        puesto = false;
        armarCola(indice);
        prepararAudio();
        pintarTodo();
        const lista = yaEstaba ? prepararLugar() : null; // las tapas nuevas se cargan mientras el otro vuelve
        if (cambia) {
            await guardarDisco(mio); // el anterior vuelve a su funda
            if (mio !== turno) return;
        }

        const vestida = vestir();
        if (yaEstaba) { colgarLugar(await lista); await vestida; if (mio !== turno) return; }
        else { caja.dataset.lugar = lugar; mostrar(); }
        reiniciarEquipo();
        plantarFunda(true);
        acomodar();

        const copia = presentarTapa(origen);
        if (!yaEstaba) {
            // Con una conexión muy lenta no se espera para siempre: el cuarto aparece cuando llega
            const listo = Promise.race([Promise.all([ambientar(), vestida]), new Promise(r => setTimeout(r, 12000))]);
            if (movimientoReducido.matches) await listo;
            else {
                await prepararSala(listo);
                if (!abierta) return; // se arrepintió antes de entrar
                prender();
            }
            if (mio !== turno) { // ya pidieron otra cosa
                if (copia) copia.viajera.remove();
                n.funda.style.opacity = 1;
                return;
            }
            n.disco.style.visibility = 'hidden';
        }
        await traerTapa(copia);
        if (mio !== turno) return;
        await esperar(180);
        if (mio !== turno) return;
        await sacarDisco(mio);
        if (mio !== turno) return;
        moverFunda(false);
        await bajarPua(mio);
    }

    // Pone la tapa, y en el vinilo el lado donde está el tema elegido
    async function vestir() {
        const lado = Vinilo.ladoDe(disco.temas.length, tema), clave = `${disco.clave}|${lado}`;
        ladoPuesto = lado;
        if (vestido === clave) return;
        vestido = clave;
        if (n.tapa.getAttribute('src') !== disco.tapa) n.tapa.src = disco.tapa;
        const puesta = disco, [img] = await Promise.all([Fotos.cargar(disco.tapa), Fotos.letras()]);
        if (vestido === clave) dibujarLado(n.lienzo, puesta, lado, img);
    }

    // Con la definición justa para el tamaño en que se ve: de más, los surcos hacen moaré
    function dibujarLado(lienzo, cual, lado, tapa) {
        const px = 296 * medidas().s * Math.min(3, window.devicePixelRatio || 1);
        lienzo.width = lienzo.height = Math.min(1280, Math.max(420, Math.ceil(px * 1.15 / 20) * 20));
        Vinilo.dibujar(lienzo, cual, lado, tapa);
    }

    function reiniciarEquipo() {
        [n.disco, n.brazo, n.brazoSombra, n.interior, n.sombra].forEach(x => x.getAnimations().forEach(a => a.cancel()));
        girar(0, 1);
        pose = { angulo: 0, alzado: 0 };
        n.brazo.style.transform = brazo(0, 0);
        n.brazoSombra.style.transform = 'rotateZ(0deg)';
        seguirBrazo();
        n.disco.style.transform = poses().guardado;
        n.disco.style.visibility = 'hidden';
    }

    // De un tema a otro la púa se levanta, salvo que venga de corrido. Afuera de la sala no se ve,
    // y el cambio es en el acto.
    async function irA(indice, { deCorrido = false, desde = 0 } = {}) {
        if (!disco) return;
        const mio = ++turno, ya = deCorrido || !abierta;
        solo = volviendo = false;
        tema = indice;
        if (ya) sonando = prendida = true; else callar();
        prepararAudio({ ya, desde });
        pintarTodo();
        if (!puesto) { dejarPuesto(); }
        if (velocidad < 1) girar(1, 700);
        if (!ya) await bajarPua(mio);
    }

    function elegirTema(indice) { fallidos = 0; Cola.elegir(indice); irA(indice); }
    function siguiente() { fallidos = 0; if (disco) irA(Cola.siguiente(true)); }

    // Si ya pasaron unos segundos, "anterior" es volver a empezar el tema
    function anterior() {
        if (!disco) return;
        const cual = porDonde().va > 3 ? null : Cola.anterior();
        fallidos = 0;
        irA(cual === null ? tema : cual);
        volviendo = cual !== null;
    }

    async function alternar() {
        if (!disco) return;
        if (terminado) { irA(Cola.armar(queSuenan())); return; }
        if (deAntes && !Sonido.fuente()) { irA(tema, { desde: deAntes.va }); return; }
        const mio = ++turno;
        if (sonando) {
            callar();
            enPausa = true;
            anotarUltimo();
            Sonido.frenar();
            pintarEstado();
            if (lugar !== 'tapa') await moverBrazo(pose.angulo, ALZADO, 260);
            if (mio === turno) girar(0, 1100);
        } else {
            enPausa = guardada = false;
            Pua.preparar();
            if (!puesto) dejarPuesto();
            pintarPantalla();
            girar(1, 700);
            await bajarPua(mio);
        }
    }

    // Afuera de la sala: saca el disco y apaga todo
    function sacar() {
        ++turno;
        callar();
        Sonido.frenar();
        girar(0, 1);
        disco = deAntes = null;
        puesto = prendida = false;
        Sonido.presentar(null);
        try { localStorage.removeItem(ULTIMO); } catch (e) { /* idem */ }
        pintarEstado();
    }

    function cambiarAleatorio() {
        Cola.cambiarAleatorio();
        pintarModos();
        avisarUnRato(Cola.aleatorio() ? 'Los temas van mezclados' : 'Los temas van en orden');
    }

    function cambiarRepetir() {
        Cola.cambiarRepetir();
        pintarModos();
        avisarUnRato({ no: 'Sin repetir', disco: 'Se repite el disco', tema: 'Se repite este tema' }[Cola.repetir()]);
    }

    const pua = () => { if (Pua.alternar() && sonando) { Pua.preparar(); Pua.apoyar(tieneAudio()); } marcarPua(); };
    // Pausar desde la esquina, en el celular, también guarda la pantalla: ahí ocupa mucho
    const alternarDesdeAfuera = () => {
        guardada = !abierta && sonando && (caja.clientWidth > window.innerWidth - 20 || caja.clientHeight > window.innerHeight * .6);
        alternar();
    };
    const acciones = { alternar: alternarDesdeAfuera, siguiente, anterior, aleatorio: cambiarAleatorio, repetir: cambiarRepetir, silenciar: Sonido.silenciar, pua, sacar, lista: alternarLista, temas: () => verLista('temas'), discos: () => verLista('discos'), volver: () => { Pua.preparar(); volver(); } };

    function marcarPua() {
        n.pua.setAttribute('aria-pressed', String(Pua.prendida()));
    }

    // Si interrumpen el vuelo, el disco aparece directamente en su lugar
    function dejarPuesto() {
        vestir();
        n.disco.getAnimations().forEach(a => a.cancel());
        plantarFunda(false);
        n.disco.style.visibility = 'visible';
        n.disco.style.transform = poses().final;
        n.funda.style.opacity = 1;
        puesto = true;
        acompañar(true, 0);
    }

    async function elegirLugar(id) {
        if (!ESCENAS[id] || id === lugar) return;
        if (!abierta) { lugar = id; guardarLugar(); return; }
        const mio = ++turno;
        const volando = !sonando && !enPausa; // todavía no había bajado la púa
        caja.classList.add('cambiando');
        lugar = id;
        guardarLugar();
        marcarLugar();
        const [listo] = await Promise.all([prepararLugar(), esperar(320)]);
        if (id !== lugar) return; // eligió otro mientras tanto
        colgarLugar(listo);
        // Si mientras tanto pidieron otra cosa, esa acción se ocupa del disco
        if (mio === turno) reacomodar(); else acomodar();
        caja.classList.remove('cambiando');
        if (mio === turno && volando) { girar(1, 700); await bajarPua(mio); }
    }

    // Deja el disco y el brazo donde corresponde, sin animar
    function reacomodar() {
        dejarPuesto();
        acomodar();
        const angulo = lugar === 'tapa' || terminado ? 0 : anguloActual();
        [n.brazo, n.brazoSombra].forEach(x => x.getAnimations().forEach(a => a.cancel()));
        pose = { angulo, alzado: terminado ? 0 : sonando ? APOYADO : ALZADO };
        n.brazo.style.transform = brazo(angulo, pose.alzado);
        n.brazoSombra.style.transform = `rotateZ(${angulo.toFixed(2)}deg)`;
        seguirBrazo();
    }

    // --------------------------------------------------
    //  Abrir y cerrar
    // --------------------------------------------------
    // Vuelve a la sala con el disco que ya estaba puesto
    async function volver() {
        const primera = !ambiente; // quedó de otra visita: el cuarto todavía no se vio
        caja.dataset.lugar = lugar;
        mostrar();
        reacomodar();
        if (sonando) Pua.apoyar(tieneAudio());
        const listo = ambientar().then(() => { if (abierta) reacomodar(); });
        if (!primera || movimientoReducido.matches) return;
        await prepararSala(Promise.race([listo, new Promise(r => setTimeout(r, 12000))]));
        if (abierta) prender();
    }

    // La sala tapa la página: lo de atrás no se puede tocar ni recorrer con el teclado
    function aislar(si) {
        [...document.body.children].forEach(x => { if (x !== caja && x.tagName !== 'SCRIPT') x.inert = si; });
    }

    function mostrar() {
        // Si ya estaba en la esquina no hay fundido: el video no se tiene que apagar
        caja.classList.toggle('entra', caja.hidden);
        abierta = true;
        pintarForma();
        aislar(true);
        document.documentElement.classList.add('en-la-sala');
        Rutas.apilar({ sala: true });
        prender();
        n.play.focus({ preventScroll: true });
        ponerHora();
        medirTitulo();
        marcarSolapa();
    }

    function prender() {
        caja.classList.remove('prendida');
        void caja.offsetWidth;
        caja.classList.add('dibujada', 'prendida');
    }

    // Salir equivale a "atrás", así el botón del celular también cierra la sala
    function salir() {
        if (history.state && history.state.sala) history.back();
        else ocultar();
    }

    function ocultar() {
        const conFoco = caja.contains(document.activeElement);
        abierta = false;
        terminarTodas(); // lo que estaba en el aire llega ahora
        cerrarLista();
        aislar(false);
        Pua.levantar(); // afuera de la sala queda solo la música
        document.documentElement.classList.remove('en-la-sala');
        pintarForma();
        medirTitulo();
        if (disco && conFoco) n.volver.focus({ preventScroll: true });
        if (!disco || puesto) return;
        // Se fue en pleno vuelo: el disco queda puesto y suena desde la barra
        const mio = ++turno;
        caja.querySelectorAll('.tapa-viajera').forEach(v => v.remove());
        dejarPuesto();
        girar(1, 1);
        bajarPua(mio);
    }

    // La hoja se despega de la pared (o la nota, de la mesa) y viene adelante, para leerla entera
    // y ver los otros discos. Nunca tapa la tele.
    function alternarLista() {
        if (cerrarLista()) return;
        const de = (medidas().legible && hojaColgada() || n.nota).getBoundingClientRect();
        caja.classList.add('con-lista');
        soltarHojas();
        n.nota.setAttribute('aria-expanded', 'true');
        const a = n.panel.getBoundingClientRect(), x = de.left + de.width / 2 - a.left - a.width / 2, y = de.top + de.height / 2 - a.top - a.height / 2;
        Object.entries({ 'de-x': `${x}px`, 'de-y': `${y}px`, 'de-k': Math.max(.12, de.width / a.width) }).forEach(([k, v]) => n.panel.style.setProperty(`--${k}`, v));
        marcarSolapa();
        n.panel.querySelector('[aria-selected="true"]').focus({ preventScroll: true });
    }

    // Devuelve si estaba abierta
    function cerrarLista() {
        if (!caja.classList.contains('con-lista')) return false;
        const conFoco = n.panel.contains(document.activeElement);
        caja.classList.remove('con-lista');
        soltarHojas();
        n.nota.setAttribute('aria-expanded', 'false');
        if (conFoco && abierta) (medidas().legible && hojaColgada() ? hojaColgada().querySelector('button') : n.nota).focus({ preventScroll: true });
        return true;
    }

    function verLista(cual) { n.panel.dataset.ver = cual; alternarLista(); }

    function mostrarSolapa(cual) {
        n.panel.dataset.ver = cual;
        marcarSolapa();
    }

    // La solapa elegida, con lo que está sonando a la vista. De a poco solo se mueve si no se ve
    function marcarSolapa(dePoco = false) {
        const { ver } = n.panel.dataset, lista = ver === 'temas' ? n.temas : n.discos;
        caja.querySelectorAll('[data-solapa]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.solapa === ver)));
        const actual = lista.querySelector('[aria-current]');
        if (!actual) return;
        const desde = actual.offsetTop - lista.scrollTop;
        if (dePoco && desde >= 0 && desde + actual.offsetHeight <= lista.clientHeight) return;
        // Si entra sin mover la lista, se queda desde el principio
        const top = actual.offsetTop + actual.offsetHeight * 1.5 < lista.clientHeight ? 0 : actual.offsetTop - (lista.clientHeight - actual.offsetHeight) / 2;
        lista.scrollTo({ top, behavior: dePoco && !movimientoReducido.matches ? 'smooth' : 'instant' });
    }

    // --------------------------------------------------
    //  Pintar
    // --------------------------------------------------
    // Qué parte del cuarto se ve, y con cuánta definición conviene pintarla
    function encuadre() {
        const m = medidas(), alta = m.forma === 'alta', { g, x } = m.pared || { g: 1, x: 0 };
        const mitad = Math.min(alta ? 440 : 800, Math.ceil(Math.max(800 + x / g, (m.w - x) / g - 800) / 20 + 1) * 20);
        const res = Math.ceil(g * Math.min(3, window.devicePixelRatio || 1) * 5) / 5;
        return { alta, desde: 800 - mitad, hasta: 800 + mitad, res: Math.min(alta ? 2.8 : 2, Math.max(1.2, res)) };
    }

    // Busca las fotos del lugar y lo arma con las cosas de la banda, sin mostrarlo todavía
    async function prepararLugar() {
        const mio = ++pedido, id = lugar, marco = encuadre(), suenan = disco.temas.map(t => Boolean(t.archivo));
        const clave = [id, disco.clave, marco.alta, marco.desde, marco.res].join('|');
        const listo = { mio, id, clave, fotos: Fotos.de(id, marco.alta, [suenan.includes(false) && 'tele', suenan.includes(true) && 'adorno'].filter(Boolean)) };
        if (clave === ambiente) return listo;
        const deLaBanda = vecinos(disco), otras = deLaBanda.map(v => v.tapa).filter(t => t !== disco.tapa), va = deLaBanda.findIndex(v => v.indice === disco.albumIndex) + 1;
        // Siempre hay al menos cuatro imágenes para colgar, aunque se repitan
        const tapas = [disco.tapa, ...otras], base = tapas.length;
        while (tapas.length < 4) tapas.push(tapas[tapas.length % base]);
        const banda = { clave: disco.clave, nombre: disco.artista, disco: disco.titulo, temas: disco.temas.map(t => t.titulo), tapas, otros: deLaBanda.length > 1,
            demas: [...deLaBanda.slice(va), ...deLaBanda.slice(0, Math.max(0, va - 1))].map(v => v.titulo) }; // los que siguen a este, y después los de antes
        const [nodo] = await Promise.all([ESCENAS.armar(id, banda, marco), ...Object.values(listo.fotos).map(Fotos.cargar)]);
        return { ...listo, nodo, cosas: listo.fotos.adorno && ESCENAS.adornar(id, marco.alta, banda) };
    }

    function colgarLugar({ mio, id, clave, nodo, fotos, cosas }) {
        if (mio !== pedido || !nodo) return; // hay uno más nuevo en camino, o ya está colgado
        ambiente = clave;
        caja.dataset.lugar = id;
        // Si la luz está prendida (cambió el disco o la ventana), se pasa de uno a otro con un fundido
        const aLaVista = abierta && caja.classList.contains('prendida') && !caja.classList.contains('cambiando') && !movimientoReducido.matches;
        if (aLaVista && n.fondo.lastElementChild) {
            const viejos = [...n.fondo.children], quitar = () => viejos.forEach(v => v.remove());
            n.fondo.appendChild(nodo);
            terminar(nodo.animate([{ opacity: 0 }, { opacity: 1 }], 600)).then(quitar, quitar);
        } else n.fondo.replaceChildren(nodo);
        if (fotos.mesa) n.mesa.src = fotos.mesa;
        if (fotos.tele) n.tele.src = fotos.tele;
        n.adorno.replaceChildren(...(cosas ? [cosas] : []));
        ['mesa', 'plato', 'brazo', 'brillo'].forEach(f => { if (fotos[f]) caja.style.setProperty(`--${f}`, `url("${fotos[f]}")`); });
        if (id !== 'tapa') { prepararBrazo(); if (brazoVivo) brazoVivo.iluminar(id); }
        marcarLugar();
        marcarTema();
        pintarSonido();
        ponerHora();
        elegirMueble();
        ESCENAS.anotarTema(n.adorno, disco.temas[tema].titulo);
        pintarAvance();
        acomodar();
    }

    const ambientar = () => prepararLugar().then(colgarLugar);

    // El despertador de la pieza da la hora de quien escucha, con sus siete palitos por número
    const PALITOS = ['M3 1H13L11 4H5Z', 'M14 2V14L12.5 15L11 13.5V5Z', 'M14 30V18L12.5 17L11 18.5V27Z', 'M3 31H13L11 28H5Z', 'M2 30V18L3.5 17L5 18.5V27Z', 'M2 2V14L3.5 15L5 13.5V5Z', 'M4 16L5.4 14.6H10.6L12 16L10.6 17.4H5.4Z'];
    const NUMEROS = ['012345', '12', '01346', '01236', '1256', '02356', '023456', '012', '0123456', '012356'];

    function ponerHora() {
        if (n.fondo.lastElementChild) ESCENAS.ponerEnHora(n.fondo.lastElementChild);
        const h = new Date(), hora = [h.getHours(), h.getMinutes()].map(x => String(x).padStart(2, '0')).join('');
        if (lugar !== 'pieza' || n.despertador.dataset.hora === hora) return;
        n.despertador.dataset.hora = hora;
        const cifras = [...hora].map((d, i) => `<g transform="translate(${[2, 20, 46, 64][i]} 0)">${PALITOS.map((p, j) =>
            `<path d="${p}" fill="${NUMEROS[d].includes(j) ? '#ff4a30' : '#2c0a08'}"/>`).join('')}</g>`).join('');
        n.despertador.innerHTML = `<svg viewBox="0 0 82 32" aria-hidden="true">${cifras}<g class="puntitos" fill="#ff4a30"><rect x="39.5" y="9" width="3" height="3.4"/><rect x="39.5" y="19.6" width="3" height="3.4"/></g></svg>`;
    }

    // Con la página ya cargada, arma la sala sin mostrarla y trae las fotos del lugar elegido:
    // así la primera vez no hay que esperar
    let apaisada = true; // la forma que tuvo el cuarto la última vez
    function precargar() {
        if (!caja) crear();
        if (caja.hidden) {
            caja.style.visibility = 'hidden';
            caja.hidden = false;
            apaisada = medidas().forma !== 'alta';
            caja.hidden = true;
            caja.style.visibility = '';
        }
        const red = navigator.connection;
        if (red && (red.saveData || /2g/.test(red.effectiveType || ''))) return;
        Object.values(Fotos.de(lugar, !apaisada)).forEach(Fotos.cargar);
        if (lugar !== 'tapa') prepararBrazo();
    }
    const conTiempo = window.requestIdleCallback || (f => setTimeout(f, 1200));
    window.addEventListener('load', () => conTiempo(precargar));
    document.addEventListener('lugar-elegido', () => conTiempo(precargar));

    function marcarLugar() {
        n.lugares.querySelectorAll('[data-lugar]').forEach(b => {
            const si = b.dataset.lugar === lugar;
            b.setAttribute('aria-checked', String(si));
            b.tabIndex = si ? 0 : -1;
            if (si) n.lugares.scrollLeft = b.offsetLeft - (n.lugares.clientWidth - b.offsetWidth) / 2;
        });
    }

    function pintarTodo() {
        if (listado !== disco.clave) pintarListas();
        n.titulo.textContent = n.tema.title = disco.temas[tema].titulo;
        Sonido.presentar({ titulo: disco.temas[tema].titulo, artista: disco.artista, disco: disco.titulo, tapa: disco.tapa });
        pintarModos();
        marcarTema();
        elegirMueble();
        ESCENAS.anotarTema(n.adorno, disco.temas[tema].titulo);
        if (n.panel.dataset.ver === 'temas') marcarSolapa(true);
        pintarSonido();
        pintarEstado();
        pintarAvance();
        medirTitulo();
    }

    // El que suena, en las dos hojas. En la de la pared puede haber que dar vuelta la hoja: después
    // hay que pintarSonido, porque los renglones son otros
    function marcarTema() {
        const mia = hoja => hoja.dataset.disco === disco.clave;
        n.fondo.querySelectorAll('.hoja').forEach(h => { if (mia(h)) h.mostrar(tema); });
        soltarHojas();
        caja.querySelectorAll('[data-tema]').forEach(b => {
            const hoja = b.closest('.hoja'), suena = (!hoja || mia(hoja)) && Number(b.dataset.tema) === tema;
            if (suena) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
        });
    }

    function pintarListas() {
        listado = disco.clave;
        n.girando.src = disco.tapa;
        caja.style.setProperty('--tapa', `url("${disco.tapa}")`);

        n.temas.innerHTML = '';
        const corte = Vinilo.corte(disco.temas.length);
        disco.temas.forEach((t, i) => {
            if (corte < disco.temas.length && (i === 0 || i === corte)) {
                const titulo = document.createElement('li');
                titulo.className = 'lado';
                titulo.textContent = i ? 'Lado B' : 'Lado A';
                n.temas.appendChild(titulo);
            }
            const li = document.createElement('li');
            const b = document.createElement('button');
            b.type = 'button';
            b.dataset.tema = i;
            b.append(Object.assign(document.createElement('span'), { textContent: t.titulo }));
            li.appendChild(b);
            n.temas.appendChild(li);
        });

        const otros = vecinos(disco);
        n.renglones.replaceChildren(...disco.temas.slice(0, 7).map(t => Object.assign(document.createElement('i'), { textContent: t.titulo })));
        n.discos.innerHTML = '';
        otros.forEach(v => {
            const b = document.createElement('button');
            b.type = 'button';
            b.dataset.vecino = v.indice;
            if (v.tapa === disco.tapa) b.setAttribute('aria-current', 'true');
            const img = document.createElement('img');
            img.src = v.tapa; img.alt = ''; img.loading = 'lazy';
            const nombre = document.createElement('span');
            nombre.textContent = v.titulo;
            const anio = document.createElement('small');
            anio.textContent = v.anio || '';
            b.append(img, nombre, anio);
            n.discos.appendChild(b);
        });
        [disco.temas.length, otros.length].forEach((cuantos, i) => { n.panel.querySelectorAll('[data-solapa] small')[i].textContent = cuantos; });
        marcarSolapa();
    }

    // En las hojas, los temas que no se pueden escuchar y los que suenan en otra versión
    function pintarSonido() {
        caja.querySelectorAll('[data-tema]').forEach(b => {
            const hoja = b.closest('.hoja');
            if ((hoja ? hoja.dataset.disco : listado) !== disco.clave) return; // todavía es la del disco anterior
            const fuente = Sonido.buscar(disco, Number(b.dataset.tema));
            b.dataset.audio = fuente === null ? 'sin audio' : fuente && fuente.otra ? 'otra versión' : '';
            if (b.title) b.title = b.textContent + (b.dataset.audio && ` (${b.dataset.audio})`);
        });
    }

    // Un título que no entra en su renglón se va corriendo, para que se lea entero
    function medirTitulo() {
        n.tema.classList.remove('largo'); // le cambia el ancho
        const sobra = Math.ceil(n.titulo.offsetWidth - n.tema.clientWidth);
        n.tema.classList.toggle('largo', sobra > 0);
        n.tema.style.setProperty('--sobra', Math.max(0, sobra));
    }

    // La forma del reproductor: toda la sala, o solo él en la esquina
    function pintarForma() {
        caja.hidden = !disco;
        caja.classList.toggle('mini', !abierta);
        caja.setAttribute('role', abierta ? 'dialog' : 'region');
        caja.ariaModal = abierta ? 'true' : null;
        caja.setAttribute('aria-label', abierta ? 'Sala de escucha' : 'Reproductor');
        document.body.classList.toggle('con-mini', Boolean(disco) && !abierta);
        pintarPantalla();
        if (!disco) return;
        n.de.textContent = abierta || deAntes || Sonido.fuente() === undefined || tieneAudio()
            ? [disco.artista, disco.titulo + (disco.anio ? ` (${disco.anio})` : '')].join(' · ') : 'Sin audio';
    }

    // La tele muestra el video y, si no hay, un cartel que explica por qué. Se prende cuando baja
    // la púa, y mientras suena está siempre a la vista: YouTube no permite que se escuche un video
    // escondido. Los temas con un mp3 propio no la necesitan.
    function pintarPantalla() {
        const hay = Boolean(disco) && Sonido.conVideo(), fuente = Sonido.fuente();
        caja.classList.toggle('con-video', hay);
        caja.classList.toggle('tele-prendida', hay && prendida);
        caja.classList.toggle('sin-pantalla', Boolean(fuente && fuente.mp3 && !fuente.falla));
        caja.classList.toggle('guardada', guardada);
        document.body.classList.toggle('con-pantalla', hay && !abierta && !guardada);
        const html = hay || !disco || deAntes || tieneAudio() ? '' : cartelDeLaPantalla(fuente);
        if (cartelPuesto === html) return;
        cartelPuesto = html;
        Sonido.cartel.innerHTML = html;
    }

    function cartelDeLaPantalla(fuente) {
        if (fuente === undefined) return '<p>Buscando el tema…</p>';
        const enYoutube = (texto, ruta) => `<a href="https://www.youtube.com/${ruta}" target="_blank" rel="noopener">${texto}</a>`;
        const buscar = `results?search_query=${encodeURIComponent(`${disco.artista} ${disco.temas[tema].titulo}`)}`;
        const [titulo, texto, enlace] = !fuente ? ['Este tema no se puede escuchar acá', 'No encontramos su video oficial.', enYoutube('Buscarlo en YouTube', buscar)]
            : fuente.falla === 'bloqueado' ? ['Este video no se puede ver acá', 'YouTube solo lo muestra en su sitio.', enYoutube('Verlo en YouTube', `watch?v=${fuente.video}`)]
            : ['No se pudo cargar el tema', fuente.video ? 'Puede ser la conexión, o algo que esté bloqueando a YouTube.'
                : window.location.hostname === 'localhost' ? 'Fijate que siga abierta la ventana de Rockify.' : 'Puede ser la conexión.', '<button type="button">Probar de nuevo</button>'];
        return `<strong>${titulo}</strong><p>${texto}</p>${enlace}`;
    }

    function pintarEstado() {
        caja.classList.toggle('sonando', sonando);
        n.play.setAttribute('aria-label', sonando ? 'Pausar' : 'Reproducir');
        n.play.firstElementChild.className = `fas ${sonando ? 'fa-pause' : 'fa-play'}`;
        if (!cargando()) avisarAudio();
        pintarForma();
        pintarCarga();
    }

    // Una vuelta de luz alrededor del play. Si sigue, además se dice qué pasa
    let relojCarga = 0;
    function pintarCarga() {
        const carga = cargando(), antes = caja.classList.contains('cargando');
        caja.classList.toggle('cargando', carga);
        if (carga === antes) return;
        clearTimeout(relojCarga);
        if (carga) relojCarga = setTimeout(avisarCarga, 1500);
        else avisarAudio();
    }

    function pintarModos() {
        const repite = Cola.repetir(), proximo = disco && disco.temas[Cola.proximo()];
        const dice = { no: 'Repetir', disco: 'Se repite el disco', tema: 'Se repite este tema' }[repite];
        n.aleatorio.forEach(b => b.setAttribute('aria-pressed', String(Cola.aleatorio())));
        n.repetir.forEach(b => {
            b.dataset.modo = repite;
            b.title = dice;
            b.setAttribute('aria-label', repite === 'no' ? 'Repetir: no' : dice);
        });
        n.repite.textContent = { no: 'Repetir', disco: 'Repetir todo', tema: 'Repetir este' }[repite];
        n.siguiente.title = proximo ? `Sigue: ${proximo.titulo}` : '';
    }

    function pintarVolumen() {
        const v = Sonido.nivel();
        n.volumen.value = Math.round(v * 100);
        n.volumen.style.setProperty('--parte', `${v * 100}%`);
        n.silenciar.title = v ? 'Silenciar' : 'Volver a escuchar';
        n.silenciar.setAttribute('aria-label', n.silenciar.title);
        n.silenciar.firstElementChild.className = `fas ${!v ? 'fa-volume-mute' : v < .5 ? 'fa-volume-down' : 'fa-volume-up'}`;
    }

    const minutos = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

    function pintarAvance() {
        const { largo, va: ahora } = porDonde(), va = arrastra ? largo * n.barra.value / 1000 : ahora;
        const parte = largo ? va / largo : 0;
        n.barra.disabled = !largo;
        if (!arrastra) n.barra.value = Math.round(parte * 1000);
        n.barra.style.setProperty('--parte', `${parte * 100}%`);
        n.va.textContent = minutos(va);
        n.largo.textContent = largo ? minutos(largo) : '-:--';
        if (!largo) return;
        n.barra.setAttribute('aria-valuetext', `${minutos(va)} de ${minutos(largo)}`);
        if (abierta) ESCENAS.correrCinta(n.adorno, parte);
        // La púa acompaña el tema surco a surco
        if (sonando && lugar !== 'tapa' && pose.alzado === APOYADO && !n.brazo.getAnimations().length) {
            pose.angulo = anguloActual();
            n.brazo.style.transform = brazo(pose.angulo, APOYADO);
            n.brazoSombra.style.transform = `rotateZ(${pose.angulo.toFixed(2)}deg)`;
            seguirBrazo();
        }
    }

    return {
        poner,
        elegirLugar,
        lugar: () => lugar,
        suena: () => sonando,
        loUltimo,
        recordar,
        // script.js conoce las discografías: le dice a la sala qué hay en la batea
        configurar(opciones) {
            vecinos = opciones.vecinos;
            alElegirVecino = opciones.alElegirVecino;
        }
    };
})();
