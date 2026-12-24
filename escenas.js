// ======================================================
//  LOS LUGARES DONDE SE ESCUCHA
// ======================================================
// Cada lugar tiene dos fotos en img/sala: el cuarto (fondo-*) y la mesa con el
// tocadiscos (mesa-*). Se modelan en tools/estudio. Acá se les agrega lo que una foto
// no puede saber: las tapas y el nombre de la banda, los temas, la hora, las luces.
//
// El cuarto mide 1600x520. La mesa tapa lo que está por debajo de y=400, más o menos.
// En las pantallas paradas se usan otras fotos (*-alta): del cuarto se ve solo la franja
// central (x entre 590 y 1010 en un celular) y la funda tapa lo que haya debajo de y=240.
//
//   pintar(c, banda, tapas, res, alta)  dibuja sobre la foto una vez; c es el contexto 2D
//   vivo(alta)                          el HTML de lo que se mueve, en las mismas coordenadas
//
// banda es { nombre, temas, tapas } del disco que está sonando.

const Fotos = (() => {
    const pedidas = new Map();

    // Devuelve la imagen lista para dibujar, o null si no se pudo cargar
    function cargar(src) {
        if (!pedidas.has(src)) {
            pedidas.set(src, new Promise(listo => {
                const img = new Image();
                img.onload = () => img.decode().then(() => listo(img), () => listo(img));
                img.onerror = () => { pedidas.delete(src); listo(null); };
                img.src = src;
            }));
        }
        return pedidas.get(src);
    }

    const ruta = nombre => `img/sala/${nombre}.webp`;

    // Las fotos que necesita un lugar. mesaAlta y fondoAlto: las versiones para pantallas paradas
    const de = (lugar, { mesaAlta = false, fondoAlto = false } = {}) => lugar === 'tapa'
        ? { brillo: ruta('brillo-tapa') }
        : {
            fondo: ruta(`fondo-${lugar}${fondoAlto ? '-alta' : ''}`), mesa: ruta(`mesa-${lugar}${mesaAlta ? '-alta' : ''}`),
            plato: ruta(`plato-${lugar}`), brazo: ruta(`brazo-${lugar}`), brillo: ruta(`brillo-${lugar}`)
        };

    // Hay que tener las letras cargadas antes de escribir en un canvas
    let pedidasLetras;
    const letras = () => pedidasLetras = pedidasLetras || Promise.race([
        Promise.all(['400 40px Mundial86', '800 40px Archivo', '400 40px "Caveat Brush"'].map(f => document.fonts.load(f).catch(() => {}))),
        new Promise(r => setTimeout(r, 2500))
    ]);

    return { cargar, ruta, de, letras };
})();

