// ======================================================
//  LO QUE VA DONDE ESTABA LA TELE
// ======================================================
// Un tema que tiene su archivo no necesita pantalla: en ese lugar de la mesa hay cosas del
// cuarto. La mesa de siempre no cambia. De acá sale una foto con lo que se agrega y nada más
// (la arma diferencia(), en fotos.js), y la página la apoya encima.
//
// Lo que se mueve o lleva escrito algo del disco lo pone la página. marca() deja anotado dónde
// va: al sacar la foto, revelar.js dice en qué parte quedó, y esos números están en MARCAS,
// en escenas.js.

import * as THREE from 'three';
import { grupo, caja, cil, bola, aro, plano, disco, torno, tornoSuave, tubo, relieve, superficie, pieza, pintura, brilla, lienzo, letras, puntos, nube, dado, madera, grano, cepillado, reflejos, iluminar } from './nucleo.js';
import { laqueada } from './mesa.js';
import { PANTALLA, MARGEN, LUGAR, DE_ESTUDIO, sombraSuelta } from './teles.js';
import * as cosas from './cosas.js';

const { M } = cosas;
const VUELTA = Math.PI * 2;

const marca = (p, nombre, [w, h], op) => { grupo(p, op).userData.marca = { nombre, w, h }; };

function marco(w, h, r) {
    const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
    s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, VUELTA);
    s.closePath();
    return s;
}
const corrido = (forma, x, y) => new THREE.Path(forma.getPoints(12).map(p => new THREE.Vector2(p.x + x, p.y + y)));
const redondel = (x, y, r) => { const c = new THREE.Path(); c.absarc(x, y, r, 0, VUELTA, true); return c; };
const etiqueta = (w, h, dibujo, op = {}) => pintura('#ffffff', { r: .6, map: lienzo(w, h, dibujo), ...op });
const aMano = { familia: 'Caveat Brush', peso: 400 }, gorda = { familia: 'Mundial86', peso: 400 };

const plastico = (color, op = {}) => pintura(color, { r: .36, laca: .5, lacaR: .25, ...op });
const plateado = () => pintura('#e2dfd7', { m: .3, r: .4, rug: cepillado([4, 1], 200, 50), env: 1.1 });

// Un parlante sin tela: mira para adelante desde donde se lo ponga, y se hunde para atrás
function altavoz(p, op, r, aroDe = M.acero(), tapita = pintura('#c9c5bd', { m: .5, r: .34, env: 1.3 })) {
    const a = grupo(p, { ...op, giro: [90, 0, 0] });
    const carton = pintura('#6b6260', { r: .92, bump: puntos(8, 256, (x, y) => { const k = 128 + Math.sin(y * .9) * 46; return [k, k, k]; }, { gris: true }), bf: 1.4 });
    torno(a, [[r + 6, 0], [r + 6, 2.4], [r + 4.6, 3.8], [r + .4, 3.8], [r - .4, 1.6]], aroDe, { seg: 110 });
    torno(a, [[r, 1.4], [r - 1.4, 4.2], [r * .92, 5], [r * .86, 3.2], [r * .83, .4]], M.goma(), { seg: 110 });
    torno(a, [[r * .84, .4], [r * .3, -r * .2], [0, -r * .2]], carton, { seg: 110 });
    pieza(a, new THREE.SphereGeometry(r * .34, 48, 24, 0, VUELTA, 0, 1.2), tapita, { en: [0, -r * .3, 0] });
    for (let i = 0; i < 6; i++) { const g = i / 6 * VUELTA + .5; cil(a, [1.5, 1.5, 1.2], M.acero(), { en: [Math.cos(g) * (r + 3), 4, Math.sin(g) * (r + 3)], seg: 12 }); }
    return a;
}

// Donde se apoya la tapa en el celular: solo el frente, porque lo de atrás lo tapa la misma tapa
function atril(p, op, mat) {
    const g = grupo(p, op);
    caja(g, [214, 13, 12], mat, { en: [0, 6.5, 6], r: 2 }); caja(g, [214, 22, 9], mat, { en: [0, 11, 13], r: 2.4 });
    const m = lienzo(1200, 100, (c, w, h) => { c.clearRect(0, 0, w, h); letras(c, 'AHORA SUENA', w / 2, h / 2 + 5, 86, { color: '#fff', ...gorda }); });
    const t = pintura('#f4dfb4', { r: .6 }); t.alphaMap = m; t.transparent = true; plano(g, [150, 12.5], t, { en: [0, 11.4, 17.7], sombra: false });
}

