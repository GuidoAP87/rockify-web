// ======================================================
//  EL TOCADISCOS
// ======================================================
// Las medidas tienen que coincidir con EQUIPO en sala.js: ahí se ubican el disco
// y el brazo, que son lo único que se mueve y por eso no salen en esta foto.

import * as THREE from 'three';
import { grupo, caja, cil, bola, aro, plano, disco, torno, tubo, relieve, pieza, pintura, brilla, lienzo, letras, puntos, ruido, cepillado, grano } from './nucleo.js';

export const PLATO = { x: -58, z: 0, radio: 156 };
export const EJE = { x: 166, z: -118 };
export const ALTO = 46;

const E = 4; // puntos por milímetro en la chapa impresa

// La chapa de arriba, con todo lo que en un equipo de verdad está serigrafiado
function chapaImpresa({ chapa, tinta, brillo = 0, marca }) {
    return lienzo(456 * E, 346 * E, (c, w, h) => {
        c.fillStyle = chapa; c.fillRect(0, 0, w, h);
        c.save(); c.scale(E, E); c.translate(228, 173);
        const t = (texto, x, z, cuerpo, op = {}) => letras(c, texto, x, z, cuerpo, { color: tinta, ...op });
        c.strokeStyle = tinta; c.fillStyle = tinta;

        // Filete alrededor
        c.globalAlpha = .55; c.lineWidth = .9; c.strokeRect(-219, -164, 438, 328);
        c.globalAlpha = 1;

        // Hueco del plato
        const g = c.createRadialGradient(PLATO.x, 0, 150, PLATO.x, 0, 168);
        g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(.72, 'rgba(0,0,0,.85)'); g.addColorStop(.78, 'rgba(0,0,0,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.beginPath(); c.arc(PLATO.x, 0, 170, 0, 7); c.fill();

        // Marca
        if (marca) marca(t);
        else {
            t('ROCKIFY', 118, 146, 19, { familia: 'Mundial86', peso: 400 });
            t('TRACCIÓN DIRECTA · CONTROL DE CUARZO', 118, 159.5, 4.6, { peso: 700, maximo: 104 });
        }

        // Marcha, velocidades y luz
        t('MARCHA · PARE', -197, 131, 4.6, { maximo: 40 });
        t('33', -157, 147.5, 6, { peso: 800 }); t('45', -134, 151, 6, { peso: 800 });
        t('ESTROBO', -208.4, 91.5, 3.9, { peso: 700, maximo: 17 });

        // Control de tono
        c.lineWidth = .8;
        for (let i = -8; i <= 8; i++) {
            const z = 62 + i * 7.4, largo = i % 4 === 0 ? 9 : i % 2 ? 4 : 6;
            c.beginPath(); c.moveTo(196 - largo, z); c.lineTo(196, z); c.stroke();
            if (i % 4 === 0) t(i === 0 ? '0' : (i < 0 ? '−' : '+') + Math.abs(i), 181, z, 6, { peso: 700 });
        }
        t('TONO %', 200, 135.5, 5, { peso: 700 });

        // Alrededor del brazo
        for (let i = 0; i < 40; i++) {
            const a = i / 40 * Math.PI * 2, r1 = 47, r2 = i % 5 ? 49.5 : 52;
            c.beginPath(); c.moveTo(EJE.x + Math.cos(a) * r1, EJE.z + Math.sin(a) * r1); c.lineTo(EJE.x + Math.cos(a) * r2, EJE.z + Math.sin(a) * r2); c.stroke();
        }
        t('ALTURA', 117, -158, 4.3); t('ANTI-SKATING', 199, -56, 4.1, { maximo: 40 });
        t('INDUSTRIA ARGENTINA', -150, -161, 4.2, { peso: 600 });

        // Bisagras y esquinas
        c.restore();
        if (brillo) { // metal cepillado
            c.globalAlpha = brillo;
            for (let y = 0; y < h; y++) { const k = Math.random(); c.fillStyle = k > .5 ? '#fff' : '#000'; c.globalAlpha = brillo * Math.abs(k - .5); c.fillRect(0, y, w, 1); }
            c.globalAlpha = 1;
        }
    });
}

// Los puntos que se ven quietos bajo la luz del estroboscopio
const puntosEstrobo = (filas, porVuelta) => lienzo(4096, 64, (c, w, h) => {
    c.fillStyle = '#8e8b85'; c.fillRect(0, 0, w, h);
    for (let f = 0; f < filas; f++) {
        const n = porVuelta - f * 6, alto = h / filas;
        for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#f7f5ef' : '#55524d'; c.fillRect(i / n * w, f * alto + alto * .16, w / n * .8, alto * .68); }
    }
});

function tornillo(g, x, z, y, metal, oscuro) {
    cil(g, [4, 4, 1.4], metal, { en: [x, y + .5, z], seg: 24 });
    caja(g, [5.6, .5, 1], oscuro, { en: [x, y + 1.15, z], giro: [0, (x * 13 + z * 7) % 180, 0], r: 0 });
}

// El paño de abajo del disco, visto de arriba
export function pañoImpreso(lado = 1024) {
    return lienzo(lado, lado, (c, w) => {
        const m = w / 2, u = w / 296;
        c.fillStyle = '#141217'; c.fillRect(0, 0, w, w);
        for (let i = 0; i < 26000; i++) { c.fillStyle = Math.random() > .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.16)'; c.fillRect(Math.random() * w, Math.random() * w, 2, 2); }
        const anillo = (r, g, col) => { c.strokeStyle = col; c.lineWidth = g * u; c.beginPath(); c.arc(m, m, r * u, 0, 7); c.stroke(); };
        anillo(140, 1.6, '#75aadb'); anillo(136.6, 1.6, '#f4f0e6'); anillo(133.2, 1.6, '#75aadb');
        // Sol
        c.save(); c.translate(m, m); c.fillStyle = '#f2b632';
        for (let i = 0; i < 32; i++) {
            c.save(); c.rotate(i * Math.PI / 16); c.beginPath();
            if (i % 2) { c.moveTo(-4 * u, -24 * u); c.lineTo(0, -56 * u); c.lineTo(4 * u, -24 * u); }
            else { c.moveTo(-3.6 * u, -24 * u); c.quadraticCurveTo(-7 * u, -36 * u, -1 * u, -44 * u); c.quadraticCurveTo(4 * u, -50 * u, 0, -58 * u); c.quadraticCurveTo(9 * u, -48 * u, 4 * u, -40 * u); c.quadraticCurveTo(0, -34 * u, 4 * u, -24 * u); }
            c.fill(); c.restore();
        }
        c.beginPath(); c.arc(0, 0, 22 * u, 0, 7); c.fill();
        // Leyenda en redondo
        const enCirculo = (texto, r, cuerpo, color, familia, paso, abajo) => { // abajo: se lee de pie en la mitad inferior
            const n = texto.length; c.fillStyle = color; c.font = `${familia === 'Mundial86' ? 400 : 700} ${cuerpo * u}px ${familia}`; c.textAlign = 'center'; c.textBaseline = 'middle';
            for (let i = 0; i < n; i++) { c.save(); c.rotate((i - (n - 1) / 2) * paso * (abajo ? -1 : 1)); c.fillText(texto[i], 0, (abajo ? r : -r) * u); c.restore(); }
        };
        enCirculo('ROCKIFY', 98, 42, '#f4f0e6', 'Mundial86', .27);
        enCirculo('ROCK NACIONAL ARGENTINO', 112, 15, '#75aadb', 'Archivo', .092, true);
        c.restore();
    });
}

export function tocadiscos(p, estilo, op) {
    const g = grupo(p, op);
    const cromo = pintura('#d9d6cf', { m: 1, r: .16 }), acero = pintura('#c9c6bf', { m: 1, r: .34, rug: cepillado([1, 1]) });
    const goma = pintura('#1a191c', { r: .85 }), negro = pintura('#17161a', { r: .42 }), oscuro = pintura('#0b0a0c', { r: .7 });
    const blanco = pintura('#f2efe8', { r: .5 });
    const y = ALTO;

    // Patas de goma con su aro
    for (const x of [-190, 190]) for (const z of [-140, 142]) {
        cil(g, [20, 17, 11], goma, { en: [x, 5.5, z] });
        cil(g, [21.5, 21.5, 4], acero, { en: [x, 11, z] });
    }

    // Cuerpo, zócalo y chapa
    caja(g, [460, 29, 350], estilo.cuerpo, { en: [0, 27.5, 0], r: 6 });
    caja(g, [452, 4, 342], oscuro, { en: [0, 41.4, 0], r: 1 });
    caja(g, [458, 3.4, 348], estilo.borde, { en: [0, y - 1.8, 0], r: 1.6 });
    const impresa = chapaImpresa(estilo);
    pieza(g, new THREE.PlaneGeometry(455, 345), pintura('#ffffff', { map: impresa, r: estilo.brillo ? .38 : .46, m: estilo.brillo ? .55 : 0, env: estilo.brillo ? .9 : .4 }), { en: [0, y + .06, 0], giro: [-90, 0, 0], sombra: false });
    for (const x of [-213, 213]) for (const z of [-158, 158]) tornillo(g, x, z, y, cromo, oscuro);

    // Bisagras para la tapa de acrílico
    for (const x of [-150, 60]) {
        caja(g, [44, 12, 16], negro, { en: [x, y + 5, -166], r: 2 });
        caja(g, [30, 3, 10], acero, { en: [x, y + 11.6, -167], r: 1 });
        for (const d of [-9, 9]) cil(g, [2, 2, 1], cromo, { en: [x + d, y + 13.3, -167], seg: 16 });
    }

    // Plato
    const canto = pintura('#ffffff', { map: puntosEstrobo(2, 360), r: .3, m: .55, env: .9 });
    const pl = grupo(g, { en: [PLATO.x, y, PLATO.z] });
    torno(pl, [[0, 1.5], [150, 1.5], [155, 3], [155, 4]], pintura('#5e5b57', { m: .9, r: .4 }));
    cil(pl, [156, 156, 8.6], canto, { en: [0, 8, 0], seg: 180, hueco: true });
    torno(pl, [[156, 12.2], [155, 13.4], [149, 14], [0, 14]], pintura('#c4c1ba', { m: .8, r: .35 }), { seg: 180 });
    cil(pl, [3.6, 3.6, 12], cromo, { en: [0, 19, 0], seg: 24 });

    // Estroboscopio
    const es = grupo(g, { en: [-205, y, 107] });
    cil(es, [11.5, 12.5, 4], acero, { en: [0, 2, 0] });
    cil(es, [9, 9.6, 20], negro, { en: [0, 13, 0] });
    cil(es, [9, 9, 2.4], cromo, { en: [0, 24, 0] });
    caja(es, [4, 8, 9], brilla('#ff4a2c', 1.7), { en: [7.6, 13, -3.4], giro: [0, 24, 0], r: 1 });

    // Marcha y velocidades
    caja(g, [40, 2, 28], oscuro, { en: [-197, y + .3, 150], r: 1 });
    caja(g, [36, 4.4, 24], estilo.boton || acero, { en: [-197, y + 2, 150], r: 1.6 });
    caja(g, [20, .5, 1.4], pintura('#d2452f', { r: .4 }), { en: [-197, y + 4.3, 157], r: 0 });
    [[-157, 158], [-134, 161]].forEach(([x, z], i) => {
        caja(g, [17, 2, 13], oscuro, { en: [x, y + .3, z], r: 1 });
        caja(g, [14, i ? 5 : 3.2, 10], i ? acero : pintura('#ffcf6a', { r: .4, luz: .45 }), { en: [x, y + (i ? 2.4 : 1.4), z], r: 1.4 });
    });

    // Lucecita que apunta a la púa
    const lu = grupo(g, { en: [103, y, 121] });
    cil(lu, [9, 10, 3], acero, { en: [0, 1.5, 0], seg: 32 }); cil(lu, [5.4, 5.4, 25], cromo, { en: [0, 14, 0], seg: 32 });
    bola(lu, 5.4, cromo, { en: [0, 26, 0], seg: 24 }); cil(lu, [2.6, 2.6, 2], brilla('#ffe9b8', 1.6), { en: [-4.6, 21.5, -2.6], giro: [0, 0, 74], seg: 16 });

    // Adaptador para simples de 45
    const ad = grupo(g, { en: [-196, y, -138] });
    cil(ad, [25, 25, 1.4], oscuro, { en: [0, .5, 0] });
    torno(ad, [[4, 5], [4, 8.4], [9, 8], [17.5, 6.6], [20.5, 4.6], [21, 1], [0, 1]], acero);
    for (let i = 0; i < 3; i++) cil(ad, [3, 3, 1], oscuro, { en: [Math.cos(i * 2.094) * 13, 7.2, Math.sin(i * 2.094) * 13], seg: 20 });

    // Control de tono: ranura, perilla y luz verde
    const to = grupo(g, { en: [206, y, 62] });
    caja(to, [13, 1.6, 136], oscuro, { en: [0, 0, 0], r: .7 });
    caja(to, [2.6, 1.7, 128], pintura('#000000', { r: .9 }), { en: [0, .3, 0], r: 0 });
    caja(to, [25, 9, 15], negro, { en: [0, 6, 0], r: 2.4 });
    caja(to, [25.4, 1, 1.4], blanco, { en: [0, 10.3, 0], r: 0 });
    for (const d of [-5, -3, 3, 5]) caja(to, [23, .8, .7], goma, { en: [0, 10.4, d], r: 0 });
    cil(g, [1.9, 1.9, 1.2], brilla('#46e07a', 1.3), { en: [217, y + .7, 62], seg: 16 });

    // Base del brazo
    const b = grupo(g, { en: [EJE.x, y, EJE.z] });
    cil(b, [45, 46, 4], acero, { en: [0, 2, 0], seg: 96 });
    const moleteado = lienzo(2048, 32, (c, w, h) => { for (let i = 0; i < 150; i++) { c.fillStyle = i % 2 ? '#fff' : '#333'; c.fillRect(i / 150 * w, 0, w / 150, h); } }, { gris: true });
    cil(b, [38.5, 38.5, 9], pintura('#bdb9b1', { m: 1, r: .3, bump: moleteado, bf: 2 }), { en: [0, 8.4, 0], seg: 150 });
    cil(b, [36.4, 38, 1.6], negro, { en: [0, 13.6, 0], seg: 96 });
    for (let i = 0; i < 30; i++) { const a = i * Math.PI / 15; caja(b, [i % 5 ? 3 : 5, .4, .7], blanco, { en: [Math.cos(a) * 33, 14.5, Math.sin(a) * 33], giro: [0, -a * 180 / Math.PI, 0], r: 0, sombra: false }); }
    cil(b, [25, 27, 7], acero, { en: [0, 17.6, 0], seg: 64 });
    cil(b, [16, 18, 8], negro, { en: [0, 24, 0] });
    // Soporte curvo del levantabrazo y su palanca
    tubo(b, [[-42, 21, 14], [-30, 21, 33], [-12, 21, 44], [6, 21, 47]], 2.6, negro, { pasos: 40 });
    cil(b, [3, 3, 18], cromo, { en: [-26, 12, 36], seg: 20 });
    tubo(b, [[26, 9, 26], [38, 12, 36], [46, 17, 48]], 2, cromo); bola(b, 4.4, negro, { en: [47, 18, 50], seg: 20 });
    // Antideslizante
    const an = grupo(b, { en: [41, 0, 45] });
    cil(an, [11, 11.6, 3], acero, { en: [0, 1.5, 0] }); cil(an, [8.4, 9, 8], negro, { en: [0, 7, 0], seg: 40 }); caja(an, [1.4, .6, 7], blanco, { en: [0, 11.2, -3.6], r: 0 });
    // Descanso con su traba
    const de = grupo(g, { en: [EJE.x, y, 48] });
    cil(de, [8.5, 9.5, 3], acero, { en: [0, 1.5, 0], seg: 32 }); cil(de, [3.4, 3.4, 22], cromo, { en: [0, 13, 0], seg: 24 });
    caja(de, [17, 5, 8], negro, { en: [0, 25, 0], r: 1.6 }); caja(de, [3.4, 11, 8], negro, { en: [-7, 30, 0], r: 1.2 }); caja(de, [3.4, 11, 8], negro, { en: [7, 30, 0], r: 1.2 });

    // Frente: chapita con el nombre, rejilla y ficha para auriculares
    const placa = lienzo(960, 200, (c, w, h) => {
        const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f1eee6'); q.addColorStop(.5, '#bcb7ad'); q.addColorStop(1, '#e3dfd6');
        c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 6; c.strokeRect(12, 12, w - 24, h - 24);
        letras(c, 'ROCKIFY', w / 2, h / 2 + 8, 142, { color: '#191512', familia: 'Mundial86', peso: 400, maximo: w - 90 });
    });
    caja(g, [98, 19, 2], cromo, { en: [-158, 27.5, 175.2], r: 1 });
    pieza(g, new THREE.PlaneGeometry(94, 16.4), pintura('#ffffff', { map: placa, m: .5, r: .35, env: .8 }), { en: [-158, 27.5, 176.4], sombra: false });
    for (let i = 0; i < 15; i++) caja(g, [3, 15, 2], oscuro, { en: [96 + i * 6.4, 27.5, 174.6], r: 1 });
    cil(g, [6, 6, 2], cromo, { en: [58, 27.5, 175.4], giro: [90, 0, 0], seg: 32 }); cil(g, [3.2, 3.2, 2.4], oscuro, { en: [58, 27.5, 175.6], giro: [90, 0, 0], seg: 24 });
    return g;
}

// --------------------------------------------------
//  Lo que gira y lo que se mueve: fotos desde arriba
// --------------------------------------------------
export function platoDeArriba(p) {
    const vueltas = puntos(8, 512, (x, y) => { const k = 128 + (ruido(3, y * 1.9) - .5) * 150; return [k, k, k]; }, { gris: true });
    torno(p, [[146, .4], [152, .4], [154.6, .2], [156, -.8]], pintura('#b3b0a9', { m: .55, r: .4, bump: vueltas, bf: 1.2, env: 1.1 }), { seg: 220 });
    torno(p, [[148.6, 0], [148.6, 1.8], [147.4, 2.2], [146.6, 1.6]], pintura('#e2dfd8', { m: 1, r: .2 }), { seg: 180 });
    disco(p, 147.5, pintura('#ffffff', { map: pañoImpreso(), r: .95, env: .05 }), { giro: [-90, 0, 0], en: [0, 1.2, 0], seg: 180, sombra: false });
}

// El brazo cuelga del eje hacia +z; la púa cae justo a 240 mm
export function brazoDeArriba(p) {
    const cromo = pintura('#e4e1da', { m: 1, r: .14 }), acero = pintura('#c9c6bf', { m: 1, r: .3 }), negro = pintura('#1b1a1f', { r: .35, laca: .6 }), goma = pintura('#0f0e11', { r: .8 });
    const blanco = pintura('#f4f1ea', { r: .5 });
    // Contrapeso con su dial
    cil(p, [15.5, 15.5, 27], pintura('#3a383f', { m: .85, r: .32, bump: cepillado([1, 1]), bf: .4 }), { en: [0, 0, -49], giro: [90, 0, 0], seg: 64 });
    cil(p, [15.9, 15.9, 3], goma, { en: [0, 0, -58], giro: [90, 0, 0], seg: 64 });
    const dial = lienzo(1024, 64, (c, w, h) => { c.fillStyle = '#efece4'; c.fillRect(0, 0, w, h); c.fillStyle = '#17161a'; for (let i = 0; i < 40; i++) c.fillRect(i / 40 * w, 0, 5, i % 5 ? h * .35 : h * .62); for (let i = 0; i < 8; i++) letras(c, String(i % 4), i / 8 * w + 36, h * .66, 34, { color: '#17161a', peso: 800 }); });
    cil(p, [13.4, 13.4, 7], pintura('#ffffff', { map: dial, r: .5 }), { en: [0, 0, -32], giro: [90, 0, 0], seg: 64 });
    cil(p, [4.2, 4.2, 60], cromo, { en: [0, 0, -30], giro: [90, 0, 0], seg: 32 });
    // Cardán
    aro(p, [16.5, 3], cromo, { en: [0, 0, 0], giro: [90, 0, 0], seg: 80, lados: 20 });
    caja(p, [21, 13, 17], negro, { en: [0, 0, 0], r: 3 });
    for (const x of [-16.5, 16.5]) cil(p, [3.6, 3.6, 5], acero, { en: [x, 0, 0], giro: [0, 0, 90], seg: 24 });
    cil(p, [3.2, 3.2, 2], cromo, { en: [0, 7.2, 0], seg: 24 });
    // Tubo en S
    tubo(p, [[0, 0, 6], [0, 0, 46], [1, 0, 78], [8, 0, 112], [17.5, 0, 146], [22, 0, 172], [18.6, 0, 193]], 4.1, cromo, { pasos: 160, lados: 28 });
    // Tuerca y portacápsula, girados 22 grados
    const h = grupo(p, { en: [0, 0, 240], giro: [0, -22, 0] });
    cil(h, [5.9, 5.9, 10], acero, { en: [0, 0, -45], giro: [90, 0, 0], seg: 32 });
    for (const z of [-48, -45, -42]) aro(h, [5.9, .5], negro, { en: [0, 0, z], seg: 40, lados: 8 });
    relieve(h, 'M-6.4 40L-9 32L-9 -7L-6 -10L6 -10L9 -7L9 32L6.4 40Z', 3, negro, { en: [0, 1.5, 0], giro: [90, 0, 0], bisel: .7 });
    for (const z of [-30, -20]) { cil(h, [2.5, 2.5, 1.4], cromo, { en: [-4.6, 3.8, z + 18], seg: 20 }); cil(h, [2.5, 2.5, 1.4], cromo, { en: [4.6, 3.8, z + 18], seg: 20 }); }
    for (const x of [-4.4, 0, 4.4]) caja(h, [1.7, 1, 15], goma, { en: [x, 3.2, -27], r: .5 });
    caja(h, [15.6, 6, 13], pintura('#e8b52c', { r: .35, laca: .6 }), { en: [0, -2.4, 4.4], r: 1.4 });
    tubo(h, [[8, 2, -8], [16, 3, -7], [23, 4.6, -2], [26, 5.4, 4]], 1.25, cromo, { pasos: 40 });
}
