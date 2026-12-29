// ======================================================
//  LAS COSAS: lo que hay arriba de la mesa y en los cuartos
// ======================================================
// Cada función agrega una cosa a un grupo. op = { en: [x, y, z], giro: [x, y, z], esc }

import * as THREE from 'three';
import { grupo, caja, cil, bola, aro, plano, disco, torno, tornoSuave, tubo, relieve, superficie, pieza, pintura, brilla, lienzo, letras, puntos, nube, ruido, dado, cepillado, grano, tela, madera, silueta } from './nucleo.js';

const una = f => { let v; return () => (v = v || f()); }; // cada material se arma una sola vez
export const M = {
    cromo: una(() => pintura('#dcd9d2', { m: 1, r: .14 })),
    acero: una(() => pintura('#c2bfb8', { m: 1, r: .32 })),
    oro: una(() => pintura('#e3b04a', { m: 1, r: .26 })),
    bronce: una(() => pintura('#b98a3e', { m: 1, r: .34 })),
    negro: una(() => pintura('#17161a', { r: .42 })),
    mate: una(() => pintura('#141316', { r: .82 })),
    goma: una(() => pintura('#0f0e11', { r: .9 })),
    blanco: una(() => pintura('#efeade', { r: .6 })),
    papel: una(() => pintura('#f3ecdc', { r: .92, doble: true })),
    cuerina: una(() => pintura('#1d1b1f', { r: .62, bump: grano([5, 5], .6), bf: 2.2 }))
};

// Lámina con esquinas redondeadas y la imagen de punta a punta
export function lamina(p, [w, h], r, mat, op = {}) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ShapeGeometry(s, 8), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - x) / w, (uv.getY(i) - y) / h);
    return pieza(p, g, mat, op);
}

// Etiqueta pegada a un cilindro
export const pegada = (p, [r, h], arco, mat, op = {}) => pieza(p, new THREE.CylinderGeometry(r, r, h, 40, 1, true, -arco / 2, arco), mat, op);

// --------------------------------------------------
//  Mate y termo
// --------------------------------------------------
export function mate(p, op, color = '#5a2f1c') {
    const g = grupo(p, op), cuero = pintura(color, { r: .5, bump: grano([6, 3], .55), bf: 1.6, laca: .25 }), alpaca = M.cromo();
    tornoSuave(g, [[16, 2], [24, 4], [34, 18], [38, 38], [35, 58], [29, 72]], cuero, { seg: 80 });
    torno(g, [[15, 0], [21, 0], [22, 2], [20, 5], [15, 5]], alpaca);
    torno(g, [[28, 66], [31, 66], [32.4, 68], [32.4, 86], [31.4, 88.5], [29, 88.5], [28, 87], [28, 66]], alpaca, { seg: 80 });
    for (const y of [70, 84]) aro(g, [32.4, .9], alpaca, { en: [0, y, 0], giro: [90, 0, 0], seg: 80, lados: 8 });
    // costura del cuero
    for (let i = 0; i < 11; i++) { const t = i / 10, y = 10 + t * 54, r = 38 * Math.sin(.62 + t * 1.75) + 1.2; caja(g, [4.4, .8, 1], pintura('#e8d9b8', { r: .7 }), { en: [r * Math.sin(.5), y, r * Math.cos(.5)], giro: [0, 28, i % 2 ? 24 : -24], r: .3 }); }
    // yerba con su montañita
    const yerba = puntos(256, 256, (x, y) => { const k = nube(x * .22, y * .22, 3), q = ruido(x * .9, y * .9); return [70 + k * 90 + q * 30, 88 + k * 92 + q * 26, 26 + k * 34]; });
    superficie(g, (u, v) => { const a = u * Math.PI * 2, r = v * 28; const x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, 78 + x * .16 + (ruido(x * .35 + 9, z * .35) - .5) * 4, z]; }, 48, 12, pintura('#ffffff', { map: yerba, r: .95, doble: true }));
    tubo(g, [[6, 74, 8], [8, 96, 8], [4, 122, 4], [-10, 143, -4], [-26, 152, -10]], 2.7, M.cromo(), { pasos: 60, lados: 14 });
    pieza(g, new THREE.SphereGeometry(6, 24, 12), M.cromo(), { en: [-30, 153.6, -11.4], giro: [0, 20, 12], esc: [1.5, .42, .95] });
    aro(g, [3.4, 1.1], M.oro(), { en: [7, 104, 7], giro: [84, 0, 0], seg: 30, lados: 8 });
    return g;
}

