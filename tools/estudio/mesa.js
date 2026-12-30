// ======================================================
//  LA MESA DE CADA LUGAR, CON SU TOCADISCOS
// ======================================================
// v es la vista: 'ancha' (compu) o 'alta' (celular). El plano y = 0 es donde se apoya todo.
// A la izquierda va la funda, al medio el tocadiscos y a la derecha la tele (teles.js), que
// es otra foto: adelante de las dos no puede haber nada más alto que un mate.

import * as THREE from 'three';
import { grupo, caja, cil, bola, aro, plano, disco, tubo, pieza, pintura, brilla, lienzo, letras, puntos, nube, ruido, dado, madera, grano, tela, cepillado } from './nucleo.js';
import { tocadiscos } from './tocadiscos.js';
import * as cosas from './cosas.js';

const { M } = cosas;
const LARGO = 2500;
// En el celular la mesa es más honda: la tele va atrás del tocadiscos
export const FONDO = { ancha: -230, alta: -480 };
export const FRENTE = { ancha: 200, alta: 330 };

// Tapa de la mesa: el canto redondeado y, encima, la superficie con su textura
function tablero(p, v, mat, canto, { alto = 28, r = 7 } = {}) {
    const f = FRENTE[v], F = FONDO[v], d = f - F;
    caja(p, [LARGO, alto, d], canto, { en: [0, -alto / 2 - .1, F + d / 2], r });
    pieza(p, new THREE.PlaneGeometry(LARGO, d - r * 1.4), mat, { en: [0, .02, F + d / 2], giro: [-90, 0, 0], sombra: false });
    return f;
}

export const laqueada = (m, op = {}) => pintura('#ffffff', { map: m.map, bump: m.bump, bf: 1.4, r: .58, laca: .18, lacaR: .42, env: .32, ...op });

export const ESTILO = {
    pieza: () => ({ cuerpo: pintura('#b32d27', { r: .32, laca: .9 }), borde: pintura('#e9dfc6', { r: .4, laca: .4 }), chapa: '#eadfc4', tinta: '#4a2118' }),
    ensayo: () => ({ cuerpo: pintura('#1b1a1f', { r: .5, bump: grano([5, 2], 1.1), bf: .8 }), borde: pintura('#46434c', { m: .8, r: .35 }), chapa: '#2c2a31', tinta: '#e6e2ec', brillo: .1, boton: pintura('#d5d1da', { m: .9, r: .3 }) }),
    terraza: () => ({ cuerpo: pintura('#5d97cd', { r: .32, laca: .9 }), borde: pintura('#f4f0e6', { r: .4, laca: .4 }), chapa: '#f3eee2', tinta: '#1f4672' }),
    living: () => {
        const m = madera({ w: 1024, h: 256, tonos: ['#2a1409', '#5b3018', '#824a26'], tablas: 1, vetas: 4, semilla: 17 });
        return { cuerpo: pintura('#ffffff', { map: m.map, bump: m.bump, r: .34, laca: .7 }), borde: pintura('#d6d2c9', { m: .9, r: .28 }), chapa: '#cbc7bf', tinta: '#24201c', brillo: .16 };
    }
};