// --------------------------------------------------
//  La pieza: el radiograbador y los casetes
// --------------------------------------------------
function radiograbador(p, op) {
    const g = grupo(p, op), W = 300, H = 156, D = 78, negro = plastico('#1b1a1f'), plata = plateado(), rojo = plastico('#c23028', { laca: .8 });
    caja(g, [W, H, D - 24], negro, { en: [0, H / 2 + 5, -12], r: 8 });
    const f = grupo(g, { en: [0, H / 2 + 5, D / 2] }); // lo del frente se mide desde su centro
    relieve(f, marco(W, H, 11), 27, negro, { bisel: 3, en: [0, 0, -26], curvas: 10, agujeros: [corrido(marco(W - 14, H - 14, 7), 0, 0)] });
    const parlantes = [-97, 97], casetera = corrido(marco(100, 58, 5), 0, -28);
    relieve(f, marco(W - 13, H - 13, 7), 5, plata, { bisel: .8, en: [0, 0, -6], curvas: 30, agujeros: [...parlantes.map(x => redondel(x, -17, 46)), ...parlantes.map(x => redondel(x * .84, 51, 12)), casetera] });
    parlantes.forEach((x, i) => {
        altavoz(f, { en: [x, -17, -1] }, 46); marca(f, 'parlante' + i, [77, 77], { en: [x, -17, 0] });
        const t = grupo(f, { en: [x * .84, 51, -1], giro: [90, 0, 0] }); torno(t, [[15, 0], [15, 2], [12.4, 3], [10, .4], [4, -2]], M.acero(), { seg: 60 }); bola(t, 5.2, M.oro(), { en: [0, -1, 0], seg: 28 });
        cosas.perilla(f, { en: [x * 1.3, 53, -1], giro: [90, i ? 40 : -30, 0] }, 9, '#1b1a1f', '#f4f1ea');
        for (let k = 0; k < 11; k++) { const a = (-130 + k * 26) * Math.PI / 180; caja(f, [.8, 3, .4], M.negro(), { en: [x * 1.3 + Math.sin(a) * 13.5, 53 + Math.cos(a) * 13.5, -.8], giro: [0, 0, -a * 57.3], r: 0 }); }
    });
    // El dial, con su luz
    relieve(f, marco(116, 27, 4), 4, negro, { bisel: 1, en: [0, 50, -2], agujeros: [corrido(marco(106, 18, 2), 0, 0)] });
    plano(f, [108, 20], brilla('#ffffff', .92, lienzo(1080, 200, (c, w, h) => {
        const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#ffcf78'); s.addColorStop(.5, '#ffb347'); s.addColorStop(1, '#e88a24'); c.fillStyle = s; c.fillRect(0, 0, w, h);
        const t = (x, y, a, k = 34) => letras(c, a, x, y, k, { color: '#3a1804', peso: 800 });
        t(54, 52, 'FM'); ['88', '92', '96', '100', '104', '108'].forEach((a, i) => t(150 + i * 152, 52, a)); t(54, 156, 'AM'); ['54', '60', '70', '90', '120', '160'].forEach((a, i) => t(150 + i * 152, 156, a, 30));
        c.fillStyle = '#3a1804'; for (let x = 110; x < w - 40; x += 19) c.fillRect(x, 88, 3, (x - 110) % 152 < 19 ? 28 : 15);
    })), { en: [0, 50, .1] });
    caja(f, [1.7, 18, 1], brilla('#e8210f', 1.1), { en: [24, 50, .8], r: 0 });
    // Los vúmetros apagados: los prende la página
    caja(f, [106, 17, 3], M.negro(), { en: [0, 24, -.6], r: 2 });
    for (const y of [28.2, 19.8]) for (let i = 0; i < 16; i++) caja(f, [4.6, 5, .8], pintura(i > 12 ? '#5a1510' : i > 9 ? '#5c4310' : '#154023', { r: .3 }), { en: [-48 + i * 6.4, y, 1], r: .3 });
    marca(f, 'vumetro0', [102.4, 5], { en: [0, 28.2, 1.5] }); marca(f, 'vumetro1', [102.4, 5], { en: [0, 19.8, 1.5] });
    // La casetera con el casete puesto
    relieve(f, marco(110, 68, 7), 6, negro, { bisel: 1.4, en: [0, -28, -3], agujeros: [corrido(marco(94, 52, 4), 0, 0)] });
    caja(f, [102, 60, 2], M.mate(), { en: [0, -28, -13], r: 0 });
    const k = grupo(f, { en: [0, -28, -10] });
    caja(k, [92, 52, 5], plastico('#e6dfcd'), { r: 2 });
    plano(k, [88, 48], etiqueta(880, 480, (c, w, h) => {
        c.fillStyle = '#e6dfcd'; c.fillRect(0, 0, w, h); c.fillStyle = '#fbf6e9'; c.beginPath(); c.roundRect(30, 26, w - 60, 330, 14); c.fill();
        c.fillStyle = '#c8372d'; c.fillRect(30, 190, w - 60, 40); c.fillStyle = '#e8b52c'; c.fillRect(30, 238, w - 60, 20); c.fillStyle = '#3f77ad'; c.fillRect(30, 266, w - 60, 20);
        letras(c, 'A', 78, 92, 74, { color: '#c8372d', ...gorda }); c.strokeStyle = 'rgba(40,40,90,.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(124, 142); c.lineTo(w - 60, 142); c.stroke();
        c.fillStyle = '#17151a'; c.beginPath(); c.roundRect(200, 168, 480, 150, 26); c.fill(); c.fillStyle = '#4b2f1e'; c.beginPath(); c.arc(290, 243, 68, 0, 7); c.fill(); c.beginPath(); c.arc(590, 243, 44, 0, 7); c.fill();
    }, { r: .42 }), { en: [0, 0, 2.7], sombra: false });
    marca(k, 'casete', [70, 11], { en: [4, 14.6, 3] });
    [-15, 15].forEach((x, i) => { torno(k, [[2.6, 0], [4.2, 0], [4.2, 1.4], [2.6, 1.4]], M.blanco(), { en: [x, -.3, 2.8], giro: [90, 0, 0], seg: 30 }); marca(k, 'eje' + i, [9, 9], { en: [x, -.3, 4.3] }); });
    lamina94(f);
    // Teclas, marca y antena
    ['#c8372d', 0, 0, 0, 0, 0].forEach((c, i) => caja(f, [14.4, 8, 9], c ? rojo : M.acero(), { en: [-41 + i * 16.4, -68, 0], r: 1.6 }));
    caja(f, [W - 20, 2.2, 1.6], rojo, { en: [0, 69, -.6], r: .5 });
    plano(f, [44, 8.4], etiqueta(440, 84, (c, w, h) => { c.fillStyle = '#c23028'; c.fillRect(0, 0, w, h); letras(c, 'ROCKIFY', w / 2, h / 2 + 5, 72, { color: '#fff6e6', ...gorda }); }), { en: [0, 69, .5], sombra: false });
    const cromo = M.cromo(), y0 = H * .62;
    for (const x of [-W / 2 - 3, W / 2 + 3]) cil(g, [10, 10, 8], negro, { en: [x, y0, -6], giro: [0, 0, 90], seg: 36 });
    tubo(g, [[-W / 2 - 6, y0, -6], [-W / 2 - 7, H + 18, -10], [-W / 2 + 10, H + 37, -12], [0, H + 38, -12], [W / 2 - 10, H + 37, -12], [W / 2 + 7, H + 18, -10], [W / 2 + 6, y0, -6]], 4.4, cromo, { pasos: 150, lados: 16, tension: .3 });
    caja(g, [150, 13, 15], M.goma(), { en: [0, H + 38, -12], r: 6 });
    tubo(g, [[W / 2 - 26, H + 6, -30], [W / 2 + 14, H + 84, -38]], 2.1, M.acero(), { pasos: 2 }); tubo(g, [[W / 2 + 14, H + 84, -38], [W / 2 + 27, H + 110, -41]], 1.4, M.acero(), { pasos: 2 }); bola(g, 3, M.acero(), { en: [W / 2 + 27, H + 110, -41], seg: 16 });
    for (const x of [-W / 2 + 30, W / 2 - 30]) for (const z of [-24, 26]) cil(g, [8, 7, 6], M.goma(), { en: [x, 3, z], seg: 24 });
    return g;
}
const lamina94 = f => cosas.lamina(f, [93, 51], 4, pintura('#0c0d12', { r: .05, op: .16, env: 2.2 }), { en: [0, -28, -.4], sombra: false });

// Una pila de casetes grabados en casa: en el lomo va un disco de la banda
const LOMOS = ['#f5eedb', '#f2c33d', '#c3dcec', '#ee9a78', '#dcebcb'];
export function casetes(p, op, n = 4) {
    const g = grupo(p, op), r = dado(431), caja0 = plastico('#26252b', { r: .2 }), acrilico = pintura('#eef4f6', { r: .12, op: .04, env: .3 });
    for (let i = 0; i < n; i++) {
        const c = grupo(g, { en: [r(-3, 3), i * 17, r(-2, 2)], giro: [0, r(-5, 5), 0] });
        caja(c, [108, 16, 68], caja0, { en: [0, 8.4, -1], r: 1.4 });
        plano(c, [105, 13.6], etiqueta(1050, 136, (k, w, h) => { k.fillStyle = LOMOS[i % 5]; k.fillRect(0, 0, w, h); k.fillStyle = ['#c8372d', '#2b2a30', '#c8372d', '#21498c', '#2f7a5b'][i % 5]; k.fillRect(0, 0, 92, h); letras(k, i % 2 ? '60' : '90', 46, h / 2 + 4, 60, { color: '#fff', peso: 800 }); k.fillRect(110, h - 22, w - 130, 5); }, { r: .5 }), { en: [0, 8.4, 33.4], sombra: false });
        marca(c, 'lomo' + i, [90, 13], { en: [6.5, 8.8, 34] });
        if (i === n - 1) cosas.lamina(c, [104, 64], 1.5, etiqueta(832, 512, (k, w, h) => { k.fillStyle = '#21498c'; k.fillRect(0, 0, w, h); ['#e8b52c', '#e2725b', '#c8372d'].forEach((x, j) => { k.fillStyle = x; k.beginPath(); k.arc(w * .3, h + 40, 420 - j * 92, 0, 7); k.fill(); }); letras(k, 'COMPILADO', w - 40, 86, 80, { color: '#fdf4dc', alin: 'right', ...gorda }); letras(k, 'vol. 3', w - 44, 176, 70, { color: '#f2c33d', alin: 'right', ...aMano }); }, { r: .34 }), { en: [0, 16.7, -1], giro: [-90, 0, 0], sombra: false });
        caja(c, [109, 17, 69], acrilico, { en: [0, 8.5, -.6], r: 1.2, sombra: false });
    }
    return g;
}