const calco = (dibujo, fondo) => pintura('#ffffff', { map: lienzo(512, 512, (c, w, h) => { c.fillStyle = fondo; c.fillRect(0, 0, w, h); dibujo(c, w, h); }), r: .4 });
export const calcos = {
    sol: () => calco((c, w) => {
        c.translate(w / 2, w / 2); c.fillStyle = '#f2b632';
        for (let i = 0; i < 16; i++) { c.save(); c.rotate(i * Math.PI / 8); c.beginPath(); c.moveTo(-20, -92); c.lineTo(0, -200); c.lineTo(20, -92); c.fill(); c.restore(); }
        c.beginPath(); c.arc(0, 0, 90, 0, 7); c.fill(); c.fillStyle = '#7a4a10'; c.beginPath(); c.arc(-30, -14, 10, 0, 7); c.arc(30, -14, 10, 0, 7); c.fill(); c.lineWidth = 8; c.strokeStyle = '#7a4a10'; c.beginPath(); c.arc(0, 10, 40, .4, 2.74); c.stroke();
    }, '#6fa8dc'),
    rayo: () => calco((c, w) => { c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(300, 40); c.lineTo(130, 290); c.lineTo(240, 290); c.lineTo(190, 470); c.lineTo(390, 210); c.lineTo(270, 210); c.closePath(); c.fill(); c.lineWidth = 14; c.strokeStyle = '#1a1512'; c.stroke(); }, '#c8372d'),
    marca: () => calco((c, w, h) => { c.fillStyle = '#75aadb'; c.fillRect(0, 0, w, h * .3); c.fillRect(0, h * .7, w, h * .3); letras(c, 'ROCKIFY', w / 2, h / 2 + 6, 128, { color: '#17120a', familia: 'Mundial86', peso: 400, maximo: w - 40 }); }, '#f6f1e7'),
    rock: () => calco((c, w, h) => { letras(c, 'AGUANTE', w / 2, h * .34, 110, { color: '#f6f1e7', familia: 'Mundial86', peso: 400, maximo: w - 50 }); letras(c, 'EL ROCK', w / 2, h * .66, 110, { color: '#ffc72c', familia: 'Mundial86', peso: 400, maximo: w - 50 }); }, '#17151a')
};

export function termo(p, op, color) {
    const g = grupo(p, op), acero = color ? pintura(color, { r: .35, laca: .5 }) : pintura('#cfccc5', { m: .72, r: .42, rug: cepillado([2, 1], 200, 70) });
    torno(g, [[0, 0], [41, 0], [44, 3], [44, 6], [44, 216], [42, 226], [34, 236], [31, 240], [31, 246]], acero, { seg: 96 });
    aro(g, [44, 1.2], M.cromo(), { en: [0, 12, 0], giro: [90, 0, 0], seg: 90, lados: 8 }); aro(g, [44, 1.2], M.cromo(), { en: [0, 214, 0], giro: [90, 0, 0], seg: 90, lados: 8 });
    torno(g, [[33, 244], [34, 246], [34, 276], [31, 281], [0, 281]], M.negro(), { seg: 72 });
    for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18; caja(g, [1.4, 24, 1.6], M.mate(), { en: [Math.cos(a) * 34, 261, Math.sin(a) * 34], giro: [0, -a * 57.3, 0], r: .5 }); }
    relieve(g, 'M0 0L20 -5L20 5L0 9Z', 13, M.negro(), { en: [27, 266, 6.5], giro: [0, 0, 0], bisel: 1 });
    tubo(g, [[-43, 196, 0], [-62, 190, 0], [-68, 150, 0], [-66, 100, 0], [-56, 76, 0], [-43, 72, 0]], 6.5, M.negro(), { pasos: 60, lados: 14 });
    pegada(g, [44.5, 62], 1.35, calcos.marca(), { en: [0, 150, 0], giro: [0, 14, 3] });
    pegada(g, [44.6, 44], .95, calcos.sol(), { en: [0, 88, 0], giro: [0, -18, -9] });
    pegada(g, [44.7, 40], .85, calcos.rayo(), { en: [0, 62, 0], giro: [0, 46, 8] });
    return g;
}

// --------------------------------------------------
//  Cosas de músico
// --------------------------------------------------
export function pua(p, color, op) {
    const g = grupo(p, op);
    relieve(g, 'M0 15C-4 15 -13 -2 -14 -9C-15 -14 -8 -15 0 -15C8 -15 15 -14 14 -9C13 -2 4 15 0 15Z', 1.5, pintura(color, { r: .3, laca: .7 }), { giro: [-90, 0, 0], bisel: .45, curvas: 14 });
    const m = lienzo(128, 128, (c, w) => { c.fillStyle = color; c.fillRect(0, 0, w, w); letras(c, 'R', w / 2, w / 2 + 4, 104, { color: 'rgba(255,255,255,.85)', familia: 'Mundial86', peso: 400 }); });
    disco(g, 6, pintura('#ffffff', { map: m, r: .4 }), { en: [0, 1.56, -3], giro: [-90, 0, 0], sombra: false });
    return g;
}

