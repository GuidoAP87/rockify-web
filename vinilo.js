// ======================================================
//  EL VINILO: LOS SURCOS, LA ETIQUETA Y EL RUIDO DE LA PÚA
// ======================================================
// Todo en las unidades de la sala: el disco tiene 148 de radio.

const Vinilo = (() => {
    const RADIO = 148, ETIQUETA = 51, SURCO = { afuera: 137, adentro: 62 };

    // --------------------------------------------------
    //  Los dos lados
    // --------------------------------------------------
    // Hasta tres temas entran de un solo lado; el resto se reparte, como en un long play
    const corte = cantidad => cantidad > 3 ? Math.ceil(cantidad / 2) : cantidad;
    const ladoDe = (cantidad, i) => i < corte(cantidad) ? 'A' : 'B';

    // Distancia al centro donde empieza el tema i. Con i entre dos temas, avanza por el surco
    function radioDelTema(cantidad, i) {
        const c = corte(cantidad), b = i >= c && c < cantidad;
        const lugar = b ? i - c : i, total = b ? cantidad - c : c;
        return SURCO.afuera - (SURCO.afuera - SURCO.adentro) * Math.min(1, lugar / Math.max(1, total));
    }

    // --------------------------------------------------
    //  Color de la etiqueta: el que manda en la tapa
    // --------------------------------------------------
    const colores = new Map();

    function colorDe(img) {
        if (!img) return [42, 40, 48];
        if (colores.has(img.src)) return colores.get(img.src);
        let color = [214, 200, 172]; // las tapas en blanco y negro llevan una etiqueta crema
        try {
            const l = document.createElement('canvas');
            l.width = l.height = 28;
            const c = l.getContext('2d', { willReadFrequently: true });
            c.drawImage(img, 0, 0, 28, 28);
            const d = c.getImageData(0, 0, 28, 28).data, grupos = {};
            for (let i = 0; i < d.length; i += 4) {
                const [r, g, b] = [d[i], d[i + 1], d[i + 2]], max = Math.max(r, g, b), min = Math.min(r, g, b);
                const croma = (max - min) / 255;
                if (croma < .16) continue;
                const tono = max === r ? ((g - b) / (max - min) + 6) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
                const k = Math.floor(tono * 2), q = grupos[k] = grupos[k] || { peso: 0, suma: [0, 0, 0] };
                const p = croma * croma * (.3 + max / 255);
                q.peso += p;
                [r, g, b].forEach((v, j) => { q.suma[j] += v * p; });
            }
            const manda = Object.values(grupos).sort((a, b) => b.peso - a.peso)[0];
            if (manda && manda.peso > 5) {
                color = manda.suma.map(v => v / manda.peso);
                const luz = Math.max(...color), tope = Math.min(232, Math.max(118, luz)); // ni muy oscuro ni quemado
                color = color.map(v => v * tope / luz);
            }
        } catch (e) { /* abierto como archivo suelto no deja leer la imagen */ }
        color = color.map(Math.round);
        colores.set(img.src, color);
        return color;
    }

    // --------------------------------------------------
    //  Dibujo
    // --------------------------------------------------
    function dado(texto) {
        let s = 7;
        for (const letra of texto) s = (s * 31 + letra.charCodeAt(0)) % 2147483647;
        return () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
    }

    const aro = (c, r, grosor, color) => { c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.lineWidth = grosor; c.strokeStyle = color; c.stroke(); };

    function texto(c, t, x, y, cuerpo, { ancho = 200, peso = 700, fuente = 'Archivo', alin = 'center' } = {}) {
        c.font = `${peso} ${cuerpo}px "${fuente}", sans-serif`;
        const w = c.measureText(t).width;
        if (w > ancho) c.font = `${peso} ${cuerpo * ancho / w}px "${fuente}", sans-serif`;
        c.textAlign = alin;
        c.textBaseline = 'middle';
        c.fillText(t, x, y);
    }

    // Texto en redondo; abajo se lee de pie en la mitad inferior
    function enCirculo(c, t, r, cuerpo, abajo, peso = 600) {
        c.font = `${peso} ${cuerpo}px Archivo, sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const anchos = [...t].map(l => c.measureText(l).width * 1.12), s = abajo ? -1 : 1;
        let a = -anchos.reduce((x, y) => x + y, 0) / 2 / r;
        [...t].forEach((l, i) => {
            a += anchos[i] / 2 / r;
            c.save(); c.rotate(a * s); c.fillText(l, 0, -r * s); c.restore();
            a += anchos[i] / 2 / r;
        });
    }

    function etiqueta(c, disco, lado, temas, tapa) {
        const color = colorDe(tapa), claro = color[0] * .3 + color[1] * .59 + color[2] * .11 > 126;
        const fondo = `rgb(${color.join()})`, tinta = claro ? '#17130f' : '#fbf6ea';
        c.save();
        c.beginPath(); c.arc(0, 0, ETIQUETA, 0, Math.PI * 2); c.clip();
        c.fillStyle = fondo;
        c.fillRect(-52, -52, 104, 104);

        // Arriba, la tapa; abajo, los datos
        if (tapa) {
            const l = Math.min(tapa.naturalWidth, tapa.naturalHeight);
            c.save();
            c.beginPath(); c.rect(-52, -52, 104, 46); c.clip();
            c.drawImage(tapa, (tapa.naturalWidth - l) / 2, (tapa.naturalHeight - l) / 2, l, l, -51.5, -63, 103, 103);
            c.restore();
        }
        c.fillStyle = tinta;
        c.fillRect(-52, -6.4, 104, .9);
        texto(c, 'LADO', -31, .4, 3.6);
        texto(c, lado, -31, 8.6, 13, { fuente: 'Mundial86', peso: 400 });
        texto(c, '33⅓', 31, 1.4, 8, { peso: 800 });
        texto(c, 'R.P.M.', 31, 7.4, 3.2);
        texto(c, 'ESTÉREO', 31, 12, 3.2);
        texto(c, disco.titulo.toUpperCase(), 0, 19.6, 6.6, { ancho: 80, peso: 800 });
        texto(c, disco.artista + (disco.anio ? ` · ${disco.anio}` : ''), 0, 25.8, 4.4, { ancho: 70, peso: 600 });
        temas.slice(0, 4).forEach((t, i) => texto(c, `${i + 1}. ${t.titulo}`, 0, 31 + i * 3.4, 2.7, { ancho: 58 - i * 6, peso: 500 }));
        c.globalAlpha = .8;
        enCirculo(c, 'INDUSTRIA ARGENTINA · EL DISCO ES CULTURA · ROCKIFY', 48.2, 2.5, true);
        c.globalAlpha = 1;
        c.restore();

        // El papel queda apenas hundido por la prensa
        aro(c, 17.4, .7, 'rgba(0,0,0,.26)'); aro(c, 18.2, .5, 'rgba(255,255,255,.22)');
        aro(c, ETIQUETA, 1.1, 'rgba(0,0,0,.6)');
        c.beginPath(); c.arc(0, 0, 4.6, 0, Math.PI * 2); c.fillStyle = 'rgba(0,0,0,.55)'; c.fill();
    }

    // Dibuja un lado del disco en un canvas cuadrado
    function dibujar(lienzo, disco, lado, tapa) {
        const c = lienzo.getContext('2d'), u = lienzo.width / 2 / RADIO, total = disco.temas.length, mitad = corte(total);
        const desde = lado === 'A' ? 0 : mitad, temas = disco.temas.slice(desde, lado === 'A' ? mitad : total);
        const azar = dado(disco.clave + lado);
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, lienzo.width, lienzo.height);
        c.setTransform(u, 0, 0, u, RADIO * u, RADIO * u);
        c.beginPath(); c.arc(0, 0, RADIO - .3, 0, Math.PI * 2); c.fillStyle = '#0a0a0c'; c.fill();

        // Cada tema tiene su volumen: donde la banda toca fuerte el surco se abre y brilla más
        const paso = (SURCO.afuera - SURCO.adentro) / Math.max(1, temas.length);
        temas.forEach((_, i) => {
            const r1 = SURCO.afuera - paso * i, fuerza = .55 + azar() * .45, fase = azar() * 6, ritmo = 2 + azar() * 5;
            for (let r = r1 - 1.3; r > r1 - paso + 1.1; r -= .52) {
                const k = (r1 - r) / paso, golpe = .5 + .5 * Math.sin(fase + k * ritmo * 6.28), arranque = Math.min(1, k * 7, (1 - k) * 6);
                aro(c, r, .27, `rgba(255,255,255,${(.018 + (.03 + .055 * golpe * arranque) * fuerza * (.35 + azar() * .65)).toFixed(3)})`);
            }
        });
        for (let i = 0; i <= temas.length; i++) { // el espacio entre tema y tema
            const r = SURCO.afuera - paso * i;
            aro(c, r, 2, '#050506');
            aro(c, r + 1.2, .3, 'rgba(255,255,255,.17)'); aro(c, r - 1.1, .25, 'rgba(255,255,255,.1)');
        }

        // Entrada, y la espiral por la que la púa se va al final
        for (const r of [145.4, 143.2, 140.6]) aro(c, r, .3, 'rgba(255,255,255,.1)');
        c.beginPath();
        for (let a = 0; a <= 15.5; a += .06) c.lineTo(Math.cos(a) * (61.4 - a * .52), Math.sin(a) * (61.4 - a * .52));
        c.lineWidth = .35; c.strokeStyle = 'rgba(255,255,255,.2)'; c.stroke();
        aro(c, RADIO - 1, 1.2, 'rgba(255,255,255,.13)');

        // Lo que se graba a mano en la zona muerta
        const siglas = disco.artista.normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').split(' ').map(p => p[0]).join('').slice(0, 4).toUpperCase();
        c.fillStyle = 'rgba(255,255,255,.3)';
        c.save(); c.rotate(.6); enCirculo(c, `${siglas}-${disco.anio || '33'}-${lado}`, 57, 2.6, false, 500); c.rotate(2.9); enCirculo(c, 'AGUANTE EL ROCK NACIONAL', 57, 2.4, false, 500); c.restore();

        etiqueta(c, disco, lado, temas, tapa);
    }

    return { ladoDe, corte, radioDelTema, dibujar };
})();

// --------------------------------------------------
//  El ruido de la púa
// --------------------------------------------------
// La fritura de un vinilo, bien bajita. Se fabrica acá: no hay ningún archivo que bajar.
const Pua = (() => {
    const CLAVE = 'rockify.pua', VUELTA = 1.8;
    let ctx = null, general = null, salida = null, fritura = null, golpe = null, fuente = null;
    let volumenGeneral = 1; // el mismo de la música (ver sonido.js)
    let prendida = true;
    try { prendida = localStorage.getItem(CLAVE) !== 'no'; } catch (e) { /* sin permiso para guardar */ }

    function fabricar() {
        const f = ctx.sampleRate, n = Math.round(f * VUELTA * 5);
        fritura = ctx.createBuffer(1, n, f);
        const d = fritura.getChannelData(0);
        let grave = 0;
        for (let i = 0; i < n; i++) {
            const r = Math.random() * 2 - 1;
            grave = grave * .985 + r * .015;
            d[i] = grave * .11 + r * .0032;
        }
        const chispa = (donde, fuerza, largo) => {
            const signo = Math.random() > .5 ? 1 : -1;
            for (let j = 0; j < largo; j++) d[(donde + j) % n] += signo * fuerza * Math.exp(-j / (largo * .2)) * (.6 + Math.random() * .5);
        };
        for (let i = 0; i < 95; i++) chispa(Math.floor(Math.random() * n), .02 + Math.pow(Math.random(), 6) * .34, 24 + Math.random() * 90);
        for (let v = 0; v < 5; v++) chispa(Math.floor((v + .37) * VUELTA * f), .075, 130); // una rayita: suena una vez por vuelta

        golpe = ctx.createBuffer(1, Math.round(f * .22), f);
        const g = golpe.getChannelData(0);
        let suave = 0;
        for (let i = 0; i < g.length; i++) {
            const t = i / f;
            suave += ((Math.random() * 2 - 1) - suave) * .16;
            g[i] = Math.sin(6.28 * (58 - 60 * t) * t) * Math.exp(-t * 26) * .5 + suave * Math.exp(-t * 60) * .7;
        }
    }

    // Va dentro de un clic: si no, el navegador no deja que suene
    function preparar() {
        if (!prendida) return;
        if (!ctx) {
            const Audio = window.AudioContext || window.webkitAudioContext;
            if (!Audio) return;
            ctx = new Audio();
            general = ctx.createGain();
            general.gain.value = volumenGeneral;
            general.connect(ctx.destination);
            salida = ctx.createGain();
            salida.gain.value = 0;
            salida.connect(general);
            fabricar();
        }
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    }

    function volumen(v, segundos) {
        const t = ctx.currentTime;
        salida.gain.cancelScheduledValues(t);
        salida.gain.setValueAtTime(salida.gain.value, t);
        salida.gain.linearRampToValueAtTime(v, t + segundos);
    }

    // Baja la púa: el golpecito y después la fritura. Con música va más abajo
    function apoyar(conMusica) {
        if (!prendida || !ctx) return;
        const toque = ctx.createBufferSource(), g = ctx.createGain();
        toque.buffer = golpe;
        g.gain.value = .3;
        toque.connect(g).connect(general);
        toque.start();
        if (!fuente) {
            fuente = ctx.createBufferSource();
            fuente.buffer = fritura;
            fuente.loop = true;
            fuente.connect(salida);
            fuente.start(0, Math.random() * 5);
        }
        volumen(conMusica ? .16 : .5, .35);
    }

    function levantar() {
        if (!ctx || !fuente) return;
        const vieja = fuente;
        fuente = null;
        volumen(0, .12);
        vieja.stop(ctx.currentTime + .15);
    }

    function nivel(v) {
        volumenGeneral = v;
        if (general) general.gain.setTargetAtTime(v, ctx.currentTime, .03);
    }

    function alternar() {
        prendida = !prendida;
        try { localStorage.setItem(CLAVE, prendida ? 'si' : 'no'); } catch (e) { /* idem */ }
        if (!prendida) levantar();
        return prendida;
    }

    return { preparar, apoyar, levantar, alternar, nivel, prendida: () => prendida };
})();