export function cuboMagico(p, op, semilla = 5) {
    const g = grupo(p, op), L = 18, r = dado(semilla * 97), col = ['#efeade', '#f3c41f', '#cf3327', '#2f9a5c', '#2b63c0', '#ee7d22'].map(c => pintura(c, { r: .3, laca: .5 })), una = () => col[Math.floor(r() * 5.99)];
    for (let x = -1; x < 2; x++) for (let y = 0; y < 3; y++) for (let z = -1; z < 2; z++) {
        const q = [x * L, L / 2 + y * L, z * L];
        caja(g, [L - .5, L - .5, L - .5], M.negro(), { en: q, r: 2.2 });
        const cara = giro => ({ giro, sombra: false }), e = L / 2 + .2;
        if (y === 2) cosas.lamina(g, [14.6, 14.6], 3, una(), { en: [q[0], q[1] + e, q[2]], ...cara([-90, 0, 0]) });
        if (z === 1) cosas.lamina(g, [14.6, 14.6], 3, una(), { en: [q[0], q[1], q[2] + e], ...cara([0, 0, 0]) });
        for (const s of [-1, 1]) if (x === s) cosas.lamina(g, [14.6, 14.6], 3, una(), { en: [q[0] + s * e, q[1], q[2]], ...cara([0, s * 90, 0]) });
    }
    return g;
}

// --------------------------------------------------
//  La sala de ensayo: el grabador de cinta
// --------------------------------------------------
// Un carrete de metal, visto de frente. El que gira en la página es una foto aparte
// Sin cinta es solo lo de adelante, con las ventanas abiertas: esa foto la hace girar la página
export function carrete(p, op, cinta) {
    const g = grupo(p, op), R = 50, alu = pintura('#d9d6d0', { m: .75, r: .3, rug: cepillado([2, 2], 200, 50), env: 1.4 });
    if (cinta) {
        torno(g, [[17, 0], [cinta, 0], [cinta, 6], [17, 6]], pintura('#5b3a26', { r: .42, laca: .3 }), { seg: 120, giro: [90, 0, 0] });
        disco(g, R, alu, { en: [0, 0, -.6], seg: 100 });
    }
    const s = new THREE.Shape(); s.absarc(0, 0, R, 0, VUELTA);
    const ventanas = [0, 1, 2].map(i => { const a = i / 3 * VUELTA, h = new THREE.Path(), d = .74; h.absarc(0, 0, 43, a - d, a + d, false); h.absarc(0, 0, 20, a + d * .72, a - d * .72, true); h.closePath(); return h; });
    relieve(g, s, 2.4, alu, { bisel: .5, curvas: 60, en: [0, 0, 6.4], agujeros: ventanas });
    torno(g, [[0, 0], [15, 0], [15, 3.4], [13.6, 4.6], [6.4, 4.6], [6.4, 2.6], [0, 2.6]], M.negro(), { en: [0, 0, 8], giro: [90, 0, 0], seg: 60 });
    for (let i = 0; i < 3; i++) { const a = i / 3 * VUELTA + .5; caja(g, [2.6, 7, 2.4], M.acero(), { en: [Math.sin(a) * 9.6, Math.cos(a) * 9.6, 12.8], giro: [0, 0, -a * 57.3], r: .5 }); }
    cil(g, [4.6, 4.6, 9], M.cromo(), { en: [0, 0, 11], giro: [90, 0, 0], seg: 36 });
    return g;
}

