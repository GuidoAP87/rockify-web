// ======================================================
//  LOS LUGARES DONDE SE ESCUCHA
// ======================================================
// Cada lugar tiene tres fotos en img/sala: el cuarto (fondo-*), la mesa con el tocadiscos
// (mesa-*) y la tele (tele-*). Se modelan en tools/estudio. Acá se les agrega lo que una foto
// no puede saber: las tapas y el nombre de la banda, los temas, la hora, las luces.
// Los temas que tienen su archivo no necesitan pantalla: donde estaría la tele hay cosas de cada
// lugar (adorno-*). Están más abajo, en adornar().
//
// El cuarto mide 1600x520. En el medio hay una hoja en blanco donde se escriben los temas; a
// la izquierda la tapa la funda y a la derecha la tele, que esconden lo que haya abajo de
// y=150, más o menos. En las pantallas paradas se usan otras fotos (*-alta), sin la hoja: del
// cuarto se ve solo la franja central (x entre 590 y 1010 en un celular), arriba de la tele.
//
//   pintar(c, banda, tapas, res, alta)  dibuja sobre la foto una vez; c es el contexto 2D
//   vivo(alta)                          el HTML de lo que se mueve, en las mismas coordenadas
//   hoja                                cómo está pegada la hoja y con qué se escribió
//
// banda es { clave, nombre, disco, temas, tapas, otros, demas } del disco que está sonando.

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

    // Llevan la misma versión (?v=) que este archivo: así nadie ve la letra nueva sobre un cuarto
    // viejo que guardó el navegador
    const version = document.currentScript ? new URL(document.currentScript.src).search : '';
    const ruta = nombre => `img/sala/${nombre}.webp${version}`;

    // Las fotos que necesita un lugar. alta: las versiones para pantallas paradas. que: la tele, lo
    // que va en su lugar (adorno), o las dos cosas si el disco tiene temas de cada clase
    const de = (lugar, alta = false, que = ['tele', 'adorno']) => {
        const vistas = lugar === 'tapa' ? que : ['fondo', 'mesa', ...que], sueltas = lugar === 'tapa' ? ['brillo'] : ['plato', 'brazo', 'brillo'];
        if (lugar === 'ensayo' && que.includes('adorno')) sueltas.push('carrete');
        return Object.fromEntries([...vistas, ...sueltas].map(f => [f, ruta(`${f}-${lugar}${alta && lugar !== 'tapa' && vistas.includes(f) ? '-alta' : ''}`)]));
    };

    // Hay que tener las letras cargadas antes de escribir en un canvas
    let pedidasLetras;
    const letras = () => pedidasLetras = pedidasLetras || Promise.race([
        Promise.all(['400 40px Mundial86', '800 40px Archivo', '400 40px "Caveat Brush"', '600 40px Caveat'].map(f => document.fonts.load(f).catch(() => {}))),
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

    // --------------------------------------------------
    //  La hoja con los temas
    // --------------------------------------------------
    // Chica y al lado de la tapa. En la foto está en blanco: es la HOJA de tools/estudio/cuartos.js
    const HOJA = { x: 570, y: 106, w: 198, h: 240, renglon: 17, renglones: 10 };

    // Dónde se ve su centro y a qué tamaño, según cuánto está despegada de la pared (z). Los otros
    // dos números son la distancia y la altura de los ojos en ese cuarto: D y OJO, en cuartos.js
    function colgada(z, distancia, ojo) {
        const k = distancia / (distancia - z);
        return { k, x: 800 + (HOJA.x + HOJA.w / 2 - 800) * k, y: ojo + (HOJA.y + HOJA.h / 2 - ojo) * k };
    }

    // Escribe a mano: cada palabra sale apenas torcida y a otra altura, pero siempre igual para
    // el mismo texto. Lo que no entra se aprieta un poco y, si no alcanza, se corta
    function aMano(c, texto, x, y, ancho, letra) {
        let semilla = [...texto].reduce((s, l) => (s * 31 + l.charCodeAt(0)) % 2147483646 + 1, 7);
        const azar = lejos => ((semilla = semilla * 16807 % 2147483647) / 2147483647 * 2 - 1) * lejos;
        c.font = letra;
        c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
        const largo = t => c.measureText(t).width;
        let queda = texto;
        while (queda.length > 1 && largo(queda) * .8 > ancho) queda = `${queda.replace(/…$/, '').slice(0, -1).trimEnd()}…`;
        const aprieta = Math.min(1, ancho / largo(queda));
        c.save();
        c.translate(x, y);
        c.rotate(azar(.009));
        c.scale(aprieta, 1);
        let va = 0;
        queda.split(' ').forEach(palabra => {
            c.save();
            c.translate(va, azar(.7));
            c.rotate(azar(.02));
            c.scale(1 + azar(.035), 1 + azar(.045));
            c.fillText(palabra, 0, 0);
            c.restore();
            va += largo(`${palabra} `);
        });
        c.restore();
        return largo(queda) * aprieta;
    }

    // Una raya hecha a pulso
    function raya(c, x, y, ancho, grosor) {
        c.lineWidth = grosor;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(x, y + .8);
        c.bezierCurveTo(x + ancho * .3, y - 1.8, x + ancho * .6, y + 1.9, x + ancho, y - .9);
        c.stroke();
    }

    // Una pasada de resaltador
    function resaltar(c, { x, y, w, h }) {
        c.save();
        c.fillStyle = '#ffe04a';
        c.beginPath();
        c.moveTo(x + 1.2, y + 2.6);
        c.bezierCurveTo(x + w * .3, y + 1.2, x + w * .7, y + 2.8, x + w + .8, y + 1.6);
        c.lineTo(x + w + 2, y + h - 1.6);
        c.bezierCurveTo(x + w * .7, y + h - .2, x + w * .35, y + h - 1.6, x - .8, y + h);
        c.fill();
        c.restore();
    }

    // Guarda la hoja como salió en la foto, en blanco, y devuelve cómo volver a dejarla así
    function enBlanco(c, w, h) {
        const t = c.getTransform(), puntas = [[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => t.transformPoint({ x, y }));
        const [x0, y0] = ['x', 'y'].map(e => Math.floor(Math.min(...puntas.map(p => p[e]))));
        const [x1, y1] = ['x', 'y'].map(e => Math.ceil(Math.max(...puntas.map(p => p[e]))));
        const limpia = document.createElement('canvas');
        limpia.width = x1 - x0;
        limpia.height = y1 - y0;
        limpia.getContext('2d').drawImage(c.canvas, -x0, -y0);
        return () => { c.save(); c.resetTransform(); c.drawImage(limpia, x0, y0); c.restore(); };
    }

    // Los temas que se escriben cuando suena uno: todos o, si no entran, el pedazo donde está ese
    function pedazo(cuantos, suena) {
        const r = HOJA.renglones;
        if (cuantos <= r) return [0, cuantos];
        if (suena < r - 1) return [0, r - 1];
        if (suena > cuantos - r) return [cuantos - r + 1, cuantos];
        const desde = suena - (suena - r + 1) % (r - 2);
        return [desde, desde + r - 2];
    }

    // El disco arriba y los temas abajo, con el lado anotado en el margen; la lista entera se lee al
    // traer la hoja adelante (sala.js). Devuelve los botones que van encima de lo escrito, y con
    // mostrar(tema) se resalta el que suena, dando vuelta la hoja si hace falta
    function escribirHoja(c, banda, { giro, k, x, y, tinta, roja, letra, cuerpo = 17.5 }) {
        const { w, h, renglon } = HOJA, izq = 28, ancho = w - izq - 8, cuantos = banda.temas.length, corte = Vinilo.corte(cuantos);
        c.save();
        c.translate(x, y);
        c.rotate(giro * Math.PI / 180);
        c.scale(k, k);
        c.translate(-w / 2, -h / 2);
        const papel = c.getTransform(), limpiar = enBlanco(c, w, h);
        c.restore();

        function escribir(desde, hasta, suena) {
            const botones = [], largo = t => c.measureText(t).width;
            const poner = (texto, x, y, ancho, letra, datos) => {
                const boton = { texto, datos, x: x - 4, y: y - 12.6, w: aMano(c, texto, x, y, ancho, letra) + 8, h: renglon };
                botones.push(boton);
                return boton;
            };
            limpiar();
            c.save();
            c.setTransform(papel);
            c.globalCompositeOperation = 'multiply';
            c.fillStyle = c.strokeStyle = tinta;
            // El título: si es largo, en dos renglones
            const titulo = { texto: banda.disco, datos: { hacer: 'temas' }, x: izq - 5, y: 8, h: 34 };
            c.font = '400 24px "Caveat Brush", cursive';
            const espacios = [...banda.disco].flatMap((l, i) => l === ' ' ? [i] : []);
            if (largo(banda.disco) * .84 <= ancho || !espacios.length) titulo.w = aMano(c, banda.disco, izq - 1, 33, ancho, c.font);
            else {
                c.font = '400 18.5px "Caveat Brush", cursive';
                const [uno, dos] = espacios.map(i => [banda.disco.slice(0, i), banda.disco.slice(i + 1)]).sort((a, b) => Math.max(...a.map(largo)) - Math.max(...b.map(largo)))[0];
                titulo.w = Math.max(aMano(c, uno, izq - 1, 20, ancho, c.font), aMano(c, dos, izq - 1, 37, ancho, c.font));
            }
            raya(c, izq - 2, 42, titulo.w + 4, 1.3);
            titulo.w += 8;
            botones.push(titulo);
            // Los temas
            const escrita = letra.replace('#', cuerpo), linea = i => 58 + i * renglon, arriba = desde ? 1 : 0;
            if (desde) poner(`…los ${desde} primeros`, izq, linea(0), ancho, escrita, { hacer: 'temas' });
            for (let i = desde; i < hasta; i++) {
                const boton = poner(banda.temas[i], izq, linea(i - desde + arriba), ancho, escrita, { tema: i });
                if (i === suena) resaltar(c, boton);
            }
            if (hasta < cuantos) poner(`…y ${cuantos - hasta} más`, izq, linea(hasta - desde + arriba), ancho, escrita, { hacer: 'temas' });
            // En colorado, los lados y una flechita para ver los otros discos
            c.fillStyle = c.strokeStyle = roja;
            if (corte < cuantos) [0, corte].forEach((i, lado) => { if (i >= desde && i < hasta) aMano(c, 'AB'[lado], 13, linea(i - desde + arriba), 10, '400 14px "Caveat Brush", cursive'); });
            if (banda.otros) {
                c.font = '600 17px Caveat, cursive';
                const { x, w: l } = poner('otros discos', w - 28 - largo('otros discos'), 230, 90, c.font, { hacer: 'discos' }), punta = x + l;
                c.lineWidth = 1.3; c.lineCap = c.lineJoin = 'round';
                c.beginPath(); c.moveTo(punta - 1, 226.4); c.quadraticCurveTo(punta + 5, 223.6, punta + 11, 225.6); c.moveTo(punta + 7.4, 222.4); c.lineTo(punta + 11.4, 225.8); c.lineTo(punta + 6.8, 228.6); c.stroke();
            }
            c.restore();
            return botones;
        }

        const nodo = document.createElement('div');
        nodo.className = 'hoja';
        nodo.dataset.disco = banda.clave;
        nodo.setAttribute('role', 'group');
        nodo.setAttribute('aria-label', 'La hoja con los temas');
        nodo.style.cssText = `left:${(x - w / 2).toFixed(1)}px;top:${(y - h / 2).toFixed(1)}px;width:${w}px;height:${h}px;transform:rotate(${giro}deg) scale(${k.toFixed(4)})`;
        let desde = 0, hasta = 0, marcado = null;
        nodo.mostrar = suena => {
            if (suena === marcado) return;
            marcado = suena;
            const otra = suena < desde || suena >= hasta; // si ya está a la vista, la hoja no se mueve
            if (otra) [desde, hasta] = pedazo(cuantos, Math.max(0, suena));
            const botones = escribir(desde, hasta, suena);
            if (!otra) return;
            const conFoco = nodo.contains(document.activeElement);
            nodo.replaceChildren(...botones.map(({ texto, datos, ...b }) => {
                const boton = Object.assign(document.createElement('button'), { type: 'button', textContent: texto, title: texto });
                Object.assign(boton.dataset, datos);
                boton.style.cssText = `left:${b.x.toFixed(1)}px;top:${b.y.toFixed(1)}px;width:${b.w.toFixed(1)}px;height:${b.h}px`;
                return boton;
            }));
            if (conFoco) (nodo.querySelector(`[data-tema="${suena}"]`) || nodo.firstChild).focus({ preventScroll: true });
        };
        nodo.mostrar(-1);
        return nodo;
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
        hoja: { ...colgada(4, 2400, 300), giro: 1, tinta: '#20398c', roja: '#c0303a', letra: '600 #px Caveat, cursive' },
        pintar(c, banda, t, res, alta) {
            const colgadas = alta ? [[656, 80, 142, -4], [826, 92, 158, 3], [676, 250, 126, 2.5]] : [[480, 112, 66, 3.4], [483, 207, 66, -2.6], [479, 302, 66, 1.8]];
            colgadas.forEach(([x, y, lado, giro], i) => tapa(c, t[i + 1], x, y, lado, giro, true));
        },
        vivo(alta) {
            const v = alta ? 0 : -128; // la ventana, en la foto entera, está más a la izquierda
            return `
            <div class="cielo" ${caja(230 + v, 66, 245, 130)}><i class="avion"></i></div>
            ${ventanas([[214 + v, 322, 5, 8], [262 + v, 372, 5, 8], [318 + v, 300, 5, 8], [389 + v, 356, 5, 8], [430 + v, 318, 5, 8]])}
            ${focos(alta ? [[633, 57], [729, 88], [864, 85], [964, 93], [1061, 115], [1162, 96], [1264, 99], [1364, 93], [1457, 59]]
                : [[509, 43], [609, 69], [711, 84], [815, 84], [918, 75], [1016, 45], [1116, 40], [1217, 66], [1324, 66], [1423, 52], [1511, 24]], 34)}
            ${alta ? polvo(1050, 150, 340, 220) : polvo(1040, 170, 280, 220)}`;
        }
    };

    // --------------------------------------------------
    //  La sala de ensayo: telgopor, equipos y luz roja
    // --------------------------------------------------
    const ensayo = {
        nombre: 'Sala de ensayo', detalle: 'Luz roja, equipos y batería',
        hoja: { ...colgada(31, 1900, 190), giro: -.9, tinta: '#17151b', roja: '#b3202a', letra: '400 #px "Caveat Brush", cursive', cuerpo: 16.5 },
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
            c.fillText('EN EL AIRE', alta ? 800 : 1328, alta ? 206.5 : 82.6);
            c.globalCompositeOperation = 'multiply';
            // El parche del bombo
            c.fillStyle = '#1d1822';
            renglones(c, nombre, 166, 46, 23).forEach(([t, y]) => escribir(c, t, alta ? 1349 : 1421, 346 + y));
            // La lista de temas, escrita a las apuradas; el último queda para los bises. En la
            // foto entera es la otra hoja
            if (alta) girado(c, 729, 317, -3, () => {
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
            <i class="haz" ${caja(alta ? 330 : 512, 60, 330, 460, 'background:linear-gradient(rgba(255,70,50,.2), transparent 82%);clip-path:polygon(0 0, 14% 0, 100% 100%, 46% 100%)')}></i>
            <i class="haz" ${alta ? caja(1000, 60, 270, 460, 'background:linear-gradient(rgba(255,80,56,.18), transparent 82%);clip-path:polygon(82% 0, 100% 0, 62% 100%, 0 100%);animation-delay:-3s')
                : caja(748, 60, 356, 460, 'background:linear-gradient(rgba(255,80,56,.18), transparent 82%);clip-path:polygon(86% 0, 100% 0, 84% 100%, 0 100%);animation-delay:-3s')}></i>
            <i class="haz" ${alta ? caja(1400, 60, 260, 460, 'background:linear-gradient(rgba(90,125,255,.24), transparent 82%);clip-path:polygon(0 0, 18% 0, 100% 100%, 30% 100%);animation-delay:-5s')
                : caja(1293, 60, 261, 460, 'background:linear-gradient(rgba(90,125,255,.24), transparent 82%);clip-path:polygon(82% 0, 100% 0, 100% 100%, 0 100%);animation-delay:-5s')}></i>
            <i class="apagon" ${alta ? caja(616, 71, 367, 80) : caja(209, 66, 312, 80)}></i>
            <i class="piloto" ${caja(157, 168, 20, 20)}></i>
            <strong class="cartel-aire" ${alta ? caja(671, 174.5, 258, 60) : caja(1199, 50.6, 258, 60)}>EN EL AIRE</strong>`
    };

    // --------------------------------------------------
    //  La terraza: atardecer porteño, lucecitas y un trapo
    // --------------------------------------------------
    // La misma onda que tiene la tela en la foto (ondaDelTrapo, en tools/estudio/cuartos.js)
    const onda = a => Math.sin(a * 9.5 + .6) * 4.2 + Math.sin(a * Math.PI) * 5;

    // Un barrilete celeste y blanco, que alguien remonta desde la azotea de al lado
    const barrilete = `<div class="barrilete" ${caja(886, 112, 130, 196)}>
        <svg viewBox="0 0 130 196" aria-hidden="true"><path d="M20 195Q34 128 74 62" fill="none" stroke="#ffe9da" stroke-width=".7" opacity=".55"/></svg>
        <svg class="cometa" ${caja(38, 14, 72, 150)} viewBox="0 0 72 150" aria-hidden="true">
            <path class="cola" d="M29 88C22 100 34 108 27 120S36 134 28 147" fill="none" stroke="#fff1e4" stroke-width="1"/>
            <path d="M27 99l-8-4v8zl8-4v8zM30 122l-8-3 1 8zl8-5v8z" fill="#8cc4ee"/><path d="M30 110l-8-4v8zl8-4v8zM30 137l-8-3 1 8zl8-5v8z" fill="#fff4ea"/>
            <path d="M43 8L64 41 29 88 9 32Z" fill="#fff6ec"/><path d="M43 8L55.4 27.5 20.4 21.7ZM12.4 41.6L60.4 45.9 29 88Z" fill="#7dbbe9"/>
            <path d="M43 8L29 88M9 32L64 41" stroke="#5a3a4a" stroke-width=".8" opacity=".6"/><path d="M43 8L64 41 29 88Z" fill="#ff9a4a" opacity=".2"/>
            <circle cx="36.6" cy="36.4" r="5" fill="#f6b40e" stroke="#b0651a" stroke-width=".7"/>${Array.from({ length: 12 }, (_, i) => `<path d="M36.6 29.6v-2.8" stroke="#f0a812" stroke-width="1.2" transform="rotate(${i * 30} 36.6 36.4)"/>`).join('')}
        </svg></div>`;

    const terraza = {
        nombre: 'La terraza', detalle: 'Atardece y el trapo está colgado',
        hoja: { ...colgada(11, 2400, 330), giro: 0, tinta: '#263a6b', roja: '#b72f3c', letra: '600 #px Caveat, cursive' },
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
            c.save();
            if (alta) c.translate(594.5, 201); else { c.translate(107, 102); c.scale(.875, .875); }
            for (let x = 0; x < b.width; x++) c.drawImage(b, x, 0, 1, b.height, x / res, onda(x / b.width) - h / 2, 1.25 / res, h);
            c.restore();
            c.globalAlpha = 1;
            c.globalCompositeOperation = 'source-over';
        },
        vivo: alta => `
            <svg class="pajaros" ${caja(-130, 150, 120, 60)} viewBox="0 0 120 60" fill="none" stroke="#2a1638" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">
                <path d="M8 30q8-9 16 0q8-9 16 0M44 14q7-8 14 0q7-8 14 0M52 40q6-7 12 0q6-7 12 0M84 26q5-6 10 0q5-6 10 0"/></svg>
            ${alta ? '' : barrilete}
            ${ventanas([[196, 262, 6, 9], [225, 318, 6, 9], [404, 300, 6, 9], [447, 268, 6, 9], [1335, 300, 6, 9], [1555, 250, 6, 9]])}
            ${focos(alta ? [[27, 94], [144, 134], [266, 153], [389, 143], [508, 110], [622, 108], [740, 144], [863, 143], [980, 106], [1094, 113], [1213, 147], [1335, 156], [1456, 133], [1570, 86]]
                : [[33, 36], [157, 38], [281, 45], [405, 54], [529, 69], [653, 80], [777, 87], [902, 84], [1026, 74], [1150, 66], [1274, 80], [1398, 78], [1521, 58]], 64)}`
    };

    // --------------------------------------------------
    //  El living: los setenta, con un parlante enorme
    // --------------------------------------------------
    // El cono es un recorte de la misma foto que se agranda apenas con cada golpe
    const cono = (x, y, r) => `<i class="late" ${caja(x - r, y - r, r * 2, r * 2, `background:url(${Fotos.ruta('fondo-living')}) ${r - x}px ${r - y}px / ${ANCHO}px ${ALTO}px`)}></i>`;

    // El taco del almanaque dice qué día es. Los domingos y los feriados van en colorado
    const FERIADOS = ['1/1', '24/3', '2/4', '1/5', '25/5', '20/6', '9/7', '8/12', '25/12'];
    function almanaque(c, x, y) {
        const hoy = new Date(), dia = hoy.getDate(), mes = hoy.getMonth(), di = o => hoy.toLocaleDateString('es-AR', o).toUpperCase();
        girado(c, x, y, -1, () => {
            c.globalCompositeOperation = 'multiply';
            c.fillStyle = !hoy.getDay() || FERIADOS.includes(`${dia}/${mes + 1}`) ? '#c02a20' : '#1f1a18';
            letra(c, di({ weekday: 'long' }), 31, 5, 'Archivo', 700); c.fillText(di({ weekday: 'long' }), 0, -9.6);
            letra(c, String(dia), 31, 21, 'Archivo', 800); c.fillText(String(dia), 0, 2.6);
            letra(c, di({ month: 'long' }), 31, 5, 'Archivo', 700); c.fillText(di({ month: 'long' }), 0, 14);
            c.globalCompositeOperation = 'source-over';
        });
    }

    const living = {
        nombre: 'El living', detalle: 'Los setenta, con empapelado y un pingüino',
        hoja: { ...colgada(6, 2100, 280), giro: .7, tinta: '#4a2a18', roja: '#a83220', letra: '600 #px Caveat, cursive' },
        pintar(c, banda, t, res, alta) {
            if (!alta) { tapa(c, t[1], 1199.6, 67.1, 128.6); almanaque(c, 991, 358.6); return; }
            tapa(c, t[1], 808, 105.4, 128.6);
            pantalla(c, t[2], 1372.4, 30.6, 95, 76);
        },
        vivo: alta => `
            ${alta ? `<i class="tele" ${caja(1373, 31, 94, 75)}></i>` : cono(1548, 444, 70) + cono(1549, 288, 33)}
            <div class="reloj" style="${alta ? 'left:674.9px;top:146.9px' : 'left:513.3px;top:171.3px;transform:scale(.56)'}"><i class="hora"></i><i class="minuto"></i><i class="segundo"></i></div>
            ${alta ? polvo(960, 170, 280, 190) : polvo(990, 190, 240, 190)}`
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
    const tapaSola = { nombre: 'Solo la tapa', detalle: 'La portada, el vinilo y la tele' };

    // --------------------------------------------------
    //  Donde estaría la tele
    // --------------------------------------------------
    // Cada foto trae solo las cosas y su sombra. Acá está dónde quedó lo que se mueve o lleva algo
    // escrito: el centro, lo que mide y cómo hay que deformarlo para que siga a su cara. Los números
    // los dice revelar.js al sacar la foto: si se mueve algo, hay que copiarlos de nuevo.
    const MARCAS = {
        pieza: {
            parlante0: [80.7, 284, 77, 77, .894, .045, -.088, .725], parlante1: [255.7, 292.8, 77, 77, .91, .045, -.144, .728], vumetro0: [173.3, 255.8, 102.4, 5, .916, .044, -.119, .748],
            vumetro1: [172.3, 262.1, 102.4, 5, .914, .044, -.118, .744], casete: [171.1, 282.4, 70, 11, .9, .045, -.116, .726], eje0: [152.5, 293, 9, 9, .895, .045, -.11, .72],
            eje1: [179.4, 294.3, 9, 9, .897, .045, -.119, .72], lomo0: [122.3, 405.8, 90, 13, .908, -.114, -.109, .741], lomo1: [126.3, 392.9, 90, 13, .929, -.083, -.111, .75],
            lomo2: [127.9, 379.7, 90, 13, .91, -.125, -.112, .758]
        },
        'pieza-alta': {
            parlante0: [396.9, 158.5, 77, 77, .649, .026, -.016, .531], parlante1: [523.5, 163.6, 77, 77, .656, .026, -.047, .533], vumetro0: [461.5, 137.3, 102.4, 5, .66, .026, -.032, .544],
            vumetro1: [461.2, 141.8, 102.4, 5, .659, .026, -.032, .542], casete: [462.8, 156.6, 70, 11, .652, .026, -.032, .532], eje0: [450, 164.5, 9, 9, .649, .026, -.029, .529],
            eje1: [469.5, 165.3, 9, 9, .65, .026, -.034, .529], lomo0: [425.6, 256.2, 90, 13, .737, -.071, -.027, .587], lomo1: [427.8, 246, 90, 13, .747, -.047, -.028, .593],
            lomo2: [428.2, 235.6, 90, 13, .74, -.079, -.028, .599]
        },
        ensayo: {
            carrete0: [142, 183.4, 100, 100, .924, .05, -.094, .847], carrete1: [242.4, 188.8, 100, 100, .935, .05, -.118, .851], aguja0: [135.6, 279.7, 70, 34, .895, .053, -.09, .8],
            aguja1: [222, 284.8, 70, 34, .904, .054, -.11, .803], graba: [245.6, 317.6, 9, 9, .899, .055, -.114, .79], toma: [197.9, 125.3, 138, 15, .94, .036, -.097, .872]
        },
        'ensayo-alta': {
            carrete0: [427.1, 75.8, 100, 100, .737, .034, -.031, .683], carrete1: [507, 79.4, 100, 100, .743, .034, -.047, .685], aguja0: [428, 153.6, 70, 34, .717, .036, -.03, .65],
            aguja1: [497.1, 157.1, 70, 34, .722, .036, -.044, .651], graba: [517.6, 183.4, 9, 9, .718, .037, -.047, .642], toma: [469.6, 28.6, 138, 15, .747, .024, -.03, .701]
        },
        terraza: { llama: [255, 281, 30, 60, .924, .177, -.145, .737] },
        'terraza-alta': { llama: [536.7, 141.9, 30, 60, .773, 0, -.06, .637] },
        living: { lava: [276.7, 202.3, 72, 130, .957, 0, -.161, .811] },
        'living-alta': { lava: [538.7, 90.8, 72, 130, .78, 0, -.061, .659] },
        tapa: { parlante0: [124.6, 305.5, 67, 67, 1.014, -.077, .013, .807], parlante1: [317.7, 305.5, 67, 67, 1.022, .077, -.057, .807] }
    };
    const CARRETE = { eje: 17, lleno: 41 }; // de la cinta: su radio, vacío y lleno

    function adornar(id, alta, banda) {
        const foto = id + (alta && id !== 'tapa' ? '-alta' : ''), marcas = MARCAS[foto], ruta = Fotos.ruta(`adorno-${foto}`);
        const [ancho, alto] = id === 'tapa' ? [440, 414] : alta ? [660, 430] : [440, 530];
        const poner = (clase, cual, adentro = '') => {
            const [x, y, w, h, ...cara] = marcas[cual];
            return `<i class="${clase}" ${caja(x - w / 2, y - h / 2, w, h, `transform:matrix(${cara},0,0)`)}>${adentro}</i>`;
        };
        const bocina = cual => { // un recorte de la misma foto, como el cono del living
            const [x, y, lado, , a, , , d] = marcas[cual], w = lado * a, h = lado * d;
            return `<i class="late" ${caja(x - w / 2, y - h / 2, w, h, `background:url(${ruta}) ${w / 2 - x}px ${h / 2 - y}px / ${ancho}px ${alto}px`)}></i>`;
        };
        const bocinas = () => bocina('parlante0') + bocina('parlante1');
        const rueda = '<svg viewBox="-4.5 -4.5 9 9"><path d="M0-3V-1.6M0 3V1.6M2.6-1.5L1.4-.8M-2.6 1.5L-1.4.8M2.6 1.5L1.4.8M-2.6-1.5L-1.4-.8" stroke="#f4f1ea" stroke-width=".9"/></svg>';
        const carrete = `<b style="background-image:url(${Fotos.ruta('carrete-ensayo')})"></b>`;
        const cosas = {
            pieza: () => bocinas() + poner('leds', 'vumetro0') + poner('leds', 'vumetro1') + poner('rueda', 'eje0', rueda) + poner('rueda', 'eje1', rueda)
                + ['casete', 'lomo0', 'lomo1', 'lomo2'].map(c => poner('escrito', c)).join(''),
            ensayo: () => poner('carrete', 'carrete0', carrete) + poner('carrete', 'carrete1', carrete) + poner('vu', 'aguja0', '<b></b>') + poner('vu', 'aguja1', '<b></b>') + poner('graba', 'graba') + poner('escrito toma', 'toma'),
            terraza: () => poner('llama', 'llama'),
            living: () => poner('lava', 'lava', '<b></b>'.repeat(5)),
            tapa: bocinas
        };
        const nodo = document.createElement('div');
        nodo.style.cssText = `width:${ancho}px;height:${alto}px`;
        nodo.innerHTML = `<img src="${ruta}" alt="" decoding="sync">${cosas[id]()}`;
        // En el casete puesto, este disco; en los lomos de los otros, los demás de la banda
        const dicen = [banda.disco, ...banda.demas, banda.nombre, 'Enganchados', 'Rock nacional'];
        nodo.querySelectorAll('.escrito:not(.toma)').forEach((e, i) => rotular(e, dicen[i]));
        correrCinta(nodo, 0);
        return nodo;
    }

    // Escrito a mano en una etiqueta: la letra se achica hasta que el texto entre
    const regla = document.createElement('canvas').getContext('2d');
    function rotular(nodo, texto) {
        const [w, h] = ['width', 'height'].map(x => parseFloat(nodo.style[x]));
        letra(regla, texto, w, h * .96, 'Caveat Brush');
        nodo.style.fontSize = `${Math.max(h * .5, parseFloat(regla.font)).toFixed(1)}px`;
        nodo.textContent = texto;
    }

    // En la cinta de papel del grabador se lee el tema que suena
    function anotarTema(nodo, titulo) {
        const toma = nodo.querySelector('.toma');
        if (toma) rotular(toma, titulo);
    }

    // La cinta pasa de un carrete al otro a medida que avanza el tema
    function correrCinta(nodo, parte) {
        const { eje, lleno } = CARRETE;
        nodo.querySelectorAll('.carrete').forEach((c, i) => c.style.setProperty('--cinta', `${Math.sqrt(eje ** 2 + (i ? parte : 1 - parte) * (lleno ** 2 - eje ** 2)).toFixed(1)}px`));
    }

    // Arma un lugar listo para mostrar; sala.js lo ubica y le da el tamaño. Alcanza con
    // pintar la franja que se ve (desde, hasta), con la definición que haga falta (res)
    async function armar(id, banda, { desde = 0, hasta = ANCHO, res = 1.5, alta = false } = {}) {
        const nodo = document.createElement('div');
        if (id === 'tapa') { // sin habitación
            nodo.className = 'fondo-tapa';
            nodo.style.backgroundImage = `url("${banda.tapas[0].replace(/"/g, '%22')}")`;
            return nodo;
        }
        const [foto, , ...tapas] = await Promise.all([Fotos.cargar(Fotos.de(id, alta).fondo), Fotos.letras(), ...banda.tapas.slice(0, 4).map(Fotos.cargar)]);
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
        if (!alta) nodo.append(escribirHoja(c, banda, lugares[id].hoja));
        return nodo;
    }

    const lugares = { pieza, ensayo, terraza, living, tapa: tapaSola };
    // El resto del sitio recorre los lugares: estas funciones no tienen que aparecer en esa lista
    Object.defineProperties(lugares, { armar: { value: armar }, adornar: { value: adornar }, anotarTema: { value: anotarTema }, correrCinta: { value: correrCinta }, ponerEnHora: { value: ponerEnHora }, HOJA: { value: HOJA } });
    return lugares;
})();
