// ======================================================
//  LA TELE DE CADA LUGAR: una portátil de los setenta
// ======================================================
// En la pantalla la página pone el video. El frente está inclinado justo hacia la cámara,
// así la pantalla se ve como un rectángulo derecho, sin deformarse.
//
// PANTALLA es lo que mide el video y MARGEN lo que la foto muestra alrededor (la tele y su
// sombra): son las mismas medidas de TELE en sala.js. Si se cambia una, hay que cambiar la otra.

import * as THREE from 'three';
import { grupo, caja, cil, bola, plano, tubo, relieve, superficie, pintura, brilla, lienzo, letras, madera, grano, tela, iluminar, reflejos } from './nucleo.js';
import { LUCES } from './mesa.js';
import * as cosas from './cosas.js';

const { M } = cosas;
export const PANTALLA = { w: 272, h: 204 };
export const MARGEN = { izq: 84, der: 84, sup: 106, inf: 104 };
// Del borde del video al borde del frente
const FRENTE = { lado: 22, sup: 21, inf: 45 };
const VIDRIO = 9; // el tubo es un poco más grande que la imagen, con las puntas redondeadas
const ATRAS = -196, PATAS = 11;

const rad = g => g * Math.PI / 180;

// El contorno de un rectángulo de puntas redondas, en el mismo orden siempre
function contorno(w, h, r, n = 12) {
    const p = [], x = w / 2 - r, y = h / 2 - r;
    [[x, y, 0], [-x, y, 90], [-x, -y, 180], [x, -y, 270]].forEach(([a, b, g]) => { for (let i = 0; i <= n; i++) { const t = rad(g + i / n * 90); p.push([a + Math.cos(t) * r, b + Math.sin(t) * r]); } });
    p.push(p[0]);
    return p;
}
function marcoRedondo(w, h, r, cx = 0, cy = 0) {
    const s = new THREE.Shape(contorno(w, h, r, 14).map(([x, y]) => new THREE.Vector2(x + cx, y + cy)));
    return s;
}

const chapita = (texto, color, fondo) => pintura('#ffffff', { r: .38, map: lienzo(512, 84, (c, w, h) => { c.fillStyle = fondo; c.fillRect(0, 0, w, h); letras(c, texto, w / 2, h / 2 + 4, 58, { color, peso: 800, maximo: w - 36 }); }) });

const plastico = (color, op = {}) => pintura(color, { r: .34, laca: .7, lacaR: .2, env: .55, ...op });

// Cómo es la de cada lugar: siempre la misma tele, con otra ropa
const ESTILO = {
    pieza: () => ({ cuerpo: plastico('#cdbf9f'), frente: plastico('#e4d8ba'), filete: M.cromo(), perilla: '#b32d27', marca: '#f4efe4', letra: '#5a2a1c', fondo: '#e4d8ba' }),
    ensayo: () => ({ cuerpo: pintura('#211f26', { r: .62, bump: grano([4, 3], .9), bf: .9 }), frente: pintura('#26242b', { r: .55, bump: grano([.01, .01], .9), bf: .5 }), filete: M.acero(), perilla: '#d5d1da', marca: '#26242b', letra: '#d9d4e0', fondo: '#26242b' }),
    terraza: () => ({ cuerpo: plastico('#5d97cd'), frente: plastico('#f3eee2'), filete: M.cromo(), perilla: '#5d97cd', marca: '#f4f0e6', letra: '#1f4672', fondo: '#f3eee2' }),
    living: () => {
        const m = madera({ w: 1024, h: 512, tonos: ['#2a1409', '#5b3018', '#8a5229'], tablas: 1, vetas: 5, semilla: 12, rep: [1, 1] }), f = m.map.clone();
        f.wrapS = f.wrapT = THREE.RepeatWrapping; f.repeat.set(1 / 340, 1 / 300); f.needsUpdate = true;
        return { cuerpo: pintura('#ffffff', { map: m.map, bump: m.bump, r: .36, laca: .6 }), frente: pintura('#ffffff', { map: f, r: .34, laca: .65 }), filete: M.oro(), perilla: '#e9d9b0', marca: '#3a2114', letra: '#ecc877', fondo: '#3a1c0c' };
    },
    tapa: () => ({ cuerpo: pintura('#1b1a1f', { r: .4, laca: .5 }), frente: pintura('#1d1c21', { r: .36, laca: .6 }), filete: M.cromo(), perilla: '#cfcbd4', marca: '#17161a', letra: '#d9d5dd', fondo: '#1d1c21' })
};