function grabador(p, op) {
    const g = grupo(p, op), W = 232, H = 264, negro = plastico('#201e25', { laca: .3 }), chapa = pintura('#dcd9d4', { m: .45, r: .38, rug: cepillado([1, 6], 200, 60), env: 1.2 });
    const m = laqueada(madera({ w: 1024, h: 512, tonos: ['#3a1d0f', '#6b3a1e', '#94592f'], tablas: 1, vetas: 5, semilla: 52 }), { r: .4 });
    const f = grupo(g, { en: [0, H / 2 + 7, 0], giro: [-10, 0, 0] });
    caja(f, [W - 20, H - 4, 62], negro, { en: [0, 0, -33], r: 5 });
    for (const x of [-1, 1]) caja(f, [13, H + 6, 76], m, { en: [x * (W / 2 - 4), 0, -32], r: 4 });
    caja(f, [W - 24, H - 8, 4], chapa, { en: [0, 0, 0], r: 1.4 });
    for (const x of [-98, 98]) for (const y of [-120, 120]) { cil(f, [3.6, 3.6, 2], M.acero(), { en: [x, y, 2.6], giro: [90, 0, 0], seg: 24 }); caja(f, [5, .9, .5], M.negro(), { en: [x, y, 3.7], giro: [0, 0, x * y], r: 0 }); }
    // Los carretes y el camino de la cinta
    const carretes = [[-54, 46, 41], [54, 46, 29]], marron = pintura('#4a2e1d', { r: .4, laca: .4, doble: true });
    carretes.forEach(([x, y, k], i) => { torno(f, [[0, 0], [20, 0], [20, 2], [0, 2]], M.negro(), { en: [x, y, 2], giro: [90, 0, 0], seg: 50 }); carrete(f, { en: [x, y, 5] }, k); marca(f, 'carrete' + i, [100, 100], { en: [x, y, 13] }); });
    const y0 = -30;
    for (const x of [-92, 92]) { cil(f, [5.4, 5.4, 15], M.cromo(), { en: [x, y0 + 10, 10], giro: [90, 0, 0], seg: 36 }); cil(f, [7.4, 7.4, 1.6], M.acero(), { en: [x, y0 + 10, 17.4], giro: [90, 0, 0], seg: 36 }); }
    for (const [x1, yy1, x2, y2] of [[-94, 38, -97, y0 + 10], [-90, y0 + 4.4, -40, y0 + 4.4], [40, y0 + 4.4, 90, y0 + 4.4], [82, 38, 97, y0 + 10]]) { const dx = x2 - x1, dy = y2 - yy1; caja(f, [Math.hypot(dx, dy), .8, 7], marron, { en: [(x1 + x2) / 2, (yy1 + y2) / 2, 9], giro: [0, 0, Math.atan2(dy, dx) * 57.3], r: 0 }); }
    relieve(f, marco(96, 34, 6), 17, negro, { bisel: 1.6, en: [0, y0, 1.6] });
    plano(f, [70, 13], etiqueta(700, 130, (c, w, h) => { c.fillStyle = '#201e25'; c.fillRect(0, 0, w, h); letras(c, 'ROCKIFY', w / 2 - 80, h / 2 + 6, 104, { color: '#f2ead6', ...gorda }); letras(c, '4 PISTAS', w - 104, h / 2 + 4, 40, { color: '#ff7a55', peso: 800 }); }, { r: .5 }), { en: [0, y0, 18.8], sombra: false });
    // Los vúmetros: la aguja la mueve la página
    [-48, 48].forEach((x, i) => {
        const v = grupo(f, { en: [x, -74, 2] });
        relieve(v, marco(80, 44, 5), 5, negro, { bisel: 1.2, agujeros: [corrido(marco(70, 34, 3), 0, 0)] });
        plano(v, [72, 36], brilla('#ffffff', .82, lienzo(720, 360, (c, w, h) => {
            const s = c.createRadialGradient(w / 2, h * .9, 20, w / 2, h * .7, w * .62); s.addColorStop(0, '#fff3cf'); s.addColorStop(.6, '#ffdf9c'); s.addColorStop(1, '#d99b4a'); c.fillStyle = s; c.fillRect(0, 0, w, h);
            c.lineWidth = 7; c.strokeStyle = '#2a1a0c'; c.beginPath(); c.arc(w / 2, h * 1.12, 262, -2.24, -1.18); c.stroke(); c.lineWidth = 17; c.strokeStyle = '#c4281c'; c.beginPath(); c.arc(w / 2, h * 1.12, 266, -1.18, -.86); c.stroke();
            ['20', '10', '5', '3', '0', '+3'].forEach((t, j) => { const a = -2.2 + j * .264; c.fillStyle = j > 3 ? '#c4281c' : '#2a1a0c'; c.save(); c.translate(w / 2 + Math.cos(a) * 262, h * 1.12 + Math.sin(a) * 262); c.rotate(a + Math.PI / 2); c.fillRect(-3, -20, 6, 24); letras(c, t, 0, -46, 40, { color: j > 3 ? '#c4281c' : '#2a1a0c', peso: 800 }); c.restore(); });
            letras(c, 'VU', w / 2, h * .74, 58, { color: '#2a1a0c', peso: 800 });
        })), { en: [0, 0, 2.2] });
        marca(v, 'aguja' + i, [70, 34], { en: [0, 0, 3] });
        lamina(v, [70, 34], { en: [0, 0, 4.2] });
    });
    // Perillas, teclas y la luz de grabar
    [-88, -62, -36].forEach((x, i) => cosas.perilla(f, { en: [x, -113, 2], giro: [90, [30, -50, 100][i], 0] }, 8.6, '#201e25', '#f2ead6'));
    ['#cfcac2', '#cfcac2', '#cfcac2', '#c8372d'].forEach((c, i) => caja(f, [16, 11, 8], plastico(c), { en: [-6 + i * 18.4, -113, 4], r: 1.8 }));
    caja(f, [12, 12, 2], M.mate(), { en: [79, -113, 2.4], r: 2 }); bola(f, 3.4, brilla('#ff2a14', 1.5), { en: [79, -113, 3.6], seg: 24, esc: [1, 1, .6] }); marca(f, 'graba', [9, 9], { en: [79, -113, 5] });
    // Cinta de papel, para anotar la toma
    const papel = lienzo(1480, 190, (c, w, h) => { c.clearRect(0, 0, w, h); const r = dado(18); c.fillStyle = '#f0e2b8'; c.beginPath(); c.moveTo(8, 4); c.lineTo(w - 10, 8); for (let y = 8; y < h; y += 12) c.lineTo(w - r(2, 18), y); c.lineTo(8, h - 6); for (let y = h - 6; y > 4; y -= 12) c.lineTo(r(2, 18), y); c.fill(); });
    const mp = pintura('#ffffff', { map: papel, r: .85 }); mp.alphaTest = .5; plano(f, [148, 19], mp, { en: [0, 113, 2.6], giro: [0, 0, .7], sombra: false }); marca(f, 'toma', [138, 15], { en: [0, 113, 3], giro: [0, 0, .7] });
    for (const x of [-W / 2 + 26, W / 2 - 26]) caja(g, [26, 9, 54], M.goma(), { en: [x, 4.5, -36], r: 3 });
    return g;
}
const lamina = (p, medida, op) => cosas.lamina(p, medida, 3, pintura('#ffffff', { r: .04, op: .05, env: 2 }), { ...op, sombra: false });

function microfonoDeMano(p, op) {
    const g = grupo(p, op), malla = pintura('#c9c7cd', { m: .9, r: .34, bump: puntos(256, 128, (x, y) => { const k = (x + (y >> 2 & 1) * 2) % 4 < 2 && y % 4 < 3 ? 235 : 60; return [k, k, k]; }, { gris: true, rep: [5, 3] }), bf: 3 });
    const b = grupo(g, { en: [0, 21, 0], giro: [0, 0, -84.5] });
    tornoSuave(b, [[0, 72], [12, 69], [19, 60], [21, 48], [19.4, 38]], malla, { seg: 80 }); torno(b, [[21.4, 45], [22.6, 46.4], [22.6, 50.6], [21.4, 52]], M.acero(), { seg: 80 });
    torno(b, [[19, 39], [20, 37], [17, 30], [12.4, -84], [11, -88], [0, -88]], pintura('#2a2930', { r: .55, bump: grano([3, 6], .8), bf: .6 }), { seg: 64 }); caja(b, [5, 13, 4], M.acero(), { en: [0, 8, 14.6], r: 1.4 });
    tubo(g, [[-88, 12, 0], [-118, 7, 4], [-150, 4, 30], [-128, 4, 62], [-74, 4, 58]], 3.6, M.mate(), { pasos: 70 });
    return g;
}

function cajaDeCinta(p, op) {
    const g = grupo(p, op);
    caja(g, [172, 15, 172], pintura('#efe6d2', { r: .8 }), { en: [0, 7.5, 0], r: 1.6 });
    cosas.lamina(g, [170, 170], 2, etiqueta(1020, 1020, (c, w, h) => {
        c.fillStyle = '#efe6d2'; c.fillRect(0, 0, w, h); ['#c8372d', '#e8872c', '#f2c33d', '#2f7a5b', '#21498c'].forEach((x, i) => { c.fillStyle = x; c.fillRect(0, 90 + i * 34, w, 34); });
        letras(c, 'CINTA MAGNÉTICA', 60, 340, 88, { color: '#201e25', alin: 'left', peso: 800, maximo: 700 }); letras(c, 'alta sensibilidad · 550 m', 62, 416, 42, { color: '#5a5046', alin: 'left', peso: 700 });
        c.strokeStyle = 'rgba(32,30,37,.4)'; c.lineWidth = 3; for (const y of [580, 700, 820]) { c.beginPath(); c.moveTo(60, y); c.lineTo(w - 60, y); c.stroke(); }
        letras(c, 'Máster', 74, 540, 104, { color: '#21306b', alin: 'left', ...aMano }); letras(c, 'NO BORRAR !!', 74, 662, 104, { color: '#b3261e', alin: 'left', ...aMano }); letras(c, 'lado A: la buena', 74, 786, 80, { color: '#21306b', alin: 'left', ...aMano });
    }, { r: .72 }), { en: [0, 15.2, 0], giro: [-90, 0, 0], sombra: false });
    return g;
}

