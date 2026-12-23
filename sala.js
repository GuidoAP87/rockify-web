// ======================================================
//  LA SALA DE ESCUCHA
// ======================================================
// El reproductor del sitio. Al poner un disco se abre un lugar en 3D: el vinilo
// sale de la funda, vuela al tocadiscos y baja la púa. El lugar lo elige quien
// escucha y queda guardado en el navegador. Los dibujos están en escenas.js.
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
    const SURCO = { afuera: 137, adentro: 62 };
    const VUELTA = 1800; // 33 1/3 rpm
    const ALZADO = 4, APOYADO = -2.8; // grados del brazo en el aire y sobre el surco

    const audio = new Audio();
    let caja = null;           // el <dialog>
    const n = {};              // nodos internos
    let disco = null;          // el disco cargado
    let vestido = null;        // el disco que muestran la funda y el vinilo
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
                <div class="mundo">
                    <div class="mueble-tapa"></div>
                    <div class="mueble-frente"></div>
                    <div class="funda">
                        <div class="funda-sombra"></div>
                        <div class="funda-atras"></div>
                        <div class="funda-frente"><img alt=""></div>
                    </div>
                    <div class="equipo">
                        <div class="equipo-sombra"></div>
                        <div class="equipo-lado izquierdo"></div>
                        <div class="equipo-lado derecho"></div>
                        <div class="equipo-frente"><span>ROCKIFY</span><i></i></div>
                        <div class="equipo-tapa">
                            <div class="equipo-superficie"></div>
                            <div class="plato"><b></b><b></b><b></b><div class="plato-cara"></div></div>
                            <div class="perilla"></div>
                            <div class="botonera"><span>33</span><span>45</span></div>
                            <div class="equipo-led"></div>
                            <div class="brazo-apoyo"></div>
                            <div class="brazo-base"><b></b><b></b><b></b></div>
                            <div class="brazo-sombra"></div>
                            <div class="brazo"><div class="brazo-contrapeso"></div><div class="brazo-tubo"></div><div class="brazo-capsula"></div></div>
                        </div>
                    </div>
                    <div class="disco">
                        <div class="disco-canto"></div>
                        <div class="disco-giro"><canvas width="640" height="640"></canvas><img class="disco-etiqueta" alt=""><i class="disco-agujero"></i></div>
                        <div class="disco-brillo"></div>
                    </div>
                </div>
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
                </div>
            </div>`;
        document.body.appendChild(caja);

        const q = s => caja.querySelector(s);
        Object.assign(n, {
            fondo: q('.sala-fondo'), escenario: q('.sala-escenario'), mundo: q('.mundo'), mueble: q('.mueble-tapa'), luz: q('.sala-luz'),
            funda: q('.funda'), tapa: q('.funda-frente img'), equipo: q('.equipo'), brazo: q('.brazo'), brazoSombra: q('.brazo-sombra'),
            disco: q('.disco'), giro: q('.disco-giro'), lienzo: q('.disco canvas'), etiqueta: q('.disco-etiqueta'), plato: q('.plato-cara'),
            lugares: q('.lugares'), panel: q('.sala-panel'), temas: q('.sala-temas'), discos: q('.sala-discos'),
            tema: q('.sala-tema'), de: q('.sala-de'), aviso: q('.sala-aviso'), play: q('.sala-play'),
            avance: q('.sala-avance'), barra: q('.sala-avance input'), reloj: q('.sala-avance time')
        });

        n.lugares.innerHTML = Object.entries(ESCENAS).map(([id, e]) =>
            `<button type="button" role="radio" data-lugar="${id}" aria-checked="false">${e.nombre}</button>`).join('');

        // El plato y el disco giran juntos; la velocidad sube y baja de a poco
        giros = [n.giro, n.plato].map(nodo => {
            const a = nodo.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: VUELTA, iterations: Infinity });
            a.pause();
            return a;
        });

        conectar();
        crearMini();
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
        window.addEventListener('resize', () => { if (caja.open) acomodar(); });

        audio.addEventListener('ended', siguiente);
        audio.addEventListener('timeupdate', pintarAvance);
        audio.addEventListener('loadedmetadata', pintarAvance);
        audio.addEventListener('error', () => { if (audio.getAttribute('src')) avisar('No se pudo cargar el audio de este tema.'); });
        n.barra.addEventListener('input', () => {
            if (audio.duration) audio.currentTime = audio.duration * n.barra.value / 1000;
        });
    }

    // --------------------------------------------------
    //  El vinilo: un surco más ancho entre tema y tema
    // --------------------------------------------------
    function dibujarDisco(cantidad) {
        const c = n.lienzo.getContext('2d', { willReadFrequently: true }), m = 320, escala = m / 148;
        c.clearRect(0, 0, 640, 640);
        c.beginPath(); c.arc(m, m, 319, 0, Math.PI * 2); c.fillStyle = '#0b0b0d'; c.fill();
        let semilla = 7;
        const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
        for (let r = SURCO.adentro * escala; r < SURCO.afuera * escala; r += 1.7) {
            c.beginPath(); c.arc(m, m, r, 0, Math.PI * 2);
            c.strokeStyle = `rgba(255,255,255,${(0.025 + azar() * 0.075).toFixed(3)})`;
            c.lineWidth = 0.9; c.stroke();
        }
        for (let i = 0; i <= cantidad; i++) {
            c.beginPath(); c.arc(m, m, radioDelTema(i, cantidad) * escala, 0, Math.PI * 2);
            c.strokeStyle = '#050506'; c.lineWidth = 5; c.stroke();
            c.beginPath(); c.arc(m, m, radioDelTema(i, cantidad) * escala + 3, 0, Math.PI * 2);
            c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 1; c.stroke();
        }
        c.beginPath(); c.arc(m, m, 316, 0, Math.PI * 2); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2; c.stroke();
    }

    const radioDelTema = (i, cantidad) => SURCO.afuera - (SURCO.afuera - SURCO.adentro) * (i / Math.max(1, cantidad));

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
        const avance = audio.duration && tieneAudio() ? audio.currentTime / audio.duration : 0.06;
        return anguloPara(radioDelTema(tema + avance, total));
    }

    // --------------------------------------------------
    //  Posiciones en el espacio
    // --------------------------------------------------
    function medidas() {
        const w = caja.clientWidth - (caja.classList.contains('con-panel') ? 360 : 0), h = caja.clientHeight;
        const angosto = w / h < 0.95;
        if (lugar === 'tapa') {
            const s = angosto ? Math.min(w / 430, h / 700) : Math.min(w / 760, h / 560);
            return {
                s, piso: angosto ? 0.41 : 0.45, inclinacion: 0,
                funda: angosto ? { x: 0, y: 40, z: 0, ry: 0 } : { x: -78, y: 0, z: 0, ry: 0 },
                salida: angosto ? { x: 0, y: -118 } : { x: 158, y: 0 }
            };
        }
        return angosto
            ? { s: Math.min(w / 500, h / 830), piso: 0.6, inclinacion: 34, funda: { x: 0, y: -150, z: -212, ry: 0 }, equipo: { x: 0, z: 8 }, salida: { x: 0, y: -206 } }
            : { s: Math.min(w / 980, h / 640), piso: 0.645, inclinacion: 32, funda: { x: -262, y: -150, z: -70, ry: 6 }, equipo: { x: 150, z: 4 }, salida: { x: 222, y: -34 } };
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
        return p;
    }

    function acomodar() {
        caja.classList.toggle('con-panel', !n.panel.hidden && caja.clientWidth > 1000);
        const m = medidas();
        n.escenario.style.perspective = `${1500 * m.s}px`;
        n.mundo.style.top = `${m.piso * 100}%`;
        n.mundo.style.transform = `scale3d(${m.s}, ${m.s}, ${m.s}) rotateX(${-m.inclinacion}deg)`;
        n.funda.style.transform = `translate3d(${m.funda.x}px, ${m.funda.y}px, ${m.funda.z}px) rotateY(${m.funda.ry}deg)`;
        if (m.equipo) n.equipo.style.transform = `translate3d(${m.equipo.x}px, 0, ${m.equipo.z}px)`;
        if (puesto) n.disco.style.transform = poses().final;
        subirFondo();
    }

    // En ventanas bajas la mesa taparía el dibujo: el fondo sube la mitad de lo que falta
    function subirFondo() {
        const dibujo = n.fondo.querySelector('svg');
        if (!dibujo) return;
        const escala = Math.max(caja.clientWidth / 1600, caja.clientHeight / 900);
        const borde = n.mueble.getBoundingClientRect().top;
        dibujo.style.transform = `translateY(${Math.min(0, (borde - 432 * escala) / 2)}px)`;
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
    async function prepararSala() {
        caja.classList.remove('dibujada', 'prendida');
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

    async function guardarDisco(mio) {
        const p = poses();
        await moverBrazo(pose.angulo, ALZADO, 220);
        if (mio !== turno) return;
        const vuelve = moverBrazo(0, 0, 650);
        girar(0, 500);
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
        if (tieneAudio()) {
            audio.muted = false;
            audio.play().catch(() => avisar('El navegador frenó el audio. Tocá play para escucharlo.'));
        }
        pintarEstado();
    }

    function avisar(texto) { n.aviso.textContent = texto; }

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
            sonando = false;
            prepararAudio();
            pintarTodo();
            if (abierta) acomodar();
            else { mostrar(); pintarLugar(); reacomodar(); } // el lugar pudo cambiar con la sala cerrada
            if (velocidad < 1) girar(1, 700);
            await bajarPua(mio);
            return;
        }

        const cambia = abierta && puesto;
        sonando = false;
        disco = nuevo;
        tema = indice;
        puesto = false;
        prepararAudio();
        pintarTodo();
        if (cambia) {
            await guardarDisco(mio); // el anterior vuelve a su funda
            if (mio !== turno) return;
        }

        vestir();
        if (!abierta) mostrar();
        pintarLugar();
        reiniciarEquipo();
        acomodar();

        const copia = presentarTapa(origen);
        if (!abierta && !movimientoReducido.matches) {
            await prepararSala();
            prender();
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

    // Pone la tapa y los surcos del disco cargado
    function vestir() {
        if (vestido === disco.clave) return;
        vestido = disco.clave;
        dibujarDisco(disco.temas.length);
        n.tapa.src = n.etiqueta.src = disco.tapa;
    }

    function reiniciarEquipo() {
        [n.disco, n.brazo, n.brazoSombra].forEach(x => x.getAnimations().forEach(a => a.cancel()));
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
        sonando = false;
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
            sonando = false;
            enPausa = true;
            audio.pause();
            pintarEstado();
            if (lugar !== 'tapa') await moverBrazo(pose.angulo, ALZADO, 260);
            if (mio === turno) girar(0, 1100);
        } else {
            if (!puesto) dejarPuesto();
            girar(1, 700);
            await bajarPua(mio);
        }
    }

    const cerrarPanel = () => { n.panel.hidden = true; marcarPanel(); acomodar(); n.play.focus({ preventScroll: true }); };
    const acciones = { alternar, siguiente, anterior, cerrarPanel };

    // Si interrumpen el vuelo, el disco aparece directamente en su lugar
    function dejarPuesto() {
        vestir();
        n.disco.getAnimations().forEach(a => a.cancel());
        n.disco.style.visibility = 'visible';
        n.disco.style.transform = poses().final;
        n.funda.style.opacity = 1;
        puesto = true;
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
        await esperar(320);
        pintarLugar();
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
    function mostrar() {
        caja.showModal();
        document.documentElement.classList.add('en-la-sala');
        history.pushState({ sala: true }, '');
        prender();
        n.play.focus({ preventScroll: true });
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
        document.documentElement.classList.remove('en-la-sala');
        if (disco && !puesto) dejarPuesto();
        pintarMini();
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
    function pintarLugar() {
        const otras = vecinos(disco).map(v => v.tapa).filter(t => t !== disco.tapa);
        // Siempre hay al menos cuatro imágenes para colgar, aunque se repitan
        const tapas = [disco.tapa, ...otras];
        const base = tapas.length;
        while (tapas.length < 4) tapas.push(tapas[tapas.length % base]);
        caja.dataset.lugar = lugar;
        n.fondo.innerHTML = ESCENAS[lugar].dibujar('sala-', { nombre: disco.artista, tapas });
        marcarLugar();
    }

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
        disco.temas.forEach((t, i) => {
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
        avisar(tieneAudio() ? '' : 'Este tema todavía no tiene audio cargado.');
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
            else if (e.target.closest('.mini-abrir, .mini-sala')) { mostrar(); pintarLugar(); reacomodar(); }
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