export function casete(p, texto, op, color = '#2a2a30', tira = '#c8372d') {
    const g = grupo(p, op), e = 8;
    caja(g, [100, 8.4, 63], pintura(color, { r: .4 }), { en: [0, 4.2, 0], r: 2.4 });
    caja(g, [74, 10.6, 15], pintura(color, { r: .45 }), { en: [0, 5, 23.6], r: 1.2 });
    const m = lienzo(100 * e, 63 * e, (c) => {
        c.scale(e, e); c.fillStyle = color; c.fillRect(0, 0, 100, 63);
        c.fillStyle = '#f1e9d6'; c.beginPath(); c.roundRect(5, 4, 90, 42, 2); c.fill();
        c.fillStyle = tira; c.fillRect(5, 30, 90, 5); c.fillStyle = '#e8b52c'; c.fillRect(5, 36, 90, 2.4); c.fillStyle = '#3f77ad'; c.fillRect(5, 39.6, 90, 2.4);
        letras(c, texto, 53, 12, 11, { color: '#1d2c6b', familia: 'Caveat Brush', peso: 400, maximo: 76 });
        letras(c, 'A', 11.5, 12, 8.5, { color: '#17120a', peso: 800 });
        c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = .3; c.beginPath(); c.moveTo(16, 17.6); c.lineTo(92, 17.6); c.stroke();
        c.fillStyle = '#121114'; c.beginPath(); c.roundRect(24, 20.5, 52, 17, 3); c.fill();
        c.fillStyle = '#4b2f1e'; c.beginPath(); c.arc(33, 29, 7.4, 0, 7); c.fill(); c.beginPath(); c.arc(67, 29, 4.8, 0, 7); c.fill();
        for (const x of [33, 67]) { c.fillStyle = '#efeadf'; c.beginPath(); c.arc(x, 29, 4, 0, 7); c.fill(); c.fillStyle = '#121114'; c.beginPath(); c.arc(x, 29, 2.7, 0, 7); c.fill(); c.fillStyle = '#efeadf'; for (let i = 0; i < 6; i++) { c.save(); c.translate(x, 29); c.rotate(i * 1.047 + x); c.fillRect(-.4, -2.9, .8, 1.3); c.restore(); } }
        c.fillStyle = '#0d0c0f'; for (const [x, r] of [[21, 1.6], [79, 1.6], [34, 1.1], [66, 1.1]]) { c.beginPath(); c.arc(x, 56, r, 0, 7); c.fill(); }
    });
    plano(g, [98, 61], pintura('#ffffff', { map: m, r: .38, env: .5 }), { en: [0, 8.5, 0], giro: [-90, 0, 0], sombra: false });
    for (const x of [-46, 46]) for (const z of [-28, 28]) cil(g, [1.5, 1.5, .5], M.acero(), { en: [x, 8.6, z], seg: 14 });
    return g;
}

export function auriculares(p, op, color = '#b5342c') {
    const g = grupo(p, op), cuerpo = pintura(color, { r: .35, laca: .6 });
    const taza = (x, giro) => {
        const t = grupo(g, { en: [x, 0, 62], giro });
        cil(t, [35, 37, 16], M.mate(), { en: [0, 10, 0], seg: 64 });
        aro(t, [27, 9.5], M.cuerina(), { en: [0, 7, 0], giro: [90, 0, 0], seg: 64, lados: 20 });
        torno(t, [[37, 17], [37, 21], [33, 25], [0, 26.5]], cuerpo, { seg: 72 });
        aro(t, [24, 1.3], M.cromo(), { en: [0, 25.6, 0], giro: [90, 0, 0], seg: 64, lados: 10 });
        cil(t, [15, 15, 1.4], M.acero(), { en: [0, 26.3, 0], seg: 48 });
        for (let i = 0; i < 12; i++) cil(t, [1.3, 1.3, .6], M.goma(), { en: [Math.cos(i * .5236) * 9.5, 27.1, Math.sin(i * .5236) * 9.5], seg: 12 });
    };
    taza(-66, [0, 16, 0]); taza(66, [0, -16, 0]);
    // Vincha acostada: una banda de cuero con su fleje de metal
    const banda = (r1, r2, alto, mat, y) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, .16, Math.PI - .16, false); s.absarc(0, 0, r2, Math.PI - .16, .16, true); relieve(g, s, alto, mat, { en: [0, y, 26], giro: [-90, 0, 0], bisel: 1.6, curvas: 48 }); };
    banda(82, 74, 27, M.cuerina(), 2); banda(85, 82.4, 9, M.cromo(), 11);
    for (const x of [-78, 78]) { caja(g, [7, 12, 26], M.negro(), { en: [x * .98, 15, 22], giro: [0, x > 0 ? -8 : 8, 0], r: 2.4 }); tubo(g, [[x, 16, 28], [x * 1.12, 16, 48], [x * 1.13, 17, 64]], 2.2, M.cromo()); }
    // Cable en espiral
    const eje = [[-92, 5, 84], [-118, 5, 112], [-96, 5, 146], [-40, 5, 142], [10, 5, 156], [64, 5, 142]];
    const c = new THREE.CatmullRomCurve3(eje.map(q => new THREE.Vector3(...q))), pts = [];
    for (let i = 0; i <= 640; i++) { const t = i / 640, o = c.getPointAt(t), d = c.getTangentAt(t), n = new THREE.Vector3(-d.z, 0, d.x), a = i * .62; pts.push([o.x + n.x * Math.cos(a) * 4.4, 5.6 + Math.sin(a) * 4.4, o.z + n.z * Math.cos(a) * 4.4]); }
    tubo(g, pts, 1.35, M.mate(), { pasos: 2600, lados: 6 });
    const f = grupo(g, { en: [72, 5, 140], giro: [0, 14, 0] });
    cil(f, [5, 4, 22], M.negro(), { en: [8, 0, 0], giro: [0, 0, 90], seg: 24 }); cil(f, [3.2, 3.2, 26], M.oro(), { en: [31, 0, 0], giro: [0, 0, 90], seg: 24 }); bola(f, 3.2, M.oro(), { en: [44, 0, 0], seg: 16 });
    return g;
}