// --------------------------------------------------
//  La terraza: el farol, la portátil y las medialunas
// --------------------------------------------------
function farol(p, op) {
    const g = grupo(p, op), esmalte = plastico('#b8322b', { r: .26, laca: .9 }), alambre = M.acero(), bronce = M.bronce();
    torno(g, [[0, 0], [47, 0], [49, 3], [49, 9], [45, 15], [43, 30], [32, 39], [17, 43], [17, 49], [0, 49]], esmalte, { seg: 90 });
    torno(g, [[16, 49], [19, 51], [19, 57], [11, 61], [0, 61]], bronce, { seg: 60 }); cil(g, [3.4, 3.4, 26], bronce, { en: [26, 55, 0], giro: [0, 0, 90], seg: 20 }); cil(g, [7, 7, 4], bronce, { en: [40, 55, 0], giro: [0, 0, 90], seg: 24 });
    torno(g, [[7, 34], [8.4, 36], [8.4, 41], [0, 41]], bronce, { en: [-24, 0, 14], seg: 28 });
    tornoSuave(g, [[3.4, 60], [8.4, 68], [9, 78], [5, 92], [.6, 105]], brilla('#ffb648', 2), { seg: 40 }); tornoSuave(g, [[2, 61], [5, 68], [5, 76], [2, 86], [.3, 92]], brilla('#fff1c4', 3), { seg: 30, esc: [1.02, 1, 1.02] });
    tornoSuave(g, [[18, 57], [31, 72], [37, 90], [33, 112], [23, 130], [21, 140]], pintura('#fff4dc', { r: .04, op: .13, env: 1.7 }), { seg: 90 });
    torno(g, [[20, 139], [35, 142], [37, 146], [25, 152], [21, 163], [27, 167], [27, 171], [13, 180], [0, 182]], esmalte, { seg: 90 });
    for (const s of [-1, 1]) tubo(g, [[s * 45, 10, 0], [s * 58, 26, 0], [s * 58, 124, 0], [s * 47, 156, 0], [s * 27, 168, 0]], 4.4, esmalte, { pasos: 80, lados: 14, tension: .35 });
    for (const [y, r] of [[78, 39], [106, 38]]) aro(g, [r, 1], alambre, { en: [0, y, 0], giro: [90, 0, 0], seg: 80, lados: 8 });
    for (let i = 0; i < 4; i++) { const a = i / 4 * VUELTA + .785; tubo(g, [[Math.cos(a) * 30, 40, Math.sin(a) * 30], [Math.cos(a) * 40, 78, Math.sin(a) * 40], [Math.cos(a) * 39, 106, Math.sin(a) * 39], [Math.cos(a) * 33, 142, Math.sin(a) * 33]], 1, alambre, { pasos: 40, lados: 8 }); }
    const asa = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI; asa.push([Math.cos(a) * 60, 122 + Math.sin(a) * 82, -Math.sin(a) * 34]); } tubo(g, asa, 1.7, alambre, { pasos: 90 });
    cil(g, [5, 5, 34], pintura('#8a6238', { r: .6 }), { en: [0, 204, -34], giro: [0, 0, 90], seg: 24 });
    marca(g, 'llama', [30, 60], { en: [0, 84, 8] });
    return g;
}

function portatil(p, op) { // la radio de la cancha, con su funda de cuero
    const g = grupo(p, op), W = 172, H = 104, D = 46, cuero = pintura('#9a5427', { r: .58, bump: grano([5, 3], .6), bf: 1.2, laca: .2, lacaR: .5 }), hilo = pintura('#f0dcae', { r: .8 }), oro = M.oro();
    caja(g, [W, H, D], cuero, { en: [0, H / 2 + 1, 0], r: 8 });
    const f = grupo(g, { en: [0, H / 2 + 1, D / 2 + .3] });
    plano(f, [74, 74], (() => { const m = etiqueta(592, 592, (c, w) => { c.clearRect(0, 0, w, w); c.fillStyle = '#9a5427'; c.beginPath(); c.arc(w / 2, w / 2, 290, 0, 7); c.fill(); c.lineWidth = 10; c.strokeStyle = '#6d3817'; c.beginPath(); c.arc(w / 2, w / 2, 282, 0, 7); c.stroke(); c.fillStyle = '#1a0f08'; for (let k = 0; k < 7; k++) for (let i = 0; i < Math.max(1, k * 6); i++) { const a = i / Math.max(1, k * 6) * VUELTA; c.beginPath(); c.arc(w / 2 + Math.cos(a) * k * 38, w / 2 + Math.sin(a) * k * 38, 11, 0, 7); c.fill(); } }, { r: .6 }); m.alphaTest = .5; return m; })(), { en: [-40, -1, .3], sombra: false });
    relieve(f, marco(66, 70, 6), 3, plastico('#f3ead4'), { bisel: 1, en: [41, -1, -1.6] });
    plano(f, [58, 62], etiqueta(580, 620, (c, w, h) => {
        c.fillStyle = '#f3ead4'; c.fillRect(0, 0, w, h); c.fillStyle = '#23201f'; c.beginPath(); c.arc(w / 2, 292, 252, 0, 7); c.fill(); c.fillStyle = '#f3ead4'; c.beginPath(); c.arc(w / 2, 292, 100, 0, 7); c.fill();
        ['54', '60', '70', '80', '100', '120', '140', '160'].forEach((t, i) => { const a = -2.5 + i * .72; letras(c, t, w / 2 + Math.cos(a) * 200, 292 + Math.sin(a) * 200, 52, { color: '#f3ead4', peso: 800 }); c.save(); c.translate(w / 2, 292); c.rotate(a); c.fillStyle = '#f2c33d'; c.fillRect(120, -4, 34, 8); c.restore(); });
        letras(c, 'ROCKIFY', w / 2, h - 34, 58, { color: '#b3261e', ...gorda });
    }, { r: .4 }), { en: [41, -1, 1.7], sombra: false });
    torno(f, [[0, 0], [10, 0], [10, 3], [8.6, 4], [0, 4]], oro, { en: [41, 1, 1.6], giro: [90, 0, 0], seg: 50 }); caja(f, [2, 24, 1.4], pintura('#d92a1c', { r: .3 }), { en: [47.6, 13, 3], giro: [0, 0, -28], r: .4 });
    for (let x = -W / 2 + 9; x <= W / 2 - 9; x += 6.4) for (const y of [-H / 2 + 5, H / 2 - 5]) caja(f, [4, 1.1, .8], hilo, { en: [x, y, .3], r: .3 });
    for (let y = -H / 2 + 9; y <= H / 2 - 9; y += 6.4) for (const x of [-W / 2 + 5, W / 2 - 5]) caja(f, [1.1, 4, .8], hilo, { en: [x, y, .3], r: .3 });
    // la correa y la antena
    superficie(g, (u, v) => { const a = u * Math.PI, x = -Math.cos(a) * (W / 2 - 16); return [x, H + Math.sin(a) ** .55 * 27, (v - .5) * 17]; }, 60, 4, pintura('#8a4820', { r: .6, doble: true, bump: grano([6, 1], .6) }));
    for (const x of [-1, 1]) cil(g, [4.4, 4.4, 2.4], oro, { en: [x * (W / 2 - 15), H + 1.4, 0], seg: 28 });
    tubo(g, [[W / 2 - 14, H, -16], [W / 2 - 34, H + 72, -20]], 2, M.acero(), { pasos: 2 }); tubo(g, [[W / 2 - 34, H + 72, -20], [W / 2 - 42, H + 100, -22]], 1.3, M.acero(), { pasos: 2 }); bola(g, 2.8, M.acero(), { en: [W / 2 - 42, H + 100, -22], seg: 16 });
    return g;
}

