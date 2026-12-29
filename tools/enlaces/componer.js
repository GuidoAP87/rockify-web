// ======================================================
//  LA FOTO DE CADA ENLACE: LO QUE VA IMPRESO
// ======================================================
// Toma la foto de la mesa y le pone la tapa, la etiqueta del vinilo y lo escrito a mano. La
// abre armar.js y le va pidiendo las fotos de a una.
//
// De cada mesa hay dos fotos, con el papel en blanco y en negro. Lo que cambia de una a otra
// es la luz que recibe: resultado = negro + (blanco - negro) × dibujo.

import { ANCHO, ALTO, OJO, DISCO, BANDA } from './medidas.js';

const cargar = src => new Promise((ok, mal) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => mal(new Error(`No se pudo leer ${src}`));
    i.src = src.includes('/') ? `/${src}` : src; // las del sitio van desde la raíz; las mesas están acá al lado
});
const hoja = (w = ANCHO, h = ALTO) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
    c.imageSmoothingQuality = 'high';
    return c;
};

const mesas = {};
function mesa(cual) {
    return mesas[cual] = mesas[cual] || Promise.all(['blanco', 'negro'].map(t => cargar(`mesa-${cual}-${t}.webp`))).then(([blanco, negro]) => {
        const luz = hoja();
        luz.drawImage(blanco, 0, 0);
        luz.globalCompositeOperation = 'difference';
        luz.drawImage(negro, 0, 0);
        return { negro, luz: luz.canvas };
    });
}

// Deja el lienzo en milímetros, con el cero en el medio de la cosa y girado como ella
function parar(c, px, { x, z, alto, giro = 0 }) {
    const k = px * OJO / (OJO - alto); // lo que está más alto queda más cerca de la cámara
    c.setTransform(k, 0, 0, k, ANCHO / 2 + x * k, ALTO / 2 + z * k);
    c.rotate(-giro * Math.PI / 180);
}

// La imagen llena el rectángulo sin deformarse, como en el sitio. Las que son más altas que el
// lugar se recortan sobre todo de abajo, para no cortar cabezas
function llenar(c, img, x, y, w, h) {
    const W = img.naturalWidth, H = img.naturalHeight, k = Math.max(w / W, h / H), a = w / k, b = h / k;
    c.drawImage(img, (W - a) / 2, (H - b) * (w === h ? .5 : .2), a, b, x, y, w, h);
}

function revelar(c, { negro, luz }, dibujo) {
    dibujo.setTransform(1, 0, 0, 1, 0, 0);
    dibujo.globalCompositeOperation = 'multiply';
    dibujo.drawImage(luz, 0, 0);
    c.drawImage(negro, 0, 0);
    c.globalCompositeOperation = 'lighter';
    c.drawImage(dibujo.canvas, 0, 0);
    c.globalCompositeOperation = 'source-over';
}

// --------------------------------------------------
//  Lo escrito a mano
// --------------------------------------------------
const LETRA = '"Caveat Brush"';

// Parte el texto en renglones con la letra más grande que entre. «(En Vivo)» y «Vol. 2» no se cortan
const PEGADO = /(En|Vol\.|Episodio) (?=Vivo\)|[IVX\d])/g;
function acomodar(c, texto, { ancho, renglones, max, min }) {
    const palabras = texto.replace(PEGADO, '$1\u00a0').split(' ');
    for (let cuerpo = max; ; cuerpo -= .5) {
        c.font = `400 ${cuerpo}px ${LETRA}`;
        const lineas = [];
        for (const palabra of palabras) {
            const junto = lineas.length ? `${lineas[lineas.length - 1]} ${palabra}` : palabra;
            if (lineas.length && c.measureText(junto).width <= ancho) lineas[lineas.length - 1] = junto;
            else lineas.push(palabra);
        }
        if (cuerpo <= min || (lineas.length <= renglones && lineas.every(l => c.measureText(l).width <= ancho))) return { cuerpo, lineas };
    }
}