function armarTele(g, x0, pique, e) {
    const a = rad(pique), { w, h } = PANTALLA, W = w + FRENTE.lado * 2, H = h + FRENTE.sup + FRENTE.inf, bajo = -h / 2 - FRENTE.inf;
    // El centro de la pantalla: la base del frente queda a la altura de las patas, y todo el
    // frente a la distancia exacta en que la foto está en escala 1
    const yc = PATAS - bajo * Math.cos(a), zc = -yc * Math.tan(a);
    const t = grupo(g, { en: [x0, yc, zc], giro: [-pique, 0, 0] }), cy = (FRENTE.sup - FRENTE.inf) / 2;

    // El frente, de una pieza, con el agujero del tubo
    relieve(t, marcoRedondo(W, H, 31, 0, cy), 20, e.frente, { bisel: 5, curvas: 24, en: [0, 0, -17], agujeros: [marcoRedondo(w + VIDRIO * 2 + 5, h + VIDRIO * 2 + 5, 27)] });
    const anillo = (dw, r, z, grosor, mat) => tubo(t, contorno(w + dw, h + dw, r, 14).slice(0, -1).map(([x, y]) => [x, y, z]), grosor, mat, { cerrado: true, pasos: 400, lados: 12, tipo: 'centripetal' });
    anillo(VIDRIO * 2 + 5, 27, 2.2, 1.7, e.filete);
    relieve(t, marcoRedondo(w + VIDRIO * 2 + 7, h + VIDRIO * 2 + 7, 28), 6, pintura('#0b0a0c', { r: .5 }), { bisel: .5, en: [0, 0, -9] });
    // El tubo: apenas combado, con el brillo del vidrio
    const vidrio = pintura('#0a0b0e', { r: .3, laca: 1, lacaR: .24, env: .95 }), gw = w + VIDRIO * 2, gh = h + VIDRIO * 2;
    const tapa = marcoRedondo(gw, gh, 25), geo = new THREE.ShapeGeometry(tapa, 14), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, -2.6);
    const m = new THREE.Mesh(geo, vidrio); m.receiveShadow = true; t.add(m);
    superficie(t, (u, v) => { const x = (u - .5) * (gw - 16), y = (.5 - v) * (gh - 16); return [x, y, -2.5 + 3.4 * (1 - Math.pow(Math.abs(u - .5) * 2, 2.6)) * (1 - Math.pow(Math.abs(v - .5) * 2, 2.6))]; }, 40, 30, vidrio, { sombra: false });

    // Abajo de la pantalla: la marca, la luz y las dos perillas
    const yp = bajo + 17.5;
    plano(t, [66, 10.8], chapita('ROCKIFY', e.letra, e.fondo), { en: [-w / 2 + 38, yp, 3.4], sombra: false });
    [[w / 2 - 14, 8.6, 32], [w / 2 - 38, 8.6, -40]].forEach(([x, r, giro]) => cosas.perilla(t, { en: [x, yp, 2.4], giro: [90, giro, 0], esc: .92 }, r, e.perilla, e.marca));
    for (let i = 0; i < 9; i++) caja(t, [2.2, 9, 1.4], M.goma(), { en: [-18 + i * 5.6, yp, 3], r: .6 });
    bola(t, 1.9, brilla('#ff5238', 2.6), { en: [w / 2 - 59, yp, 3.4], seg: 16 });
    // El cuerpo: del frente inclinado a la parte de atrás, que está derecha
    const largo = Math.cos(a) * (h / 2 + FRENTE.sup), arriba = yc + largo, aros = 14, f0 = contorno(W - 3, H - 3, 30, 12), f1 = contorno(W - 34, arriba - PATAS - 10, 26, 12), ca = Math.cos(a), sa = Math.sin(a);
    const punto = (u, v) => {
        const i = Math.min(f0.length - 1, Math.round(u * (f0.length - 1))), [x, y] = f0[i], [p, q] = f1[i];
        const d = [x0 + x, yc + (y + cy) * ca + -14 * sa, zc - (y + cy) * sa - 14 * ca], b = [x0 + p, PATAS + (arriba - PATAS - 10) / 2 + q, ATRAS], k = Math.pow(v, 1.15);
        const panza = Math.sin(v * Math.PI) * 4;
        return [d[0] + (b[0] - d[0]) * k + Math.sign(x) * panza, d[1] + (b[1] - d[1]) * k + (y > 0 ? panza * .6 : 0), d[2] + (b[2] - d[2]) * v];
    };
    e.cuerpo.side = THREE.DoubleSide;
    superficie(g, punto, f0.length - 1, aros, e.cuerpo);
    const fondo = grupo(g, { en: [x0, PATAS + (arriba - PATAS - 10) / 2, ATRAS] }); relieve(fondo, marcoRedondo(W - 34, arriba - PATAS - 10, 26), 4, e.cuerpo, { bisel: 1, en: [0, 0, -3] });

    // Manija plegada y antenas en V
    const ym = arriba + 2, zm = zc - (h / 2 + FRENTE.sup) * sa - 22;
    tubo(g, [[x0 - 92, ym - 8, zm], [x0 - 90, ym + 7, zm - 1], [x0 - 78, ym + 13, zm - 2], [x0, ym + 14, zm - 2], [x0 + 78, ym + 13, zm - 2], [x0 + 90, ym + 7, zm - 1], [x0 + 92, ym - 8, zm]], 3.1, e.filete, { pasos: 120, lados: 14, tension: .35 });
    const za = zm - 20;
    cil(g, [9, 12, 9], M.negro(), { en: [x0 + 24, ym + 2, za], seg: 36 });
    for (const [dx, dy, dz] of [[-50, 58, -12], [56, 52, -8]]) { tubo(g, [[x0 + 24, ym + 6, za], [x0 + 24 + dx, ym + 6 + dy, za + dz]], 1.05, M.cromo(), { pasos: 2 }); tubo(g, [[x0 + 24, ym + 6, za], [x0 + 24 + dx * .5, ym + 6 + dy * .5, za + dz * .5]], 1.6, M.cromo(), { pasos: 2 }); bola(g, 2.6, M.cromo(), { en: [x0 + 24 + dx, ym + 6 + dy, za + dz], seg: 16 }); }
    // Las patas, dos patines de metal
    for (const x of [-W / 2 + 44, W / 2 - 44]) tubo(g, [[x0 + x, PATAS + 6, zc - bajo * sa - 10], [x0 + x, 2.6, zc - bajo * sa - 6], [x0 + x, 2.4, zc - bajo * sa - 60], [x0 + x, 2.4, ATRAS + 20]], 2.5, e.filete, { pasos: 60, tension: .2 });
    return { yc, zc };
}

