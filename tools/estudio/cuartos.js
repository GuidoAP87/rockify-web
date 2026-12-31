// ======================================================
//  LOS CUARTOS: lo que se ve detrás de la mesa
// ======================================================
// La pared del fondo es el plano z = 0 y se mide en las mismas unidades que los
// dibujos de escenas.js (1600 de ancho, u hacia la derecha y v hacia abajo), así
// los pósters y los nombres que agrega la página caen justo sobre estas fotos.
// La mesa tapa todo lo que está por debajo de v = 410, más o menos.

import * as THREE from 'three';
import { grupo, caja, cil, bola, aro, plano, disco, torno, tornoSuave, tubo, relieve, superficie, pieza, pintura, brilla, lienzo, letras, puntos, nube, ruido, dado, rampa, madera, grano, tela, cepillado, iluminar, reflejos } from './nucleo.js';
import * as cosas from './cosas.js';
import * as nuestro from './argentina.js';

const { M } = cosas;
const A = 1600, ALTO = 520;                         // lo que entra en la foto
let OJO = 300, D = 2400;                           // altura de los ojos (en v) y distancia; cada cuarto tiene la suya
const P = (u, v, z = 0) => [u - 800, OJO - v, z];
const lejos = (u, v, z) => { const k = (D - z) / D; return [(u - 800) * k, (OJO - v) * k, z]; }; // se ve en (u, v) aunque esté a otra distancia

// Cada cuarto tiene dos fotos: la entera y, para el celular, la franja del medio con más
// definición (alta). En esa, lo que taparía la funda se cuelga más arriba.
function camara(escena, alta) {
    const cam = new THREE.PerspectiveCamera(), medio = alta ? 440 : A / 2;
    cam.position.set(0, 0, D); escena.add(cam);
    return { cam, D, ventana: { l: -medio, r: medio, t: OJO, b: OJO - ALTO }, px: alta ? 2.2 : 1.5, pases: 200, calidad: .82 };
}