function escribir(c, lineas, x, y, { cuerpo, paso, color, alin = 'left', azar }) {
    c.font = `400 ${cuerpo}px ${LETRA}`;
    c.fillStyle = color; c.textAlign = alin; c.textBaseline = 'alphabetic';
    lineas.forEach((l, i) => {
        c.save();
        c.translate(x + azar(-.5, .5), y + i * paso + azar(-.4, .4));
        c.rotate(azar(-.014, .008)); // nadie escribe derecho
        c.fillText(l, 0, 0);
        c.restore();
    });
    return y + (lineas.length - 1) * paso;
}

function dado(texto) {
    let s = 11;
    for (const l of texto) s = (s * 31 + l.charCodeAt(0)) % 2147483647;
    return (a, b) => a + (b - a) * ((s = (s * 16807 + 11) % 2147483647) / 2147483647);
}

// --------------------------------------------------
//  Un disco: la funda, el vinilo que asoma y el cuaderno
// --------------------------------------------------
async function disco({ tapa, artista, titulo, anio, temas, clave }) {
    const { px, funda: f, vinilo: v, hoja: h } = DISCO, [m, img] = await Promise.all([mesa('disco'), cargar(tapa)]);
    const lado = 1100, vinilo = hoja(lado, lado), R = 149.4;
    Vinilo.dibujar(vinilo.canvas, { artista, titulo, anio, temas, clave }, 'A', img);
    const enElVinilo = c => { parar(c, px, { ...f, alto: v.alto }); c.translate(v.x, v.z); };

    const dibujo = hoja();
    enElVinilo(dibujo);
    dibujo.save();
    dibujo.beginPath(); dibujo.arc(0, 0, 52.2, 0, 7); dibujo.clip();
    dibujo.drawImage(vinilo.canvas, -R, -R, R * 2, R * 2);
    dibujo.restore();
    parar(dibujo, px, f);
    llenar(dibujo, img, -f.lado / 2 - .5, -f.lado / 2 - .5, f.lado + 1, f.lado + 1);

    const c = hoja();
    revelar(c, m, dibujo);

    // Los surcos, donde el disco está afuera de la funda
    c.save();
    parar(c, px, f);
    c.beginPath(); c.rect(f.lado / 2 + .3, -200, 400, 400); c.clip();
    enElVinilo(c);
    c.beginPath(); c.arc(0, 0, 148.6, 0, Math.PI * 2); c.moveTo(51.6, 0); c.arc(0, 0, 51.6, 0, Math.PI * 2, true); c.clip();
    c.globalCompositeOperation = 'screen';
    c.drawImage(vinilo.canvas, -R, -R, R * 2, R * 2);
    c.restore();

    // El canto del cartón y la sombra que deja en el vinilo: separan una tapa negra del disco
    parar(c, px, f);
    const borde = f.lado / 2, sombra = c.createLinearGradient(borde, 0, borde + 7, 0);
    sombra.addColorStop(0, 'rgba(0,0,0,.5)'); sombra.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sombra; c.fillRect(borde + .3, -146, 7, 292);
    c.fillStyle = 'rgba(236,222,196,.42)'; c.fillRect(borde - .35, -borde, .7, f.lado);

    // Lo que anotaron en el cuaderno
    const azar = dado(clave + titulo), x = 27 - h.w / 2, ancho = h.w - 33, arriba = 30 - h.h / 2;
    parar(c, px, h);
    c.globalCompositeOperation = 'multiply';
    // El título achica la letra hasta que todo entre en la hoja
    const a = acomodar(c, artista, { ancho, renglones: 2, max: 23, min: 13 }), alto = q => q.cuerpo * (.98 * q.lineas.length - .12);
    let t, max = 34;
    do {
        t = acomodar(c, titulo, { ancho, renglones: titulo.length > 34 ? 4 : 3, max, min: 14 });
        max = t.cuerpo - .5;
    } while (arriba + alto(t) + 13 + alto(a) + 24 > h.h / 2 - 8 && max > 14);
    let y = escribir(c, t.lineas, x, arriba + t.cuerpo * .86, { cuerpo: t.cuerpo, paso: t.cuerpo * .98, color: '#1d2c6b', azar });
    const largo = Math.min(ancho, c.measureText(t.lineas[t.lineas.length - 1]).width) + 3;
    c.beginPath(); c.moveTo(x - 1, y + 6); c.quadraticCurveTo(x + largo * .5, y + 9, x + largo, y + 5.4);
    c.lineWidth = 1.3; c.lineCap = 'round'; c.strokeStyle = '#1d2c6b'; c.stroke();
    y = escribir(c, a.lineas, x, y + 13 + a.cuerpo, { cuerpo: a.cuerpo, paso: a.cuerpo * .98, color: '#b3261e', azar });
    escribir(c, [[anio, `${temas.length} ${temas.length === 1 ? 'tema' : 'temas'}`].filter(Boolean).join(', ')], x, y + 21, { cuerpo: 17, paso: 0, color: '#1d2c6b', azar });
    return c.canvas;
}

