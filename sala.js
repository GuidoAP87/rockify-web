// ======================================================
//  LA SALA DE ESCUCHA
// ======================================================
// El reproductor del sitio. Al poner un disco se abre un lugar en 3D: el vinilo
// sale de la funda, vuela al tocadiscos y baja la púa. El lugar lo elige quien
// escucha y queda guardado en el navegador. Los lugares están en escenas.js; los
// surcos, la etiqueta y el ruido de la púa, en vinilo.js.
//
// El cuarto y la mesa son fotos. Lo que se mueve (la funda, el disco, el plato y el
// brazo) está en 3D, visto con la misma cámara con que se sacaron esas fotos.
//
// Un "disco" es { clave, artistId, albumIndex, artista, titulo, anio, tapa, temas }.
// clave lo identifica (sirve para saber si ya está puesto) y temas es
// [{ titulo, archivo }], con archivo en null si no hay mp3.

const Sala = (() => {
    const CLAVE = 'rockify.lugar';
    const POR_DEFECTO = 'pieza';
    const movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Medidas del tocadiscos, en unidades del mundo 3D. El centro del plato y el
    // eje del brazo se miden desde el centro de la tapa del equipo.
    const EQUIPO = { alto: 46, plato: 14, centro: { x: -58, z: 0 }, eje: { x: 166, z: -118 }, brazo: 240 };
    const VUELTA = 1800; // 33 1/3 rpm
    const ALZADO = 4, APOYADO = -2.8; // grados del brazo en el aire y sobre el surco

    // Las cámaras de las fotos de la mesa: son las VISTAS de tools/estudio/fotos.js, y si
    // cambia una hay que cambiar la otra. ojo es la altura desde donde se mira; foto, lo
    // que abarca la imagen; borde, dónde termina la mesa atrás.
    const VISTAS = {
        ancha: { base: [980, 640], piso: .645, inclinacion: 32, ojo: 221, foto: { x: -960, y: -340, w: 1920, h: 710 }, borde: -133,
            funda: { x: -262, y: -162, z: -70, ry: 6 }, equipo: { x: 150, z: 4 }, salida: { x: 222, y: -34 } },
        alta: { base: [530, 830], piso: .6, inclinacion: 34, ojo: 300, foto: { x: -400, y: -300, w: 800, h: 750 }, borde: -148,
            funda: { x: 0, y: -160, z: -212, ry: 0 }, equipo: { x: 0, z: 8 }, salida: { x: 0, y: -206 } }
    };
    // El frente del atril, que tapa el pie de la funda (solo en la vista ancha)
    const ATRIL = { x: -362, y: -66, w: 216, h: 40 };

    const audio = new Audio();
    let caja = null;           // el <dialog>
    const n = {};              // nodos internos
    let disco = null;          // el disco cargado
    let vestido = null;        // el disco y el lado que muestran la funda y el vinilo
    let ladoPuesto = 'A';      // el que está hacia arriba
    let vuelta = null;         // la promesa del disco dándose vuelta
    let ambiente = null;       // lo que muestra el fondo: lugar, disco y tamaño
    let pedido = 0;            // el último cambio de fondo pedido
    let tema = 0;
    let lugar = leerLugar();
    let turno = 0;             // cada acción nueva invalida las animaciones viejas
    let sonando = false;       // el plato gira y la púa está apoyada
    let puesto = false;        // el vinilo está en el plato
    let enPausa = false;       // lo frenó quien escucha
    let giros = [];
    let velocidad = 0;
    let rampa = 0;
    let vecinos = () => [];    // los otros discos de la banda; lo define script.js
    let alElegirVecino = () => {};
    let mini = null;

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
        caja = document.createElement('dialog');
        caja.className = 'sala';
        caja.setAttribute('aria-label', 'Sala de escucha');
        caja.innerHTML = `
            <div class="sala-fondo"></div>
            <div class="sala-escenario" aria-hidden="true">
                <img class="mesa-foto" alt="" decoding="sync">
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

            <div class="sala-arriba">
                <div class="lugares" role="radiogroup" aria-label="Dónde lo escuchás"></div>
                <button type="button" class="sala-boton sala-cerrar" aria-label="Salir de la sala"><i class="fas fa-times"></i></button>
            </div>

            <aside class="sala-panel" hidden>
                <div class="sala-solapas" role="tablist">
                    <button type="button" role="tab" data-solapa="temas">Temas</button>
                    <button type="button" role="tab" data-solapa="discos">Otros discos</button>
                    <button type="button" class="panel-cerrar" data-hacer="cerrarPanel" aria-label="Cerrar la lista"><i class="fas fa-chevron-down"></i></button>
                </div>
                <ol class="sala-temas"></ol>
                <div class="sala-discos"></div>
            </aside>

            <div class="sala-abajo">
                <div class="sala-avance" hidden><input type="range" min="0" max="1000" value="0" aria-label="Avance del tema"><time>0:00</time></div>
                <div class="sala-datos">
                    <strong class="sala-tema"></strong>
                    <span class="sala-de"></span>
                    <span class="sala-aviso" role="status"></span>
                </div>
                <div class="sala-controles">
                    <button type="button" class="sala-boton" data-hacer="anterior" aria-label="Tema anterior"><i class="fas fa-step-backward"></i></button>
                    <button type="button" class="sala-boton sala-play" data-hacer="alternar" aria-label="Pausar"><i class="fas fa-pause"></i></button>
                    <button type="button" class="sala-boton" data-hacer="siguiente" aria-label="Tema siguiente"><i class="fas fa-step-forward"></i></button>
                </div>
                <div class="sala-extras">
                    <button type="button" class="sala-boton sala-texto" data-abrir="temas" aria-expanded="false"><i class="fas fa-list-ol"></i> Temas</button>
                    <button type="button" class="sala-boton sala-texto" data-abrir="discos" aria-expanded="false"><i class="fas fa-compact-disc"></i> Discos</button>
                    <button type="button" class="sala-boton sala-texto sala-pua" data-hacer="pua" aria-pressed="true" title="El ruido de la púa sobre el vinilo"><i class="fas fa-volume-down"></i> Púa</button>
                </div>
            </div>`;
        document.body.appendChild(caja);

        const q = s => caja.querySelector(s);
        Object.assign(n, {
            fondo: q('.sala-fondo'), escenario: q('.sala-escenario'), mesa: q('.mesa-foto'), mundo: q('.mundo'), atril: q('.atril-frente'),
            despertador: q('.despertador'), funda: q('.funda'), tapa: q('.funda-frente img'), interior: q('.funda-interior'), equipo: q('.equipo'),
            brazo: q('.brazo'), brazoSombra: q('.brazo-sombra'), disco: q('.disco'), giro: q('.disco-giro'), lienzo: q('.disco-giro canvas'),
            reverso: q('.disco-reverso'), sombra: q('.disco-sombra'), plato: q('.plato-cara'), pua: q('.sala-pua'),
            lugares: q('.lugares'), panel: q('.sala-panel'), temas: q('.sala-temas'), discos: q('.sala-discos'),
            tema: q('.sala-tema'), de: q('.sala-de'), aviso: q('.sala-aviso'), play: q('.sala-play'),
            avance: q('.sala-avance'), barra: q('.sala-avance input'), reloj: q('.sala-avance time')
        });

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
        crearMini();
        marcarPua();
    }

    function conectar() {
        caja.addEventListener('click', e => {
            const lug = e.target.closest('button[data-lugar]'); // la sala también tiene data-lugar
            const hacer = e.target.closest('[data-hacer]');
            const abrir = e.target.closest('[data-abrir]');
            const solapa = e.target.closest('[data-solapa]');
            const fila = e.target.closest('[data-tema]');
            const otro = e.target.closest('[data-vecino]');
            if (lug) elegirLugar(lug.dataset.lugar);
            else if (hacer) acciones[hacer.dataset.hacer]();
            else if (abrir) alternarPanel(abrir.dataset.abrir);
            else if (solapa) mostrarPanel(solapa.dataset.solapa);
            else if (fila) irA(Number(fila.dataset.tema));
            else if (otro) alElegirVecino(disco.artistId, Number(otro.dataset.vecino));
            else if (e.target.closest('.sala-cerrar')) salir();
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

        caja.addEventListener('keydown', e => {
            if (e.target.matches('input')) return;
            if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); alternar(); }
            else if (e.key === 'ArrowRight') siguiente();
            else if (e.key === 'ArrowLeft') anterior();
        });

        caja.addEventListener('cancel', e => { e.preventDefault(); salir(); });
        window.addEventListener('popstate', () => { if (caja.open) ocultar(); });
        let espera;
        window.addEventListener('resize', () => {
            if (!caja.open) return;
            acomodar();
            clearTimeout(espera);
            espera = setTimeout(() => { if (caja.open) ambientar(); }, 200); // puede hacer falta otra foto
        });
        document.addEventListener('visibilitychange', () => { if (document.hidden) Pua.levantar(); else if (caja.open && sonando) Pua.apoyar(tieneAudio()); });
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) caja.addEventListener('pointermove', mirar);
        setInterval(() => { if (caja.open) ponerHora(); }, 5000);

        audio.addEventListener('ended', siguiente);
        audio.addEventListener('timeupdate', pintarAvance);
        audio.addEventListener('loadedmetadata', pintarAvance);
        audio.addEventListener('error', () => { if (audio.getAttribute('src')) avisar('No se pudo cargar el audio de este tema.'); });
        n.barra.addEventListener('input', () => {
            if (audio.duration) audio.currentTime = audio.duration * n.barra.value / 1000;
        });
    }

    // Ángulo del brazo para que la púa caiga a cierta distancia del centro
    function anguloPara(radio) {
        const dx = EQUIPO.centro.x - EQUIPO.eje.x, dz = EQUIPO.centro.z - EQUIPO.eje.z;
        const d = Math.hypot(dx, dz), L = EQUIPO.brazo;
        const alCentro = Math.atan2(-dx, dz);
        const abertura = Math.acos((L * L + d * d - radio * radio) / (2 * L * d));
        return (alCentro - abertura) * 180 / Math.PI;
    }

    function anguloActual() {
        const total = disco ? disco.temas.length : 1;
        const avance = audio.duration && tieneAudio() ? Math.min(.999, audio.currentTime / audio.duration) : 0.06;
        return anguloPara(Vinilo.radioDelTema(total, tema + avance));
    }

    // --------------------------------------------------
    //  Posiciones en el espacio
    // --------------------------------------------------
    const conPanel = () => !n.panel.hidden && caja.clientWidth > 1000;
    const ancho = () => caja.clientWidth - (conPanel() ? 360 : 0);
    const esAlta = () => ancho() / caja.clientHeight < 0.95;

    function medidas() {
        const w = ancho(), h = caja.clientHeight, angosto = esAlta();
        if (lugar === 'tapa') {
            const s = angosto ? Math.min(w / 430, h / 700) : Math.min(w / 760, h / 560);
            return {
                s, centro: w / 2, piso: angosto ? 0.41 : 0.45, inclinacion: 0, ojo: 0,
                funda: angosto ? { x: 0, y: 40, z: 0, ry: 0 } : { x: -78, y: 0, z: 0, ry: 0 },
                salida: angosto ? { x: 0, y: -118 } : { x: 158, y: 0 }
            };
        }
        // La mesa llega siempre a los bordes, hasta en las ventanas más apaisadas
        const v = VISTAS[angosto ? 'alta' : 'ancha'], alBorde = (caja.clientWidth - w / 2) / (v.foto.w / 2);
        return { ...v, s: Math.max(alBorde, Math.min(w / v.base[0], h / v.base[1])), centro: w / 2 };
    }

    const forma = (x, y, z, ry, kx, ky, rx) =>
        `translate3d(${x}px, ${y}px, ${z}px) rotateY(${ry}deg) translate(${kx}px, ${ky}px) rotateX(${rx}deg)`;

    function poses() {
        const m = medidas(), f = m.funda, p = {};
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

    function acomodar() {
        caja.classList.toggle('alta', esAlta());
        const m = medidas(), s = m.s, cy = m.piso * caja.clientHeight;
        n.escenario.style.perspective = `${1500 * s}px`;
        n.escenario.style.perspectiveOrigin = `${m.centro}px ${cy - m.ojo * s}px`;
        n.mundo.style.left = `${m.centro}px`;
        n.mundo.style.top = `${cy}px`;
        n.mundo.style.transform = `scale3d(${s}, ${s}, ${s}) rotateX(${-m.inclinacion}deg)`;
        n.funda.style.transform = `translate3d(${m.funda.x}px, ${m.funda.y}px, ${m.funda.z}px) rotateY(${m.funda.ry}deg)`;
        if (m.equipo) n.equipo.style.transform = `translate3d(${m.equipo.x}px, 0, ${m.equipo.z}px)`;
        if (m.foto) {
            const f = m.foto, a = ATRIL, px = k => `${(k * s).toFixed(2)}px`;
            const poner = (nodo, c) => Object.assign(nodo.style, { left: `${m.centro + c.x * s}px`, top: `${cy + c.y * s}px`, width: px(c.w), height: px(c.h) });
            poner(n.mesa, f);
            poner(n.atril, a);
            n.atril.style.backgroundSize = `${px(f.w)} ${px(f.h)}`;
            n.atril.style.backgroundPosition = `${px(f.x - a.x)} ${px(f.y - a.y)}`;
        }
        if (puesto) n.disco.style.transform = poses().final;
        ubicarCuarto(m);
    }

    // El cuarto cubre la pantalla de punta a punta, y se corre apenas cuando se mueve el mouse
    const mira = { x: 0, y: 0, ax: 0, ay: 0, cuadro: 0 };
    const escalaDelCuarto = () => Math.max(caja.clientWidth / 1600, caja.clientHeight / 900);

    function ubicarCuarto(m = medidas()) {
        const cuarto = n.fondo.lastElementChild;
        if (!cuarto || !cuarto.matches('.cuarto')) return;
        const k = escalaDelCuarto(), g = k * 1.02;
        // En ventanas bajas la mesa taparía demasiado: el cuarto sube la mitad de lo que falta
        const borde = m.borde ? m.piso * caja.clientHeight + m.borde * m.s : 0, sube = Math.min(0, (borde - 415 * k) / 2);
        cuarto.style.transform = `translate3d(${(caja.clientWidth / 2 - 800 * g + mira.x).toFixed(2)}px, ${(sube - 4 + mira.y).toFixed(2)}px, 0) scale(${g})`;
    }

    function mirar(e) {
        if (movimientoReducido.matches) return;
        mira.ax = (.5 - e.clientX / caja.clientWidth) * 16;
        mira.ay = (.5 - e.clientY / caja.clientHeight) * 7;
        if (mira.cuadro) return;
        const paso = () => {
            mira.x += (mira.ax - mira.x) * .07;
            mira.y += (mira.ay - mira.y) * .07;
            ubicarCuarto();
            mira.cuadro = caja.open && Math.abs(mira.ax - mira.x) + Math.abs(mira.ay - mira.y) > .06 ? requestAnimationFrame(paso) : 0;
        };
        mira.cuadro = requestAnimationFrame(paso);
    }

    // --------------------------------------------------
    //  Animaciones
    // --------------------------------------------------
    const esperar = ms => new Promise(r => setTimeout(r, movimientoReducido.matches ? 0 : ms));

    // Anima y deja fija la última pose
    async function mover(nodo, cuadros, duracion, opciones = {}) {
        const ultimo = cuadros[cuadros.length - 1];
        nodo.getAnimations().forEach(a => a.cancel());
        if (movimientoReducido.matches) { nodo.style.transform = ultimo.transform; return; }
        const a = nodo.animate(cuadros, { duration: duracion, fill: 'both', easing: 'linear', ...opciones });
        try { await a.finished; } catch (e) { return; }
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
            mover(n.brazoSombra, [{ transform: n.brazoSombra.style.transform || 'rotateZ(0deg)' }, { transform: `rotateZ(${angulo.toFixed(2)}deg)` }], duracion, e)
        ]);
    }

    function girar(objetivo, ms) {
        cancelAnimationFrame(rampa);
        if (movimientoReducido.matches) { velocidad = 0; giros.forEach(g => g.pause()); return; }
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
            await a.finished.catch(() => {});
            n.funda.style.opacity = 1;
            await viajera.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'both' }).finished.catch(() => {});
            viajera.remove();
        }
        n.funda.style.opacity = 1;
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
        const p = poses();
        await moverBrazo(pose.angulo, ALZADO, 220);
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
            await moverBrazo(destino, APOYADO, 320);
        }
        if (mio !== turno) return;
        sonar();
    }

    // --------------------------------------------------
    //  Sonido
    // --------------------------------------------------
    const tieneAudio = () => !!(disco && disco.temas[tema] && disco.temas[tema].archivo);

    // Se llama dentro del clic: así el navegador deja que suene unos segundos después
    function prepararAudio() {
        enPausa = false;
        Pua.preparar();
        audio.pause();
        if (!tieneAudio()) { audio.removeAttribute('src'); audio.load(); return; }
        audio.src = `audio/${disco.temas[tema].archivo}`;
        audio.muted = true;
        audio.play().then(() => { if (!sonando) { audio.pause(); audio.currentTime = 0; } audio.muted = false; })
            .catch(() => { audio.muted = false; });
    }

    function sonar() {
        sonando = true;
        enPausa = false;
        if (caja.open) Pua.apoyar(tieneAudio());
        if (tieneAudio()) {
            audio.muted = false;
            audio.play().catch(() => avisar('El navegador frenó el audio. Tocá play para escucharlo.'));
        }
        pintarEstado();
    }

    // La púa se levanta: para la música y para la fritura
    function callar() {
        sonando = false;
        Pua.levantar();
    }

    function avisar(texto) { n.aviso.textContent = texto; }
    const avisarAudio = () => avisar(tieneAudio() ? '' : 'Este tema todavía no tiene audio cargado.');

    // --------------------------------------------------
    //  Lo que puede hacer quien escucha
    // --------------------------------------------------
    async function poner(nuevo, indice = 0, origen = null) {
        if (!caja) crear();
        const mio = ++turno;
        const abierta = caja.open;
        const mismo = disco && puesto && disco.clave === nuevo.clave;

        if (mismo) {
            tema = indice;
            callar();
            prepararAudio();
            pintarTodo();
            if (abierta) acomodar(); else volver(); // el lugar pudo cambiar con la sala cerrada
            if (velocidad < 1) girar(1, 700);
            await bajarPua(mio);
            return;
        }

        const cambia = abierta && puesto;
        if (vuelta) await vuelta;
        if (mio !== turno) return;
        callar();
        disco = nuevo;
        tema = indice;
        puesto = false;
        prepararAudio();
        pintarTodo();
        const lista = abierta ? prepararLugar() : null; // las tapas nuevas se cargan mientras el otro vuelve
        if (cambia) {
            await guardarDisco(mio); // el anterior vuelve a su funda
            if (mio !== turno) return;
        }

        const vestida = vestir();
        if (abierta) { colgarLugar(await lista); await vestida; if (mio !== turno) return; }
        else { caja.dataset.lugar = lugar; mostrar(); }
        reiniciarEquipo();
        acomodar();

        const copia = presentarTapa(origen);
        if (!abierta) {
            // Con una conexión muy lenta no se espera para siempre: el cuarto aparece cuando llega
            const listo = Promise.race([Promise.all([ambientar(), vestida]), new Promise(r => setTimeout(r, 12000))]);
            if (movimientoReducido.matches) await listo;
            else {
                await prepararSala(listo);
                if (!caja.open) return; // se arrepintió antes de entrar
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
        n.disco.style.transform = poses().guardado;
        n.disco.style.visibility = 'hidden';
    }

    async function irA(indice) {
        if (!disco) return;
        const total = disco.temas.length;
        const mio = ++turno;
        tema = (indice + total) % total;
        callar();
        prepararAudio();
        pintarTodo();
        if (!puesto) { dejarPuesto(); }
        if (velocidad < 1) girar(1, 700);
        await bajarPua(mio);
    }

    const siguiente = () => irA(tema + 1);
    const anterior = () => irA(tema - 1);

    async function alternar() {
        if (!disco) return;
        const mio = ++turno;
        if (sonando) {
            callar();
            enPausa = true;
            audio.pause();
            pintarEstado();
            if (lugar !== 'tapa') await moverBrazo(pose.angulo, ALZADO, 260);
            if (mio === turno) girar(0, 1100);
        } else {
            Pua.preparar();
            if (!puesto) dejarPuesto();
            girar(1, 700);
            await bajarPua(mio);
        }
    }

    const cerrarPanel = () => { n.panel.hidden = true; marcarPanel(); acomodar(); n.play.focus({ preventScroll: true }); };
    const pua = () => { if (Pua.alternar() && sonando) { Pua.preparar(); Pua.apoyar(tieneAudio()); } marcarPua(); };
    const acciones = { alternar, siguiente, anterior, cerrarPanel, pua };

    function marcarPua() {
        n.pua.setAttribute('aria-pressed', String(Pua.prendida()));
        n.pua.firstElementChild.className = `fas ${Pua.prendida() ? 'fa-volume-down' : 'fa-volume-mute'}`;
    }

    // Si interrumpen el vuelo, el disco aparece directamente en su lugar
    function dejarPuesto() {
        vestir();
        n.disco.getAnimations().forEach(a => a.cancel());
        n.disco.style.visibility = 'visible';
        n.disco.style.transform = poses().final;
        n.funda.style.opacity = 1;
        puesto = true;
        acompañar(true, 0);
    }

    async function elegirLugar(id) {
        if (!ESCENAS[id] || id === lugar) return;
        if (!caja || !caja.open) { lugar = id; guardarLugar(); return; }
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
        const angulo = lugar === 'tapa' ? 0 : anguloActual();
        [n.brazo, n.brazoSombra].forEach(x => x.getAnimations().forEach(a => a.cancel()));
        pose = { angulo, alzado: sonando ? APOYADO : ALZADO };
        n.brazo.style.transform = brazo(angulo, pose.alzado);
        n.brazoSombra.style.transform = `rotateZ(${angulo.toFixed(2)}deg)`;
    }

    // --------------------------------------------------
    //  Abrir y cerrar
    // --------------------------------------------------
    // Vuelve a la sala con el disco que ya estaba puesto
    function volver() {
        caja.dataset.lugar = lugar;
        mostrar();
        reacomodar();
        if (sonando) Pua.apoyar(tieneAudio());
        ambientar().then(() => { if (caja.open) reacomodar(); });
    }

    function mostrar() {
        caja.showModal();
        document.documentElement.classList.add('en-la-sala');
        history.pushState({ sala: true }, '');
        prender();
        n.play.focus({ preventScroll: true });
        ponerHora();
        pintarMini();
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
        caja.close();
        Pua.levantar(); // afuera de la sala queda solo la música
        document.documentElement.classList.remove('en-la-sala');
        pintarMini();
        if (!disco || puesto) return;
        // Se fue en pleno vuelo: el disco queda puesto y suena desde la barra
        const mio = ++turno;
        caja.querySelectorAll('.tapa-viajera').forEach(v => v.remove());
        dejarPuesto();
        girar(1, 1);
        bajarPua(mio);
    }

    function alternarPanel(cual) {
        const abierto = !n.panel.hidden && n.panel.dataset.ver === cual;
        if (abierto) { n.panel.hidden = true; marcarPanel(); acomodar(); }
        else mostrarPanel(cual);
    }

    function mostrarPanel(cual) {
        n.panel.hidden = false;
        n.panel.dataset.ver = cual;
        marcarPanel();
        acomodar();
    }

    function marcarPanel() {
        const ver = n.panel.hidden ? null : n.panel.dataset.ver;
        caja.querySelectorAll('[data-abrir]').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.abrir === ver)));
        caja.querySelectorAll('[data-solapa]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.solapa === ver)));
        const actual = n.temas.querySelector('[aria-current]');
        if (ver === 'temas' && actual) n.temas.scrollTop = actual.offsetTop - n.temas.clientHeight / 2;
    }

    // --------------------------------------------------
    //  Pintar
    // --------------------------------------------------
    // Qué parte del cuarto se ve, y con cuánta definición conviene pintarla
    function encuadre() {
        const alta = caja.clientWidth / caja.clientHeight < 0.95, k = escalaDelCuarto();
        const mitad = Math.min(alta ? 440 : 800, Math.ceil(caja.clientWidth / 2 / k / 20 + 1) * 20);
        const res = Math.ceil(k * Math.min(3, window.devicePixelRatio || 1) * 5) / 5;
        return { alta, desde: 800 - mitad, hasta: 800 + mitad, res: Math.min(alta ? 2.8 : 2, Math.max(1.2, res)) };
    }

    // Busca las fotos del lugar y lo arma con las cosas de la banda, sin mostrarlo todavía
    async function prepararLugar() {
        const mio = ++pedido, id = lugar, mesaAlta = esAlta(), marco = encuadre();
        const clave = [id, mesaAlta, disco.clave, marco.alta, marco.desde, marco.res].join('|');
        const listo = { mio, id, clave, fotos: Fotos.de(id, { mesaAlta, fondoAlto: marco.alta }) };
        if (clave === ambiente) return listo;
        const otras = vecinos(disco).map(v => v.tapa).filter(t => t !== disco.tapa);
        // Siempre hay al menos cuatro imágenes para colgar, aunque se repitan
        const tapas = [disco.tapa, ...otras], base = tapas.length;
        while (tapas.length < 4) tapas.push(tapas[tapas.length % base]);
        const banda = { nombre: disco.artista, temas: disco.temas.map(t => t.titulo), tapas };
        const [nodo] = await Promise.all([ESCENAS.armar(id, banda, marco), ...Object.values(listo.fotos).map(Fotos.cargar)]);
        return { ...listo, nodo };
    }

    function colgarLugar({ mio, id, clave, nodo, fotos }) {
        if (mio !== pedido || !nodo) return; // hay uno más nuevo en camino, o ya está colgado
        ambiente = clave;
        caja.dataset.lugar = id;
        // Si la luz está prendida (cambió el disco o la ventana), se pasa de uno a otro con un fundido
        const aLaVista = caja.open && caja.classList.contains('prendida') && !caja.classList.contains('cambiando') && !movimientoReducido.matches;
        if (aLaVista && n.fondo.lastElementChild) {
            const viejos = [...n.fondo.children], quitar = () => viejos.forEach(v => v.remove());
            n.fondo.appendChild(nodo);
            nodo.animate([{ opacity: 0 }, { opacity: 1 }], 600).finished.then(quitar, quitar);
        } else n.fondo.replaceChildren(nodo);
        if (fotos.mesa) n.mesa.src = fotos.mesa;
        ['mesa', 'plato', 'brazo', 'brillo'].forEach(f => { if (fotos[f]) caja.style.setProperty(`--${f}`, `url("${fotos[f]}")`); });
        marcarLugar();
        ponerHora();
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

    // Con la página ya cargada, trae las fotos del lugar elegido: así la primera vez no hay que esperar
    function precargar() {
        const red = navigator.connection;
        if (red && (red.saveData || /2g/.test(red.effectiveType || ''))) return;
        const alta = window.innerWidth / window.innerHeight < 0.95;
        Object.values(Fotos.de(lugar, { mesaAlta: alta, fondoAlto: alta })).forEach(Fotos.cargar);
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
        const actual = disco.temas[tema];
        n.tema.textContent = actual.titulo;
        n.de.textContent = [disco.artista, disco.titulo + (disco.anio ? ` (${disco.anio})` : '')].join(' · ');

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
            b.textContent = t.titulo;
            if (t.archivo) b.classList.add('con-audio');
            if (i === tema) b.setAttribute('aria-current', 'true');
            li.appendChild(b);
            n.temas.appendChild(li);
        });

        n.discos.innerHTML = '';
        vecinos(disco).forEach(v => {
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
        marcarPanel();
        pintarEstado();
        pintarAvance();
    }

    function pintarEstado() {
        caja.classList.toggle('sonando', sonando);
        const icono = sonando ? 'fa-pause' : 'fa-play', nombre = sonando ? 'Pausar' : 'Reproducir';
        [n.play, mini && mini.querySelector('[data-hacer="alternar"]')].forEach(b => {
            if (!b) return;
            b.setAttribute('aria-label', nombre);
            b.firstElementChild.className = `fas ${icono}`;
        });
        avisarAudio();
        pintarMini();
    }

    const minutos = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

    function pintarAvance() {
        const hay = tieneAudio() && audio.duration;
        n.avance.hidden = !hay;
        if (!hay) return;
        const parte = audio.currentTime / audio.duration;
        n.barra.value = Math.round(parte * 1000);
        n.barra.style.setProperty('--parte', `${parte * 100}%`);
        n.barra.setAttribute('aria-valuetext', `${minutos(audio.currentTime)} de ${minutos(audio.duration)}`);
        n.reloj.textContent = `${minutos(audio.currentTime)} / ${minutos(audio.duration)}`;
        // La púa acompaña el tema surco a surco
        if (sonando && lugar !== 'tapa' && pose.alzado === APOYADO && !n.brazo.getAnimations().length) {
            pose.angulo = anguloActual();
            n.brazo.style.transform = brazo(pose.angulo, APOYADO);
            n.brazoSombra.style.transform = `rotateZ(${pose.angulo.toFixed(2)}deg)`;
        }
    }

    // La barra que queda al salir de la sala con un disco puesto
    function crearMini() {
        mini = document.createElement('div');
        mini.className = 'mini';
        mini.hidden = true;
        mini.innerHTML = `
            <button type="button" class="mini-abrir" aria-label="Volver a la sala">
                <span class="mini-disco"><img alt=""></span>
                <span class="mini-datos"><strong></strong><span></span></span>
            </button>
            <button type="button" class="sala-boton" data-hacer="anterior" aria-label="Tema anterior"><i class="fas fa-step-backward"></i></button>
            <button type="button" class="sala-boton" data-hacer="alternar" aria-label="Reproducir"><i class="fas fa-play"></i></button>
            <button type="button" class="sala-boton" data-hacer="siguiente" aria-label="Tema siguiente"><i class="fas fa-step-forward"></i></button>
            <button type="button" class="sala-boton mini-sala" aria-label="Volver a la sala"><i class="fas fa-expand-alt"></i></button>`;
        mini.addEventListener('click', e => {
            const hacer = e.target.closest('[data-hacer]');
            if (hacer) acciones[hacer.dataset.hacer]();
            else if (e.target.closest('.mini-abrir, .mini-sala')) { Pua.preparar(); volver(); }
        });
        document.body.appendChild(mini);
    }

    function pintarMini() {
        if (!mini) return;
        mini.hidden = !disco || caja.open;
        document.body.classList.toggle('con-mini', !mini.hidden);
        if (!disco) return;
        mini.classList.toggle('sonando', sonando);
        const img = mini.querySelector('img');
        if (img.getAttribute('src') !== disco.tapa) img.src = disco.tapa;
        mini.querySelector('strong').textContent = disco.temas[tema].titulo;
        mini.querySelector('.mini-datos span').textContent = `${disco.artista} · ${disco.titulo}`;
    }

    return {
        poner,
        elegirLugar,
        lugar: () => lugar,
        // script.js conoce las discografías: le dice a la sala qué hay en la batea
        configurar(opciones) {
            vecinos = opciones.vecinos;
            alElegirVecino = opciones.alElegirVecino;
        }
    };
})();