function medialunas(p, op) {
    const g = grupo(p, op), loza = pintura('#f4efe4', { r: .18, laca: .8 }), masa = pintura('#ffffff', { r: .42, laca: .55, lacaR: .3, map: puntos(512, 256, (x, y) => { const k = nube(x * .03, y * .05, 4), s = .5 + .5 * Math.sin(x * .105); return [238 + k * 12 - s * 34, 168 + k * 44 - s * 56, 78 + k * 46 - s * 44]; }) });
    torno(g, [[0, 1], [40, 1], [62, 7], [69, 9], [69, 10.6], [62, 9.4], [41, 3.6], [0, 3.6]], loza, { seg: 110 }); torno(g, [[63.4, 9.9], [66.6, 10.7], [66.6, 11], [63.4, 10.2]], pintura('#2f5f8c', { r: .3 }), { seg: 110 });
    const una = o => superficie(g, (u, v) => {
        const t = (u - .5) * 2, a = t * 1.9, k = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), .55), r = 13.4 * k * (1 + .075 * Math.cos(t * 19)) + .5, b = -v * VUELTA, R = 21 + Math.cos(b) * r;
        return [Math.sin(a) * R, 14 + Math.sin(b) * r * .82, Math.cos(a) * R - 6];
    }, 120, 30, masa, o);
    una({ en: [-25, 0, -14], giro: [0, 40, 0] }); una({ en: [29, 0, -12], giro: [0, -46, 0] }); una({ en: [1, 1, 30], giro: [0, 176, 0], esc: .97 });
    return g;
}

// --------------------------------------------------
//  El living: la lámpara de lava, el teléfono y las flores
// --------------------------------------------------
function lava(p, op) {
    const g = grupo(p, op), metal = pintura('#e0ae52', { m: .55, r: .3, rug: cepillado([3, 1], 205, 40), env: 1.5 });
    torno(g, [[0, 0], [43, 0], [44, 2], [27, 74], [29, 79], [29, 84], [0, 84]], metal, { seg: 100 });
    const perfil = [[26, 84], [33, 104], [35, 124], [30, 160], [22, 196], [17, 214]];
    const m = brilla('#ffffff', 1, lienzo(64, 512, (c, w, h) => { const s = c.createLinearGradient(0, 0, 0, h); [[0, '#7d1206'], [.35, '#c22a0a'], [.7, '#f0650f'], [1, '#ffb52e']].forEach(([a, b]) => s.addColorStop(a, b)); c.fillStyle = s; c.fillRect(0, 0, w, h); }));
    tornoSuave(g, perfil.map(([r, y]) => [r - 1.6, y]), m, { seg: 90, pasos: 60 });
    tornoSuave(g, perfil, pintura('#ffe2c0', { r: .05, op: .14, env: 1.8 }), { seg: 90, pasos: 60 });
    torno(g, [[17.4, 212], [19, 214], [19, 219], [9.4, 252], [8, 254], [0, 255]], metal, { seg: 90 });
    marca(g, 'lava', [72, 130], { en: [0, 149, 0] });
    return g;
}

function telefono(p, op, color = '#4f9a8b') {
    const g = grupo(p, op), W = 158, cuerpo = plastico(color, { r: .3, laca: .7 }), cromo = M.cromo();
    // El perfil, extruido de lado a lado y más angosto arriba
    const s = new THREE.Shape(); s.moveTo(-76, 2); s.lineTo(76, 2); s.quadraticCurveTo(83, 2, 83, 12); s.lineTo(80, 24); s.quadraticCurveTo(60, 40, 14, 78); s.quadraticCurveTo(4, 86, -14, 86); s.lineTo(-52, 86); s.quadraticCurveTo(-66, 85, -70, 70); s.lineTo(-83, 14); s.quadraticCurveTo(-84, 2, -76, 2);
    const q = relieve(g, s, W, cuerpo, { giro: [0, -90, 0], en: [W / 2, 0, 0], bisel: 6, curvas: 16 }), pos = q.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, W / 2 + (pos.getZ(i) - W / 2) * (1 - .17 * pos.getY(i) / 86)); q.geometry.computeVertexNormals();
    // El disco, de cara al que llama
    const d = grupo(g, { en: [0, 52.5, 46], giro: [-50.5, 0, 0] });
    torno(d, [[0, 0], [49, 0], [49, 4], [46, 6], [0, 6]], plastico('#f3ecda'), { giro: [90, 0, 0], seg: 100 });
    const lugar = i => 1.02 - i * .53;
    plano(d, [90, 90], (() => { const m = etiqueta(900, 900, (c, w) => { c.clearRect(0, 0, w, w); c.fillStyle = '#f3ecda'; c.beginPath(); c.arc(w / 2, w / 2, 448, 0, 7); c.fill(); for (let i = 0; i < 10; i++) { const a = lugar(i); letras(c, String((i + 1) % 10), w / 2 + Math.cos(a) * 320, w / 2 - Math.sin(a) * 320 + 6, 92, { color: '#23201f', peso: 800 }); } }, { r: .4 }); m.alphaTest = .5; return m; })(), { en: [0, 0, 6.3], sombra: false });
    const rueda = new THREE.Shape(); rueda.absarc(0, 0, 43, 0, VUELTA); relieve(d, rueda, 3.6, plastico(color, { r: .25 }), { bisel: .8, curvas: 40, en: [0, 0, 8.6], agujeros: Array.from({ length: 10 }, (_, i) => redondel(Math.cos(lugar(i)) * 32, Math.sin(lugar(i)) * 32, 6.9)) });
    torno(d, [[0, 0], [19, 0], [19, 2.4], [17, 3.4], [0, 3.4]], cromo, { en: [0, 0, 12], giro: [90, 0, 0], seg: 60 });
    disco(d, 15.4, etiqueta(308, 308, (c, w) => { c.fillStyle = '#f3ecda'; c.fillRect(0, 0, w, w); letras(c, 'ROCK', w / 2, w / 2 - 34, 76, { color: '#b3261e', ...gorda }); letras(c, '33-1983', w / 2, w / 2 + 46, 54, { color: '#23201f', peso: 800 }); }), { en: [0, 0, 15.8], sombra: false });
    tubo(d, [[44, -22, 6], [42, -21, 15], [34, -17, 15.4]], 1.7, cromo, { pasos: 24 });
    // El tubo sobre su horquilla, y el cable enrulado
    for (const x of [-46, 46]) for (const z of [-50, -14]) caja(g, [13, 20, 8], cuerpo, { en: [x, 92, z], r: 3 });
    const t = grupo(g, { en: [0, 101, -32] });
    tubo(t, [[-82, -4, 0], [-60, 9, 0], [-30, 14, 0], [0, 15, 0], [30, 14, 0], [60, 9, 0], [82, -4, 0]], 11, cuerpo, { pasos: 90, lados: 28 });
    for (const x of [-86, 86]) { tornoSuave(t, [[27, -17], [27, -10], [23, 0], [14, 8], [0, 9]], cuerpo, { en: [x, 1, 0], seg: 60 }); torno(t, [[0, -19], [25, -19], [27.4, -17.4], [27.4, -14]], plastico(color), { en: [x, 1, 0], seg: 60 }); }
    const eje = new THREE.CatmullRomCurve3([[-98, 88, -30], [-121, 48, -20], [-131, 9, 10], [-122, 6, 46], [-102, 7, 56], [-86, 10, 40], [-70, 13, 30]].map(a => new THREE.Vector3(...a))), rulo = [];
    for (let i = 0; i <= 520; i++) { const u = i / 520, o = eje.getPointAt(u), w = eje.getTangentAt(u), n = new THREE.Vector3(-w.z, 0, w.x).normalize(), b = w.clone().cross(n), a = i * .72; o.addScaledVector(n, Math.cos(a) * 5).addScaledVector(b, Math.sin(a) * 5); rulo.push([o.x, Math.max(1.6, o.y), o.z]); }
    tubo(g, rulo, 1.5, plastico(color), { pasos: 2400, lados: 6 });
    for (const x of [-56, 56]) for (const z of [-60, 60]) cil(g, [8, 7, 4], M.goma(), { en: [x, 1.6, z], seg: 24 });
    return g;
}