export function baquetas(p, op, largo = 330) {
    const g = grupo(p, op), m = madera({ w: 512, h: 128, tonos: ['#b98a55', '#dcb47c', '#efd2a0'], tablas: 1, vetas: 3, semilla: 12 });
    const mat = pintura('#ffffff', { map: m.map, r: .5, laca: .3 });
    [[0, 0, 5], [16, 9, -9]].forEach(([z, y, giro]) => {
        const b = grupo(g, { en: [0, 7.4 + y * .6, z], giro: [0, giro, 0] });
        torno(b, [[0, 0], [6, 1], [7.3, 5], [7.4, largo * .72], [4, largo * .94], [3.3, largo * .955], [5.2, largo * .975], [4.6, largo * .99], [0, largo]], mat, { en: [-largo / 2, 0, 0], giro: [0, 0, -90], seg: 28 });
        cil(b, [7.55, 7.55, 34], pintura('#17161a', { r: .6 }), { en: [-largo / 2 + 60, 0, 0], giro: [0, 0, 90], seg: 28 });
    });
    return g;
}

export function perilla(p, op, r = 8, color = '#17161a', marca = '#f4f1ea') {
    const g = grupo(p, op), m = pintura(color, { r: .4 });
    cil(g, [r * .82, r, r * 1.1], m, { en: [0, r * .55, 0], seg: 32 });
    for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; caja(g, [r * .12, r * .9, r * .12], m, { en: [Math.cos(a) * r * .93, r * .5, Math.sin(a) * r * .93], r: 0 }); }
    caja(g, [r * .16, .5, r * .72], pintura(marca, { r: .5 }), { en: [0, r * 1.12, -r * .4], r: 0 });
    return g;
}

export function pedal(p, nombre, op, color = '#e07a1f', tinta = '#1b120a', prendido = true) {
    const g = grupo(p, op);
    caja(g, [74, 34, 122], pintura(color, { r: .38, laca: .7, bump: grano([3, 3], 1.4), bf: .3 }), { en: [0, 19, 0], r: 6 });
    const m = lienzo(74 * 8, 122 * 8, c => {
        c.scale(8, 8); c.fillStyle = color; c.fillRect(0, 0, 74, 122); c.strokeStyle = tinta; c.lineWidth = 1.2; c.strokeRect(5, 5, 64, 112);
        letras(c, 'VOL', 17, 32, 5.6, { color: tinta, peso: 800 }); letras(c, 'TONO', 37, 41, 5.6, { color: tinta, peso: 800 }); letras(c, 'MUGRE', 57, 32, 5.6, { color: tinta, peso: 800 });
        c.fillStyle = tinta; c.fillRect(5, 50, 64, 26); letras(c, nombre, 37, 63.8, 17, { color, familia: 'Mundial86', peso: 400, maximo: 58 });
    });
    lamina(g, [66, 114], 3, pintura('#ffffff', { map: m, r: .42 }), { en: [0, 36.1, 0], giro: [-90, 0, 0], sombra: false });
    perilla(g, { en: [-20, 36, -42], giro: [0, 40, 0] }); perilla(g, { en: [20, 36, -42], giro: [0, -70, 0] }); perilla(g, { en: [0, 36, -31], giro: [0, 150, 0] });
    cil(g, [9.5, 10, 2.4], M.acero(), { en: [0, 37, 40], seg: 6 }); cil(g, [6, 6, 8], M.cromo(), { en: [0, 41, 40], seg: 40 }); bola(g, 6, M.cromo(), { en: [0, 44.4, 40], seg: 32, esc: [1, .35, 1] });
    cil(g, [3.6, 3.6, 1.6], M.cromo(), { en: [0, 36.8, 22], seg: 24 }); bola(g, 2.7, prendido ? brilla('#ff3b22', 2.6) : pintura('#5a1712', { r: .3 }), { en: [0, 37.6, 22], seg: 20 });
    for (const x of [-37, 37]) { cil(g, [7.5, 7.5, 4], M.acero(), { en: [x, 21, -20], giro: [0, 0, 90], seg: 6 }); }
    return g;
}

export function fichaJack(p, op) {
    const g = grupo(p, op);
    cil(g, [6.6, 6.6, 34], M.cromo(), { en: [-17, 0, 0], giro: [0, 0, 90], seg: 32 }); cil(g, [4.4, 3.4, 16], M.goma(), { en: [-42, 0, 0], giro: [0, 0, 90], seg: 20 }); cil(g, [3.2, 3.2, 26], M.acero(), { en: [12, 0, 0], giro: [0, 0, 90], seg: 20 });
    return g;
}

export function cinta(p, op, color = '#2b2a2f') {
    const g = grupo(p, op);
    torno(g, [[39, 0], [54, 0], [55, 1], [55, 43], [54, 44], [39, 44], [39, 0]], pintura(color, { r: .72, bump: tela([14, 3]), bf: 1 }), { seg: 90 });
    torno(g, [[36.4, .6], [39, .6], [39, 43.4], [36.4, 43.4], [36.4, .6]], pintura('#b08c5a', { r: .9 }), { seg: 80 });
    for (let i = 0; i < 9; i++) aro(g, [41 + i * 1.5, .3], pintura('#3b3a40', { r: .8 }), { en: [0, 44, 0], giro: [90, 0, 0], seg: 80, lados: 5 });
    return g;
}