// --------------------------------------------------
//  La pieza: el escritorio de siempre
// --------------------------------------------------
function escritorio(p, v) {
    const m = madera({ w: 4096, h: 1024, tonos: ['#3a2415', '#6b4a30', '#8f6a48', '#a98560'], tablas: v === 'alta' ? 5 : 4, vetas: 4, semilla: 8 });
    const f = tablero(p, v, laqueada(m), laqueada(madera({ w: 1024, h: 128, tonos: ['#3a2415', '#6b4a30', '#8f6a48'], tablas: 1, semilla: 8 })));
    const caj = laqueada(madera({ w: 1024, h: 256, tonos: ['#34200f', '#5f4029', '#80603f'], tablas: 1, vetas: 3, semilla: 14 }), { r: .55 });
    caja(p, [LARGO, 400, 20], caj, { en: [0, -230, f - 30], r: 1 });
    for (const x of [-1120, -560, 0, 560, 1120]) { caja(p, [530, 120, 14], caj, { en: [x, -100, f - 16], r: 4 }); tubo(p, [[x - 48, -96, f - 8], [x - 44, -100, f + 12], [x + 44, -100, f + 12], [x + 48, -96, f - 8]], 4, M.bronce(), { pasos: 50, tension: .1 }); }
    if (v === 'alta') {
        cosas.pua(p, '#e8b52c', { en: [-150, 0, 232], giro: [0, 24, 0] }); cosas.pua(p, '#c8372d', { en: [-118, 0, 252], giro: [0, -50, 0] });
        cosas.casete(p, 'Enganchados', { en: [128, 0, 252], giro: [0, -14, 0] });
        cosas.termo(p, { en: [-318, 0, -300], giro: [0, 12, 0] }); cosas.mate(p, { en: [-306, 0, -176], giro: [0, 150, 0] });
        return;
    }
    cosas.mate(p, { en: [-276, 0, 122], giro: [0, 158, 0] });
    cosas.termo(p, { en: [640, 0, -70], giro: [0, 12, 0] });
    cosas.despertador(p, { en: [438, 0, 104], giro: [0, -9, 0] });
    cosas.casete(p, 'Enganchados', { en: [-540, 0, 66], giro: [0, 17, 0] });
    cosas.casete(p, 'Rock nacional 92', { en: [-514, 9, 74], giro: [0, -9, 0] }, '#e4ddcb', '#3f77ad');
    cosas.hojas(p, { en: [-404, 0, 96], giro: [0, 11, 0] }); cosas.lapiz(p, { en: [-366, 11, 62], giro: [0, -34, 0] });
    cosas.pua(p, '#e8b52c', { en: [-352, 0, 128], giro: [0, 24, 0] }); cosas.pua(p, '#c8372d', { en: [-338, 0, 90], giro: [0, -50, 0] });
    cosas.entrada(p, '01873', { en: [296, 0, 116], giro: [0, 14, 0] }); cosas.entrada(p, '01874', { en: [312, 1.6, 92], giro: [0, -10, 0] }, '#75aadb');
}