const ESCENAS = (() => {
    const ANCHO = 1600, ALTO = 520;
    const FRANJA = { x: 360, w: 880 }; // lo que abarca la foto de las pantallas paradas

    const caja = (x, y, w, h, extra = '') => `style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${extra}"`;

    // --------------------------------------------------
    //  Herramientas para dibujar sobre la foto
    // --------------------------------------------------
    function girado(c, x, y, grados, dibujar) {
        c.save();
        c.translate(x, y);
        c.rotate(grados * Math.PI / 180);
        dibujar();
        c.restore();
    }

    // Una tapa impresa sobre un papel blanco de la foto: se multiplican, así conserva sus sombras
    function tapa(c, img, x, y, lado, giro = 0, cinta = false) {
        girado(c, x + lado / 2, y + lado / 2, giro, () => {
            if (img) {
                const l = Math.min(img.naturalWidth, img.naturalHeight);
                c.globalCompositeOperation = 'multiply';
                c.drawImage(img, (img.naturalWidth - l) / 2, (img.naturalHeight - l) / 2, l, l, -lado / 2, -lado / 2, lado, lado);
                c.globalCompositeOperation = 'source-over';
            }
            if (!cinta) return;
            c.rotate(-0.05);
            c.fillStyle = 'rgba(240, 228, 190, .46)';
            c.fillRect(-23, -lado / 2 - 13, 46, 17);
            c.fillStyle = 'rgba(255, 255, 255, .16)';
            c.fillRect(-23, -lado / 2 - 13, 46, 3);
        });
    }

    // Achica la letra hasta que el texto entre
    function letra(c, texto, ancho, cuerpo, fuente = 'Mundial86', peso = 400) {
        c.font = `${peso} ${cuerpo}px "${fuente}", sans-serif`;
        const w = c.measureText(texto).width;
        if (w > ancho) c.font = `${peso} ${cuerpo * ancho / w}px "${fuente}", sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
    }

    // La fuente del Mundial 86 no trae letras con tilde: se escribe la letra sin tilde y la
    // rayita se dibuja encima, como en los títulos de la página (conTildes, en script.js)
    const sinTildes = t => t.normalize('NFD').replace(/\u0301/g, '').normalize('NFC');
    function escribir(c, texto, x, y, contorno = false) {
        const liso = sinTildes(texto), m = c.measureText(liso), em = parseFloat(c.font), hasta = i => c.measureText(liso.slice(0, i)).width;
        const base = y - m.actualBoundingBoxAscent - em * .06, alto = em * .13, medio = em * .08, inclinado = alto * .62;
        if (contorno) c.strokeText(liso, x, y); else c.fillText(liso, x, y);
        [...texto].forEach((l, i) => {
            if (!/[ÁÉÍÓÚ]/.test(l)) return;
            const eje = x - m.width / 2 + (hasta(i) + hasta(i + 1)) / 2;
            c.beginPath();
            c.moveTo(eje - medio, base); c.lineTo(eje + medio, base);
            c.lineTo(eje + medio + inclinado, base - alto); c.lineTo(eje - medio + inclinado, base - alto);
            c.closePath();
            if (contorno) c.stroke(); else c.fill();
        });
    }

    // Un nombre largo se lee mejor en dos renglones: lo corta por el espacio más parejo.
    // Devuelve [texto, desplazamiento vertical] y deja lista la letra que sirve para todos
    function renglones(c, texto, ancho, cuerpo, minimo) {
        const largo = t => c.measureText(sinTildes(t)).width;
        letra(c, sinTildes(texto), ancho, cuerpo);
        const espacios = [...texto].flatMap((l, i) => l === ' ' ? [i] : []);
        if (parseFloat(c.font) >= minimo || !espacios.length) return [[texto, 0]];
        c.font = `400 ${cuerpo}px "Mundial86", sans-serif`;
        const partes = espacios.map(i => [texto.slice(0, i), texto.slice(i + 1)])
            .sort((a, b) => Math.max(...a.map(largo)) - Math.max(...b.map(largo)))[0];
        letra(c, sinTildes(partes.reduce((a, b) => largo(a) > largo(b) ? a : b)), ancho, cuerpo * .56);
        const alto = parseFloat(c.font) * .52;
        return [[partes[0], -alto], [partes[1], alto]];
    }

    // La pantalla de la tele: la tapa en blanco y negro, con sus líneas
    function pantalla(c, img, x, y, w, h) {
        c.save();
        c.beginPath();
        c.moveTo(x + 9, y + 2); c.quadraticCurveTo(x + w / 2, y - 3, x + w - 9, y + 2);
        c.quadraticCurveTo(x + w - 1, y + 3, x + w - 1, y + 11); c.quadraticCurveTo(x + w + 3, y + h / 2, x + w - 1, y + h - 11);
        c.quadraticCurveTo(x + w - 1, y + h - 3, x + w - 9, y + h - 2); c.quadraticCurveTo(x + w / 2, y + h + 3, x + 9, y + h - 2);
        c.quadraticCurveTo(x + 1, y + h - 3, x + 1, y + h - 11); c.quadraticCurveTo(x - 3, y + h / 2, x + 1, y + 11); c.quadraticCurveTo(x + 1, y + 3, x + 9, y + 2);
        c.clip();
        if (img) {
            const b = document.createElement('canvas'); // aparte, para no quitarle el color al resto de la foto
            b.width = 220; b.height = 176;
            const d = b.getContext('2d'), l = Math.min(img.naturalWidth, img.naturalHeight);
            d.drawImage(img, (img.naturalWidth - l) / 2, (img.naturalHeight - l * .8) / 2, l, l * .8, 0, 0, 220, 176);
            d.globalCompositeOperation = 'saturation'; d.fillStyle = '#808080'; d.fillRect(0, 0, 220, 176);
            d.globalCompositeOperation = 'multiply'; d.fillStyle = '#c9dbe6'; d.fillRect(0, 0, 220, 176);
            c.globalAlpha = .84;
            c.drawImage(b, x - 2, y - 2, w + 4, h + 4);
            c.globalAlpha = 1;
        }
        c.fillStyle = 'rgba(6, 12, 18, .3)';
        for (let i = 0; i < h; i += 2.2) c.fillRect(x - 3, y + i, w + 6, 1);
        const g = c.createRadialGradient(x + w / 2, y + h / 2, h * .3, x + w / 2, y + h / 2, w * .66);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.72)');
        c.fillStyle = g; c.fillRect(x - 3, y - 3, w + 6, h + 6);
        const r = c.createLinearGradient(x, y, x + w * .5, y + h * .6);
        r.addColorStop(0, 'rgba(255,255,255,.34)'); r.addColorStop(.42, 'rgba(255,255,255,.05)'); r.addColorStop(.43, 'rgba(255,255,255,0)');
        c.fillStyle = r; c.fillRect(x, y, w, h);
        c.restore();
    }

    // Lamparitas que titilan, cada una a su tiempo
    const focos = (puntos, tam) => puntos.map(([x, y], i) =>
        `<i class="foquito titila" ${caja(x - tam / 2, y - tam / 2, tam, tam, `animation-delay:${-(i * 1.7) % 5}s`)}></i>`).join('');

    // Ventanas de los edificios donde alguien prende o apaga la luz
    const ventanas = lista => lista.map(([x, y, w, h], i) =>
        `<i class="ventanita" ${caja(x, y, w, h, `animation-duration:${17 + i * 5}s;animation-delay:${-i * 7}s`)}></i>`).join('');

    // Pelusas que flotan cerca de una lámpara
    const polvo = (x, y, w, h) => `<div class="polvo" ${caja(x, y, w, h)}>${Array.from({ length: 9 }, (_, i) =>
        `<i style="left:${(i * 37 + 9) % 100}%;top:${(i * 53 + 20) % 100}%;animation-duration:${11 + (i * 5) % 9}s;animation-delay:${-i * 2.3}s"></i>`).join('')}</div>`;

    // --------------------------------------------------
    //  La pieza: de noche, con los pósters de la banda
    // --------------------------------------------------
    const pieza = {
        nombre: 'La pieza', detalle: 'De noche, con los pósters de la banda',
        pintar(c, banda, t) {
            tapa(c, t[1], 656, 80, 142, -4, true);
            tapa(c, t[2], 826, 92, 158, 3, true);
            tapa(c, t[3], 676, 250, 126, 2.5, true);
        },
        vivo: () => `
            <div class="cielo" ${caja(230, 66, 245, 130)}><i class="avion"></i></div>
            ${ventanas([[214, 322, 5, 8], [262, 372, 5, 8], [318, 300, 5, 8], [389, 356, 5, 8], [430, 318, 5, 8]])}
            ${focos([[633, 57], [729, 88], [864, 85], [964, 93], [1061, 115], [1162, 96], [1264, 99], [1364, 93], [1457, 59]], 34)}
            ${polvo(1050, 150, 340, 220)}`
    };

    // --------------------------------------------------
    //  La sala de ensayo: telgopor, equipos y luz roja
    // --------------------------------------------------
    const ensayo = {
        nombre: 'Sala de ensayo', detalle: 'Luz roja, equipos y batería',
        pintar(c, banda, t, res, alta) {
            const nombre = banda.nombre.toUpperCase(), neon = alta ? { x: 800, y: 113, ancho: 318 } : { x: 365, y: 109, ancho: 264 };
            // El nombre en neón
            c.save();
            const enNeon = renglones(c, nombre, neon.ancho, 58, 30);
            c.lineJoin = 'round';
            c.shadowColor = '#ff2f62';
            [[5, 26, '#ff2f62', .5], [3.4, 12, '#ff6d8e', .9], [1.5, 4, '#ffe9ee', 1]].forEach(([grosor, halo, color, alfa]) => {
                c.lineWidth = grosor; c.shadowBlur = halo * res; c.strokeStyle = color; c.globalAlpha = alfa;
                enNeon.forEach(([t, y]) => escribir(c, t, neon.x, neon.y + y, true));
            });
            c.restore();
            // El cartel apagado: se lee igual, como cualquier acrílico
            c.fillStyle = 'rgba(255, 176, 160, .26)';
            letra(c, 'EN EL AIRE', 214, 35, 'Archivo', 800);
            c.fillText('EN EL AIRE', 800, alta ? 206.5 : 167);
            // El parche del bombo, arriba: el resto lo tapa la mesa
            c.globalCompositeOperation = 'multiply';
            c.fillStyle = '#1d1822';
            renglones(c, nombre, 166, 46, 23).forEach(([t, y]) => escribir(c, t, 1349, 346 + y));
            // La lista de temas, escrita a las apuradas; el último queda para los bises
            girado(c, 729, 317, -3, () => {
                const temas = banda.temas.length > 11 ? [...banda.temas.slice(0, 10), banda.temas[banda.temas.length - 1]] : banda.temas;
                const paso = Math.min(17, 142 / (temas.length + 1.5)), tinta = '#20222e';
                const renglon = (texto, x, y, ancho, cuerpo) => { letra(c, texto, ancho, cuerpo, 'Caveat Brush'); c.textAlign = 'left'; c.fillText(texto, x, y); };
                c.fillStyle = tinta;
                renglon('LISTA', -24, -72, 100, 22);
                c.fillRect(-26, -61, 54, 1.4);
                temas.forEach((tema, i) => {
                    const bis = i === temas.length - 1 && temas.length > 4, y = -48 + (i + (bis ? .5 : 0)) * paso;
                    c.fillStyle = bis ? '#a8242c' : tinta;
                    if (bis) renglon('BIS', -56, y, 24, Math.min(12, paso * .9));
                    renglon(tema, bis ? -30 : -56, y, bis ? 84 : 110, Math.min(14, paso * .92));
                });
            });
            c.globalCompositeOperation = 'source-over';
        },
        vivo: alta => `
            <i class="haz" ${caja(alta ? 330 : 566, 60, 330, 460, 'background:linear-gradient(rgba(255,70,50,.2), transparent 82%);clip-path:polygon(0 0, 14% 0, 100% 100%, 46% 100%)')}></i>
            <i class="haz" ${caja(1000, 60, 270, 460, 'background:linear-gradient(rgba(255,80,56,.18), transparent 82%);clip-path:polygon(82% 0, 100% 0, 62% 100%, 0 100%);animation-delay:-3s')}></i>
            <i class="haz" ${caja(1400, 60, 260, 460, 'background:linear-gradient(rgba(90,125,255,.24), transparent 82%);clip-path:polygon(0 0, 18% 0, 100% 100%, 30% 100%);animation-delay:-5s')}></i>
            <i class="apagon" ${alta ? caja(616, 71, 367, 80) : caja(209, 66, 312, 80)}></i>
            <i class="piloto" ${caja(157, 168, 20, 20)}></i>
            <strong class="cartel-aire" ${caja(671, alta ? 174.5 : 135, 258, 60)}>EN EL AIRE</strong>`
    };

    // --------------------------------------------------
    //  La terraza: atardecer porteño, lucecitas y un trapo
    // --------------------------------------------------
    // La misma onda que tiene la tela en la foto (ondaDelTrapo, en tools/estudio/cuartos.js)
    const onda = a => Math.sin(a * 9.5 + .6) * 4.2 + Math.sin(a * Math.PI) * 5;

    const terraza = {
        nombre: 'La terraza', detalle: 'Atardece y el trapo está colgado',
        pintar(c, banda, t, res, alta) {
            // El nombre se pinta columna por columna, para que siga los pliegues de la tela
            const w = 412, h = 64, b = document.createElement('canvas');
            b.width = w * res; b.height = h * res;
            const d = b.getContext('2d'), nombre = banda.nombre.toUpperCase();
            d.scale(res, res);
            d.fillStyle = '#1c1a2e';
            const filas = renglones(d, nombre, 366, 50, 27);
            filas.forEach(([t, y]) => escribir(d, t, w / 2, h / 2 + (filas.length > 1 ? -2 : 1) + y));
            c.globalCompositeOperation = 'multiply';
            c.globalAlpha = .92;
            for (let x = 0; x < b.width; x++) c.drawImage(b, x, 0, 1, b.height, 594.5 + x / res, (alta ? 201 : 336) - h / 2 + onda(x / b.width), 1.25 / res, h);
            c.globalAlpha = 1;
            c.globalCompositeOperation = 'source-over';
        },
        vivo: () => `
            <svg class="pajaros" ${caja(-130, 150, 120, 60)} viewBox="0 0 120 60" fill="none" stroke="#2a1638" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">
                <path d="M8 30q8-9 16 0q8-9 16 0M44 14q7-8 14 0q7-8 14 0M52 40q6-7 12 0q6-7 12 0M84 26q5-6 10 0q5-6 10 0"/></svg>
            ${ventanas([[196, 262, 6, 9], [225, 318, 6, 9], [404, 300, 6, 9], [447, 268, 6, 9], [1335, 300, 6, 9], [1555, 250, 6, 9]])}
            ${focos([[27, 94], [144, 134], [266, 153], [389, 143], [508, 110], [622, 108], [740, 144], [863, 143], [980, 106], [1094, 113], [1213, 147], [1335, 156], [1456, 133], [1570, 86]], 64)}`
    };

    // --------------------------------------------------
    //  El living: los setenta, con dos parlantes enormes
    // --------------------------------------------------
    // El cono es un recorte de la misma foto que se agranda apenas con cada golpe
    const cono = (x, y, r) => `<i class="late" ${caja(x - r, y - r, r * 2, r * 2, `background:url(${Fotos.ruta('fondo-living')}) ${r - x}px ${r - y}px / ${ANCHO}px ${ALTO}px`)}></i>`;

    const living = {
        nombre: 'El living', detalle: 'Los setenta, dos parlantes enormes',
        pintar(c, banda, t) {
            tapa(c, t[1], 808, 105.4, 128.6);
            pantalla(c, t[2], 1372.4, 30.6, 95, 76);
        },
        vivo: alta => `
            ${alta ? '' : cono(156.2, 433.4, 70) + cono(156.2, 277.8, 33) + cono(1446, 433.4, 70) + cono(1446, 277.8, 33)}
            <i class="tele" ${caja(1373, 31, 94, 75)}></i>
            <div class="reloj" style="left:674.9px;top:146.9px"><i class="hora"></i><i class="minuto"></i><i class="segundo"></i></div>
            ${polvo(960, 170, 280, 190)}`
    };

    // Pone las agujas en la hora de quien escucha. Entre una vez y otra las mueve el CSS
    function ponerEnHora(cuarto) {
        const agujas = cuarto.querySelectorAll('.reloj i');
        if (!agujas.length) return;
        const h = new Date(), s = h.getSeconds(), m = h.getMinutes() + s / 60;
        [(h.getHours() % 12 + m / 60) * 30, m * 6, s * 6].forEach((grados, i) => {
            const pasado = agujas[i].getAnimations().reduce((t, a) => t + (a.effect.getComputedTiming().progress || 0) * 360, 0);
            agujas[i].style.rotate = `${(grados - pasado).toFixed(2)}deg`;
        });
    }

    // --------------------------------------------------
    //  Solo la tapa: sin habitación
    // --------------------------------------------------
    const tapaSola = { nombre: 'Solo la tapa', detalle: 'La portada y el vinilo, nada más' };

    // Arma un lugar listo para mostrar; sala.js lo ubica y le da el tamaño. Alcanza con
    // pintar la franja que se ve (desde, hasta), con la definición que haga falta (res)
    async function armar(id, banda, { desde = 0, hasta = ANCHO, res = 1.5, alta = false } = {}) {
        const nodo = document.createElement('div');
        if (id === 'tapa') {
            nodo.className = 'fondo-tapa';
            nodo.style.backgroundImage = `url("${banda.tapas[0].replace(/"/g, '%22')}")`;
            return nodo;
        }
        const [foto, , ...tapas] = await Promise.all([Fotos.cargar(Fotos.de(id, { fondoAlto: alta }).fondo), Fotos.letras(), ...banda.tapas.slice(0, 4).map(Fotos.cargar)]);
        nodo.className = 'cuarto';
        if (!foto) return nodo;
        const lienzo = document.createElement('canvas');
        lienzo.width = Math.round((hasta - desde) * res);
        lienzo.height = Math.round(ALTO * res);
        lienzo.style.cssText = `left:${desde}px;width:${hasta - desde}px;height:${ALTO}px`;
        const c = lienzo.getContext('2d');
        c.scale(res, res);
        c.translate(-desde, 0);
        c.imageSmoothingQuality = 'high';
        if (alta) c.drawImage(foto, FRANJA.x, 0, FRANJA.w, ALTO); else c.drawImage(foto, 0, 0, ANCHO, ALTO);
        lugares[id].pintar(c, banda, tapas, res, alta);
        nodo.appendChild(lienzo);
        nodo.insertAdjacentHTML('beforeend', lugares[id].vivo(alta));
        return nodo;
    }

    const lugares = { pieza, ensayo, terraza, living, tapa: tapaSola };
    // El resto del sitio recorre los lugares: estas funciones no tienen que aparecer en esa lista
    Object.defineProperties(lugares, { armar: { value: armar }, ponerEnHora: { value: ponerEnHora } });
    return lugares;
})();