// --------------------------------------------------
//  Papeles y cartas
// --------------------------------------------------
export function entrada(p, n, op, color = '#e9b93a') {
    const m = lienzo(150 * 6, 62 * 6, c => {
        c.scale(6, 6); c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, 150, 62); c.fillStyle = color; c.fillRect(0, 0, 150, 15); c.fillRect(0, 54, 150, 8);
        letras(c, 'ROCK EN VIVO', 55, 8, 11, { color: '#17120a', familia: 'Mundial86', peso: 400 });
        letras(c, 'CAMPO', 55, 29, 23, { color: '#17120a', familia: 'Mundial86', peso: 400 });
        letras(c, 'PUERTAS 19 HS · SIN NUMERAR', 55, 46, 5, { color: '#4a4034', peso: 700 });
        c.setLineDash([2, 2]); c.strokeStyle = '#8a7c68'; c.lineWidth = .7; c.beginPath(); c.moveTo(110, 0); c.lineTo(110, 62); c.stroke(); c.setLineDash([]);
        c.save(); c.translate(120, 31); c.rotate(-Math.PI / 2); letras(c, 'N° ' + n, 0, 0, 10, { color: '#b3261e', peso: 800 }); letras(c, 'TALÓN', 0, 12, 6.5, { color: '#4a4034', peso: 700 }); c.restore();
        c.fillStyle = '#17120a'; const r = dado(n * 7 + 3); for (let y = 17; y < 52;) { const a = r(.4, 1.9); c.fillRect(139, y, 7, a); y += a + r(.5, 1.6); }
    });
    return superficie(p, (u, v) => [(u - .5) * 110, 1 + Math.pow(Math.abs(u - .5) * 2, 3) * 5, (v - .5) * 45.5], 24, 2, pintura('#ffffff', { map: m, r: .85, doble: true }), op);
}

function espada(c, x, y, e) {
    c.save(); c.translate(x, y); c.scale(e, e); c.lineJoin = 'round'; c.lineWidth = 1; c.strokeStyle = '#1c2a55';
    c.fillStyle = '#6f9fd0'; c.beginPath(); c.moveTo(0, -36); c.lineTo(4.4, -28); c.lineTo(3.6, 12); c.lineTo(-3.6, 12); c.lineTo(-4.4, -28); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -34); c.lineTo(0, 12); c.stroke();
    c.fillStyle = '#e8b52c'; c.beginPath(); c.roundRect(-13, 12, 26, 5, 2.4); c.fill(); c.stroke(); c.fillStyle = '#c8372d'; c.fillRect(-2.6, 17, 5.2, 14); c.strokeRect(-2.6, 17, 5.2, 14); c.fillStyle = '#e8b52c'; c.beginPath(); c.arc(0, 34, 4.4, 0, 7); c.fill(); c.stroke(); c.restore();
}
function moneda(c, x, y, r) {
    c.save(); c.translate(x, y); c.strokeStyle = '#8a4a12'; c.lineWidth = .8; c.fillStyle = '#e8b52c'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#c8372d'; c.beginPath(); c.arc(0, 0, r * .7, 0, 7); c.fill(); c.fillStyle = '#f4d05a';
    for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * Math.PI / 4); c.beginPath(); c.moveTo(-r * .16, 0); c.lineTo(0, -r * .64); c.lineTo(r * .16, 0); c.fill(); c.restore(); } c.beginPath(); c.arc(0, 0, r * .24, 0, 7); c.fill(); c.restore();
}
const naipe = dibujo => lienzo(62 * 9, 96 * 9, c => {
    c.scale(9, 9); c.fillStyle = '#f7f0df'; c.fillRect(0, 0, 62, 96); c.strokeStyle = '#1c2a55'; c.lineWidth = .7; c.strokeRect(4.6, 4.6, 52.8, 86.8); dibujo(c);
});
const numeros = (c, n) => { letras(c, n, 9.6, 11, 8.4, { color: '#1c2a55', peso: 800 }); c.save(); c.translate(62, 96); c.rotate(Math.PI); letras(c, n, 9.6, 11, 8.4, { color: '#1c2a55', peso: 800 }); c.restore(); };
// El mejor partido de truco: ancho de espadas y las del envido
export function cartas(p, op) {
    const g = grupo(p, op);
    const caras = [
        naipe(c => { espada(c, 31, 46, 1.02); numeros(c, '1'); }),
        naipe(c => { [[18, 20], [44, 20], [31, 34], [18, 48], [44, 48], [18, 76], [44, 76]].forEach(([x, y]) => moneda(c, x, y, 7.6)); numeros(c, '7'); }),
        naipe(c => { [[18, 22], [44, 22], [31, 48], [18, 74], [44, 74]].forEach(([x, y]) => moneda(c, x, y, 8.4)); numeros(c, '5'); }),
        naipe(c => { c.fillStyle = '#b3261e'; c.fillRect(4.6, 4.6, 52.8, 86.8); c.strokeStyle = '#f4d9c8'; c.lineWidth = .9; for (let i = -96; i < 62; i += 5) { c.save(); c.beginPath(); c.rect(5, 5, 52, 86); c.clip(); c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 96, 96); c.moveTo(i + 96, 0); c.lineTo(i, 96); c.stroke(); c.restore(); } })
    ].map(map => pintura('#ffffff', { map, r: .5, env: .4 }));
    // el mazo dado vuelta y tres cartas en abanico
    for (let i = 0; i < 12; i++) lamina(g, [62, 96], 5, i === 11 ? caras[3] : M.papel(), { en: [-62 + Math.sin(i * 5) * .8, .8 + i * .95, -18 + Math.cos(i * 3) * .8], giro: [-90, 0, 8 + Math.sin(i * 2) * 1.4] });
    [[2, 18, 6, 26], [1, 52, 0, 4], [0, 88, 8, -18]].forEach(([k, x, z, a], i) => lamina(g, [62, 96], 5, caras[k], { en: [x, 1 + i * 1.1, z], giro: [-90, 0, a] }));
    return g;
}