// Para "Solo la tapa" no hay cuarto: una luz pareja, de estudio
export const DE_ESTUDIO = {
    expo: 1.12, contraste: 1.04, saturacion: 1,
    armar: l => l.ambiente({ n: 3, k: .5, eje: [0, 1, .4] }).foco({ en: [-420, 760, 640], a: [0, 120, -80], k: .8, color: '#ffffff', radio: 90, angulo: 44 }).foco({ en: [620, 520, 200], a: [0, 120, -80], k: .35, color: '#dfe6ff', radio: 80, angulo: 44 }),
    reflejos: { techo: '#50525c', piso: '#121114', paneles: [{ de: [-40, 50, 40], w: 40, h: 30, color: '#ffffff', k: 4 }, { de: [50, 34, 10], w: 20, h: 60, color: '#dfe6ff', k: 3 }] }
};

// Dónde se para en la mesa: a la derecha del tocadiscos o, en el celular, atrás y al medio
export const LUGAR = { ancha: 400, alta: 30, tapa: 60 };

// Para dónde cae, según de dónde viene la luz
const SOMBRA = { pieza: [-14, 30], ensayo: [4, 12], terraza: [-22, 34], living: [26, 8], tapa: [10, 6] };

// La mesa no se ve: solo la sombra, más negra donde algo la toca
export function sombraSuelta(g, w, d, en, k) {
    const m = pintura('#000000', { op: .99 }); m.map = lienzo(256, 256, (c, l) => { const q = c.createRadialGradient(l / 2, l / 2, 0, l / 2, l / 2, l / 2); [[0, 1], [.5, .82], [.72, .4], [.88, .1], [1, 0]].forEach(([p, o]) => q.addColorStop(p, `rgba(0,0,0,${o * k})`)); c.clearRect(0, 0, l, l); c.fillStyle = q; c.fillRect(0, 0, l, l); }); const s = plano(g, [w, d], m, { en, giro: [-90, 0, 0], sombra: false }); s.receiveShadow = false;
}

export function tele(escena, r, lugar, vista, v) {
    const g = grupo(escena), x0 = LUGAR[lugar === 'tapa' ? 'tapa' : vista], L = LUCES[lugar] || DE_ESTUDIO, { yc, zc } = armarTele(g, x0, v.pique, ESTILO[lugar]());
    const sombra = (...a) => sombraSuelta(g, ...a);
    const [sx, sz] = SOMBRA[lugar];
    sombra(500, 330, [x0 + sx, .3, -80 + sz], .62); sombra(370, 236, [x0 + sx * .3, .6, -92 + sz * .3], .85);
    reflejos(r, escena, L.reflejos);
    const a = rad(v.pique), Y = yc * Math.cos(a) - zc * Math.sin(a) - v.ojo, { w, h } = PANTALLA;
    const cam = new THREE.PerspectiveCamera(), eje = new THREE.Group();
    eje.rotation.x = -a; cam.position.set(0, v.ojo, v.D); eje.add(cam); escena.add(eje);
    return {
        cam, D: v.D, px: 2.2, pases: 200, calidad: .86,
        ventana: { l: x0 - w / 2 - MARGEN.izq, r: x0 + w / 2 + MARGEN.der, t: Y + h / 2 + MARGEN.sup, b: Y - h / 2 - MARGEN.inf },
        luz: L.armar(iluminar(escena, { centro: [x0, 110, -90], alcance: 380, sesgo: .7 })), expo: L.expo, contraste: L.contraste, saturacion: L.saturacion
    };
}