function florero(p, op, { n = 7, semilla = 3 } = {}) {
    const g = grupo(p, op), r = dado(semilla * 71), loza = pintura('#2f6a94', { r: .2, laca: .9 }), hoja = pintura('#4d8a3d', { r: .6, doble: true }), petalo = pintura('#fbf7ea', { r: .6, doble: true }), polen = pintura('#eeb324', { r: .8, bump: grano([2, 2], 1.4), bf: 3 });
    tornoSuave(g, [[25, 0], [31, 4], [39, 30], [33, 58], [17, 84], [15, 98], [21, 108]], loza, { seg: 90, pasos: 70 }); torno(g, [[19, 107], [21.6, 108], [20, 109.6], [16, 106]], loza, { seg: 60 }); torno(g, [[37.6, 24], [39.4, 27], [39.4, 33], [37.4, 37]], pintura('#f2e6c8', { r: .3, laca: .7 }), { seg: 90 });
    for (let i = 0; i < n; i++) {
        const a = i / n * VUELTA + r(-.2, .2), d = i ? r(30, 52) : 5, x = Math.cos(a) * d, z = Math.sin(a) * d * .6, y = 182 + r(-20, 20) - d * .3 + (i ? 0 : 22), c = grupo(g, { en: [x, y, z], giro: [38 + r(-16, 16), Math.atan2(x, 60) * 57 + r(-12, 12), 0] });
        tubo(g, [[x * .12, 92, z * .12], [x * .5, 92 + (y - 92) * .55, z * .5], [x, y - 1, z]], 1.4, hoja, { pasos: 20, lados: 7 });
        bola(c, 7, polen, { en: [0, 1.6, 0], seg: 26, esc: [1, .55, 1] });
        for (let k = 0; k < 15; k++) { const b = k / 15 * VUELTA + r(-.06, .06); superficie(c, (u, v) => { const l = 6 + v * 17, w = Math.sin(Math.min(1, v * 1.05 + .12) * Math.PI) ** .6 * 3.7 * (u - .5) * 2; return [Math.cos(b) * l - Math.sin(b) * w, 1.4 - v * v * 3.4 + Math.abs(u - .5) * 1.2, Math.sin(b) * l + Math.cos(b) * w]; }, 4, 8, petalo); }
    }
    for (let i = 0; i < 9; i++) { const a = r(0, VUELTA), d = r(20, 46), y = r(112, 168); superficie(g, (u, v) => { const l = v * 34, w = Math.sin(v * Math.PI) * 6 * (u - .5) * 2; return [Math.cos(a) * (d * .5 + l) - Math.sin(a) * w, y + Math.sin(v * 2.4) * 12, Math.sin(a) * (d * .5 + l) * .7 + Math.cos(a) * w]; }, 4, 10, hoja); }
    return g;
}

// --------------------------------------------------
//  Solo la tapa: dos parlantes y los auriculares en su pie
// --------------------------------------------------
function parlante(p, op, i, nogal) {
    const g = grupo(p, op), W = 106, H = 200, D = 104, negro = pintura('#1a191d', { r: .62 });
    caja(g, [W, H, D - 28], nogal, { en: [0, H / 2 + 4, -14], r: 4 });
    const f = grupo(g, { en: [0, H / 2 + 4, D / 2] });
    relieve(f, marco(W, H, 4), 30, nogal, { bisel: 1.4, en: [0, 0, -28.6], curvas: 8, agujeros: [corrido(marco(W - 9, H - 9, 2), 0, 0)] });
    relieve(f, marco(W - 8, H - 8, 2), 5, negro, { bisel: .5, en: [0, 0, -7], curvas: 40, agujeros: [redondel(0, -34, 40), redondel(0, 52, 15)] });
    altavoz(f, { en: [0, -34, -2] }, 40); marca(f, 'parlante' + i, [67, 67], { en: [0, -34, -1] });
    const t = grupo(f, { en: [0, 52, -2], giro: [90, 0, 0] }); torno(t, [[23, 0], [23, 1.6], [20, 2.6], [14, .4], [9, -1.6]], M.acero(), { seg: 80 }); bola(t, 10, pintura('#d9c7a0', { r: .3, laca: .6 }), { en: [0, -3.4, 0], seg: 40, esc: [1, .72, 1] });
    plano(f, [34, 7], etiqueta(340, 70, (c, w, h) => { c.fillStyle = '#1a191d'; c.fillRect(0, 0, w, h); letras(c, 'ROCKIFY', w / 2, h / 2 + 4, 62, { color: '#d9c7a0', ...gorda }); }), { en: [0, -87, -1.6], sombra: false });
    for (const x of [-36, 36]) for (const z of [-36, 36]) cil(g, [7, 6, 5], M.goma(), { en: [x, 2.4, z], seg: 24 });
}