const acordes = c => {
    const t = (s, x, y, k = 11, col = '#1d2c6b') => letras(c, s, x, y, k, { color: col, familia: 'Caveat Brush', peso: 400, alin: 'left' });
    t('Mi   Do   Sol   Re', 28, 20, 12, '#b3261e'); t('la la la, la la la...', 28, 36); t('Lam   Fa   Mi7', 28, 52, 12, '#b3261e'); t('(acá va el solo)', 28, 68); t('estribillo x2 !!', 28, 92, 14); t('ensayo jueves 20 hs', 28, 124); t('llevar cuerdas', 28, 140);
    c.strokeStyle = '#1d2c6b'; c.lineWidth = 1; c.beginPath(); c.moveTo(28, 98); c.quadraticCurveTo(60, 102, 96, 97); c.stroke();
};
export function hojas(p, op, escribir = acordes) { // un cuaderno espiralado, con acordes o con lo que haga falta
    const g = grupo(p, op);
    const m = lienzo(148 * 6, 205 * 6, c => {
        c.scale(6, 6); c.fillStyle = '#f5efe0'; c.fillRect(0, 0, 148, 205); c.strokeStyle = 'rgba(80,120,190,.4)'; c.lineWidth = .4; for (let y = 24; y < 200; y += 8) { c.beginPath(); c.moveTo(0, y); c.lineTo(148, y); c.stroke(); }
        c.strokeStyle = 'rgba(200,60,60,.5)'; c.beginPath(); c.moveTo(22, 0); c.lineTo(22, 205); c.stroke();
        escribir(c);
    });
    caja(g, [148, 7, 205], pintura('#264a7a', { r: .5 }), { en: [0, 3.5, 0], r: 1 });
    plano(g, [146, 203], pintura('#ffffff', { map: m, r: .9 }), { en: [0, 7.4, 0], giro: [-90, 0, 0], sombra: false });
    for (let i = 0; i < 25; i++) aro(g, [4, .7], M.acero(), { en: [-74, 5, -96 + i * 8], giro: [0, 0, 0], seg: 20, lados: 6 });
    return g;
}

export function lapiz(p, op, color = '#e8b52c') {
    const g = grupo(p, op);
    cil(g, [3.6, 3.6, 120], pintura(color, { r: .4, laca: .4 }), { giro: [0, 0, 90], seg: 6 }); cil(g, [3.6, .6, 14], pintura('#e2bf8e', { r: .7 }), { en: [-67, 0, 0], giro: [0, 0, -90], seg: 16 }); cil(g, [1.1, .2, 4], M.mate(), { en: [-73, 0, 0], giro: [0, 0, -90], seg: 12 });
    cil(g, [3.8, 3.8, 9], M.acero(), { en: [64, 0, 0], giro: [0, 0, 90], seg: 20 }); cil(g, [3.6, 3.6, 8], pintura('#d98a92', { r: .8 }), { en: [72, 0, 0], giro: [0, 0, 90], seg: 20 });
    return g;
}