// --------------------------------------------------
//  Una banda: su foto, arriba de tres discos
// --------------------------------------------------
// Las tapas vienen en orden de preferencia. Las muy chicas y las que no son cuadradas solo se
// usan si no hay otras
async function elegir(tapas) {
    const buenas = [], malas = [];
    for (const t of tapas) {
        if (buenas.length === 3) break;
        const i = await cargar(t), w = i.naturalWidth, h = i.naturalHeight;
        (Math.min(w, h) >= 360 && Math.max(w, h) / Math.min(w, h) < 1.1 ? buenas : malas).push(i);
    }
    return [...buenas, ...malas].slice(0, 3);
}

async function banda({ foto, nombre, tapas }) {
    const { px, fundas, foto: f } = BANDA, i = f.imagen;
    const [m, img, [primera, segunda, tercera]] = await Promise.all([mesa('banda'), cargar(foto), elegir(tapas)]);
    const dibujo = hoja(), imgs = [primera, tercera, segunda];
    fundas.forEach((d, n) => { parar(dibujo, px, d); llenar(dibujo, imgs[n], -d.lado / 2 - .5, -d.lado / 2 - .5, d.lado + 1, d.lado + 1); });
    parar(dibujo, px, f);
    llenar(dibujo, img, i.x - i.w / 2 - .5, i.z - i.h / 2 - .5, i.w + 1, i.h + 1);

    const c = hoja();
    revelar(c, m, dibujo);
    parar(c, px, f);
    c.globalCompositeOperation = 'multiply';
    const abajo = i.z + i.h / 2, hueco = f.h / 2 - abajo, t = acomodar(c, nombre, { ancho: i.w - 12, renglones: 1, max: 58, min: 34 });
    const { cuerpo, lineas } = t.lineas.length > 1 ? acomodar(c, nombre, { ancho: i.w - 12, renglones: 2, max: 34, min: 20 }) : t, paso = cuerpo * .92;
    escribir(c, lineas, 0, abajo + hueco / 2 + cuerpo * .27 - (lineas.length - 1) * paso / 2, { cuerpo, paso, color: '#1c1b22', alin: 'center', azar: dado(nombre) });
    return c.canvas;
}

// Las letras se bajan según los signos que haga falta escribir. Sin ellas saldría cualquier otra
const letras = texto => Promise.all([`400 40px ${LETRA}`, '400 40px Mundial86', ...[500, 600, 700, 800].map(p => `${p} 40px Archivo`)].map(async f => {
    if (!(await document.fonts.load(f, f.includes('Mundial86') ? 'A' : texto)).length) throw new Error(`Falta la letra ${f}. ¿Hay internet?`);
}));

window.componer = async ({ calidad, ...pedido }) => {
    await letras(JSON.stringify(pedido));
    return (await { disco, banda }[pedido.tipo](pedido)).toDataURL('image/jpeg', calidad);
};