// --------------------------------------------------
//  La sala de ensayo: un cajón de gira
// --------------------------------------------------
function anvil(p, v) {
    const lam = lienzo(2048, 512, (c, w, h) => {
        c.fillStyle = '#26242b'; c.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 6; x < w; x += 12) { c.fillStyle = 'rgba(255,255,255,.055)'; c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); }
        const r = dado(77); // rayones de las giras
        for (let i = 0; i < 150; i++) { c.strokeStyle = `rgba(${r() > .3 ? '210,205,220' : '0,0,0'},${r(.03, .2)})`; c.lineWidth = r(.6, 2.2); const x = r(0, w), y = r(0, h), a = r(0, 6.3), l = r(12, 130); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * .5 + r(-9, 9), y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    });
    const f = tablero(p, v, pintura('#ffffff', { map: lam, r: .5, env: .5 }), M.negro(), { alto: 24, r: 3 });
    const alu = pintura('#c9c5cf', { m: 1, r: .3, rug: cepillado([12, 1], 190, 80) });
    caja(p, [LARGO, 2.4, 30], alu, { en: [0, .9, f - 14], r: 1 }); caja(p, [LARGO, 34, 3], alu, { en: [0, -15, f + .6], r: 1 }); caja(p, [LARGO, 2.4, 24], alu, { en: [0, .9, FONDO[v] + 11], r: 1 });
    for (let x = -1200; x <= 1200; x += 80) { bola(p, 4.6, M.acero(), { en: [x, 2, f - 15], seg: 20, esc: [1, .5, 1] }); bola(p, 4.6, M.acero(), { en: [x + 40, -20, f + 2], seg: 20, esc: [1, 1, .5] }); bola(p, 4, M.acero(), { en: [x, 2, FONDO[v] + 11], seg: 16, esc: [1, .5, 1] }); }
    caja(p, [LARGO, 420, 20], pintura('#322e38', { r: .7, bump: grano([24, 6], 1), bf: 2 }), { en: [0, -240, f - 14], r: 1 });
    for (const x of [-430, 430]) { caja(p, [120, 110, 4], alu, { en: [x, -108, f - 2], r: 6 }); caja(p, [96, 86, 4], M.mate(), { en: [x, -108, f], r: 4 }); pieza(p, new THREE.TorusGeometry(22, 5, 12, 40), M.cromo(), { en: [x, -108, f + 5] }); }
    if (v === 'alta') { cosas.baquetas(p, { en: [-20, 0, 246], giro: [0, 4, 0] }, 290); cosas.pua(p, '#e8b52c', { en: [186, 0, 236], giro: [0, 24, 0] }); cosas.auriculares(p, { en: [-316, 0, -250], giro: [0, 24, 0], esc: .92 }, '#2a2830'); return; }
    // Los pedales, encadenados delante de la tele
    cosas.pedal(p, 'MILONGA FUZZ', { en: [356, 0, 112], giro: [0, -11, 0], esc: .9 });
    cosas.pedal(p, 'ECO DEL SUR', { en: [452, 0, 100], giro: [0, -8, 0], esc: .9 }, '#3f8fb0', '#0d1b22', false);
    const cable = pintura('#d8372c', { r: .55 }), nudo = pintura('#0f0e12', { r: .5 });
    cosas.fichaJack(p, { en: [330, 19, 98], giro: [0, 169, 0], esc: .9 }); cosas.fichaJack(p, { en: [406, 19, 98], giro: [0, -8, 0], esc: .9 });
    tubo(p, [[313, 19, 95], [298, 13, 104], [292, 4, 138], [304, 4, 176], [360, 4, 186], [440, 4, 176], [520, 4, 184], [640, 4, 166], [760, 4, 176]], 3.4, cable, { pasos: 160 });
    cosas.fichaJack(p, { en: [494, 19, 88], giro: [0, -8, 0], esc: .9 }); tubo(p, [[516, 19, 90], [536, 13, 98], [556, 4, 120], [600, 4, 134], [700, 4, 116]], 3.4, nudo, { pasos: 80 });
    // cable enrollado
    const vueltas = []; for (let i = 0; i <= 150; i++) { const a = i / 150 * Math.PI * 9, r = 58 + Math.sin(i * .7) * 4; vueltas.push([-506 + Math.cos(a) * r * .9, 4.5 + i * .06, 92 + Math.sin(a) * r * .85]); } tubo(p, vueltas, 3.7, nudo, { pasos: 900, lados: 8 }); caja(p, [18, 17, 11], pintura('#e8b52c', { r: .8, bump: tela([2, 2]) }), { en: [-506, 9, 142], r: 2 });
    cosas.cinta(p, { en: [-280, 0, 118], giro: [0, 0, 0] });
    cosas.baquetas(p, { en: [-404, 7, 48], giro: [0, 5, 0] }, 262);
    cosas.pua(p, '#f1ead8', { en: [-372, 0, 128], giro: [0, 24, 0] }); cosas.pua(p, '#c8372d', { en: [-346, 0, 104], giro: [0, -60, 0] }); cosas.pua(p, '#e8b52c', { en: [270, 0, 64], giro: [0, 80, 0] });
    cosas.auriculares(p, { en: [664, 0, -60], giro: [0, -24, 0], esc: .92 }, '#2a2830');
}