// --------------------------------------------------
//  Cosas de casa
// --------------------------------------------------
export function sifon(p, op) {
    const g = grupo(p, op), vidrio = pintura('#7fc4b4', { r: .05, op: .34, env: 1.5 }), azul = pintura('#c8372d', { r: .35, laca: .6 });
    tornoSuave(g, [[36, 4], [43, 12], [44, 40], [44, 130], [42, 160], [30, 186], [18, 200], [16, 206]], vidrio, { seg: 80, pasos: 70 });
    tornoSuave(g, [[34, 8], [40, 14], [41, 40], [41, 112]], pintura('#cfe9e4', { r: .1, op: .18, env: .6 }), { seg: 60 }); disco(g, 41, pintura('#e9fbf6', { r: .05, op: .35, env: 1.2 }), { en: [0, 112, 0], giro: [-90, 0, 0] });
    cil(g, [40, 42, 6], pintura('#4b7f74', { r: .15, laca: .6 }), { en: [0, 3, 0], seg: 72 });
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 38; bola(g, .7 + (i % 4) * .35, pintura('#ffffff', { r: .1, op: .75 }), { en: [Math.cos(a) * r, 16 + (i * 37 % 94), Math.sin(a) * r], seg: 8, sombra: false }); }
    torno(g, [[17, 202], [21, 204], [21, 222], [18, 226], [17, 246], [13, 252], [0, 253]], azul, { seg: 56 });
    aro(g, [21, 1.4], M.cromo(), { en: [0, 206, 0], giro: [90, 0, 0], seg: 56, lados: 10 }); aro(g, [21, 1.4], M.cromo(), { en: [0, 220, 0], giro: [90, 0, 0], seg: 56, lados: 10 });
    tubo(g, [[0, 238, 0], [22, 240, 0], [40, 236, 0], [47, 222, 0], [47, 208, 0]], 5.2, azul, { pasos: 50, lados: 16 }); cil(g, [6.4, 6.4, 5], M.cromo(), { en: [47, 208, 0], seg: 28 });
    relieve(g, 'M0 0C-16 -8 -34 -4 -46 14L-42 17C-32 4 -16 4 0 9Z', 13, M.cromo(), { en: [-6, 246, 6.5], bisel: 1.4 });
    pegada(g, [44.6, 52], 1.7, pintura('#ffffff', { map: lienzo(700, 300, (c, w, h) => { c.fillStyle = '#f4efe2'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8372d'; c.fillRect(0, 0, w, 44); c.fillRect(0, h - 44, w, 44); letras(c, 'SODA', w / 2, h / 2 + 6, 170, { color: '#21498c', familia: 'Mundial86', peso: 400 }); }), r: .6 }), { en: [0, 78, 0], giro: [0, 10, 0] });
    return g;
}

export function vaso(p, op, liquido = '#7a2f14') {
    const g = grupo(p, op), v = pintura('#dff0f2', { r: .04, op: .22, env: 1.6 });
    torno(g, [[22, 0], [27, 1], [30, 86], [28.6, 86], [25.6, 6], [0, 6]], v, { seg: 60 }); torno(g, [[0, 7], [25, 7], [27.6, 58], [0, 58]], pintura(liquido, { r: .1, op: .82, env: .5 }), { seg: 60 });
    for (const [x, y, z, a] of [[-8, 55, 4, 20], [9, 57, -6, 50]]) caja(g, [17, 15, 17], pintura('#eef7f8', { r: .1, op: .45, env: 1.2 }), { en: [x, y, z], giro: [a, a, 12], r: 3 });
    return g;
}

// La jarra de vino con forma de pingüino, clásica de los bodegones
export function pinguino(p, op) {
    const g = grupo(p, op), loza = pintura('#f3efe4', { r: .16, laca: .9 }), negro = pintura('#1b1a1f', { r: .2, laca: .9 }), pico = pintura('#eba32b', { r: .25, laca: .8 });
    tornoSuave(g, [[30, 0], [37, 3], [46, 34], [47, 66], [39, 102], [28, 128], [28, 142], [32, 158], [28, 178], [18, 190]], loza, { seg: 72, pasos: 80 });
    // capa negra: cabeza, espalda y alas
    superficie(g, (u, v) => { const y = 24 + v * 160, a = Math.PI * (.5 + 1.0 * (u - .5) * (v > .72 ? 1.55 - (v - .72) * .4 : .92 + v * .3)) + Math.PI; const e = [[0, 30], [34, 46], [66, 47], [102, 39], [128, 28], [142, 28], [158, 32], [178, 28], [190, 18]]; let r = 18; for (let i = 0; i < e.length - 1; i++) if (y >= e[i][0] && y <= e[i + 1][0]) { const t = (y - e[i][0]) / (e[i + 1][0] - e[i][0]), s = t * t * (3 - 2 * t); r = e[i][1] + (e[i + 1][1] - e[i][1]) * s; } r += 1.2; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, 48, 60, pintura('#1b1a1f', { r: .2, laca: .9, doble: true }));
    for (const s of [-1, 1]) {
        pieza(g, new THREE.SphereGeometry(1, 32, 20), negro, { en: [s * 45, 74, 4], giro: [0, 0, s * 13], esc: [6.5, 34, 17] });
        bola(g, 5.2, pintura('#ffffff', { r: .2, laca: .8 }), { en: [s * 14, 164, 25], seg: 24, esc: [1, 1, .5] }); bola(g, 2.8, negro, { en: [s * 14, 164, 28], seg: 20 });
        pieza(g, new THREE.SphereGeometry(1, 28, 16), pico, { en: [s * 17, 3, 34], esc: [14, 4.4, 17] });
    }
    relieve(g, 'M-9 0C-8 -7 8 -7 9 0C6 7 2 16 0 22C-2 16 -6 7 -9 0Z', 9, pico, { en: [0, 154, 28], giro: [-62, 0, 0], bisel: 3 });
    tubo(g, [[0, 152, -28], [0, 156, -52], [0, 126, -66], [0, 88, -60], [0, 74, -44]], 6.4, negro, { pasos: 60, lados: 16 });
    return g;
}

export function cepillo(p, op) {
    const g = grupo(p, op);
    caja(g, [92, 15, 30], pintura('#4a2814', { r: .35, laca: .6 }), { en: [0, 17, 0], r: 6 }); caja(g, [86, 10, 19], pintura('#101014', { r: .95, bump: tela([20, 4]), bf: 2 }), { en: [0, 6, 0], r: 1.5 }); caja(g, [40, .6, 9], M.oro(), { en: [0, 24.7, 0], r: 0 });
    return g;
}

export function maceta(p, op, { flor = true, alto = 1, semilla = 5 } = {}) {
    const g = grupo(p, op), r = dado(semilla * 131);
    const barro = pintura('#b5613a', { r: .88, bump: grano([4, 2], .35), bf: 2 });
    torno(g, [[0, 0], [34, 0], [36, 2], [47, 66], [52, 67], [53.5, 70], [53.5, 86], [51, 88], [46, 88], [45, 78]], barro, { seg: 64 }); torno(g, [[0, 0], [52, 0], [58, 9], [55, 9], [50, 3], [0, 3]], barro, { en: [0, -2, 0] });
    disco(g, 46, pintura('#2c1c12', { r: 1, bump: grano([3, 3], 1), bf: 5 }), { en: [0, 80, 0], giro: [-90, 0, 0] });
    const verdes = ['#3e7a34', '#569644', '#2f6230'].map(c => pintura(c, { r: .6, doble: true })), rojo = [pintura('#d8323c', { r: .6 }), pintura('#ef5a5e', { r: .6 })];
    for (let i = 0; i < 46; i++) {
        const a = r(0, 6.283), d = Math.sqrt(r()) * 62, y = (96 + r(0, 58) - d * .35) * alto + 6;
        const x = Math.cos(a) * d, z = Math.sin(a) * d, t = 11 + r(0, 9);
        superficie(g, (u, v) => { const b = u * 6.283, k = v * t * (1 + .1 * Math.sin(b * 7)); const lx = Math.cos(b) * k, lz = Math.sin(b) * k; return [lx, (k * k) / t * .42 + Math.sin(b * 7) * k * .05, lz]; }, 28, 4, verdes[i % 3], { en: [x, y, z], giro: [r(-38, 38), r(0, 360), r(-38, 38)] });
        if (i % 2) tubo(g, [[x * .2, 80, z * .2], [x * .6, 80 + (y - 80) * .6, z * .6], [x, y, z]], 1.2, verdes[2], { pasos: 10, lados: 6 });
    }
    if (flor) for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(0, .5), d = r(12, 46), x = Math.cos(a) * d, z = Math.sin(a) * d, y = (160 + r(0, 26)) * alto; tubo(g, [[x * .4, 90, z * .4], [x, y, z]], 1.3, verdes[1], { pasos: 8, lados: 6 }); for (let k = 0; k < 26; k++) { const q = r(0, 6.283), w = r(-.3, 1), s = Math.sqrt(1 - w * w); bola(g, r(3, 4.6), rojo[k % 2], { en: [x + Math.cos(q) * s * 11, y + w * 10, z + Math.sin(q) * s * 11], seg: 8 }); } }
    return g;
}

// Un cajón de verdulería lleno de vinilos
export function cajonDeDiscos(p, op, { n = 34, semilla = 9, ancho = 340 } = {}) {
    const g = grupo(p, op), r = dado(semilla * 977), m = madera({ w: 1024, h: 256, tonos: ['#8a6238', '#c29358', '#e0b87c'], tablas: 1, vetas: 3, semilla: 21 }), pino = pintura('#ffffff', { map: m.map, bump: m.bump, bf: 1.6, r: .75 });
    const fondo = 250;
    for (const y of [34, 104, 174]) { caja(g, [ancho, 48, 9], pino, { en: [0, y, fondo / 2], r: 1.2 }); caja(g, [ancho, 48, 9], pino, { en: [0, y, -fondo / 2], r: 1.2 }); for (const x of [-1, 1]) caja(g, [9, 48, fondo], pino, { en: [x * ancho / 2, y, 0], r: 1.2 }); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) caja(g, [22, 200, 22], pino, { en: [x * (ancho / 2 - 15), 100, z * (fondo / 2 - 15)], r: 1.5 });
    const col = ['#c8372d', '#e9b93a', '#21498c', '#f1e9d6', '#17161a', '#3f8f6b', '#d9772f', '#7a3f78', '#9ec4e0', '#e8dcc0', '#4a2a1c', '#b8b2a6'];
    for (let i = 0; i < n; i++) caja(g, [312, 308, 3.2], pintura(col[Math.floor(r() * col.length)], { r: r(.4, .8) }), { en: [r(-4, 4), 160 + r(-4, 5), -fondo / 2 + 16 + i * (fondo - 32) / n], giro: [-7 + r(-1, 1), 0, r(-.6, .6)], r: .8 });
    return g;
}

// Radio reloj: los números los pone la página, con la hora de quien escucha
export function despertador(p, op) {
    const g = grupo(p, op), m = madera({ w: 512, h: 256, tonos: ['#3a1d0f', '#6b3a1e', '#8c5530'], tablas: 1, semilla: 31 });
    caja(g, [168, 58, 92], pintura('#ffffff', { map: m.map, r: .35, laca: .5 }), { en: [0, 33, 0], r: 5 }); caja(g, [160, 50, 6], M.negro(), { en: [0, 33, 45], r: 3 });
    caja(g, [96, 34, 2], pintura('#1a0506', { r: .08, laca: 1 }), { en: [-26, 33, 48.4], r: 1 });
    for (let i = 0; i < 9; i++) caja(g, [2.4, 32, 2], M.goma(), { en: [32 + i * 4.6, 33, 48], r: .5 });
    for (const x of [-50, -30, -10, 10]) caja(g, [14, 3.4, 9], M.acero(), { en: [x, 63, 22], r: 1.4 }); perilla(g, { en: [56, 62, 18] }, 10, '#c9c6bf', '#17161a');
    for (const x of [-68, 68]) for (const z of [-34, 34]) cil(g, [6, 5, 5], M.goma(), { en: [x, 2.2, z], seg: 20 });
    return g;
}

// Madera con ranura donde se apoya la tapa del disco que suena
export function atril(p, op, mat) {
    const g = grupo(p, op);
    caja(g, [214, 13, 30], mat, { en: [0, 6.5, -4], r: 3 }); caja(g, [214, 22, 9], mat, { en: [0, 11, 11], r: 2.4 });
    const m = lienzo(1200, 100, (c, w, h) => { c.clearRect(0, 0, w, h); letras(c, 'AHORA SUENA', w / 2, h / 2 + 5, 86, { color: '#fff', familia: 'Mundial86', peso: 400 }); });
    const t = pintura('#f4dfb4', { r: .6 }); t.alphaMap = m; t.transparent = true; plano(g, [150, 12.5], t, { en: [0, 11.4, 15.7], sombra: false });
    return g;
}