// --------------------------------------------------
//  Cosas de pared
// --------------------------------------------------
// La hoja con los temas, chica, al lado de la tapa que suena. Los escribe la página: son las mismas
// medidas de HOJA en escenas.js. En la del celular no va: ahí lo que se ve es la tele. El resto de la
// pared del medio es de lo nuestro (argentina.js).
export const HOJA = { u: 570, v: 106, w: 198, h: 240, renglon: 17 };
const HOJAS = {
    // Arrancada de un cuaderno espiralado
    pieza: { giro: -1, papel(c, w, h) {
        c.fillStyle = '#f8f4e9'; c.fillRect(0, 0, w, h);
        c.fillStyle = 'rgba(70,120,190,.42)'; for (let y = 43; y < h - 6; y += HOJA.renglon) c.fillRect(0, y, w, .7);
        c.fillStyle = 'rgba(214,70,80,.5)'; c.fillRect(24, 0, .8, h);
        c.globalCompositeOperation = 'destination-out'; const r = dado(4); for (let y = 8; y < h - 4; y += 9.4) { c.beginPath(); c.arc(7.4, y, 2.3, 0, 7); c.fill(); if (r() > .3) { c.beginPath(); c.moveTo(-1, y - 2); c.lineTo(7, y - 1.2 + r(-.8, .8)); c.lineTo(7, y + 1.2 + r(-.8, .8)); c.lineTo(-1, y + 2.2); c.fill(); } } c.globalCompositeOperation = 'source-over';
    }, onda: (a, b) => Math.pow(b, 4) * (5 + 13 * Math.pow(a, 3)) + Math.pow(1 - a, 8) * 5 * b },
    // De un bloc cualquiera, con la marca de un vaso
    ensayo: { giro: .9, papel(c, w, h) {
        c.fillStyle = '#f4f0e8'; c.fillRect(0, 0, w, h);
        c.save(); c.translate(w - 34, h - 30); c.scale(.72, .7); for (const [r, g, k] of [[31, 2.6, .17], [32.4, 1, .24], [28.6, .7, .13]]) { c.strokeStyle = `rgba(122,74,34,${k})`; c.lineWidth = g; c.beginPath(); c.arc(0, 0, r, .4, 5.9); c.stroke(); } c.restore();
        const r = dado(19); for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(80,60,50,${r(.02, .06)})`; c.beginPath(); c.ellipse(r(0, w), r(0, h), r(6, 50), r(3, 16), r(0, 3), 0, 7); c.fill(); }
    }, onda: (a, b) => Math.pow(Math.abs(a - .5) * 2, 4) * 3 + Math.pow(b, 5) * 6 * a },
    // Cuadriculada, colgada con broches
    terraza: { giro: 0, papel(c, w, h) {
        c.fillStyle = '#faf6ec'; c.fillRect(0, 0, w, h);
        c.fillStyle = 'rgba(80,130,180,.26)'; for (let y = 5; y < h; y += 7) c.fillRect(0, y, w, .5); for (let x = 4; x < w; x += 7) c.fillRect(x, 0, .5, h);
    }, onda: (a, b) => Math.sin(a * 7.4 + .5) * (2 + 5 * b) + Math.sin(a * 15 - b * 2) * 1.4 * b + b * b * 7 },
    // De carta, amarillenta y con los dobleces
    living: { giro: -.7, papel(c, w, h) {
        c.fillStyle = '#f5e9cd'; c.fillRect(0, 0, w, h);
        const q = c.createRadialGradient(w / 2, h / 2, h * .4, w / 2, h / 2, w * .62); q.addColorStop(0, 'rgba(160,110,50,0)'); q.addColorStop(1, 'rgba(160,110,50,.22)'); c.fillStyle = q; c.fillRect(0, 0, w, h);
        for (const [x, y, a, b] of [[w / 2 - 1.4, 0, 1.4, h], [0, h / 2 - 1.4, w, 1.4]]) { c.fillStyle = 'rgba(110,70,30,.2)'; c.fillRect(x, y, a, b); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x + (a < 2 ? 1.4 : 0), y + (b < 2 ? 1.4 : 0), a, b); }
    }, onda: (a, b) => (.5 - Math.abs(a - .5)) * 5 + (.5 - Math.abs(b - .5)) * 4 + Math.pow(b, 6) * 9 * (1 - a) }
};
function hojaDeTemas(g, lugar, z = 2) {
    const { u, v, w, h } = HOJA, { giro, papel, onda } = HOJAS[lugar], e = 7;
    const m = pintura('#ffffff', { map: lienzo(w * e, h * e, c => { c.clearRect(0, 0, w * e, h * e); c.scale(e, e); papel(c, w, h); }), r: .88, env: .06, doble: true }); m.alphaTest = .5;
    const s = grupo(g, { en: P(u + w / 2, v + h / 2), giro: [0, 0, giro] });
    superficie(s, (a, b) => [(a - .5) * w, (.5 - b) * h, z + onda(a, b)], 70, 46, m);
    return s;
}

// Hoja blanca pegada: la imagen la pone la página, multiplicada por esta luz
function hoja(g, u, v, w, h, giro, z = 1.6) {
    const m = pintura('#f6f3ec', { r: .82, env: .1 });
    return superficie(g, (a, b) => { const x = (a - .5) * (w + 10), y = (.5 - b) * (h + 10), c = Math.pow(Math.max(0, b * 2 - 1), 3) * 5 + Math.pow(Math.abs(a - .5) * 2, 4) * 2.4; return [x, y, z + c]; }, 20, 20, m, { en: P(u + w / 2, v + h / 2), giro: [0, 0, -giro] });
}

function cortina(g, u0, u1, v0, v1, atado, haciaDerecha, mat) {
    const w = u1 - u0;
    superficie(g, (a, b) => {
        const v = v0 + (v1 - v0) * b, t = Math.exp(-Math.pow((v - atado) / 74, 2)), ancho = w * (1 - .46 * t);
        const x = haciaDerecha ? u1 - ancho * (1 - a) : u0 + ancho * a, k = 5.5;
        const z = 24 + Math.sin(a * Math.PI * 2 * k + Math.sin(b * 5) * .5) * (10 - 4 * t) + Math.sin(a * 23 + b * 4) * 2.2;
        return P(x, v, z);
    }, 150, 60, mat);
    const m = (haciaDerecha ? u1 : u0) + (haciaDerecha ? -1 : 1) * w * .27;
    pieza(g, new THREE.TorusGeometry(w * .28, 5.5, 14, 60), pintura('#d9a441', { r: .5 }), { en: P(m, atado, 25), giro: [82, 0, haciaDerecha ? -10 : 10], esc: [1, .62, 1] });
}

function lucecitas(g, puntosCuerda, { cada = 34, color = '#ffd48a', k = 3.2, r = 4.2, cable = '#1d2230' } = {}) {
    const c = new THREE.CatmullRomCurve3(puntosCuerda.map(q => new THREE.Vector3(...q))), n = Math.round(c.getLength() / cada), luz = brilla(color, k), cab = pintura(cable, { r: .6 });
    pieza(g, new THREE.TubeGeometry(c, 260, 1.1, 6), cab);
    for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n); cil(g, [2.3, 2.3, 6], cab, { en: [q.x, q.y - 3, q.z], seg: 10 }); bola(g, r, luz, { en: [q.x, q.y - 6 - r, q.z], seg: 14, esc: [1, 1.25, 1] }); }
}

const lomo = (color, titulo, tinta = '#f1e9d6') => lienzo(96, 512, (c, w, h) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h); c.fillStyle = tinta; c.fillRect(0, 26, w, 5); c.fillRect(0, 36, w, 2); c.fillRect(0, h - 34, w, 5);
    c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); letras(c, titulo, 0, 4, 50, { color: tinta, peso: 800, maximo: h - 120 }); c.restore();
});
function libros(g, u, v, z, lista) {
    let x = u;
    lista.forEach(([w, h, color, titulo, tinta, cae = 0]) => {
        const b = grupo(g, { en: P(x + w / 2, v - h / 2, z), giro: [0, 0, cae] });
        caja(b, [w, h, 66], pintura(color, { r: .6 }), { r: 1.6 }); caja(b, [w - 3, h - 4, 64], M.papel(), { en: [0, 0, -2], r: 0 });
        plano(b, [w - 1.4, h - 1.4], pintura('#ffffff', { map: lomo(color, titulo, tinta), r: .55 }), { en: [0, 0, 33.1], sombra: false });
        x += w + 1.2 + Math.abs(cae) * .8;
    });
    return x;
}

const hexas = (() => { // centros de los 32 gajos de una pelota
    const f = (1 + Math.sqrt(5)) / 2, v = [], n = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
    for (const a of [-1, 1]) for (const b of [-f, f]) v.push(n([0, a, b]), n([a, b, 0]), n([b, 0, a]));
    const c = []; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) { const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d(v[i], v[j]) < 1.1 && d(v[j], v[k]) < 1.1 && d(v[i], v[k]) < 1.1) c.push(n([0, 1, 2].map(q => v[i][q] + v[j][q] + v[k][q]))); }
    return { v, c };
})();
export function pelota(g, r, op) {
    const m = puntos(1024, 512, (x, y) => {
        const a = x / 1024 * Math.PI * 2, b = y / 512 * Math.PI, d = [-Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)];
        let uno = -1, dos = -1, negro = false; const ver = (l, esN, k) => l.forEach(q => { const p = (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) + k; if (p > uno) { dos = uno; uno = p; negro = esN; } else if (p > dos) dos = p; });
        ver(hexas.v, true, 0); ver(hexas.c, false, .022);
        const s = uno - dos < .012 ? .45 : 1, t = negro ? 26 : 228; return [t * s, t * s, (t + (negro ? 4 : -8)) * s];
    });
    return bola(g, r, pintura('#ffffff', { map: m, r: .45, laca: .3 }), { ...op, seg: 64 });
}

// --------------------------------------------------
//  Guitarra eléctrica, con la unión del mástil en el origen
// --------------------------------------------------
export function guitarra(p, op, { color = '#b3262b', golpeador = '#f1ead8', mastil = ['#a9733a', '#d6a463', '#e8c084'], borde } = {}) {
    const g = grupo(p, op), laca = pintura(color, { r: .25, laca: 1, env: .7 }), pick = pintura(golpeador, { r: .35, laca: .5 }), m = madera({ w: 256, h: 1024, tonos: mastil, tablas: 1, vetas: 2, semilla: 5 });
    const arce = pintura('#ffffff', { map: m.map, r: .4, laca: .4 }), palo = pintura('#3a2114', { r: .6 });
    const CUERPO = 'M-13 14C-16 4 -26 -20 -40 -22C-54 -22 -56 -8 -50 8C-44 26 -42 40 -50 58C-60 78 -70 96 -68 122C-66 156 -36 172 0 172C38 172 68 154 70 120C71 96 60 80 52 62C46 44 50 32 54 16C58 2 52 -8 42 -6C28 -4 18 8 14 16Z';
    if (borde) relieve(g, CUERPO, 22, pintura(borde, { r: .3, laca: .9 }), { bisel: 5, curvas: 40, esc: [1.012, 1.008, .98], en: [0, .6, .1] });
    relieve(g, CUERPO, 22, laca, { bisel: 5, curvas: 40 });
    relieve(g, 'M-12 16C-22 14 -32 -6 -39 -4C-45 4 -36 22 -34 38C-32 54 -42 66 -46 84C-48 102 -36 110 -22 116C-6 122 2 134 20 146C32 152 46 146 48 132C50 118 34 112 30 98C26 82 34 66 36 50C37 36 42 18 40 8C36 2 24 12 14 18Z', 2.6, pick, { en: [0, 0, 21.4], bisel: .6, curvas: 30 });
    // Mástil, trastes y clavijero
    caja(g, [14.4, 222, 11], arce, { en: [0, 90, 19], r: 4 }); caja(g, [14.6, 212, 3.4], palo, { en: [0, 95, 25.4], r: 1 });
    for (let i = 1, y = 0; i <= 21; i++) { y = 208 - (208 + 58) * (1 - Math.pow(2, -i / 12)); if (y < -8) break; caja(g, [14.4, 1, 1], M.acero(), { en: [0, y, 27.4], r: 0 }); if ([3, 5, 7, 9, 15, 17].includes(i)) bola(g, 1.5, M.blanco(), { en: [0, y + 6 - i * .14, 27], seg: 10, esc: [1, 1, .2] }); if (i === 12) for (const x of [-4, 4]) bola(g, 1.4, M.blanco(), { en: [x, y + 4.6, 27], seg: 10, esc: [1, 1, .2] }); }
    caja(g, [14.6, 2.4, 3], M.blanco(), { en: [0, 202, 26.6], r: .6 });
    relieve(g, 'M-7.4 0C-8 -8 -14 -10 -15 -18L-15 -58C-17 -74 -2 -82 8 -76C17 -70 14 -58 9 -50C6 -40 8 -14 7.4 0Z', 8, arce, { en: [0, 201, 15], bisel: 1.4 });
    for (let i = 0; i < 6; i++) { const y = 214 + i * 9.4; cil(g, [2.2, 2.2, 6], M.cromo(), { en: [-8.6 + i * .5, y, 25], giro: [90, 0, 0], seg: 16 }); cil(g, [3, 3, 1.4], M.acero(), { en: [-8.6 + i * .5, y, 23.4], giro: [90, 0, 0], seg: 6 }); caja(g, [8, 5.4, 3.4], M.cromo(), { en: [-20, y, 19], r: 1.4 }); cil(g, [1.2, 1.2, 8], M.cromo(), { en: [-15, y, 19], giro: [0, 0, 90], seg: 10 }); }
    // Micrófonos, puente y perillas
    [[-32, 0], [-62, 0], [-93, -9]].forEach(([y, a]) => { const s = grupo(g, { en: [0, y, 24.6], giro: [0, 0, a] }); caja(s, [36, 9.4, 5], M.blanco(), { r: 2.4 }); for (let i = 0; i < 6; i++) cil(s, [1.6, 1.6, 1.2], M.acero(), { en: [-12.5 + i * 5, 0, 2.8], giro: [90, 0, 0], seg: 14 }); });
    caja(g, [35, 15, 4], M.cromo(), { en: [0, -118, 24], r: 1.4 }); for (let i = 0; i < 6; i++) caja(g, [4.8, 12, 4], M.acero(), { en: [-13.7 + i * 5.5, -116, 26.4], r: 1 });
    tubo(g, [[14, -122, 26], [20, -112, 36], [32, -88, 40], [40, -58, 38]], 1.3, M.cromo(), { pasos: 40 }); cil(g, [2, 1.7, 12], M.blanco(), { en: [41.6, -52, 37.6], giro: [6, 0, -16], seg: 14 });
    [[27, -104], [34, -121], [41, -137]].forEach(([x, y]) => { cil(g, [5.6, 6.6, 6], M.blanco(), { en: [x, y, 26], giro: [90, 0, 0], seg: 28 }); });
    caja(g, [3, 13, 3], pintura('#1a191d', { r: .5 }), { en: [24, -86, 24.4], giro: [0, 0, 38], r: 1 }); caja(g, [2, 3, 6], M.blanco(), { en: [25.6, -84, 27], r: .8 });
    for (let i = 0; i < 6; i++) { const x1 = -13.7 + i * 5.5, x2 = -5 + i * 2, w = .75 - i * .07; tubo(g, [[x1, -114, 28.6], [x2, 202, 28.4]], w, M.acero(), { pasos: 2, lados: 5 }); tubo(g, [[x2, 202, 28.4], [-8.6 + i * .5, 214 + i * 9.4, 27]], w, M.acero(), { pasos: 2, lados: 5 }); }
    for (const [x, y] of [[-42, 21], [0, -173]]) cil(g, [3, 3, 7], M.cromo(), { en: [x, y, 11], giro: [y > 0 ? 0 : 0, 0, 0], seg: 16 });
    return g;
}

// --------------------------------------------------
//  La pieza: de noche, con los pósters de la banda
// --------------------------------------------------
function ciudadDeNoche() {
    return lienzo(1056, 1116, (c, w, h) => {
        const r = dado(1812), q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#050a1f'); q.addColorStop(.45, '#142150'); q.addColorStop(.78, '#3b3a74'); q.addColorStop(1, '#8a5a78'); c.fillStyle = q; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(255,255,255,${r(.15, .95)})`; const t = r(.6, 2.3); c.beginPath(); c.arc(r(0, w), Math.pow(r(), 1.5) * h * .62, t, 0, 7); c.fill(); }
        const lx = 770, ly = 205; let l = c.createRadialGradient(lx, ly, 40, lx, ly, 330); l.addColorStop(0, 'rgba(210,222,255,.55)'); l.addColorStop(.3, 'rgba(170,190,250,.18)'); l.addColorStop(1, 'rgba(150,170,240,0)'); c.fillStyle = l; c.fillRect(0, 0, w, h);
        l = c.createRadialGradient(lx - 18, ly - 16, 8, lx, ly, 74); l.addColorStop(0, '#fffdf0'); l.addColorStop(.8, '#efe8cc'); l.addColorStop(1, '#cfc7a8'); c.fillStyle = l; c.beginPath(); c.arc(lx, ly, 72, 0, 7); c.fill();
        [[-26, -18, 14], [20, 14, 20], [-8, 30, 10], [28, -26, 9], [-38, 18, 8], [4, -40, 7]].forEach(([x, y, t]) => { c.fillStyle = 'rgba(150,142,118,.38)'; c.beginPath(); c.arc(lx + x, ly + y, t, 0, 7); c.fill(); });
        for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(150,160,215,${r(.01, .045)})`; c.beginPath(); c.ellipse(r(0, w), 330 + r(-70, 70), r(80, 260), r(8, 26), r(-.1, .1), 0, 7); c.fill(); }
        const capa = (base, an, al, col, luz, enc) => { for (let x = -30; x < w;) { const bw = r(...an), bh = r(...al), y = base - bh; const s = c.createLinearGradient(x, 0, x + bw, 0); s.addColorStop(0, col[0]); s.addColorStop(1, col[1]); c.fillStyle = s; c.fillRect(x, y, bw, h - y);
            c.fillStyle = 'rgba(190,205,255,.13)'; c.fillRect(x + bw - 4, y, 4, h - y); c.fillRect(x, y, bw, 3);
            if (r() > .5) { const tw = bw * .3, tx = x + bw * r(.1, .55); c.fillStyle = col[0]; c.fillRect(tx, y - 44, tw, 46); c.fillStyle = 'rgba(190,205,255,.14)'; c.fillRect(tx, y - 44, tw, 3); }
            if (r() > .55) { c.strokeStyle = col[0]; c.lineWidth = 3; const ax = x + bw * r(.2, .8); c.beginPath(); c.moveTo(ax, y); c.lineTo(ax, y - r(40, 96)); c.stroke(); for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(ax - 16 + k * 2, y - 40 - k * 9); c.lineTo(ax + 16 - k * 2, y - 40 - k * 9); c.stroke(); } }
            if (luz) for (let vy = y + 24; vy < h; vy += 34) for (let vx = x + 15; vx < x + bw - 22; vx += 27) if (r() < enc) { const t = r(); c.fillStyle = t > .86 ? `rgba(150,200,255,${r(.5, .9)})` : `rgba(255,${190 + r(0, 40)},${100 + r(0, 60)},${r(.4, 1)})`; c.fillRect(vx, vy, 13, 18); if (r() > .6) { c.fillStyle = 'rgba(20,14,30,.55)'; c.fillRect(vx, vy, 13, r(5, 13)); } } else { c.fillStyle = 'rgba(120,135,190,.09)'; c.fillRect(vx, vy, 13, 18); }
            x += bw + r(0, 12); } };
        capa(1010, [70, 130], [330, 560], ['#27305f', '#303a70'], false); capa(1060, [80, 150], [250, 470], ['#161d42', '#1e2752'], true, .24); capa(1130, [110, 190], [150, 350], ['#0a0e24', '#111738'], true, .4);
        // un cartel luminoso en una azotea
        c.save(); c.shadowColor = '#ff3d6e'; c.shadowBlur = 34; letras(c, 'ROCKIFY', 300, 640, 74, { color: '#ff86a6', familia: 'Mundial86', peso: 400 }); c.shadowBlur = 14; letras(c, 'ROCKIFY', 300, 640, 74, { color: '#ffd3de', familia: 'Mundial86', peso: 400 }); c.restore();
    });
}

function pieza_(e, r, alta) {
    OJO = 300; D = 2400;
    const g = grupo(e);
    // Empapelado azul, tono sobre tono
    const papel = lienzo(3200, 1040, (c, w, h) => {
        c.fillStyle = '#34497a'; c.fillRect(0, 0, w, h); const paso = 116;
        for (let x = 0; x < w; x += paso) { c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x, 0, paso / 2, h); c.fillStyle = 'rgba(10,16,40,.28)'; c.fillRect(x, 0, 3, h); c.fillRect(x + paso / 2, 0, 2, h); }
        const est = (x, y, t) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? t * .42 : t; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); };
        for (let y = 30, k = 0; y < h; y += 58, k++) for (let x = 0; x < w; x += paso) { c.fillStyle = 'rgba(236,226,190,.2)'; est(x + (k % 2 ? 88 : 30), y, 7.4); }
        const q = dado(5); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(8,12,30,${q(.01, .05)})`; c.beginPath(); c.ellipse(q(0, w), q(0, h), q(60, 300), q(30, 140), 0, 0, 7); c.fill(); }
    });
    plano(g, [1900, 620], pintura('#ffffff', { map: papel, bump: grano([10, 3.4], .5, 60), bf: 1.4, r: .92, env: .08 }), { en: P(800, 290, 0) });
    papel.repeat.set(1900 / 1600, 620 / 520); papel.wrapS = papel.wrapT = THREE.RepeatWrapping;
    const pino = madera({ w: 1024, h: 128, tonos: ['#3c2012', '#6d4327', '#8d5c38'], tablas: 1, vetas: 3, semilla: 9 }), marco = pintura('#ffffff', { map: pino.map, bump: pino.bump, r: .5, laca: .3 });
    caja(g, [1900, 16, 20], marco, { en: P(800, 5, 10), r: 4 });

    // Ventana. En la foto entera va más a la izquierda: el medio es de la hoja
    const todo = g, dv = alta ? 0 : -128;
    { const g = grupo(todo, { en: [dv, 0, 0] });
    plano(g, [352, 372], new THREE.MeshBasicMaterial({ map: ciudadDeNoche(), color: new THREE.Color(1.5, 1.5, 1.6) }), { en: P(352, 244, 1.2) });
    plano(g, [352, 372], pintura('#0e1430', { r: .04, op: .16, env: 2 }), { en: P(352, 244, 5) });
    for (const u of [170, 534]) caja(g, [20, 396, 34], marco, { en: P(u, 244, 12), r: 4 });
    for (const v of [52, 436]) caja(g, [384, 20, 34], marco, { en: P(352, v, 12), r: 4 });
    caja(g, [11, 372, 18], marco, { en: P(352, 244, 12), r: 3 }); caja(g, [352, 11, 18], marco, { en: P(352, 200, 12), r: 3 });
    caja(g, [424, 15, 66], marco, { en: P(352, 452, 30), r: 4 });
    const vino = pintura('#8f2b3b', { r: .95, bump: tela([20, 40]), bf: 1, doble: true, env: .1 });
    cil(g, [5.6, 5.6, 520], M.bronce(), { en: P(352, 28, 30), giro: [0, 0, 90], seg: 24 });
    for (const u of [90, 614]) bola(g, 11, M.bronce(), { en: P(u, 28, 30), seg: 28 });
    for (let i = 0; i < 7; i++) for (const u of [112 + i * 18, 486 + i * 18]) aro(g, [9.5, 1.5], M.bronce(), { en: P(u, 31, 30), giro: [0, 90, 0], seg: 28, lados: 8 });
    cortina(g, 104, 232, 38, 500, 300, false, vino); cortina(g, 478, 602, 38, 500, 300, true, vino); }

    // Pósters, banderín y corcho
    if (alta) { hoja(g, 656, 80, 142, 142, -4); hoja(g, 826, 92, 158, 158, 3); hoja(g, 676, 250, 126, 126, 2.5); }
    else {
        hoja(g, 480, 112, 66, 66, -3.4); hoja(g, 483, 207, 66, 66, 2.6); hoja(g, 479, 302, 66, 66, -1.8);
        const h = hojaDeTemas(g, 'pieza'), cinta = pintura('#f2d886', { r: .7, op: .82 });
        for (const [x, a] of [[-76, 32], [80, -28]]) caja(h, [44, 14, .7], cinta, { en: [x, HOJA.h / 2 - 1, 5.2], giro: [0, 0, a], r: .3 });
        nuestro.bandera(g, { en: P(909, 178, 0), giro: [0, 0, .5] }); nuestro.malvinas(g, { en: P(866, 319, 0), giro: [0, 0, -1.4] });
        nuestro.escarapela(g, { en: P(976, 296, 1), giro: [0, 0, 5], esc: 1.12 }); nuestro.boleto(g, { en: P(1009, 330, 2), giro: [0, 0, 9] });
    }
    if (alta) {
    const ban = lienzo(660, 560, (c, w, h) => { c.clearRect(0, 0, w, h); const t = () => { c.beginPath(); c.moveTo(10, 20); c.lineTo(w - 10, 20); c.lineTo(w / 2, h - 10); c.closePath(); }; c.save(); t(); c.clip(); c.fillStyle = '#75aadb'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f1e6'; c.fillRect(0, 170, w, 180); c.fillStyle = '#f6b40e'; for (let i = 0; i < 16; i++) { c.save(); c.translate(w / 2, 258); c.rotate(i * Math.PI / 8); c.beginPath(); c.moveTo(-7, -30); c.lineTo(0, -66); c.lineTo(7, -30); c.fill(); c.restore(); } c.beginPath(); c.arc(w / 2, 258, 32, 0, 7); c.fill(); letras(c, 'EL AGUANTE', w / 2, 104, 78, { color: '#17233f', familia: 'Mundial86', peso: 400, maximo: 470 }); c.restore(); c.strokeStyle = '#f6b40e'; c.lineWidth = 12; t(); c.stroke(); });
    const mb = pintura('#ffffff', { map: ban, r: .95, bump: tela([12, 10]), doble: true, env: .1 }); mb.alphaTest = .5;
    const gb = grupo(g, { en: P(916, 290, 0), giro: [0, 0, -4] });
    superficie(gb, (a, b) => [(a - .5) * 160, -b * 134, 6 + Math.sin(a * 9 + b * 2) * 2.6 * (.3 + b)], 40, 30, mb); cil(gb, [3, 3, 176], M.bronce(), { en: [0, -4, 9], giro: [0, 0, 90], seg: 16 });
    for (const x of [-88, 88]) bola(gb, 5, M.bronce(), { en: [x, -4, 9], seg: 18 }); tubo(gb, [[-84, -4, 9], [0, 34, 6], [84, -4, 9]], .9, M.blanco(), { pasos: 30 }); bola(gb, 3, M.oro(), { en: [0, 26, 7], seg: 14 });

    const co = grupo(g, { en: P(1064, 312, 0), giro: [0, 0, 1.5] });
    const corcho = puntos(512, 400, (x, y) => { const k = nube(x * .09, y * .09, 4), q2 = ruido(x * .5, y * .5); return [150 + k * 70 + (q2 > .75 ? -46 : 0), 104 + k * 52 + (q2 > .75 ? -36 : 0), 58 + k * 34 + (q2 > .75 ? -22 : 0)]; });
    caja(co, [138, 112, 7], pintura('#ffffff', { map: corcho, bump: corcho, bf: 3, r: .95 }), { en: [0, 0, 4], r: 1 }); for (const [x, y, w, h] of [[0, 58, 148, 8], [0, -58, 148, 8], [-71, 0, 8, 124], [71, 0, 8, 124]]) caja(co, [w, h, 13], marco, { en: [x, y, 6], r: 2 });
    cosas.entrada(co, '00341', { en: [-24, 24, 10], giro: [90, 0, 8], esc: .56 }); cosas.entrada(co, '02277', { en: [30, 2, 10], giro: [90, 0, -7], esc: .56 }, '#75aadb'); cosas.entrada(co, '00986', { en: [-22, -10, 11], giro: [90, 0, -4], esc: .56 }, '#e2725b');
    const foto = (x, y, a, f) => { const q = grupo(co, { en: [x, y, 10], giro: [0, 0, a] }); plano(q, [34, 40], M.papel()); plano(q, [29, 28], pintura('#ffffff', { map: lienzo(116, 112, f), r: .4 }), { en: [0, 3.6, .4], sombra: false }); };
    foto(38, -32, 9, (c, w, h) => { const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#2b1540'); s.addColorStop(1, '#e0567a'); c.fillStyle = s; c.fillRect(0, 0, w, h); c.fillStyle = '#120818'; for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(i * 5, h - 12 - Math.sin(i * 2.3) * 7, 7, 0, 7); c.fill(); c.fillRect(i * 5, h - 40 - (i * 13 % 20), 2.4, 30); } });
    foto(-40, -38, -7, (c, w, h) => { c.fillStyle = '#8fb7d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#4c7a3c'; c.fillRect(0, h * .62, w, h); c.fillStyle = '#e8c39a'; for (const x of [30, 58, 86]) { c.beginPath(); c.arc(x, 46, 11, 0, 7); c.fill(); } ['#c8372d', '#f1ead8', '#21498c'].forEach((k, i) => { c.fillStyle = k; c.fillRect(17 + i * 28, 58, 26, 54); }); c.fillStyle = '#2a1a10'; for (const x of [30, 58, 86]) { c.beginPath(); c.arc(x, 41, 12, 3.1, 6.3); c.fill(); } });
    [[-24, 34, '#d8323c'], [30, 12, '#f2c230'], [-22, 0, '#3f8f6b'], [38, -14, '#3f77ad'], [-40, -20, '#d8323c']].forEach(([x, y, k]) => { cil(co, [2.6, 3.4, 6], pintura(k, { r: .3, laca: .6 }), { en: [x, y, 14], giro: [90, 0, 0], seg: 16 }); });
    }

    // Estante. Más alto en la foto entera, para que asome arriba de la tele
    { const g = grupo(todo, { en: alta ? [0, 0, 0] : [62, 40, 0] });
    caja(g, [348, 14, 92], marco, { en: P(1256, 221, 46), r: 3 });
    for (const u of [1112, 1398]) { caja(g, [9, 58, 5], M.negro(), { en: P(u, 257, 3), r: 1 }); caja(g, [9, 5, 74], M.negro(), { en: P(u, 231, 38), r: 1 }); tubo(g, [P(u, 282, 4), P(u, 262, 22), P(u, 234, 66)], 2.4, M.negro(), { pasos: 24 }); }
    libros(g, 1094, 214, 46, [[17, 78, '#b8402f', 'CANCIONERO', '#f6e7c6'], [13, 88, '#e2b84c', 'EL ETERNAUTA', '#2a1a10'], [20, 74, '#2f6a94', 'RAYUELA'], [12, 82, '#e8dfca', 'MARTÍN FIERRO', '#7a2418'], [18, 69, '#6d3f7e', 'HISTORIA DEL ROCK'], [14, 85, '#2f7a5b', 'MAFALDA'], [16, 76, '#1d1b22', 'FICCIONES', '#e2b84c'], [13, 80, '#cf7a34', 'ACORDES', '#2a1408', -9]]);
    const cs = [['#26304a', '#e2b84c'], ['#a53a3a', '#f1ead8'], ['#ece4d2', '#a53a3a'], ['#c0923a', '#1d1b22'], ['#1d1b22', '#75aadb'], ['#3f8f6b', '#f1ead8']], etiq = cs.map(([a, b], i) => pintura('#ffffff', { map: lienzo(264, 42, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; c.fillRect(10, 9, w - 20, h - 18); letras(c, ['mix verano', 'en vivo 92', 'lentos', 'para el viaje', 'demo', 'grabado de la radio'][i], w / 2, h / 2 + 1, 23, { color: a, familia: 'Caveat Brush', peso: 400 }); }), r: .4 }));
    for (let i = 0; i < 9; i++) for (const k of [0, 1]) { const n = (i * 5 + k * 3) % 6, x = 1289 + (k ? 0 : Math.sin(i * 3) * 2), z = k ? 24 : 66; caja(g, [66, 9.6, 40], pintura(cs[n][0], { r: .35 }), { en: P(x, 208 - i * 10, z), giro: [0, Math.sin(i * 7) * 3, 0], r: 1.4 }); if (!k) plano(g, [63, 8], etiq[n], { en: P(x, 208 - i * 10, z + 20.5), giro: [0, Math.sin(i * 7) * 3, 0], sombra: false }); }
    const co2 = grupo(g, { en: P(1372, 214, 50) }); // la copa del torneo del barrio
    caja(co2, [40, 13, 32], pintura('#1c1a1f', { r: .25, laca: .8 }), { en: [0, 6.5, 0], r: 2 }); caja(co2, [24, 7, 1], M.oro(), { en: [0, 6.5, 16.4], r: .4 }); torno(co2, [[0, 13], [13, 13], [14, 16], [6, 20], [4, 30], [6, 36], [15, 42], [21, 56], [23, 74], [24, 76], [21.6, 76], [19, 57], [0, 44]], M.oro(), { seg: 60 });
    for (const s of [-1, 1]) tubo(co2, [[s * 21, 70, 0], [s * 34, 68, 0], [s * 33, 54, 0], [s * 17, 46, 0]], 1.9, M.oro(), { pasos: 40 });
    // Portarretrato chico y cactus
    const mc = grupo(g, { en: P(1408, 214, 56) }); torno(mc, [[0, 0], [9, 0], [12, 20], [13, 21], [13, 24], [0, 24]], pintura('#c8623a', { r: .85 }), { seg: 40 }); const vc = pintura('#4d8a4a', { r: .7 }); for (const [x, y, a, h] of [[0, 34, 0, 20], [7, 36, -46, 9], [-7, 40, 44, 8]]) pieza(mc, new THREE.CapsuleGeometry(h > 15 ? 6.4 : 3.4, h, 8, 20), vc, { en: [x, y, 0], giro: [0, 0, a] }); }

    // Guitarra colgada
    const uG = alta ? 1512 : 1540; caja(g, [17, 26, 9], marco, { en: P(uG + 2, 18, 5), r: 3 }); for (const s of [-1, 1]) tubo(g, [P(uG + 2 + s * 4, 18, 8), P(uG + 2 + s * 10, 19, 24), P(uG + 2 + s * 10, 12, 34)], 2.8, M.goma(), { pasos: 20 });
    guitarra(g, { en: P(uG, 246, 13), giro: [2, -5, -2.4], esc: .94 });
    // Lucecitas
    lucecitas(g, alta ? [P(604, 34, 14), P(700, 74, 10), P(812, 80, 9), P(930, 74, 10), P(1032, 108, 9), P(1090, 100, 16), P(1180, 86, 20), P(1290, 92, 20), P(1410, 74, 16), P(1480, 40, 10), P(1620, 30, 10)]
        : [P(478, 26, 14), P(600, 58, 14), P(720, 76, 14), P(840, 74, 14), P(960, 58, 14), P(1066, 22, 14), P(1180, 56, 40), P(1310, 62, 60), P(1440, 40, 40), P(1530, 12, 14), P(1640, 30, 14)]);
    // Velador
    const L = alta ? P(1212, 346, 96) : P(1106, 352, 150), ve = grupo(g, { en: L });
    const pant = pintura('#ffcf8c', { r: .9, doble: true, luz: 1.15, map: lienzo(512, 128, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f0c48a'); q.addColorStop(.55, '#ffffff'); q.addColorStop(1, '#ffdba8'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(150,80,20,.16)'; for (let x = 0; x < w; x += 8) { c.lineWidth = 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } }) });
    pieza(ve, new THREE.CylinderGeometry(31, 58, 80, 72, 1, true), pant); aro(ve, [31, 1.8], M.bronce(), { en: [0, 40, 0], giro: [90, 0, 0], seg: 64 }); aro(ve, [58, 1.8], M.bronce(), { en: [0, -40, 0], giro: [90, 0, 0], seg: 72 });
    cil(ve, [3.4, 3.4, 50], M.bronce(), { en: [0, -66, 0], seg: 20 }); tornoSuave(ve, [[6, -84], [16, -92], [32, -120], [30, -150], [22, -170]], pintura('#2f7a7a', { r: .2, laca: 1 }), { seg: 60 }); tubo(ve, [[22, -40, 20], [22, -58, 20], [22, -70, 20]], .7, M.oro()); bola(ve, 2.4, M.oro(), { en: [22, -72, 20], seg: 14 });

    // Biblioteca de la izquierda, con la pelota arriba. En la foto entera, ahí está la ventana
    if (alta) {
    const bi = grupo(g, { en: P(28, 0, 60) }); for (const x of [-80, 66]) caja(bi, [11, 560, 120], marco, { en: [x, -340, 0], r: 2 }); for (const y of [-66, -196, -330]) caja(bi, [150, 11, 118], marco, { en: [-7, y, 0], r: 2 }); caja(bi, [150, 540, 5], pintura('#2a1710', { r: .8 }), { en: [-7, -340, -56], r: 0 });
    pelota(g, 32, { en: P(56, 28.5, 66), giro: [20, 40, 10] });
    const cr = dado(64), pal = ['#c8372d', '#e9b93a', '#21498c', '#f1e9d6', '#17161a', '#3f8f6b', '#d9772f', '#7a3f78', '#9ec4e0', '#4a2a1c']; let x = -72; while (x < 56) { const w = cr(1.6, 3.4); caja(bi, [w - .4, 118 + cr(-2, 3), 100], pintura(pal[Math.floor(cr() * pal.length)], { r: .6 }), { en: [x, -130, 6 + cr(-3, 3)], r: 0 }); x += w; }
    caja(bi, [104, 26, 70], pintura('#e9e5da', { r: .5 }), { en: [-10, -310, 18], r: 4 }); caja(bi, [104, 7, 71], pintura('#b3262b', { r: .5 }), { en: [-10, -306, 18.6], r: 2 }); caja(bi, [44, 32, 9], pintura('#e2b84c', { r: .5 }), { en: [-14, -286, 14], r: 1.5 }); // la consola
    caja(bi, [86, 60, 40], pintura('#7c4a28', { r: .8 }), { en: [-16, -232, 4], r: 2 });
    }

    const luz = iluminar(e, { centro: P(820, 230, 0), alcance: 1050, sesgo: .9 })
        .ambiente({ n: 2, k: .2, eje: [0, .35, 1], color: d => d[0] < 0 ? [.72, .86, 1.5] : [1.15, 1, .95] })
        .punto({ en: [L[0], L[1] + 2, L[2]], k: alta ? 2.1 : 1.35, ref: 190, color: '#ffab55', radio: 9 })
        .punto({ en: [L[0], L[1], L[2] + 120], k: alta ? .52 : .4, ref: 330, color: '#ffb468', radio: 30, sombra: false })
        .foco({ en: [-1100, 760, 1100], a: P(560, 260, 0), k: .3, color: '#9db8ff', radio: 60, angulo: 44 });
    if (!alta) luz.foco({ en: P(700, -420, 1000), a: P(800, 235, 0), k: .44, color: '#ffe0b4', radio: 70, angulo: 15 }); // las lamparitas, sobre la hoja
    reflejos(r, e, { techo: '#2c3450', piso: '#181018', paneles: [{ de: [30, 10, 40], w: 26, h: 26, color: '#ffbc74', k: 6 }, { de: [-50, 40, 30], w: 30, h: 46, color: '#a9c0ff', k: 3 }, { de: [0, 60, 20], w: 60, h: 20, color: '#fff', k: 1.2 }] });
    return { ...camara(e, alta), luz, expo: 1.2, halo: .5, umbral: 1.5, contraste: 1.05, saturacion: 1.06 };
}

// --------------------------------------------------
//  La sala de ensayo
// --------------------------------------------------
// Placas de goma espuma: pirámides, cuñas o maples de huevos
function espuma(g, u, v, lado, paso, alto, tipo, mat) {
    const pos = [], uv = [], n = Math.round(lado / paso), q = (...p) => { pos.push(...p); uv.push(0, 0); };
    if (tipo === 'maple') { superficie(g, (a, b) => { const s = Math.abs(Math.sin(a * n * Math.PI / 1.0) * Math.sin(b * n * Math.PI / 1.0)); return P(u + a * lado, v + b * lado, 2 + Math.pow(s, .7) * alto); }, n * 9, n * 9, mat); return; }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = u + i * paso, y = v + j * paso, a = P(x, y, 1), b = P(x + paso, y, 1), c = P(x + paso, y + paso, 1), d = P(x, y + paso, 1);
        if (tipo === 'cunas') { const m = P(x, y + paso / 2, alto), o = P(x + paso, y + paso / 2, alto); q(...a); q(...m); q(...b); q(...b); q(...m); q(...o); q(...m); q(...d); q(...o); q(...o); q(...d); q(...c); }
        else { const m = P(x + paso / 2, y + paso / 2, alto); for (const [k, l] of [[a, b], [b, c], [c, d], [d, a]]) { q(...k); q(...m); q(...l); } }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    pieza(g, geo, mat);
}

// Haz de luz en el humo
function haz(g, de, a, r1, r2, color, k) {
    const A3 = new THREE.Vector3(...de), B3 = new THREE.Vector3(...a), largo = A3.distanceTo(B3);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, map: lienzo(64, 256, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff'); q.addColorStop(.25, '#777'); q.addColorStop(.6, '#2a2a2a'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, w, h); }) });
    for (const e of [1, .8, .58, .36]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1 * e, r2 * e, largo, 48, 1, true), m); c.position.copy(A3).lerp(B3, .5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), B3.clone().sub(A3).normalize()); c.renderOrder = 5; g.add(c); }
}

function reflector(g, u, v, z, giro, color) {
    const p = grupo(g, { en: P(u, v, z), giro }), n = pintura('#1d1b20', { r: .45, m: .5 });
    torno(p, [[0, 30], [15, 28], [21, 18], [22, -8], [27, -30], [25, -30], [20, -8], [0, -6]], n, { seg: 48 }); disco(p, 23.5, brilla(color, 3.2), { en: [0, -25, 0], giro: [90, 0, 0] });
    for (let i = 0; i < 3; i++) aro(p, [22.6, .9], M.mate(), { en: [0, 14 - i * 6, 0], giro: [90, 0, 0], seg: 48, lados: 8 }); tubo(p, [[-26, 0, 0], [-30, 22, 0], [-24, 44, 0], [24, 44, 0], [30, 22, 0], [26, 0, 0]], 2.4, n, { pasos: 60, tension: .2 });
}

function equipoDeGuitarra(g, u, v) {
    const cue = M.cuerina(), viv = pintura('#d9d0ba', { r: .6 }), metal = M.acero();
    const tramado = lienzo(512, 512, (c, w, h) => { c.fillStyle = '#19171b'; c.fillRect(0, 0, w, h); for (const [x, y] of [[.27, .27], [.73, .27], [.27, .73], [.73, .73]]) { const q = c.createRadialGradient(x * w, y * h, 20, x * w, y * h, 118); q.addColorStop(0, '#2e2a30'); q.addColorStop(.3, '#0c0b0d'); q.addColorStop(.9, '#0f0d10'); q.addColorStop(1, '#19171b'); c.fillStyle = q; c.beginPath(); c.arc(x * w, y * h, 120, 0, 7); c.fill(); } for (let i = 0; i < w; i += 4) { c.fillStyle = 'rgba(230,205,160,.16)'; c.fillRect(i, 0, 1, h); c.fillRect(0, i, w, 1); } });
    const b = grupo(g, { en: P(u + 135, v + 86 + 140, 70) }); // bafle
    caja(b, [270, 280, 130], cue, { r: 7 }); caja(b, [250, 260, 4], M.mate(), { en: [0, 0, 64.4], r: 2 }); plano(b, [242, 252], pintura('#ffffff', { map: tramado, r: .9, bump: tela([44, 44]), bf: 1 }), { en: [0, 0, 67], sombra: false });
    for (const [x, y, w, h] of [[0, 127, 246, 2.6], [0, -127, 246, 2.6], [-122, 0, 2.6, 256], [122, 0, 2.6, 256]]) caja(b, [w, h, 3], viv, { en: [x, y, 67.4], r: 1 });
    const c = grupo(g, { en: P(u + 135, v + 41, 62) }); // cabezal
    caja(c, [270, 82, 112], cue, { r: 7 }); plano(c, [242, 34], pintura('#ffffff', { map: tramado, r: .9 }), { en: [0, 17, 56.6], sombra: false }); for (const y of [35, -1]) caja(c, [246, 2.2, 2], viv, { en: [0, y, 57], r: .8 });
    const panel = lienzo(1024, 118, (x, w, h) => { const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#e8c77c'); q.addColorStop(.5, '#c79a45'); q.addColorStop(1, '#a87a2d'); x.fillStyle = q; x.fillRect(0, 0, w, h); ['GRAVE', 'MEDIO', 'AGUDO', 'BRILLO', 'VOLUMEN', 'MUGRE', 'REVERB'].forEach((s, i) => letras(x, s, 196 + i * 102, h - 14, 17, { color: '#1c130a', peso: 800 })); letras(x, 'ENTRADA', 62, h - 14, 17, { color: '#1c130a', peso: 800 }); });
    plano(c, [242, 28], pintura('#ffffff', { map: panel, m: .5, r: .35, env: 1 }), { en: [0, -19, 56.8], sombra: false });
    for (let i = 0; i < 7; i++) cosas.perilla(c, { en: [-75 + i * 24.1, -16, 57], giro: [90, 0, 0] }, 7.4); for (const x of [-113, -99]) { cil(c, [4.4, 4.4, 3], metal, { en: [x, -16, 57.6], giro: [90, 0, 0], seg: 6 }); cil(c, [2.2, 2.2, 3.2], M.goma(), { en: [x, -16, 57.8], giro: [90, 0, 0], seg: 16 }); }
    cil(c, [5, 5, 3], metal, { en: [106, -16, 57.4], giro: [90, 0, 0], seg: 20 }); bola(c, 4, brilla('#ff2d1c', 3), { en: [106, -16, 59.4], seg: 18 });
    const pl = lienzo(512, 128, (x, w, h) => { x.fillStyle = '#121014'; x.fillRect(0, 0, w, h); letras(x, 'ROCKIFY', w / 2, h / 2 + 6, 104, { color: '#f3ecda', familia: 'Mundial86', peso: 400, maximo: w - 40 }); }); caja(c, [84, 21, 2.6], M.cromo(), { en: [-66, 17, 57.6], r: 1.2 }); plano(c, [80, 17.4], pintura('#ffffff', { map: pl, r: .3 }), { en: [-66, 17, 59.1], sombra: false });
    tubo(c, [[-52, 41, 0], [-44, 53, 0], [44, 53, 0], [52, 41, 0]], 5, M.goma(), { pasos: 40, tension: .1 }); for (const x of [-54, 54]) caja(c, [18, 4, 18], metal, { en: [x, 42, 0], r: 1.6 });
    for (const [q, w, h, z] of [[b, 135, 140, 65], [c, 135, 41, 56]]) for (const x of [-1, 1]) for (const y of [-1, 1]) bola(q, 9, metal, { en: [x * (w - 5), y * (h - 5), z - 5], seg: 20 });
}

function platillo(g, u, v, z, r, giro = [0, 0, 0], tono = '#f0b84e') {
    const vetas = puntos(16, 512, (x, y) => { const k = 128 + (ruido(1, y * .9) - .5) * 200; return [k, k, k]; }, { gris: true }), p = grupo(g, { en: P(u, v, z), giro });
    torno(p, [[0, r * .13], [r * .06, r * .13], [r * .14, r * .09], [r * .19, r * .035], [r * .3, r * .02], [r * .7, -r * .02], [r, -r * .07], [r, -r * .078], [r * .7, -r * .03], [r * .2, r * .02]], pintura(tono, { m: .55, r: .36, bump: vetas, bf: 1.4, env: 2.2 }), { seg: 110 });
    cil(p, [r * .045 + 1.6, r * .045 + 1.6, 5], pintura('#a5322c', { r: .9 }), { en: [0, r * .15, 0], seg: 20 }); caja(p, [11, 4, 3], M.cromo(), { en: [0, r * .15 + 7, 0], r: 1.4 }); cil(p, [2, 2, 16], M.cromo(), { en: [0, r * .15 + 4, 0], seg: 14 });
}

function bateria(g) {
    const chispa = puntos(512, 512, (x, y) => { const k = ruido(x * .9, y * .9), q = k > .86 ? 1.75 : k > .72 ? 1.25 : .86; return [190 * q, 26 * q, 36 * q]; }, { rep: [4, 2] }), casco = pintura('#ffffff', { map: chispa, r: .28, m: .25, laca: 1, env: .8 }), cr = M.cromo(), par = pintura('#efeae0', { r: .7, env: .2 });
    const tambor = (u, v, z, r, h, giro, lugs = 8, mat = casco) => {
        const t = grupo(g, { en: P(u, v, z), giro }); cil(t, [r, r, h], mat, { seg: 90, hueco: true }); disco(t, r + 1, par, { en: [0, h / 2 + 3, 0], giro: [-90, 0, 0] }); disco(t, r + 1, par, { en: [0, -h / 2 - 3, 0], giro: [90, 0, 0] });
        for (const s of [-1, 1]) torno(t, [[r, 0], [r + 3.6, 0], [r + 4.4, 2], [r + 4.4, 9], [r + 6.6, 10], [r + 6.6, 11.6], [r + 2.4, 11.6], [r, 0]], cr, { en: [0, s * (h / 2 - 5), 0], esc: [1, s, 1], seg: 90 });
        for (let i = 0; i < lugs; i++) { const a = (i + .5) / lugs * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); caja(t, [7, Math.min(30, h * .4), 9], cr, { en: [x * (r + 4), 0, y * (r + 4)], giro: [0, -a * 57.3, 0], r: 2.6 }); cil(t, [1.3, 1.3, h - 6], cr, { en: [x * (r + 6), 0, y * (r + 6)], seg: 10 }); }
        return t;
    };
    // bombo: el parche queda liso porque ahí la página escribe el nombre
    const R = 122, bo = grupo(g, { en: P(1300, 392, 100), giro: [90, 0, 0] }); cil(bo, [R, R, 130], casco, { seg: 120, hueco: true }); disco(bo, R, pintura('#f3efe6', { r: .6, env: .2 }), { en: [0, 70, 0], giro: [-90, 0, 0], seg: 120 });
    const aroB = pintura('#7d141d', { r: .25, laca: 1 }); torno(bo, [[R, 58], [R + 9, 58], [R + 10, 60], [R + 10, 78], [R + 8, 80], [R + 1, 80], [R, 78], [R, 58]], aroB, { seg: 120 }); aro(bo, [R - 13, 1.4], M.mate(), { en: [0, 70.4, 0], giro: [90, 0, 0], seg: 120, lados: 6 });
    for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); caja(bo, [15, 24, 11], cr, { en: [x * (R + 7), 70, y * (R + 7)], giro: [0, -a * 57.3, 0], r: 3 }); cil(bo, [1.8, 1.8, 90], cr, { en: [x * (R + 14), 24, y * (R + 14)], seg: 12 }); caja(bo, [12, 30, 13], cr, { en: [x * (R + 5), -8, y * (R + 5)], giro: [0, -a * 57.3, 0], r: 3 }); }
    // tones con su soporte
    tambor(1222, 208, 96, 56, 72, [-13, 0, 4]); tambor(1374, 204, 96, 62, 78, [-13, 0, -4]);
    cil(g, [6, 6, 60], cr, { en: P(1298, 246, 84), seg: 28 }); caja(g, [24, 15, 18], cr, { en: P(1298, 222, 84), r: 4 }); for (const s of [-1, 1]) tubo(g, [P(1298, 222, 84), P(1298 + s * 14, 214, 84), P(1298 + s * 30, 212, 90)], 4.4, cr, { pasos: 20 });
    tambor(1494, 362, 90, 78, 132, [-3, 0, 0], 8); for (const x of [-80, 0, 80]) cil(g, [3.2, 3.2, 230], cr, { en: P(1494 + x, 400, x ? 90 : 176), seg: 16 });
    tambor(1134, 322, 118, 66, 40, [-6, 0, 0], 10, pintura('#cfccd4', { m: 1, r: .28 }));
    // platillos y soportes
    const pie = (u1, v1, u2, v2, z) => { cil(g, [3.4, 3.4, 420], cr, { en: P(u1, v1 + 210, z), seg: 18 }); tubo(g, [P(u1, v1 + 6, z), P(u2, v2, z)], 2.8, cr, { pasos: 4 }); caja(g, [10, 14, 12], cr, { en: P(u1, v1 + 6, z), r: 3 }); };
    platillo(g, 1070, 246, 110, 68, [2, 0, -2]); platillo(g, 1070, 253, 110, 68, [178, 0, -2]); cil(g, [2.4, 2.4, 330], cr, { en: P(1070, 380, 110), seg: 14 }); cil(g, [4.4, 4.4, 250], cr, { en: P(1070, 430, 110), seg: 18 });
    platillo(g, 1158, 116, 60, 88, [9, 0, -11]); pie(1106, 190, 1158, 122, 60); platillo(g, 1500, 138, 60, 104, [8, 0, 9], '#e8ab44'); pie(1562, 214, 1500, 146, 60); platillo(g, 1300, 126, 40, 46, [14, 0, 0], '#e3b456'); pie(1300, 180, 1300, 130, 40);
}

function microfono(g, u, v, z, giro) {
    const m = grupo(g, { en: P(u, v, z), giro }), malla = lienzo(512, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#000'; for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 4; x < w; x += 8) c.fillRect(x, y, 5, 5); }, { gris: true });
    bola(m, 13.5, pintura('#b9b7bf', { m: .9, r: .4, bump: malla, bf: 3 }), { en: [0, 10, 0], seg: 48 }); cil(m, [13.8, 13.8, 3.4], M.cromo(), { en: [0, 8, 0], seg: 48 });
    torno(m, [[12.6, 2], [12.8, -2], [9.5, -12], [7.4, -62], [6.6, -66], [0, -66]], M.mate(), { seg: 44 }); torno(m, [[9.8, -24], [11.6, -26], [10.6, -44], [8.6, -44]], M.goma(), { seg: 40 });
}

function ensayo(e, r, alta) {
    OJO = 190; D = 1900;
    const g = grupo(e); plano(g, [1900, 700], pintura('#141218', { r: 1 }), { en: P(800, 300, 0) });
    const carb = pintura('#2c2932', { r: .96, env: .05 }), bordo = pintura('#3b1a23', { r: .96, env: .05 }), carton = pintura('#5e5246', { r: .98, env: .05, bump: grano([4, 4], .5), bf: 1.4 }), q = dado(33);
    for (let i = -1; i < 14; i++) for (let j = 0; j < 5; j++) { const s = (i * 7 + j * 5 + 21) % 9, u = i * 126 - 20, v = 6 + j * 126; if (s === 4 || s === 8) espuma(g, u + 2, v + 2, 122, 20.33, 15, 'maple', carton); else espuma(g, u + 1.5, v + 1.5, 123, s % 2 ? 24.6 : 30.75, s % 2 ? 20 : 25, s % 2 ? 'cunas' : 'piramides', (i + j) % 2 ? carb : bordo); }
    // Parrilla de luces
    const uFoco = alta ? 330 : 532;
    for (const v of [2, 20]) cil(g, [4, 4, 1900], pintura('#2a272e', { m: .7, r: .4 }), { en: P(800, v, 190), giro: [0, 0, 90], seg: 20 }); for (let x = -60; x < 1700; x += 40) tubo(g, [P(x, 2, 190), P(x + 20, 20, 190), P(x + 40, 2, 190)], 1.8, M.mate(), { pasos: 2, tension: 0 });
    const uF2 = alta ? 1230 : 1080, uF3 = alta ? 1420 : 1530; reflector(g, uFoco, 52, 190, [6, 0, 14], '#ff4a36'); reflector(g, uF2, alta ? 48 : 52, 190, [8, 0, alta ? -8 : -14], '#ff5a3c'); reflector(g, uF3, 50, 190, [4, 0, 12], '#5b7dff'); reflector(g, 80, 50, 190, [4, 0, -10], '#5b7dff');
    // Cartel "en el aire", apagado: lo prende la página cuando suena
    const uAire = alta ? 800 : 1312, vAire = alta ? 204 : 84, zVarilla = alta ? 24 : 40, uNeon = alta ? 800 : 373, vNeon = alta ? 112 : 108, wNeon = alta ? 180 : 152;
    for (const u of [uAire - 100, uAire + 100]) tubo(g, [P(u, 0, zVarilla), P(u, vAire - 38, zVarilla)], 1.6, M.acero(), { pasos: 2 });
    caja(g, [272, 80, 40], pintura('#17141a', { r: .4, laca: .3 }), { en: P(uAire, vAire, 38), r: 8 }); caja(g, [250, 58, 4], pintura('#4a1310', { r: .2, laca: .8 }), { en: P(uAire, vAire, 58), r: 3 });
    for (const x of [-129, 129]) for (const y of [-33, 33]) cil(g, [2.6, 2.6, 2], M.acero(), { en: [uAire - 800 + x, OJO - vAire + y, 58.6], giro: [90, 0, 0], seg: 16 });
    equipoDeGuitarra(g, -34, 122);
    // Placa del neón con el nombre
    caja(g, [wNeon * 2, 78, 8], pintura('#0c0a0f', { r: .12, laca: 1, env: .8 }), { en: P(uNeon, vNeon, 34), r: 4 }); for (const x of [uNeon - wNeon + 14, uNeon + wNeon - 14]) for (const y of [vNeon - 30, vNeon + 30]) cil(g, [3.4, 3.4, 12], M.cromo(), { en: P(x, y, 36), giro: [90, 0, 0], seg: 18 }); tubo(g, [P(uNeon + wNeon - 6, vNeon + 12, 30), P(uNeon + wNeon + 18, vNeon - 8, 20), P(uNeon + wNeon + 26, 40, 24), P(uNeon + wNeon + 30, 0, 24)], 1.8, M.goma(), { pasos: 40 });
    // La lista de temas pegada con cinta: los títulos los escribe la página
    if (!alta) { // en la foto entera va sobre una tabla: en la goma espuma no se pega nada
        caja(g, [HOJA.w + 24, HOJA.h + 24, 12], pintura('#3a2a1e', { r: .75, bump: grano([6, 3], .5), bf: 1.6 }), { en: P(HOJA.u + HOJA.w / 2, HOJA.v + HOJA.h / 2, 22), r: 2 });
        const h = hojaDeTemas(g, 'ensayo', 29.4), gris = pintura('#2b2930', { r: .74, bump: tela([5, 2]) }); for (const [x, y, a] of [[-92, 113, 41], [91, 114, -38], [-93, -112, -43], [92, -113, 40]]) caja(h, [46, 15, .8], gris, { en: [x, y, 38], giro: [0, 0, a], r: .3 });
        for (const u of [828, 984]) tubo(g, [P(u, 0, 40), P(u, 112, 40)], 1, M.acero(), { pasos: 2 }); nuestro.cartelFileteado(g, { en: P(906, 178, 40), esc: .77 });
        caja(g, [250, 130, 96], pintura('#1b181d', { r: .8, bump: grano([5, 3], .5), bf: 2 }), { en: P(884, 456, 70), r: 5 }); nuestro.bomboLeguero(g, { en: P(878, 390, 74), giro: [0, 24, 0], esc: 1.06 });
    } else { hoja(g, 664, 226, 132, 178, -3, 27); for (const [u, v, a] of [[668, 226, 40], [790, 222, -38], [796, 404, 42]]) caja(g, [40, 15, .7], pintura('#3a3840', { r: .8, bump: tela([5, 2]) }), { en: P(u, v, 34), giro: [0, 0, a], r: .3 }); }
    // Micrófono con jirafa
    const cr = M.cromo(), pieDeMicro = grupo(g, { en: alta ? [0, 0, 0] : [224, 18, -40] }); { const g = pieDeMicro; cil(g, [4, 4, 330], cr, { en: P(862, 470, 130), seg: 22 }); cil(g, [7, 7, 26], M.mate(), { en: P(862, 318, 130), seg: 28 }); caja(g, [16, 18, 16], M.mate(), { en: P(862, 300, 130), r: 4 }); tubo(g, [P(918, 352, 130), P(812, 254, 130)], 3, cr, { pasos: 3 }); cil(g, [7, 7, 26], M.goma(), { en: P(916, 350, 130), giro: [0, 0, 47], seg: 24 });
    microfono(g, 812, 248, 132, [0, 0, 62]); tubo(g, [P(864, 278, 134), P(880, 300, 138), P(872, 340, 140), P(878, 400, 140), P(870, 480, 140)], 2.4, M.goma(), { pasos: 60 }); }
    guitarra(g, { en: alta ? P(974, 424, 70) : P(518, 396, 50), giro: [-7, 6, 1.5], esc: .96 }, { color: '#e8dcc0', golpeador: '#8f2a22' });
    bateria(grupo(g, { en: [alta ? 0 : 66, 0, 0] }));
    // Cables colgados
    for (const [u, c, n] of [[alta ? 1016 : 1092, '#101014', 9], [1590, '#c8372d', 7]]) { cil(g, [3, 3, 34], M.acero(), { en: P(u, 128, 34), giro: [90, 0, 0], seg: 16 }); for (let i = 0; i < n; i++) pieza(g, new THREE.TorusGeometry(24 + (i % 3) * 2.6, 2.4, 8, 60), pintura(c, { r: .6 }), { en: P(u + Math.sin(i * 2) * 2, 162 + (i % 4) * 2, 24 + i * 2.2), giro: [0, 0, i * 17], esc: [.8, 1.32, 1] }); }

    haz(g, P(uFoco, 78, 190), P(uFoco + 230, 640, 120), 24, 190, '#ff3a2c', .05); haz(g, P(uF2, 74, 190), P(uF2 - (alta ? 140 : 230), 640, 120), 24, 190, '#ff4a30', .05); haz(g, P(uF3, 76, 190), P(uF3 + (alta ? 140 : -130), 640, 120), 24, 170, '#4a6cff', .075); haz(g, P(80, 76, 190), P(-60, 640, 120), 24, 170, '#4a6cff', .075);
    const luz = iluminar(e, { centro: P(820, 260, 40), alcance: 1050, sesgo: .9 })
        .ambiente({ n: 2, k: .17, eje: [0, .4, 1], color: d => d[0] < -.25 ? [.6, .72, 1.7] : d[0] > .35 ? [.62, .74, 1.7] : [1.5, .8, .82] })
        .foco({ en: P(800, -340, 560), a: P(800, 210, 0), k: .62, color: '#ff5a44', radio: 40, angulo: 44 })
        .foco({ en: P(-120, -160, 620), a: P(150, 260, 0), k: .85, color: '#5a7dff', radio: 40, angulo: 38 })
        .foco({ en: P(1740, -200, 560), a: P(1470, 260, 60), k: .8, color: '#5a7dff', radio: 40, angulo: 36 })
        .foco({ en: P(1080, -420, 900), a: P(1300, 270, 100), k: .85, color: '#ffe2c4', radio: 46, angulo: 19 })
        .foco({ en: P(560, -300, 900), a: P(790, alta ? 310 : 250, 40), k: alta ? .5 : .68, color: '#ffe8d2', radio: 46, angulo: alta ? 15 : 17 });
    reflejos(r, e, { techo: '#2c1620', piso: '#0c0a10', paneles: [{ de: [0, 60, 26], w: 70, h: 16, color: '#ff4a38', k: 8 }, { de: [-60, 26, 30], w: 16, h: 50, color: '#5a7dff', k: 6 }, { de: [60, 26, 30], w: 16, h: 50, color: '#5a7dff', k: 6 }, { de: [16, 34, 60], w: 26, h: 18, color: '#fff2e2', k: 7 }] });
    return { ...camara(e, alta), luz, expo: 1.32, halo: .5, umbral: 1.6, contraste: 1.06, saturacion: 1.05 };
}

// --------------------------------------------------
//  La terraza: atardecer porteño, el trapo y la ropa tendida
// --------------------------------------------------
const mezcla = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const escalon = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const SOL = [1086, 326];

function cieloDeTarde() {
    const tono = rampa(['#232556', '#3f2f72', '#73427f', '#b9567c', '#ec7f62', '#ffb267', '#ffd58c']);
    return puntos(1600, 560, (x, y) => {
        let c = tono(Math.pow(Math.min(1, y / 470), 1.12));
        const dx = (x - SOL[0]) / 560, dy = (y - SOL[1]) / 250, halo = Math.exp(-(dx * dx + dy * dy) * 1.7), cerca = Math.hypot(x - SOL[0], y - SOL[1]);
        c = [c[0] + 78 * halo, c[1] + 74 * halo, c[2] + 18 * halo];
        const f = (a, b) => nube(a * .0042 + nube(a * .011, b * .03, 3) * 1.1, b * .0175 + 3, 5), n = f(x, y), abajo = f(x, y + 9);
        const d = escalon(.5, .7, n) * (.95 - .35 * escalon(300, 470, y)), l = Math.max(0, Math.min(1, .5 + (n - abajo) * 5.5 + halo * .35));
        c = mezcla(c, mezcla([92, 58, 112], [255, 172, 128], l), d * .82);
        if (cerca < 34) c = mezcla(c, [255, 246, 214], escalon(34, 29, cerca));
        return c.map(v => Math.max(0, Math.min(255, v)));
    });
}

// Un edificio: el frente con sus ventanas y, si está cerca, balcones y cosas en la azotea
function edificio(g, r, { u, w, v, z, color, bruma = 0, luz = .3, piso = 17, cerca = false }) {
    const k = (D - z) / D, W = w * k, alto = 330, H = alto * k, e = cerca ? 4 : 2.4, base = mezcla(color, [214, 120, 118], bruma);
    const gris = (c, x) => `rgb(${c.map(n => Math.round(Math.max(0, Math.min(255, n * x)))).join()})`, tipo = r(), hueco = r(12, 17), an = hueco * (tipo > .6 ? .72 : .5), al = piso * .56, prendidas = [];
    const frente = lienzo(Math.round(w * e), Math.round(alto * e), (c, a, b) => {
        c.scale(e, e); c.fillStyle = gris(base, 1); c.fillRect(0, 0, w, alto);
        for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(20,8,30,${r(.01, .06)})`; c.fillRect(r(0, w), r(-10, 60), r(1, 4), r(40, 260)); }
        c.fillStyle = gris(base, 1.16); c.fillRect(0, 0, w, 3); c.fillStyle = gris(base, .72); c.fillRect(0, 3, w, 1.4);
        for (let y = 11; y < alto - piso; y += piso) {
            if (tipo > .35) { c.fillStyle = gris(base, .84); c.fillRect(0, y + al + 3.4, w, 1.3); c.fillStyle = gris(base, 1.1); c.fillRect(0, y + al + 2.2, w, 1.2); }
            for (let x = 7; x + an < w - 5; x += hueco) {
                const on = r() < luz; c.fillStyle = gris(base, 1.2); c.fillRect(x - .8, y - .8, an + 1.6, al + 1.6); c.fillStyle = on ? '#ffcf86' : gris(base, .42 + r(0, .14)); c.fillRect(x, y, an, al);
                if (on) prendidas.push([x, y, r(.55, 1), r() > .84]); else if (r() > .45) { c.fillStyle = gris(base, .92); c.fillRect(x, y, an, al * r(.2, .95)); for (let q = 1; q < al; q += 1.5) { c.fillStyle = 'rgba(20,8,30,.12)'; c.fillRect(x, y + q, an, .5); } }
                c.fillStyle = gris(base, .7); c.fillRect(x + an / 2 - .3, y, .6, al);
            }
        }
    });
    const luces = lienzo(Math.round(w * e), Math.round(alto * e), c => { c.scale(e, e); c.fillStyle = '#000'; c.fillRect(0, 0, w, alto); prendidas.forEach(([x, y, f, frio]) => { c.globalAlpha = f; c.fillStyle = frio ? '#a9d4ff' : '#ffc070'; c.fillRect(x, y, an, al); c.globalAlpha = 1; c.fillStyle = 'rgba(40,16,10,.6)'; c.fillRect(x + an / 2 - .3, y, .6, al); if (f > .8) c.fillRect(x, y, an, al * .3); }); });
    const m = pintura('#ffffff', { map: frente, r: .9, env: .1 }); m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = luces; m.emissiveIntensity = 1.15;
    const liso = pintura(gris(base, .96), { r: .92, env: .1 }), b = grupo(g, { en: lejos(u + w / 2, v, z), esc: k }), Y = -alto / 2;
    caja(b, [w, alto, 70], liso, { en: [0, Y, -35.2], r: 0 }); plano(b, [w, alto], m, { en: [0, Y, .2], sombra: false });
    caja(b, [w + 2.4, 3.4, 74], liso, { en: [0, .6, -35], r: .6 });
    if (r() > .3) { const a = w * r(.24, .44), x = r(-.24, .24) * w, h = r(14, 26); caja(b, [a, h, 34], liso, { en: [x, h / 2, -34], r: .5 }); if (r() > .5) { cil(b, [a * .26, a * .26, 13], liso, { en: [x, h + 8, -34], seg: 24 }); cil(b, [1, a * .28, 4], liso, { en: [x, h + 16, -34], seg: 24 }); } }
    const fierro = pintura('#33203c', { r: .7 });
    for (let i = 0, n = cerca ? 3 : 1; i < n; i++) if (r() > .35) { const x = r(-.44, .44) * w, h = r(16, 44); cil(b, [.5, .5, h], fierro, { en: [x, h / 2, -12], seg: 6 }); for (let q = 0; q < 4; q++) caja(b, [13 - q * 2.2, .7, .7], fierro, { en: [x, h - 2 - q * 3.4, -12], r: 0 }); }
    if (!cerca) return;
    if (tipo > .5) { const bw = Math.min(w * .42, 34), x = (r() > .5 ? 1 : -1) * (w / 2 - bw / 2 - 5), baranda = pintura('#3d2745', { r: .6 }); for (let y = 11 + al + 3; y < 190; y += piso) { caja(b, [bw, 1.8, 9], liso, { en: [x, -y, 4.4], r: .3 }); caja(b, [bw, .8, .8], baranda, { en: [x, -y + 7, 8.4], r: 0 }); for (let q = 0; q <= bw; q += 2.4) caja(b, [.45, 7, .45], baranda, { en: [x - bw / 2 + q, -y + 3.6, 8.4], r: 0 }); if (r() > .6) bola(b, 3.2, pintura('#3f5b3a', { r: .9 }), { en: [x + r(-.3, .3) * bw, -y + 4, 5.6], seg: 10, esc: [1.5, 1, 1] }); } }
    for (let i = 0; i < 5; i++) if (r() > .45) caja(b, [6.4, 4.2, 4], pintura('#c9b4b4', { r: .6 }), { en: [r(-.4, .4) * w, -r(20, 150), 2], r: .5 });
}

function gato(p, op) { // de espaldas, mirando la ciudad
    const g = grupo(p, op), m = pintura('#1b151c', { r: .7, env: .5 });
    tornoSuave(g, [[0, 0], [23, 0], [28.5, 11], [26, 30], [17.5, 50], [11.5, 62], [0, 70]], m, { esc: [1, 1, .86], seg: 48 });
    for (const s of [-1, 1]) { bola(g, 13, m, { en: [s * 13, 9, 4], esc: [.9, .8, 1.15], seg: 24 }); pieza(g, new THREE.ConeGeometry(6.4, 13, 20), m, { en: [s * 8.4, 86.5, -1], giro: [8, 0, -s * 15], esc: [1, 1, .55] }); }
    bola(g, 14.4, m, { en: [0, 73, -1], esc: [1.1, .92, 1], seg: 36 });
    tubo(g, [[9, 6, 18], [24, 3, 24], [35, -8, 27], [35, -26, 27], [27, -40, 27], [32, -52, 27], [41, -53, 27]], 3.7, m, { pasos: 70, lados: 14 }); bola(g, 3.7, m, { en: [41, -53, 27], seg: 16 });
}

const REMERA = c => { c.beginPath(); c.moveTo(140, 20); c.lineTo(34, 66); c.lineTo(6, 168); c.lineTo(76, 190); c.lineTo(98, 142); c.lineTo(98, 404); c.lineTo(342, 404); c.lineTo(342, 142); c.lineTo(364, 190); c.lineTo(434, 168); c.lineTo(406, 66); c.lineTo(300, 20); c.quadraticCurveTo(220, 74, 140, 20); c.closePath(); };
function tendido(g, u, v, z, w, h, giro, semilla, forma, dibujar) {
    const t = lienzo(440, 420, (c, a, b) => { c.clearRect(0, 0, a, b); c.save(); forma(c); c.clip(); dibujar(c, a, b); c.restore(); c.strokeStyle = 'rgba(30,14,36,.28)'; c.lineWidth = 5; forma(c); c.stroke(); });
    const m = pintura('#ffffff', { map: t, r: .92, bump: tela([16, 16]), doble: true, env: .1 }); m.alphaTest = .5;
    superficie(g, (a, b) => [(a - .5) * w + Math.sin(b * 3 + semilla) * 3 * b, -b * h, Math.sin(a * 8 + semilla) * 5 * (.35 + b) + Math.sin(a * 17 + b * 4 + semilla) * 1.8 + b * b * 15], 60, 40, m, { en: P(u, v, z), giro: [0, 0, giro] });
    for (const s of [-1, 1]) caja(g, [3.6, 12, 5], pintura(['#e9b93a', '#c8372d', '#3f77ad'][(semilla + (s > 0 ? 1 : 0)) % 3], { r: .5 }), { en: P(u + s * w * .2, v - 1, z + 1), r: 1 });
}

const cemento = (rep = [8, 1]) => pintura('#d8b9a4', { r: .92, bump: grano(rep, .35, 120), bf: 3, env: .1 });
function ladrillos(rep) {
    const mapa = lienzo(1024, 512, (c, w, h) => { const r = dado(1010); c.fillStyle = '#8d7468'; c.fillRect(0, 0, w, h); for (let y = 0, k = 0; y < h; y += 32, k++) for (let x = -(k % 2) * 42.66; x < w; x += 85.33) { const j = r(-20, 20); c.fillStyle = `rgb(${166 + j},${84 + j * .8},${64 + j * .6})`; c.fillRect(x + 2.5, y + 2.5, 80.3, 27); c.fillStyle = `rgba(50,20,20,${r(0, .16)})`; c.fillRect(x + 2.5, y + 2.5, 80.3, r(4, 27)); } }, { rep });
    const alto = lienzo(1024, 512, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#ddd'; for (let y = 0, k = 0; y < h; y += 32, k++) for (let x = -(k % 2) * 42.66; x < w; x += 85.33) c.fillRect(x + 3, y + 3, 79, 26); }, { rep, gris: true });
    return pintura('#ffffff', { map: mapa, bump: alto, bf: 4, r: .92, env: .1 });
}

function terraza(e, r, alta) {
    OJO = 330; D = 2400;
    const g = grupo(e), todo = g, q = dado(2001), Z = -5200, kz = (D - Z) / D;
    const fondo = new THREE.MeshBasicMaterial({ map: cieloDeTarde(), color: new THREE.Color(1.12, 1.08, 1.08) }); plano(g, [1600 * kz, 560 * kz], fondo, { en: lejos(800, 280, Z), sombra: false });
    // La ciudad, de lejos a cerca
    for (let u = -20; u < 1620;) { const w = q(34, 70), alto = q(56, 150) - (Math.abs(u - SOL[0]) < 120 ? 50 : 0); edificio(g, q, { u, w, v: 452 - alto, z: -4200, color: [150, 84, 126], bruma: .52, luz: .1, piso: 11 }); u += w + q(-3, 7); }
    const ob = grupo(g, { en: lejos(alta ? 800 : 862, 470, -3300), esc: (D + 3300) / D }), piedra = pintura('#f0d2bd', { r: .8, env: .2 }); // el Obelisco
    pieza(ob, new THREE.CylinderGeometry(11.6, 19, 268, 4, 1), piedra, { en: [0, 134, 0], giro: [0, 71, 0] }); pieza(ob, new THREE.CylinderGeometry(.4, 11.6, 30, 4, 1), piedra, { en: [0, 283, 0], giro: [0, 71, 0] }); for (const [x, z, a] of [[-3.1, 7.7, -26], [7.7, 3.1, 64]]) caja(ob, [3.2, 6, 1.4], pintura('#5c3350', { r: .8 }), { en: [x, 258, z], giro: [0, a, 0], r: 0 });
    for (let u = -30; u < 1630;) { const w = q(46, 86), alto = q(60, 176) - (Math.abs(u + w / 2 - (alta ? 800 : 862)) < 74 ? 96 : 0) - (Math.abs(u - SOL[0]) < 110 ? 74 : 0); edificio(g, q, { u, w, v: 462 - Math.max(24, alto), z: -2600, color: [120, 68, 116], bruma: .22, luz: .24, piso: 14 }); u += w + q(-2, 9); }
    for (const [u, w, v] of [[-34, 96, 246], [176, 104, 214], [288, 92, 262], [386, 116, 232], [508, 90, 286], [1004, 74, 352], [1212, 96, 292], [1312, 118, 228], [1436, 88, 262], [1530, 110, 206]]) edificio(g, q, { u, w, v, z: -1300, color: [126, 76, 108], luz: .3, cerca: true });

    // El paredón, con su cornisa y las macetas
    caja(g, [1900, 260, 44], ladrillos([4.4, 1.2]), { en: P(800, 536, -30), r: 0 }); const cem = cemento([14, 1]); caja(g, [1900, 15, 66], cem, { en: P(800, 401, -30), r: 3 }); caja(g, [1900, 7, 54], cem, { en: P(800, 411, -30), r: 2 });
    cosas.maceta(g, { en: P(1238, 393, -30), esc: .6 }, { semilla: 12 }); if (alta) cosas.maceta(g, { en: P(536, 393, -30), esc: .56 }, { semilla: 31 }); cosas.maceta(g, { en: P(1586, 393, -26), esc: .66 }, { semilla: 7, flor: false, alto: 1.15 });
    gato(g, { en: P(1074, 393, -28), giro: [0, -9, 0], esc: 1.06 });
    if (!alta) { cosas.sifon(g, { en: P(978, 393, -26), giro: [0, -14, 0], esc: .4 }); cosas.vaso(g, { en: P(1008, 393, -16), esc: .4 }); }
    // Tanque de agua con su escalera, antena y parabólica
    const t = grupo(g, { en: lejos(96, 250, -380), esc: (D + 380) / D }), fibra = pintura('#8ea3bd', { r: .8, bump: grano([6, 3], .4, 80), bf: 2, env: .2 }), fe = pintura('#4a2f47', { r: .7 });
    torno(t, [[0, 34], [10, 33], [62, 10], [66, 8], [66, 3], [62, 2], [62, -88], [64, -90], [64, -96], [0, -96]], fibra, { seg: 72 }); for (const y of [-28, -60]) aro(t, [62.4, 1.6], fibra, { en: [0, y, 0], giro: [90, 0, 0], seg: 72, lados: 8 }); cil(t, [7, 7, 6], fibra, { en: [0, 36, 0], seg: 24 });
    caja(t, [146, 9, 130], cem, { en: [0, -101, 0], r: 1.5 }); for (const x of [-60, 60]) for (const z of [-52, 52]) caja(t, [10, 240, 10], cem, { en: [x, -224, z], r: 1 }); tubo(t, [[60, -100, 52], [-60, -200, 52]], 2, fe, { pasos: 2 }); tubo(t, [[-60, -100, 52], [60, -200, 52]], 2, fe, { pasos: 2 });
    for (const x of [26, 44]) cil(t, [1.5, 1.5, 236], fe, { en: [x, -110, 68], seg: 10 }); for (let y = 0; y > -230; y -= 13) cil(t, [1.2, 1.2, 18], fe, { en: [35, y, 68], giro: [0, 0, 90], seg: 8 }); tubo(t, [[-56, -90, 30], [-70, -98, 34], [-70, -130, 34], [-70, -240, 34]], 3, pintura('#c9b8b0', { r: .5 }), { pasos: 40 });
    const an = grupo(g, { en: P(214, 392, -30) }); cil(an, [2.4, 2.4, 330], M.acero(), { en: [0, 165, 0], seg: 14 }); const an2 = grupo(an, { en: [0, 312, 0], giro: [0, 36, 0] }); cil(an2, [1.6, 1.6, 128], M.acero(), { giro: [0, 0, 90], seg: 10 }); for (let i = 0; i < 9; i++) cil(an2, [1, 1, 74 - i * 5], M.acero(), { en: [-56 + i * 14, 0, 0], giro: [90, 0, 0], seg: 8 });
    const pa = grupo(g, { en: P(30, 372, -20), giro: [-24, 34, 0] }); torno(pa, [[0, 0], [14, 1.6], [26, 6], [34, 12], [35, 12.6], [34, 13.4], [25, 7.6], [13, 3], [0, 1.6]], pintura('#d9cfd0', { r: .5, doble: true }), { giro: [90, 0, 0], seg: 56 }); tubo(pa, [[0, -32, 10], [0, -16, 40], [0, 0, 46]], 1.4, fe); caja(pa, [7, 7, 11], pintura('#eee6e2', { r: .4 }), { en: [0, 0, 46], r: 2 });

    // Los postes, la soga y el trapo. El nombre de la banda lo pinta la página
    const vTrapo = alta ? 150 : 58, postes = alta ? [574, 1026] : [484, 1120], [T0, T1] = alta ? [596, 1004] : [112, 470], kT = (T1 - T0) / 408;
    if (!alta) { cil(g, [4, 4, 330], pintura('#8f8792', { m: .6, r: .4 }), { en: P(94, 212, -8), seg: 24 }); bola(g, 6, M.acero(), { en: P(94, 46, -8), seg: 20 }); }
    for (const u of postes) { cil(g, [4, 4, 330], pintura('#8f8792', { m: .6, r: .4 }), { en: P(u, alta ? 236 : 212, -8), seg: 24 }); bola(g, 6, M.acero(), { en: P(u, alta ? 70 : 46, -8), seg: 20 }); if (alta || u === 484) for (const v of [vTrapo - 6, vTrapo + 98 * kT]) aro(g, [5, 1.4], M.acero(), { en: P(u, v, -8), giro: [90, 0, 0], seg: 24 }); }
    const tr = lienzo(1632, 424, (c, w, h) => { c.fillStyle = '#f6f2e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#74a9da'; c.fillRect(0, 0, w, h * .27); c.fillRect(0, h * .73, w, h * .27); c.strokeStyle = 'rgba(40,30,50,.35)'; c.lineWidth = 3; c.setLineDash([12, 8]); c.strokeRect(12, 12, w - 24, h - 24); c.setLineDash([]); const s = dado(9); for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(90,60,60,${s(.01, .05)})`; c.beginPath(); c.ellipse(s(0, w), s(0, h), s(30, 180), s(8, 50), s(0, 3), 0, 7); c.fill(); } });
    superficie(g, (a, b) => { const y = vTrapo + (b * 104 + ondaDelTrapo(a)) * kT; return P(T0 + a * 408 * kT, y, 17 + Math.sin(a * 15 + b * 1.6) * 8 + Math.sin(a * 31 - b * 3) * 2.4 + b * 6); }, 170, 40, pintura('#ffffff', { map: tr, r: .93, bump: tela([60, 16]), doble: true, env: .1 }));
    for (const [u, a] of [[T0, alta ? 574 : 94], [T1, postes[alta ? 1 : 0]]]) for (const v of [vTrapo, vTrapo + 104 * kT]) { tubo(g, [P(u, v + ondaDelTrapo(u === T0 ? 0 : 1) * kT, 19), P((u + a) / 2, v - 2, 12), P(a, v - 6, -3)], 1.5, M.blanco(), { pasos: 12 }); cil(g, [2.6, 2.6, 1.6], M.oro(), { en: P(u + (u === T0 ? 5 : -5), v + (v === vTrapo ? 5 : -5) + ondaDelTrapo(u === T0 ? 0 : 1) * kT, 27), giro: [90, 0, 0], seg: 18 }); }
    if (!alta) { // la hoja, en su propia soga y con dos broches
        const cuelga = x => HOJA.v - 5 + Math.sin((x - 484) / 636 * Math.PI) * 6; tubo(g, Array.from({ length: 15 }, (_, i) => P(484 + i * 636 / 14, cuelga(484 + i * 636 / 14), 6)), 1.3, M.blanco(), { pasos: 120 });
        const h = hojaDeTemas(g, 'terraza', 8); for (const [x, col] of [[-62, '#e9b93a'], [66, '#c8372d']]) { const b = grupo(h, { en: [x, HOJA.h / 2 + 1, 12], esc: .86 }); for (const s of [-1, 1]) caja(b, [6.4, 26, 3.4], pintura(col, { r: .45, laca: .3 }), { en: [0, 0, s * 2.6], giro: [s * 3, 0, 0], r: 1.2 }); aro(b, [3.2, .8], M.acero(), { en: [0, 2, 0], giro: [0, 90, 0], seg: 20, lados: 6 }); }
    }

    // La soga con la ropa
    // En la foto entera va más arriba, para que asome por encima de la tele
    { const g = grupo(todo, { en: alta ? [0, 0, 0] : [-116, 138, 0] });
    cil(g, [4, 4, alta ? 330 : 560], pintura('#8f8792', { m: .6, r: .4 }), { en: P(1288, alta ? 330 : 445, 0), seg: 24 }); const soga = x => 236 + Math.sin((x - 1288) / 330 * Math.PI) * 17; tubo(g, Array.from({ length: 12 }, (_, i) => P(1288 + i * 30, soga(1288 + i * 30), 4)), 1.3, M.blanco(), { pasos: 90 });
    const rayas = numero => (c, w, h) => { c.fillStyle = '#f7f5ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#6fa8dc'; for (let x = 0; x < w; x += 96) c.fillRect(x + 28, 0, 48, h); c.fillStyle = '#17161f'; c.fillRect(140, 14, 160, 12); letras(c, numero, 220, 268, 178, { color: '#17161f', familia: 'Mundial86', peso: 400 }); };
    tendido(g, 1366, soga(1366), 6, 116, 112, 1.6, 1, REMERA, rayas('10'));
    tendido(g, 1478, soga(1478), 6, 112, 110, -1.4, 5, REMERA, (c, w, h) => { c.fillStyle = '#1d1a22'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8b52c'; c.beginPath(); c.moveTo(238, 150); c.lineTo(168, 262); c.lineTo(214, 262); c.lineTo(192, 352); c.lineTo(280, 226); c.lineTo(228, 226); c.lineTo(262, 150); c.fill(); letras(c, 'ROCKIFY', 220, 122, 58, { color: '#f1ead8', familia: 'Mundial86', peso: 400, maximo: 190 }); });
    const media = c => { c.beginPath(); c.moveTo(150, 10); c.lineTo(280, 10); c.lineTo(280, 250); c.quadraticCurveTo(284, 330, 380, 350); c.quadraticCurveTo(420, 410, 330, 410); c.lineTo(230, 410); c.quadraticCurveTo(150, 396, 150, 300); c.closePath(); };
    tendido(g, 1562, soga(1562), 6, 62, 74, 2, 3, media, (c, w, h) => { c.fillStyle = '#f1ead8'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8372d'; c.fillRect(0, 40, w, 26); c.fillRect(0, 84, w, 26); }); }
    // Guirnalda de lamparitas de lado a lado
    const g1 = [], tramos = alta ? [[-30, 58, 574, 74, 74], [574, 74, 1026, 74, 62], [1026, 74, 1640, 40, 86]] : [[-30, 22, 484, 50, -8], [484, 50, 1120, 50, 24], [1120, 50, 1640, 14, 34]]; tramos.forEach(([a, va, b, vb, s]) => { for (let i = 0; i < 9; i++) { const k = i / 9; g1.push(P(a + (b - a) * k, va + (vb - va) * k + Math.sin(k * Math.PI) * s, -2)); } }); lucecitas(g, g1, { cada: 62, color: '#ffcf7a', k: 4, r: 7.4, cable: '#20141f' });

    const luz = iluminar(e, { centro: P(820, 300, -200), alcance: 1500, sesgo: 1.2 })
        .ambiente({ n: 2, k: .42, eje: [0, .45, 1], color: d => d[2] < .3 ? [1.6, .92, .72] : [.92, .8, 1.22] })
        .sol({ de: [.42, .1, -.62], k: 1.7, color: '#ff9b58', ancho: 6 })
        .punto({ en: P(800, 120, 210), k: .34, ref: 300, color: '#ffc27a', radio: 90, sombra: false })
        .punto({ en: P(1400, 110, 210), k: .3, ref: 300, color: '#ffc27a', radio: 90, sombra: false })
        .punto({ en: P(120, 110, 210), k: .3, ref: 300, color: '#ffc27a', radio: 90, sombra: false });
    reflejos(r, e, { techo: '#5b4685', piso: '#4a2430', paneles: [{ de: [30, 6, -60], w: 130, h: 26, color: '#ff9a55', k: 4 }, { de: [0, 50, 40], w: 90, h: 30, color: '#b9a8e8', k: 1.6 }] });
    return { ...camara(e, alta), luz, expo: 1.08, halo: .42, umbral: 1.7, contraste: 1.05, saturacion: 1.05 };
}
// La onda del trapo, en v. La página usa la misma para que el nombre siga la tela
export const ondaDelTrapo = a => Math.sin(a * 9.5 + .6) * 4.2 + Math.sin(a * Math.PI) * 5;

// --------------------------------------------------
//  El living: los setenta, con un parlante enorme
// --------------------------------------------------
function parlante(g, u, v, z, nogal) {
    const p = grupo(g, { en: P(u + 108, v + 210, z) }), negro = pintura('#16120f', { r: .7 }), goma = pintura('#1b1613', { r: .55 }), cono = pintura('#2b221d', { r: .9, bump: puntos(8, 256, (x, y) => { const k = 128 + Math.sin(y * .9) * 46; return [k, k, k]; }, { gris: true }), bf: 1.4 });
    caja(p, [216, 420, 150], nogal, { r: 5 }); caja(p, [190, 394, 5], negro, { en: [0, 0, 74], r: 1 }); for (const [x, y, w, h] of [[-100, 0, 16, 420], [100, 0, 16, 420], [0, 203, 216, 14], [0, -203, 216, 14]]) caja(p, [w, h, 14], nogal, { en: [x, y, 76], r: 3 });
    const altavoz = (y, r, cap) => { const a = grupo(p, { en: [0, y, 76], giro: [90, 0, 0] }); torno(a, [[r + 9, 0], [r + 9, 4], [r + 7, 5.4], [r + 1, 5.4], [r, 3]], M.acero(), { seg: 110 }); torno(a, [[r, 3], [r - 2, 6.4], [r * .9, 8], [r * .85, 5], [r * .83, 1]], goma, { seg: 110 }); torno(a, [[r * .83, 1], [r * .28, -r * .3], [r * .26, -r * .3]], cono, { seg: 110 }); pieza(a, new THREE.SphereGeometry(r * .3, 48, 20, 0, 6.2832, 0, 1.15), cap, { en: [0, -r * .4, 0], esc: [1, .8, 1] }); for (let i = 0; i < 8; i++) { const w = (i + .5) / 8 * Math.PI * 2; cil(a, [2.4, 2.4, 2], M.negro(), { en: [Math.cos(w) * (r + 5), 6, Math.sin(w) * (r + 5)], seg: 12 }); } };
    altavoz(-72, 74, goma); altavoz(72, 36, M.acero());
    const tw = grupo(p, { en: [-42, 152, 76], giro: [90, 0, 0] }); torno(tw, [[0, 0], [24, 0], [24, 3], [21, 4.4], [13, 1.6], [12, 1]], M.acero(), { seg: 70 }); bola(tw, 10, pintura('#caa15a', { r: .35, m: .6 }), { en: [0, -1, 0], seg: 36 });
    for (const [x, s] of [[16, 'MEDIOS'], [58, 'AGUDOS']]) { cosas.perilla(p, { en: [x, 156, 77], giro: [90, 0, 0] }, 9, '#c9c4ba', '#1b1511'); plano(p, [32, 8], pintura('#ffffff', { map: lienzo(256, 64, (c, w, h) => { c.fillStyle = '#16120f'; c.fillRect(0, 0, w, h); letras(c, s, w / 2, h / 2 + 3, 40, { color: '#cbbf9f', peso: 700 }); }), r: .7 }), { en: [x, 138, 77], sombra: false }); }
    caja(p, [58, 14, 2.4], M.oro(), { en: [0, -178, 78], r: 1 }); plano(p, [54, 10.4], pintura('#ffffff', { map: lienzo(432, 84, (c, w, h) => { c.fillStyle = '#17110d'; c.fillRect(0, 0, w, h); letras(c, 'ALTA FIDELIDAD', w / 2, h / 2 + 4, 46, { color: '#ecd9a4', peso: 700, maximo: 400 }); }), r: .3 }), { en: [0, -178, 79.4], sombra: false });
}

function televisor(g, u, v, z) { // la imagen de la pantalla la pone la página
    const t = grupo(g, { en: P(u, v, z) }), cuerpo = pintura('#d8622a', { r: .3, laca: .9 }), n = M.negro();
    caja(t, [150, 100, 92], cuerpo, { en: [0, 56, 0], r: 20 }); caja(t, [138, 88, 8], pintura('#1a1512', { r: .35, laca: .5 }), { en: [0, 56, 44], r: 6 }); for (const x of [-48, 48]) torno(t, [[0, 0], [7, 0], [5, 9], [0, 9]], n, { en: [x, 0, 10], seg: 20 });
    superficie(t, (a, b) => [-20 + (a - .5) * 88, 57 + (.5 - b) * 70, 48.4 + 5 * (1 - Math.pow((a - .5) * 2, 2)) * (1 - Math.pow((b - .5) * 2, 2))], 30, 24, pintura('#39403f', { r: .08, laca: 1, env: .9 }));
    for (const y of [76, 50]) { cosas.perilla(t, { en: [47, y, 48], giro: [90, 0, 0] }, 9.4, '#cfc8ba', '#1b1511'); } for (let i = 0; i < 5; i++) caja(t, [26, 1.8, 2], n, { en: [47, 35 - i * 4, 48.6], r: .6 });
    cil(t, [11, 13, 9], n, { en: [0, 108, -10], seg: 32 }); for (const [x, y] of [[-66, 84], [58, 92]]) { tubo(t, [[0, 112, -10], [x, 112 + y, -20]], 1.1, M.cromo(), { pasos: 2 }); bola(t, 2.4, M.cromo(), { en: [x, 112 + y, -20], seg: 12 }); }
}

const hojaDeMonstera = () => lienzo(512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h); const q = c.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#5b9a4b'); q.addColorStop(.6, '#33743b'); q.addColorStop(1, '#23592f'); c.fillStyle = q;
    c.beginPath(); c.moveTo(256, 70); c.bezierCurveTo(170, -10, 10, 60, 20, 240); c.bezierCurveTo(30, 390, 160, 480, 256, 506); c.bezierCurveTo(352, 480, 482, 390, 492, 240); c.bezierCurveTo(502, 60, 342, -10, 256, 70); c.fill();
    c.globalCompositeOperation = 'destination-out'; for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const y = 150 + i * 56, x = 250 - i * 14; c.beginPath(); c.moveTo(256 + s * (64 - i * 3), y - 6 - i); c.quadraticCurveTo(256 + s * x * .7, y - 6, 256 + s * (x + 40), y + 18 + i * 9); c.lineTo(256 + s * (x + 40), y + 42 + i * 8); c.quadraticCurveTo(256 + s * x * .66, y + 16, 256 + s * (64 - i * 3), y - 6 - i); c.fill(); } for (const [x, y, a] of [[44, 178, 10], [46, 236, 10], [40, 292, 8]]) { c.beginPath(); c.ellipse(256 + s * x, y, a * .8, a * 1.5, s * .7, 0, 7); c.fill(); } }
    c.globalCompositeOperation = 'source-atop'; c.strokeStyle = 'rgba(190,224,150,.75)'; c.lineWidth = 6; c.beginPath(); c.moveTo(256, 70); c.lineTo(256, 500); c.stroke(); c.lineWidth = 2.6; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(256, 110 + i * 54); c.quadraticCurveTo(256 + s * 110, 100 + i * 56, 256 + s * 220, 140 + i * 58); c.stroke(); }
});

function living(e, r, alta) {
    OJO = 280; D = 2100;
    const g = grupo(e);
    const papel = lienzo(720, 720, (c, w) => {
        c.fillStyle = '#925029'; c.fillRect(0, 0, w, w); const n = 3, t = w / n;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i + .5) * t, y = (j + .5) * t; [[.46, '#b97a38'], [.385, '#7c4023'], [.3, '#c79a55'], [.2, '#874727'], [.095, '#d3ad69']].forEach(([k, col]) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, t * k, 0, 7); c.fill(); }); }
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { c.fillStyle = '#c79a55'; c.beginPath(); for (let a = 0; a < 8; a++) { const s = a % 2 ? t * .06 : t * .17; c.lineTo(i * t + Math.cos(a * Math.PI / 4) * s, j * t + Math.sin(a * Math.PI / 4) * s); } c.fill(); }
    }, { rep: [1900 / 312, 620 / 312] });
    plano(g, [1900, 620], pintura('#c9bdb0', { map: papel, bump: grano([16, 5], .5, 60), bf: 1.4, r: .9, env: .1 }), { en: P(800, 190, 0) });
    const t1 = madera({ w: 1024, h: 1024, tonos: ['#2a1308', '#5c3119', '#83502b'], tablas: 1, vetas: 7, semilla: 12 }), nogal = pintura('#ffffff', { map: t1.map, bump: t1.bump, r: .4, laca: .5 });
    const listones = pintura('#ffffff', { map: madera({ w: 1024, h: 256, tonos: ['#2a1308', '#54301a', '#754626'], tablas: 1, vetas: 5, semilla: 3 }).map, r: .5, laca: .3 }); plano(g, [1900, 330], pintura('#1c0c05', { r: .9 }), { en: P(800, 580, 1) }); for (let x = -100; x < 1720; x += 92) { const b = caja(g, [330, 88, 10], listones, { en: P(x, 585, 4), giro: [0, 0, 90], r: 2 }); b.position.y += 0; } caja(g, [1900, 17, 24], nogal, { en: P(800, 414, 12), r: 5 }); caja(g, [1900, 13, 16], nogal, { en: P(800, 4, 8), r: 4 });

    // En la foto entera queda un solo parlante, atrás de la tele, con las revistas y el florero arriba
    if (alta) { parlante(g, 96, 140, 80, nogal); parlante(g, 1290, 140, 80, nogal); televisor(g, 1398, 140, 92); } else parlante(g, 1384, 150, 80, nogal);
    const todo = g, corrido = (u, v, dibujar) => dibujar(grupo(todo, { en: alta ? [0, 0, 0] : [u, -v, 0] }));
    corrido(1290, 10, g => {
    [['#c8372d', 0], ['#e9d9b0', 3], ['#2f6a94', -4], ['#e2a23a', 2]].forEach(([c, a], i) => caja(g, [96, 7, 74], pintura(c, { r: .5 }), { en: P(236, 136 - i * 7.2, 90), giro: [0, a, 0], r: .8 }));
    const fl = grupo(g, { en: P(148, 140, 92) }); tornoSuave(fl, [[0, 0], [17, 0], [25, 18], [22, 42], [9, 60], [8, 72], [12, 78]], pintura('#2f7f86', { r: .2, laca: 1, bump: puntos(8, 256, (x, y) => { const k = 128 + Math.sin(y * .5) * 60; return [k, k, k]; }, { gris: true }), bf: 1.6 }), { seg: 64 });
    const pl = dado(8); for (let i = 0; i < 9; i++) { const a = pl(-1, 1), alto = pl(56, 92), x = a * 46, col = pintura(['#e8cfa0', '#d8b27a', '#f0dfbd'][i % 3], { r: .95 }); tubo(fl, [[a * 4, 70, 0], [a * 16, 70 + alto * .5, 4], [x, 72 + alto, 6 + pl(-8, 8)]], .8, col, { pasos: 14, lados: 6 }); for (let k = 0; k < 34; k++) { const q = k / 34, r2 = Math.sin(q * Math.PI) * 8.5 + 1.4, y = 72 + alto * (.6 + .5 * q), xx = x * (.62 + .46 * q); bola(fl, 2.7, col, { en: [xx + pl(-r2, r2), y, 6 + pl(-r2, r2)], seg: 6, esc: [.8, 2.3, .8] }); } }
    });

    // El estante: radio, libros, un retrato y una cinta abierta
    corrido(-216, 6, g => {
    caja(g, [268, 12, 76], nogal, { en: P(446, 134, 38), r: 2.4 }); for (const u of [330, 562]) tubo(g, [P(u, 128, 66), P(u, 152, 34), P(u, 166, 4)], 2.6, M.oro(), { pasos: 20 });
    const ra = grupo(g, { en: P(368, 128, 42), giro: [0, 7, 0] }); caja(ra, [94, 58, 28], pintura('#e4d6b8', { r: .35, laca: .6 }), { en: [0, 29, 0], r: 7 }); plano(ra, [46, 42], pintura('#ffffff', { map: lienzo(230, 210, (c, w, h) => { c.fillStyle = '#6d2f1c'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a120b'; for (let y = 9; y < h; y += 13) for (let x = 9; x < w; x += 13) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } }), r: .5 }), { en: [-18, 28, 14.4], sombra: false }); const di = grupo(ra, { en: [25, 34, 14.4], giro: [90, 0, 0] }); torno(di, [[0, 4], [13, 4], [15, 3], [15.6, 0]], M.oro(), { seg: 56 }); disco(di, 11.6, pintura('#ffffff', { map: lienzo(160, 160, c => { c.fillStyle = '#f3e9d0'; c.fillRect(0, 0, 160, 160); c.translate(80, 80); for (let i = 0; i < 30; i++) { c.save(); c.rotate(i * Math.PI / 15); c.fillStyle = '#4a2114'; c.fillRect(-1.2, -76, 2.4, i % 5 ? 9 : 18); c.restore(); } c.fillStyle = '#c8372d'; c.fillRect(-2, -66, 4, 66); }), r: .3 }), { en: [0, 4.3, 0], giro: [-90, 0, 0] }); cosas.perilla(ra, { en: [12, 10, 14], giro: [90, 0, 0] }, 5, '#4a2114', '#f3e9d0'); cosas.perilla(ra, { en: [37, 10, 14], giro: [90, 0, 0] }, 5, '#4a2114', '#f3e9d0'); tubo(ra, [[36, 57, -6], [66, 118, -10]], .9, M.cromo(), { pasos: 2 }); tubo(ra, [[-40, 56, 0], [-34, 68, 0], [34, 68, 0], [40, 56, 0]], 2, M.negro(), { pasos: 30, tension: .1 });
    libros(g, 428, 128, 40, [[15, 74, '#7a2f1d', 'EL TÚNEL', '#f0dcb0'], [18, 80, '#e2b84c', 'BOQUITAS PINTADAS', '#4a2114'], [13, 70, '#355f5a', 'ZAMA', '#f0dcb0'], [17, 77, '#c9552b', 'BESTIARIO', '#fbeccb'], [14, 72, '#ece0c4', 'EL ALEPH', '#7a2f1d', -10]]);
    const re = grupo(g, { en: P(550, 128, 44), giro: [-9, -9, 0] }); torno(re, [[0, 0], [30, 0], [32, 2], [32, 4], [30, 6], [0, 6]], M.acero(), { en: [0, 33, 0], giro: [90, 0, 0], seg: 80 }); torno(re, [[10, 6.4], [25, 6.4], [25, 7], [10, 7]], pintura('#3a2118', { r: .4 }), { en: [0, 33, 0], giro: [90, 0, 0], seg: 80 }); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; cil(re, [5, 5, 2], M.negro(), { en: [Math.cos(a) * 17, 33 + Math.sin(a) * 17, 7], giro: [90, 0, 0], seg: 24 }); }
    });

    // El reloj: las agujas las pone la página, con la hora de quien escucha
    const rl = grupo(g, alta ? { en: P(676, 148, 12) } : { en: P(515, 172, 9), esc: .56 }), oro = M.oro(); for (let i = 0; i < 24; i++) { const l = i % 2 ? 40 : 60, a = i * 15 * Math.PI / 180; pieza(rl, new THREE.ConeGeometry(4.2, l, 4, 1), oro, { en: [Math.cos(a) * (36 + l / 2), Math.sin(a) * (36 + l / 2), 2], giro: [0, 0, i * 15 - 90], esc: [1, 1, .4] }); if (i % 2) bola(rl, 4, oro, { en: [Math.cos(a) * 79, Math.sin(a) * 79, 3], seg: 18 }); }
    const ca = grupo(rl, { giro: [90, 0, 0] }); torno(ca, [[0, 5], [35, 5], [37, 10], [41, 11], [44, 7], [44, 0]], nogal, { seg: 90 }); torno(ca, [[34, 6], [35.6, 9], [37.4, 10.6], [37.6, 9]], oro, { seg: 90 }); disco(ca, 35, pintura('#ffffff', { map: lienzo(420, 420, c => { c.fillStyle = '#f4ead2'; c.fillRect(0, 0, 420, 420); c.translate(210, 210); for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * Math.PI / 30); c.fillStyle = '#2a1a10'; c.fillRect(i % 5 ? -1.5 : -4, -196, i % 5 ? 3 : 8, i % 5 ? 14 : 34); c.restore(); } letras(c, 'CUARZO', 0, 74, 24, { color: '#6d4a2c', peso: 700 }); }), r: .5 }), { en: [0, 5.4, 0], giro: [-90, 0, 0] });

    // El marco: la tapa la pone la página
    const cu = grupo(g, { en: alta ? P(872, 170, 8) : P(1262, 132, 8) }); for (const [x, y, w, h] of [[0, 86, 188, 16], [0, -86, 188, 16], [-86, 0, 16, 188], [86, 0, 16, 188]]) caja(cu, [w, h, 16], nogal, { en: [x, y, 2], r: 3.6 }); plano(cu, [160, 160], pintura('#f4ecda', { r: .9 }), { en: [0, 0, 1] }); for (const [x, y, w, h] of [[0, 78, 158, 1.6], [0, -78, 158, 1.6], [-78, 0, 1.6, 158], [78, 0, 1.6, 158]]) caja(cu, [w, h, 2], oro, { en: [x, y, 5], r: .4 });
    plano(cu, [128, 128], pintura('#ffffff', { r: .8 }), { en: [0, 0, 1.6], sombra: false }); for (const [x, y, w, h] of [[0, 65, 132, 1.6], [0, -65, 132, 1.6], [-65, 0, 1.6, 132], [65, 0, 1.6, 132]]) caja(cu, [w, h, 1.4], pintura('#d8cbaf', { r: .9 }), { en: [x, y, 1.8], r: 0 });

    if (!alta) { const h = hojaDeTemas(g, 'living'); for (const x of [-86, 86]) { torno(h, [[0, 6], [4, 5], [6.4, 2.4], [6.8, 0], [0, 0]], oro, { en: [x, HOJA.h / 2 - 11, 4], giro: [90, 0, 0], seg: 30 }); }
        nuestro.cuadro(g, { en: P(902, 186, 6) }, nuestro.oleoDeCaminito(), [214, 150]); caja(g, [168, 9, 72], nogal, { en: P(864, 384, 36), r: 2 }); nuestro.bandoneon(g, { en: P(862, 379.5, 38), giro: [0, -16, 0], esc: .94 });
        nuestro.almanaque(g, { en: P(990, 336, 0), giro: [0, 0, 1], esc: .84 }); }

    // La lámpara de arco
    const L = alta ? P(1066, 146, 150) : P(1080, 196, 120), [lu, lv] = alta ? [1066, 146] : [1080, 196]; tubo(g, alta ? [P(1232, 560, 60), P(1240, 330, 70), P(1218, 150, 92), P(1160, 66, 124), P(1100, 60, 146), P(1066, 84, 150)] : [P(1190, 560, 60), P(1192, 330, 66), P(1176, 180, 80), P(1144, 108, 102), P(1106, 102, 118), P(1080, 134, 120)], 4.4, M.cromo(), { pasos: 160, lados: 16 }); cil(g, [9, 13, 15], M.cromo(), { en: P(lu, lv - 50, L[2]), seg: 40 });
    bola(g, 45, brilla('#ffe2ae', 1.75), { en: L, seg: 64 }); pieza(g, new THREE.SphereGeometry(47, 64, 32, 0, 6.2832, 0, 1.5), pintura('#e58a2c', { r: .25, laca: 1, doble: true, luz: .5 }), { en: L });

    // Costilla de Adán y potus colgado con macramé
    const mo = grupo(g, alta ? { en: P(1238, 470, 104) } : { en: P(500, 512, 60), esc: .8 }), hojaM = pintura('#ffffff', { map: hojaDeMonstera(), r: .42, doble: true, env: .5 }); hojaM.alphaTest = .5; const tallo = pintura('#4d7d3c', { r: .6 });
    torno(mo, [[0, 0], [34, 0], [44, 64], [46, 66], [46, 74], [40, 74], [38, 60]], pintura('#e9dcc0', { r: .5, laca: .3 }), { en: [0, -80, 0], seg: 60 });
    [[-46, 92, 74, 24, -20, 30], [30, 128, 84, -14, 22, -16], [-10, 178, 78, 6, -8, 4], [48, 212, 66, -28, 26, -34], [-52, 156, 62, 34, -30, 50], [8, 64, 70, 10, 6, 10], [44, 66, 60, -30, 20, -46]].forEach(([x, y, s, gy, gx, gz]) => { tubo(mo, [[x * .1, -10, 0], [x * .5, y * .55, 10], [x, y + s * .36, 16]], 2, tallo, { pasos: 24, lados: 8 }); superficie(mo, (a, b) => [(a - .5) * s, (.38 - b) * s, -Math.pow(Math.abs(a - .5) * 2, 2) * s * .16 - Math.pow(b, 2) * s * .12 + Math.sin(b * 9) * 1], 24, 24, hojaM, { en: [x, y, 18], giro: [gx * .5 - 8, gy, gz] }); });
    const po = grupo(g, { en: P(48, 208, 96) }), yute = pintura('#e4cfa2', { r: .95 }); torno(po, [[0, -4], [26, -4], [37, 22], [39, 50], [36, 52], [34, 40]], pintura('#c7502c', { r: .3, laca: .8 }), { seg: 60 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .6, x = Math.cos(a), z = Math.sin(a); tubo(po, [[0, 236, 0], [x * 10, 150, z * 10], [x * 39, 50, z * 39], [x * 38, 22, z * 38], [x * 20, -8, z * 20], [0, -26, 0]], 1.9, yute, { pasos: 60 }); for (let k = 0; k < 3; k++) bola(po, 4, yute, { en: [x * (12 + k * 9), 144 - k * 32, z * (12 + k * 9)], seg: 12 }); } for (let i = 0; i < 16; i++) tubo(po, [[0, -24, 0], [Math.cos(i) * 5, -50, Math.sin(i) * 5], [Math.cos(i) * 8, -92 - (i % 5) * 5, Math.sin(i) * 8]], .8, yute, { pasos: 10, lados: 6 });
    const s2 = dado(71), verde = ['#4f9a45', '#3a7f3b', '#79b356'].map(c => pintura(c, { r: .4, doble: true, env: .5 })), corazon = (p2, en, t, giro, m) => superficie(p2, (a, b) => { const w = Math.sin(Math.pow(b, .62) * Math.PI) * (1 - b * .2); return [(a - .5) * t * w * 1.05, -b * t, -Math.pow((a - .5) * 2, 2) * t * .13 * w + Math.sin(b * 3) * t * .1]; }, 8, 12, m, { en, giro });
    for (let i = 0; i < 9; i++) { const a = s2(-.3, 3.5), x = Math.cos(a), z = Math.abs(Math.sin(a)), largo = s2(70, 235), pts = [[x * 10, 50, z * 10], [x * 36, 62, z * 34], [x * 48, 44, z * 44]]; for (let k = 1; k < 6; k++) pts.push([x * 48 + Math.sin(k * 1.7 + i) * 7, 44 - largo * k / 5, z * 44 + Math.cos(k + i) * 5]); const cv = tubo(po, pts, 1, verde[1], { pasos: 60, lados: 6 }); const c3 = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); for (let k = 0; k < largo / 13 + 4; k++) { const w = c3.getPointAt(Math.min(1, k / (largo / 13 + 3))); corazon(po, [w.x, w.y, w.z + 2], s2(15, 24), [s2(-30, 10), s2(-50, 50), s2(-56, 56)], verde[k % 3]); } }

    const luz = iluminar(e, { centro: P(820, 230, 30), alcance: 1050, sesgo: .9 })
        .ambiente({ n: 2, k: .24, eje: [0, .4, 1], color: d => d[0] < 0 ? [1.16, 1, .92] : [1.3, 1, .74] })
        .punto({ en: [L[0], L[1], L[2]], k: alta ? 1.35 : .8, ref: alta ? 330 : 250, color: '#ffc27c', radio: 40 })
        .punto({ en: [L[0] - 260, L[1] - 30, L[2] + 330], k: .3, ref: 520, color: '#ffd29a', radio: 50, sombra: false })
        .foco({ en: P(120, -360, 900), a: P(380, 220, 0), k: .5, color: '#ffe3bd', radio: 70, angulo: 40 });
    if (!alta) luz.foco({ en: P(620, -420, 1000), a: P(790, 240, 0), k: .3, color: '#ffe6c0', radio: 70, angulo: 15 });
    reflejos(r, e, { techo: '#5a3c26', piso: '#1d100a', paneles: [{ de: [16, 24, 40], w: 22, h: 22, color: '#ffd090', k: 12 }, { de: [-50, 40, 40], w: 34, h: 50, color: '#ffe9cc', k: 2.8 }, { de: [0, 60, 20], w: 80, h: 20, color: '#ffe2b8', k: 1.6 }] });
    return { ...camara(e, alta), luz, expo: 1.12, halo: .45, umbral: 1.5, contraste: 1.05, saturacion: 1.03 };
}

export const CUARTOS = { pieza: pieza_, ensayo, terraza, living };