// --------------------------------------------------
//  La terraza: una mesa de baldosas calcáreas
// --------------------------------------------------
function mesaDeBaldosas(p, v) {
    const L = 256, f = FRENTE[v], d = f - FONDO[v] - 60, nx = 18, nz = Math.round(d / 105);
    const baldosa = (c, x, y, r) => {
        const tono = (h, k) => { const n = parseInt(h.slice(1), 16), j = r(-k, k); return `rgb(${[16, 8, 0].map(s => Math.max(0, Math.min(255, (n >> s & 255) + j))).join()})`; };
        c.save(); c.translate(x, y); c.beginPath(); c.rect(3, 3, L - 6, L - 6); c.clip();
        c.fillStyle = tono('#e7d8bd', 9); c.fillRect(0, 0, L, L);
        const rojo = tono('#a9482f', 10), azul = tono('#2f5f8c', 10), oro = tono('#d39a3a', 8);
        c.fillStyle = rojo; for (const [a, b] of [[0, 0], [L, 0], [0, L], [L, L]]) { c.beginPath(); c.arc(a, b, L * .36, 0, 7); c.fill(); }
        c.fillStyle = tono('#e7d8bd', 6); for (const [a, b] of [[0, 0], [L, 0], [0, L], [L, L]]) { c.beginPath(); c.arc(a, b, L * .25, 0, 7); c.fill(); }
        c.fillStyle = oro; for (const [a, b] of [[0, 0], [L, 0], [0, L], [L, L]]) { c.beginPath(); c.arc(a, b, L * .12, 0, 7); c.fill(); }
        c.translate(L / 2, L / 2); c.fillStyle = azul; for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(L * .17, -L * .12, L * .14, -L * .32, 0, -L * .42); c.bezierCurveTo(-L * .14, -L * .32, -L * .17, -L * .12, 0, 0); c.fill(); }
        c.fillStyle = rojo; c.beginPath(); c.arc(0, 0, L * .09, 0, 7); c.fill(); c.fillStyle = oro; c.beginPath(); c.arc(0, 0, L * .042, 0, 7); c.fill();
        c.restore();
        for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(70,45,25,${r(.02, .09)})`; c.beginPath(); c.ellipse(x + r(0, L), y + r(0, L), r(6, 46), r(4, 26), r(0, 3), 0, 7); c.fill(); }
    };
    const m = lienzo(nx * L, nz * L, (c, w, h) => { const r = dado(515); c.fillStyle = '#8d7f6c'; c.fillRect(0, 0, w, h); for (let y = 0; y < nz; y++) for (let x = 0; x < nx; x++) baldosa(c, x * L, y * L, r); });
    const junta = lienzo(nx * 64, nz * 64, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#000'; c.lineWidth = 2.6; for (let x = 0; x <= nx; x++) { c.beginPath(); c.moveTo(x * 64, 0); c.lineTo(x * 64, h); c.stroke(); } for (let y = 0; y <= nz; y++) { c.beginPath(); c.moveTo(0, y * 64); c.lineTo(w, y * 64); c.stroke(); } }, { gris: true });
    const cem = pintura('#b9a58c', { r: .9, bump: grano([14, 3], .4), bf: 3 });
    caja(p, [LARGO, 46, f - FONDO[v]], cem, { en: [0, -23.4, (f + FONDO[v]) / 2], r: 7 });
    pieza(p, new THREE.PlaneGeometry(nx * d / nz, d), pintura('#ffffff', { map: m, bump: junta, bf: 2, r: .48, env: .45 }), { en: [0, .05, (f + FONDO[v]) / 2], giro: [-90, 0, 0], sombra: false });
    const lad = lienzo(1024, 512, (c, w, h) => { const r = dado(99); c.fillStyle = '#6d5a50'; c.fillRect(0, 0, w, h); for (let y = 0, k = 0; y < h; y += 43, k++) for (let x = -(k % 2) * 64; x < w; x += 128) { const j = r(-16, 16); c.fillStyle = `rgb(${158 + j},${80 + j * .8},${58 + j * .6})`; c.fillRect(x + 4, y + 4, 120, 35); } });
    pieza(p, new THREE.PlaneGeometry(LARGO, 520), pintura('#ffffff', { map: lad, r: .9 }), { en: [0, -306, f - 24] });
    if (v === 'alta') { cosas.cartas(p, { en: [-40, 0, 262], giro: [0, 6, 0], esc: .9 }); cosas.maceta(p, { en: [-318, 0, -290], esc: .9 }); cosas.mate(p, { en: [-306, 0, -170], giro: [0, 150, 0] }, '#2d2320'); return; }
    cosas.termo(p, { en: [640, 0, -80], giro: [0, 8, 0] }, '#c23b34'); cosas.mate(p, { en: [-276, 0, 122], giro: [0, 158, 0] }, '#2d2320');
    cosas.maceta(p, { en: [-664, 0, -90] });
    cosas.cartas(p, { en: [-412, 0, 100], giro: [0, 9, 0] });
    cosas.pua(p, '#75aadb', { en: [300, 0, 96], giro: [0, 34, 0] });
    // porotos para anotar los tantos
    const r = dado(43); for (let i = 0; i < 11; i++) pieza(p, new THREE.SphereGeometry(1, 16, 10), pintura(i % 3 ? '#efe6d2' : '#5b2418', { r: .4, laca: .4 }), { en: [-530 + r(-30, 30), 3.6, 92 + r(-24, 24)], giro: [0, r(0, 180), 0], esc: [7, 3.6, 4.6] });
    cosas.vaso(p, { en: [500, 0, 108] }, '#b5642a');
}

// --------------------------------------------------
//  El living: el aparador de la abuela
// --------------------------------------------------
function carpetita(p, r, op) { // tejida al crochet
    const m = lienzo(1024, 1024, (c, w) => {
        c.clearRect(0, 0, w, w); c.translate(w / 2, w / 2); c.strokeStyle = '#fff'; c.fillStyle = '#fff';
        const vuelta = (r1, n, f) => { for (let i = 0; i < n; i++) { c.save(); c.rotate(i / n * Math.PI * 2); c.translate(0, -r1); f(); c.restore(); } };
        const aroR = (r1, g) => { c.lineWidth = g; c.beginPath(); c.arc(0, 0, r1, 0, 7); c.stroke(); };
        c.beginPath(); c.arc(0, 0, 34, 0, 7); c.fill(); [70, 128, 206, 292, 380, 440].forEach((x, i) => aroR(x, i % 2 ? 13 : 9));
        vuelta(96, 16, () => { c.lineWidth = 9; c.beginPath(); c.moveTo(0, 28); c.lineTo(0, -30); c.stroke(); });
        vuelta(166, 24, () => { c.lineWidth = 8; c.beginPath(); c.ellipse(0, 0, 14, 32, 0, 0, 7); c.stroke(); });
        vuelta(248, 32, () => { c.beginPath(); c.moveTo(0, -36); c.quadraticCurveTo(22, 0, 0, 36); c.quadraticCurveTo(-22, 0, 0, -36); c.fill(); });
        vuelta(336, 60, () => { c.lineWidth = 7; c.beginPath(); c.moveTo(-14, 40); c.lineTo(14, -40); c.moveTo(14, 40); c.lineTo(-14, -40); c.stroke(); });
        vuelta(410, 72, () => { c.lineWidth = 7; c.beginPath(); c.moveTo(0, 28); c.lineTo(0, -28); c.stroke(); });
        vuelta(462, 28, () => { c.lineWidth = 11; c.beginPath(); c.arc(0, 4, 42, Math.PI, 0); c.stroke(); c.beginPath(); c.arc(0, -8, 11, 0, 7); c.fill(); });
    });
    const mat = pintura('#f3ead8', { r: .95 }); mat.alphaMap = m; mat.alphaTest = .5;
    return plano(p, [r * 2, r * 2], mat, { giro: [-90, 0, 0], ...op });
}
function aparador(p, v) {
    const m = madera({ w: 4096, h: 1024, tonos: ['#1d1009', '#452716', '#683f25', '#855a39'], tablas: v === 'alta' ? 3 : 2, vetas: 7, semilla: 23 });
    const f = tablero(p, v, laqueada(m, { r: .34, laca: .45, lacaR: .3, env: .45 }), laqueada(madera({ w: 1024, h: 128, tonos: ['#2a1409', '#5b3018', '#824a26'], tablas: 1, semilla: 4 }), { r: .3 }), { alto: 26, r: 10 });
    const pu = laqueada(madera({ w: 1024, h: 512, tonos: ['#241107', '#532b14', '#7a4622'], tablas: 1, vetas: 9, semilla: 6 }), { r: .4 });
    caja(p, [LARGO, 420, 20], pu, { en: [0, -240, f - 26], r: 1 });
    for (const x of [-1000, -600, -200, 200, 600, 1000]) { caja(p, [388, 380, 12], pu, { en: [x, -224, f - 14], r: 3 }); cil(p, [17, 17, 5], M.oro(), { en: [x + ((x + 1000) / 400 % 2 ? -160 : 160), -120, f - 6], giro: [90, 0, 0] }); }
    carpetita(p, v === 'alta' ? 150 : 190, { en: [v === 'alta' ? 30 : 400, .3, v === 'alta' ? -330 : -84] }); // abajo de la tele, como corresponde
    if (v === 'alta') { cosas.cepillo(p, { en: [-128, 0, 246], giro: [0, 12, 0] }); cosas.sifon(p, { en: [-316, 0, -300], giro: [0, 26, 0] }); cosas.pinguino(p, { en: [-304, 0, -170], giro: [0, 26, 0] }); return; }
    cosas.sifon(p, { en: [650, 0, -70], giro: [0, 26, 0] }); cosas.vaso(p, { en: [474, 0, 112] });
    cosas.pinguino(p, { en: [-276, 0, 126], giro: [0, 22, 0], esc: .72 });
    cosas.cajonDeDiscos(p, { en: [-800, 0, -96], giro: [0, 12, 0] }, { n: 40 });
    cosas.auriculares(p, { en: [-436, 0, 84], giro: [0, 16, 0], esc: .9 }, '#d98a2b');
    cosas.cepillo(p, { en: [320, 0, 118], giro: [0, -14, 0] });
}

export const MESAS = { pieza: escritorio, ensayo: anvil, terraza: mesaDeBaldosas, living: aparador };

// --------------------------------------------------
//  Las luces: las mismas que se ven en el cuarto
// --------------------------------------------------
export const LUCES = {
    pieza: {
        expo: 1.12, contraste: 1.04, saturacion: 1.05,
        aire: [1.02, .96, .98], destellos: [{ en: [420, 460, -380], color: '#ffbe82', k: 1 }, { en: [-900, 700, -500], color: '#9db8ff', k: .5 }],
        armar: l => l
            .ambiente({ n: 2, k: .34, eje: [0, 1, .35], color: d => d[0] < 0 ? [.72, .84, 1.25] : [1.25, 1.0, .78] })
            .punto({ en: [420, 460, -380], k: 1.25, ref: 560, color: '#ffb876', radio: 40 })
            .foco({ en: [-500, 900, 500], a: [0, 0, 0], k: .34, color: '#cfdcff', radio: 160, angulo: 50 }),
        reflejos: { techo: '#2a3048', piso: '#1c120b', paneles: [{ de: [40, 34, -50], w: 34, h: 30, color: '#ffb468', k: 9 }, { de: [-60, 50, -10], w: 30, h: 40, color: '#9db8ff', k: 3 }, { de: [10, 60, 30], w: 60, h: 24, color: '#fff2e0', k: 1.4 }] }
    },
    ensayo: {
        expo: 1.2, contraste: 1.06, saturacion: 1.08,
        aire: [1.16, .9, .98], destellos: [{ en: [40, 900, -620], color: '#ff6f5c', k: .8 }, { en: [900, 520, 100], color: '#6a8cff', k: .75 }, { en: [-900, 500, -100], color: '#5a7dff', k: .6 }, { en: [-160, 1000, 520], color: '#fff0de', k: .45 }],
        armar: l => l
            .ambiente({ n: 2, k: .3, eje: [0, 1, .3], color: d => d[0] < -.2 ? [.55, .7, 1.7] : d[0] > .3 ? [.7, .8, 1.5] : [1.3, .86, .88] })
            .foco({ en: [40, 900, -420], a: [40, 0, 0], k: .62, color: '#ff8a78', radio: 60, angulo: 46 })
            .foco({ en: [-160, 1000, 520], a: [40, 0, 20], k: 1.2, color: '#fff0de', radio: 70, angulo: 38 })
            .foco({ en: [900, 520, 100], a: [120, 0, 0], k: .5, color: '#6a8cff', radio: 60, angulo: 50 }),
        reflejos: { techo: '#2b1a24', piso: '#0c0a0f', paneles: [{ de: [0, 60, -50], w: 60, h: 22, color: '#ff7a68', k: 1.5 }, { de: [-60, 40, 0], w: 20, h: 40, color: '#5a7dff', k: 5 }, { de: [60, 40, 0], w: 20, h: 40, color: '#5a7dff', k: 5 }, { de: [-10, 60, 34], w: 40, h: 20, color: '#fff4e6', k: 5 }] }
    },
    terraza: {
        expo: 1.06, contraste: 1.04, saturacion: 1.04,
        aire: [1.08, .9, 1.04], destellos: [{ en: [520, 360, -800], color: '#ffb070', k: 1.1 }, { en: [-420, 700, 300], color: '#c3b2f0', k: .45 }],
        armar: l => l
            .ambiente({ n: 2, k: .46, eje: [0, 1, .2], color: d => d[2] < 0 ? [1.5, .92, .82] : [.86, .82, 1.28] })
            .sol({ de: [.52, .36, -.8], k: 1.15, color: '#ff9a52', ancho: 5 })
            .foco({ en: [0, 800, 260], a: [40, 0, 0], k: .3, color: '#ffd9a0', radio: 260, angulo: 56 }),
        reflejos: { techo: '#5a4a86', piso: '#4a2430', paneles: [{ de: [30, 12, -60], w: 120, h: 26, color: '#ff9a55', k: 4 }, { de: [34, 20, -52], w: 14, h: 14, color: '#fff0b8', k: 20 }, { de: [0, 60, 20], w: 90, h: 30, color: '#b9a8e8', k: 1.6 }] }
    },
    living: {
        expo: 1.14, contraste: 1.04, saturacion: .93,
        aire: [1.16, 1, .82], destellos: [{ en: [170, 520, -150], color: '#ffd094', k: 1 }, { en: [-700, 700, 400], color: '#ffe6c4', k: .45 }],
        armar: l => l
            .ambiente({ n: 2, k: .36, eje: [0, 1, .3], color: () => [1.2, 1, .8] })
            .punto({ en: [170, 520, -150], k: 1.05, ref: 520, color: '#ffc27a', radio: 46 })
            .foco({ en: [-600, 760, 420], a: [0, 0, 0], k: .3, color: '#ffe6c4', radio: 160, angulo: 50 }),
        reflejos: { techo: '#4a3222', piso: '#1a0e08', paneles: [{ de: [18, 60, -18], w: 24, h: 24, color: '#ffc880', k: 12 }, { de: [-50, 50, 30], w: 30, h: 40, color: '#ffe9cc', k: 2.4 }, { de: [0, 30, 60], w: 90, h: 20, color: '#ffdcae', k: .8 }] }
    }
};

const LUGAR_DEL_EQUIPO = { ancha: [0, 0, 4], alta: [0, 0, 8] };
const LUGAR_DE_LA_FUNDA = { ancha: { en: [-400, 162, -70], giro: [0, 6, 0] }, alta: { en: [-96, 150, -372], giro: [0, 0, 0] } };

// donde es el lugar de la funda, si no es el de siempre
export function armarMesa(escena, lugar, v, donde) {
    const g = grupo(escena);
    MESAS[lugar](g, v);
    tocadiscos(g, ESTILO[lugar](), { en: LUGAR_DEL_EQUIPO[v] });
    const f = donde || LUGAR_DE_LA_FUNDA[v];
    if (v === 'ancha') {
        const t = { pieza: ['#5a3418', '#8f5d30', '#b9834a'], ensayo: ['#1c1a1f', '#2b2930', '#35323b'], terraza: ['#8a6238', '#c29358', '#dcb377'], living: ['#2a1409', '#5b3018', '#824a26'] }[lugar];
        cosas.atril(g, { en: [f.en[0], 0, f.en[2]], giro: [0, f.giro[1], 0] }, laqueada(madera({ w: 512, h: 128, tonos: t, tablas: 1, semilla: 41 })));
    }
    // La tapa la pone la página; acá solo hace sombra
    const sombra = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const s = caja(g, [300, 300, 6], sombra, { en: [f.en[0], f.en[1] + 4, f.en[2]], giro: f.giro, r: 0 });
    s.castShadow = true; s.userData.suelto = true;
    return g;
}