function auricularesColgados(p, op, nogal) {
    const g = grupo(p, op), acero = M.acero(), negro = plastico('#232228'), cuero = M.cuerina(), crema = plastico('#efe6d2'), H = 164;
    torno(g, [[0, 0], [38, 0], [40, 2], [40, 8], [37, 10], [0, 10]], nogal, { seg: 90 }); cil(g, [3.6, 3.6, H - 8], acero, { en: [0, H / 2 + 6, -4], seg: 30 });
    superficie(g, (u, v) => { const a = (u - .5) * 1.5; return [Math.sin(a) * 40, H + Math.cos(a) * 40 - 40, (v - .5) * 30 - 4]; }, 30, 4, pintura('#7a4622', { r: .5, laca: .3, doble: true }));
    // La vincha cuelga de ahí y los dos auriculares quedan mirándose
    const y0 = H - 48, arco = (r, ancho, gr, mat) => superficie(g, (u, v) => { const a = (u - .5) * Math.PI * .98, b = v * VUELTA; return [Math.sin(a) * (r + Math.cos(b) * gr), y0 + Math.cos(a) * (r + Math.cos(b) * gr) * .94, Math.sin(b) * ancho - 4]; }, 70, 18, mat);
    arco(51, 13, 3, cuero); arco(56, 6, 1.4, acero);
    for (const s of [-1, 1]) {
        tubo(g, [[s * 55, y0 + 4, -4], [s * 57, y0 - 12, -4], [s * 57, y0 - 30, -4]], 2.6, acero, { pasos: 24, lados: 14 });
        const t = grupo(g, { en: [s * 45, y0 - 34, -4], giro: [0, 0, -s * 90] });
        torno(t, [[0, 0], [30, 0], [31, 2], [31, 12], [27, 17], [0, 18]], crema, { seg: 80 }); aro(t, [23, 7.6], cuero, { en: [0, -3, 0], giro: [90, 0, 0], seg: 70, lados: 20 }); torno(t, [[0, 18], [15, 18], [15, 19.4], [0, 19.6]], pintura('#c23028', { r: .3, laca: .8 }), { seg: 60 });
    }
    tubo(g, [[-45, y0 - 66, -4], [-46, 40, 8], [-30, 5, 34], [0, 3, 47], [32, 3, 43], [52, 4, 30]], 2.2, negro, { pasos: 130, lados: 10 });
    const ficha = grupo(g, { en: [52, 4.6, 30], giro: [0, 30, -90] }); cil(ficha, [4.4, 3, 20], negro, { en: [0, 9, 0], seg: 30 }); cil(ficha, [2.3, 2.3, 15], M.oro(), { en: [0, 26, 0], seg: 26 }); cil(ficha, [2.4, 2.4, 1], M.negro(), { en: [0, 27, 0], seg: 26 }); bola(ficha, 2.3, M.oro(), { en: [0, 33.5, 0], seg: 20 });
}

// Sin mesa ni cuarto, ocupa justo el lugar de la foto de la tele
export function adornoDeLaTapa(escena, r, v) {
    const g = grupo(escena), x0 = LUGAR.tapa, L = DE_ESTUDIO, nogal = laqueada(madera({ w: 1024, h: 512, tonos: ['#3a1d0f', '#74421f', '#a2683a'], tablas: 1, vetas: 5, semilla: 61 }), { r: .38, laca: .4 });
    parlante(g, { en: [x0 - 101, 0, -62], giro: [0, 7, 0] }, 0, nogal); parlante(g, { en: [x0 + 101, 0, -62], giro: [0, -7, 0] }, 1, nogal);
    auricularesColgados(g, { en: [x0, 0, 8] }, nogal);
    for (const x of [-101, 101]) { sombraSuelta(g, 230, 210, [x0 + x + 6, .3, -56], .6); sombraSuelta(g, 150, 132, [x0 + x, .6, -60], .9); }
    sombraSuelta(g, 150, 110, [x0 + 4, .9, 14], .7);
    reflejos(r, escena, L.reflejos);
    // La misma cámara y el mismo recorte de la tele: la base de las dos fotos cae en la misma línea
    const a = v.pique * Math.PI / 180, { w, h } = PANTALLA, yc = 11 + (h / 2 + 45) * Math.cos(a), Y = yc / Math.cos(a) - v.ojo, cam = new THREE.PerspectiveCamera(), eje = new THREE.Group();
    eje.rotation.x = -a; cam.position.set(0, v.ojo, v.D); eje.add(cam); escena.add(eje);
    return {
        cam, D: v.D, px: 2.2, pases: 200, calidad: .86,
        ventana: { l: x0 - w / 2 - MARGEN.izq, r: x0 + w / 2 + MARGEN.der, t: Y + h / 2 + MARGEN.sup, b: Y - h / 2 - MARGEN.inf },
        luz: L.armar(iluminar(escena, { centro: [x0, 110, -40], alcance: 400, sesgo: .7 })), expo: L.expo, contraste: L.contraste, saturacion: L.saturacion
    };
}

// --------------------------------------------------
//  Qué hay en cada lugar
// --------------------------------------------------
// v es la vista. En la compu el hueco está a la derecha del tocadiscos; en el celular, atrás, al
// lado de la tapa del disco, que sin la tele queda a la vista sobre su atril.
const COSAS = {
    pieza(g, v) {
        if (v === 'alta') { radiograbador(g, { en: [158, 0, -424], giro: [0, -4, 0], esc: .78 }); casetes(g, { en: [102, 0, -296], giro: [0, 7, 0], esc: .86 }, 3); cuboMagico(g, { en: [214, 0, -292], giro: [0, 32, 0], esc: .8 }); return; }
        radiograbador(g, { en: [392, 0, -176], giro: [0, -5, 0], esc: .94 });
        casetes(g, { en: [314, 0, -44], giro: [0, 9, 0], esc: .96 }, 3); cuboMagico(g, { en: [450, 0, -46], giro: [0, 34, 0] });
    },
    ensayo(g, v) {
        if (v === 'alta') { grabador(g, { en: [160, 0, -412], giro: [0, -5, 0], esc: .86 }); microfonoDeMano(g, { en: [150, 0, -262], giro: [0, 168, 0], esc: .8 }); return; }
        grabador(g, { en: [404, 0, -166], giro: [0, -6, 0], esc: .94 });
        cajaDeCinta(g, { en: [344, 0, -36], giro: [0, 13, 0], esc: .82 }); microfonoDeMano(g, { en: [464, 0, -34], giro: [0, 118, 0], esc: .82 });
    },
    terraza(g, v) {
        if (v === 'alta') { portatil(g, { en: [122, 0, -396], giro: [0, 6, 0], esc: .92 }); farol(g, { en: [246, 0, -404], esc: .92 }); medialunas(g, { en: [158, 0, -268], giro: [0, 20, 0], esc: .8 }); return; }
        portatil(g, { en: [342, 0, -166], giro: [0, -4, 0], esc: .96 }); farol(g, { en: [478, 0, -136], giro: [0, -20, 0], esc: .94 });
        medialunas(g, { en: [370, 0, -30], giro: [0, 10, 0], esc: 1.06 });
    },
    living(g, v) {
        if (v === 'alta') { lava(g, { en: [246, 0, -416], esc: .92 }); telefono(g, { en: [140, 0, -356], giro: [0, -10, 0], esc: .72 }); return; }
        florero(g, { en: [286, 0, -178], esc: .96 }); lava(g, { en: [498, 0, -172] }); telefono(g, { en: [398, 0, -92], giro: [0, -14, 0], esc: .98 });
    }
};

// Dónde queda la tapa en el celular cuando no la esconde la tele
export const FUNDA_A_LA_VISTA = { alta: { en: [-125, 162, -372], giro: [0, 0, 0] } };
const DEL_ATRIL = { pieza: ['#5a3418', '#8f5d30', '#b9834a'], ensayo: ['#1c1a1f', '#2b2930', '#35323b'], terraza: ['#8a6238', '#c29358', '#dcb377'], living: ['#2a1409', '#5b3018', '#824a26'] };

export function adornar(escena, lugar, v) {
    const g = grupo(escena), f = FUNDA_A_LA_VISTA[v];
    COSAS[lugar](g, v);
    if (f) atril(g, { en: [f.en[0], 0, f.en[2]] }, laqueada(madera({ w: 512, h: 128, tonos: DEL_ATRIL[lugar], tablas: 1, semilla: 41 })));
    return g;
}
