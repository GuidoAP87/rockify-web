// ======================================================
//  LO NUESTRO: los detalles argentinos de las paredes
// ======================================================
// Van en el medio de cada cuarto, al lado de la hoja con los temas: la bandera y las Malvinas en
// la pieza, el cartel fileteado y el bombo en la sala de ensayo, el Obelisco en la terraza, y un
// cuadro de Caminito con un bandoneón en el living. Todo está dibujado acá: no hay fotos de nadie.

import * as THREE from 'three';
import { grupo, caja, cil, bola, aro, plano, disco, torno, tornoSuave, tubo, superficie, pieza, pintura, lienzo, letras, puntos, nube, ruido, dado, madera, grano, tela } from './nucleo.js';
import * as cosas from './cosas.js';

const { M } = cosas;
const CELESTE = '#74acdf', BLANCO = '#fbf9f2', ORO = '#f6b40e', PARDO = '#85340a';

// --------------------------------------------------
//  El sol de la bandera: 32 rayos, uno derecho y uno ondulado
// --------------------------------------------------
export function sol(c, x, y, r) { // r es el radio de la cara; con los rayos mide dos veces y media
    c.save(); c.translate(x, y); c.scale(r, r); c.lineJoin = c.lineCap = 'round'; c.fillStyle = ORO; c.strokeStyle = PARDO; c.lineWidth = .05;
    for (let i = 0; i < 32; i++) {
        c.save(); c.rotate(i * Math.PI / 16); c.beginPath();
        if (i % 2) { c.moveTo(-.12, -.9); c.bezierCurveTo(-.36, -1.3, .2, -1.46, -.03, -1.8); c.bezierCurveTo(-.17, -2.04, .03, -2.2, .02, -2.46); c.bezierCurveTo(.2, -2.2, .26, -2.02, .13, -1.76); c.bezierCurveTo(-.03, -1.46, .36, -1.3, .12, -.9); }
        else { c.moveTo(-.13, -.9); c.lineTo(0, -2.5); c.lineTo(.13, -.9); }
        c.closePath(); c.fill(); c.stroke(); c.restore();
    }
    const g = c.createRadialGradient(-.25, -.3, .1, 0, 0, 1); g.addColorStop(0, '#ffcf4a'); g.addColorStop(1, '#f0a606');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.lineWidth = .07; c.stroke();
    // La cara
    c.lineWidth = .06; c.fillStyle = PARDO;
    for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(s * .62, -.32); c.quadraticCurveTo(s * .38, -.56, s * .12, -.3); c.lineTo(s * .08, .12); c.stroke();
        c.beginPath(); c.moveTo(s * .56, -.12); c.quadraticCurveTo(s * .36, -.3, s * .18, -.12); c.quadraticCurveTo(s * .36, -.02, s * .56, -.12); c.stroke();
        c.beginPath(); c.arc(s * .36, -.14, .08, 0, 7); c.fill();
    }
    c.beginPath(); c.moveTo(-.12, .2); c.quadraticCurveTo(0, .3, .12, .2); c.stroke();
    c.beginPath(); c.moveTo(-.3, .5); c.quadraticCurveTo(0, .42, .3, .5); c.quadraticCurveTo(0, .72, -.3, .5); c.closePath(); c.fillStyle = '#c0561a'; c.fill(); c.stroke();
    c.restore();
}

// La bandera, colgada de dos clavos: se afloja en el medio y hace pliegues
export function bandera(p, op, [w, h] = [236, 148]) {
    const g = grupo(p, op), e = 6;
    const t = lienzo(w * e, h * e, (c, W, H) => {
        c.fillStyle = CELESTE; c.fillRect(0, 0, W, H); c.fillStyle = BLANCO; c.fillRect(0, H / 3, W, H / 3);
        sol(c, W / 2, H / 2, H / 3 * .36);
        c.strokeStyle = 'rgba(60,80,110,.3)'; c.lineWidth = 2; c.setLineDash([9, 6]); for (const y of [H / 3 + 5, H * 2 / 3 - 5]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
        c.strokeRect(10, 10, W - 20, H - 20); c.setLineDash([]);
        const r = dado(25); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(50,50,80,${r(.008, .03)})`; c.beginPath(); c.ellipse(r(0, W), r(0, H), r(30, 200), r(10, 60), r(0, 3), 0, 7); c.fill(); }
    });
    const cae = (a, b) => Math.sin(a * Math.PI) * (7 - 3 * b) + Math.sin(a * 11 + b * 2) * .9;
    superficie(g, (a, b) => {
        const borde = Math.pow(Math.abs(a - .5) * 2, 6);
        return [(a - .5) * w * (1 - .012 * Math.sin(b * Math.PI)), h / 2 - b * h - cae(a, b), 5 + (Math.sin(a * 15.5 + b * 1.7) * 5.4 + Math.sin(a * 27 - b * 2.4) * 1.9) * (.35 + .65 * b) * (1 - borde * .7) + b * b * 4];
    }, 150, 60, pintura('#ffffff', { map: t, r: .92, bump: tela([44, 28]), bf: .8, doble: true, env: .1 }));
    for (const s of [-1, 1]) { cil(g, [2.7, 2.7, 1.6], M.oro(), { en: [s * (w / 2 - 5), h / 2 - 5, 8], giro: [90, 0, 0], seg: 20 }); bola(g, 1.9, M.acero(), { en: [s * (w / 2 - 5), h / 2 - 5, 9.6], seg: 14 }); }
    return g;
}

// --------------------------------------------------
//  Las Malvinas: el contorno es el del logo (tools/logo.py), del Instituto Geográfico Nacional
// --------------------------------------------------
const ISLAS = (await (await fetch(new URL('../logo.py', import.meta.url))).text()).split('CONTORNO = [')[1].split('\n]')[0]
    .replace(/"\s*\n\s+"/g, '').match(/"[^"]+"/g).map(s => s.slice(1, -1).trim().split(/\s+/).map(q => q.split(',').map(Number)));

function costa(c, x, y, k) { c.beginPath(); for (const isla of ISLAS) { isla.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](x + a * k, y + b * k)); c.closePath(); } }

export function malvinas(p, op) { // una lámina escolar
    const g = grupo(p, op), w = 138, h = 98, e = 9;
    const t = lienzo(w * e, h * e, c => {
        c.scale(e, e); c.fillStyle = '#f4ecd6'; c.fillRect(0, 0, w, h); c.save(); c.beginPath(); c.rect(5, 5, w - 10, h - 10); c.clip();
        const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#8fc4e4'); q.addColorStop(1, '#6aa9d4'); c.fillStyle = q; c.fillRect(0, 0, w, h);
        const x = 71, y = 57, k = .0486; c.lineJoin = 'round';
        for (const [a, col] of [[15, 'rgba(255,255,255,.12)'], [10, 'rgba(255,255,255,.16)'], [5.4, 'rgba(255,255,255,.24)'], [2, 'rgba(255,255,255,.5)']]) { c.lineWidth = a; c.strokeStyle = col; costa(c, x, y, k); c.stroke(); }
        c.strokeStyle = 'rgba(30,70,120,.3)'; c.lineWidth = .25; for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(i * 20 - 3, 0); c.lineTo(i * 20 - 3, h); c.stroke(); } for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(0, i * 20); c.lineTo(w, i * 20); c.stroke(); }
        // La tierra, con los colores de la bandera
        c.save(); costa(c, x, y, k); c.clip(); c.fillStyle = '#e9c96a'; c.fillRect(0, 0, w, h); const r = dado(82); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${r() > .5 ? '196,150,60' : '120,160,80'},${r(.08, .3)})`; c.beginPath(); c.ellipse(r(10, 130), r(26, 90), r(2, 9), r(1, 4), r(0, 3), 0, 7); c.fill(); } c.restore();
        c.lineWidth = .5; c.strokeStyle = '#6d4a1c'; costa(c, x, y, k); c.stroke();
        // Rosa de los vientos y nombres
        c.save(); c.translate(17, 78); for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * Math.PI / 4); c.fillStyle = i % 2 ? '#c8372d' : '#1d3157'; c.beginPath(); c.moveTo(-1.5, 0); c.lineTo(0, i % 2 ? -4.6 : -8); c.lineTo(1.5, 0); c.fill(); c.restore(); } c.restore();
        const n = (s, a, b, cuerpo, op2) => letras(c, s, a, b, cuerpo, { color: '#1d3157', peso: 700, ...op2 });
        n('GRAN MALVINA', 47, 64, 3.6, { color: '#5a3510' }); n('SOLEDAD', 88, 45, 3.8, { color: '#5a3510' }); c.fillStyle = '#c8372d'; c.beginPath(); c.arc(x + 940 * k, y - 100 * k, 1.1, 0, 7); c.fill(); n('Puerto Argentino', 117, 47.4, 3.3, { peso: 600 });
        c.restore();
        c.fillStyle = '#1d3157'; c.fillRect(5, 5, w - 10, 17); n('ISLAS MALVINAS', w / 2, 14, 11.4, { color: '#fff', familia: 'Mundial86', peso: 400 });
        c.strokeStyle = '#1d3157'; c.lineWidth = .8; c.strokeRect(5, 5, w - 10, h - 10);
        c.fillStyle = CELESTE; c.fillRect(5.4, 88.4, w - 10.8, 4.2); c.fillStyle = 'rgba(90,60,20,.12)'; c.fillRect(0, h / 2 - .3, w, .6); c.fillRect(w / 2 - .3, 0, .6, h);
    });
    superficie(g, (a, b) => [(a - .5) * w, (.5 - b) * h, 1.8 + Math.pow(Math.abs(a - .5) * 2, 4) * 3.2 + Math.pow(b, 5) * 7 * a], 40, 24, pintura('#ffffff', { map: t, r: .8, env: .08, doble: true }));
    [[-62, 43, '#c8372d'], [62, 43, '#e9b93a'], [-62, -43, '#3f8f6b']].forEach(([x, y, k]) => chinche(g, x, y, 5, k));
    return g;
}

const chinche = (p, x, y, z, color) => { cil(p, [2.7, 3.5, 5.4], pintura(color, { r: .3, laca: .6 }), { en: [x, y, z + 2.4], giro: [90, 0, 0], seg: 18 }); };

// Papeles sueltos: el boleto capicúa, el ancho de espadas y la escarapela
export function boleto(p, op) {
    const m = lienzo(300, 560, (c, w, h) => {
        c.fillStyle = '#f2dfb4'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(200,55,45,.16)'; for (let y = 0; y < h; y += 14) c.fillRect(0, y, w, 6);
        c.strokeStyle = '#b3352b'; c.lineWidth = 5; c.strokeRect(14, 14, w - 28, h - 28); letras(c, 'BOLETO', w / 2, 62, 50, { color: '#8f241c', peso: 800 }); letras(c, 'capicúa', w / 2, 122, 58, { color: '#1d2c6b', familia: 'Caveat Brush', peso: 400 });
        c.save(); c.translate(w / 2, 338); c.rotate(-Math.PI / 2); letras(c, '27 1 72', 0, 8, 122, { color: '#231512', familia: 'Mundial86', peso: 400, maximo: 340 }); c.restore();
    });
    return superficie(p, (a, b) => [(a - .5) * 24, (.5 - b) * 44, 1.4 + Math.pow(b, 3) * 5], 8, 14, pintura('#ffffff', { map: m, r: .9, doble: true, env: .06 }), op);
}

export function escarapela(p, op) {
    const g = grupo(p, op), cel = pintura(CELESTE, { r: .8, bump: tela([6, 2]), doble: true }), bl = pintura(BLANCO, { r: .8, bump: tela([6, 2]), doble: true });
    for (const s of [-1, 1]) for (const [d, m] of [[-3.4, cel], [0, bl], [3.4, cel]]) superficie(g, (a, b) => [s * (2 + b * 9) + (a - .5) * 3.6 + d, -4 - b * 28 + (b > .9 ? Math.abs(d) * -.2 : 0), 2 + Math.sin(b * 5 + s) * 1.6 + b * 2], 3, 14, m);
    const rueda = (r1, r2, z, m) => superficie(g, (a, b) => { const q = a * Math.PI * 2, k = r1 + (r2 - r1) * b; return [Math.cos(q) * k, Math.sin(q) * k, z + Math.sin(q * 20) * 1.1 * b - b * 1.6]; }, 160, 5, m);
    rueda(0, 14.5, 4.6, cel); rueda(0, 10.4, 6.6, bl); rueda(0, 5.6, 8.4, cel); bola(g, 2.4, M.oro(), { en: [0, 0, 9.4], seg: 20, esc: [1, 1, .6] });
    return g;
}

// --------------------------------------------------
//  Fileteado porteño
// --------------------------------------------------
const suave = (pts, n = 46) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(n).map(v => [v.x, v.y]);
const TONOS = { // sombra, base, luz y brillo
    oro: ['#8a3f0c', '#e0921c', '#f8cf4e', '#fff6c8'], rojo: ['#5e0d12', '#c0281f', '#ee6a45', '#ffd9bd'], verde: ['#0d3b2a', '#1f7d4d', '#74c06a', '#e4f7b8'],
    celeste: ['#1c4c80', '#5b9bd6', '#a9d5f2', '#ffffff'], crema: ['#9a7a4a', '#e8d6a8', '#fbf3d8', '#ffffff'], rosa: ['#7d1b3a', '#d8527a', '#f7a6b8', '#fff0f2']
};
let lado = 1; // la luz viene siempre de arriba a la izquierda, también en la mitad espejada

// Una pincelada: arranca con panza y termina finita, con su borde, su sombra y su clareado
function pincel(c, pts, g, tono, { panza = .3, punta = .06, suelta = true, brilla = [.12, .62] } = {}) {
    const q = pts.length > 24 ? pts : suave(pts), N = q.length - 1, [som, base, luz, brillo] = TONOS[tono], L = [-.55 * lado, -.83];
    const nor = q.map((_, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(N, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; });
    const an = t => g * (t < panza ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - t / panza, 2))) : punta + (1 - punta) * Math.pow(1 - (t - panza) / (1 - panza), .85));
    const forma = (k, corre = 0, suma = 0, [de, a1] = [0, 1]) => {
        const va = [], vuelve = [];
        q.forEach(([x, y], i) => { const t = i / N; if (t < de || t > a1) return; const a = an(t) * (de || a1 < 1 ? Math.sin((t - de) / (a1 - de) * Math.PI) : 1), [nx, ny] = nor[i], d = nx * L[0] + ny * L[1], cx = x + nx * d * a * corre, cy = y + ny * d * a * corre, m = a * k / 2 * (corre ? Math.abs(d) : 1) + suma; va.push([cx + nx * m, cy + ny * m]); vuelve.unshift([cx - nx * m, cy - ny * m]); });
        c.beginPath(); [...va, ...vuelve].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath();
    };
    if (suelta) { c.save(); c.translate(1.5 * lado, 1.9); c.fillStyle = 'rgba(0,0,0,.42)'; forma(1, 0, .5); c.fill(); c.restore(); }
    c.fillStyle = '#160705'; forma(1, 0, .55); c.fill();
    c.fillStyle = base; forma(1); c.fill();
    c.save(); forma(1); c.clip(); c.globalAlpha = .85; c.fillStyle = som; forma(.62, -.42); c.fill(); c.fillStyle = luz; forma(.5, .3); c.fill(); c.globalAlpha = 1; c.fillStyle = brillo; forma(.13, .34, 0, brilla); c.fill(); c.restore();
}

function perla(c, x, y, r, tono = 'crema') {
    const [som, base, luz] = TONOS[tono]; c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.arc(x + 1.2 * lado, y + 1.5, r + .4, 0, 7); c.fill(); c.fillStyle = '#160705'; c.beginPath(); c.arc(x, y, r + .5, 0, 7); c.fill();
    const g = c.createRadialGradient(x - r * .4 * lado, y - r * .45, r * .1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.35, luz); g.addColorStop(.75, base); g.addColorStop(1, som); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}

// Una voluta: entra por un tallo y se enrosca. s = 1 gira como las agujas del reloj
const parejo = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getSpacedPoints(n).map(v => [v.x, v.y]);
function voluta(c, entrada, [x, y], r, a0, s, g, tono, vueltas = 1.5) {
    const caracol = Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = a0 + s * t * vueltas * Math.PI * 2, k = r * Math.pow(1 - t * .84, 1.05); return [x + Math.cos(a) * k, y + Math.sin(a) * k]; });
    pincel(c, parejo([...entrada, ...caracol], 110), g, tono, { panza: .5, punta: .34, brilla: [.2, .74] }); const u = caracol[14]; perla(c, u[0], u[1], g * .46, tono);
}

// Una hoja de acanto: del tallo salen pinceladas que se abren para un lado y se dan vuelta en la punta
function acanto(c, tallo, largo, giro, tonos, n = 7) {
    const q = parejo(tallo, 80), paso = tallo.slice(1).reduce((t, [x, y], i) => t + Math.hypot(x - tallo[i][0], y - tallo[i][1]), 0) / n;
    for (let i = n; i >= 0; i--) {
        const t = i / (n + .4), k = Math.floor(t * 78), [x, y] = q[k], [x2, y2] = q[k + 2], d = Math.hypot(x2 - x, y2 - y), T = [(x2 - x) / d, (y2 - y) / d], N = [-T[1] * giro, T[0] * giro], l = largo * (1 - t * .52), P = (a, b) => [x + (T[0] * a + N[0] * b) * l, y + (T[1] * a + N[1] * b) * l];
        pincel(c, [P(-.1, -.02), P(.28, .16), P(.6, .42), P(.78, .74), P(.74, 1)], paso * (1.12 - t * .4), tonos[i % tonos.length], { panza: .5, punta: .05, suelta: i % 2 === 0 });
    }
    pincel(c, [...tallo], paso * .5, tonos[tonos.length - 1], { panza: .2, punta: .1 });
}

function flor(c, x, y, r, tono) {
    const [som, base, luz, brillo] = TONOS[tono];
    c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.arc(x + 1.6 * lado, y + 2, r * 1.02, 0, 7); c.fill();
    for (const [n, R, giro, k] of [[6, r, 0, 1], [5, r * .66, .4, .8]]) for (let i = 0; i < n; i++) {
        c.save(); c.translate(x, y); c.rotate(giro + i * Math.PI * 2 / n); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-R * .62, -R * .3, -R * .56, -R * 1.02, -R * .08, -R * .94); c.quadraticCurveTo(0, -R * .84, R * .08, -R * .94); c.bezierCurveTo(R * .56, -R * 1.02, R * .62, -R * .3, 0, 0);
        const g = c.createRadialGradient(0, 0, R * .1, 0, -R * .3, R); g.addColorStop(0, som); g.addColorStop(.5, base); g.addColorStop(1, luz); c.fillStyle = g; c.fill(); c.lineWidth = .7; c.strokeStyle = '#1c0608'; c.stroke();
        c.strokeStyle = brillo; c.globalAlpha = .75 * k; c.lineWidth = R * .05; c.lineCap = 'round'; c.beginPath(); c.moveTo(-R * .3, -R * .5); c.quadraticCurveTo(-R * .34, -R * .82, -R * .12, -R * .84); c.stroke(); c.globalAlpha = 1; c.restore();
    }
    perla(c, x, y, r * .2, 'oro'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(x + Math.cos(a) * r * .31, y + Math.sin(a) * r * .31, r * .045, 0, 7); c.fill(); }
}

// La cinta argentina, con las puntas dobladas. onda(x) dice cuánto sube o baja
function cinta(c, x0, x1, y, alto, onda) {
    const N = 120, X = i => x0 + (x1 - x0) * i / N, franja = (a, b, col) => { c.beginPath(); for (let i = 0; i <= N; i++) c.lineTo(X(i), y + onda(X(i)) + a * alto); for (let i = N; i >= 0; i--) c.lineTo(X(i), y + onda(X(i)) + b * alto); c.closePath(); c.fillStyle = col; c.fill(); };
    for (const s of [-1, 1]) { // las colas, que pasan por atrás
        const x = s < 0 ? x0 : x1, d = alto * .34, a = alto / 2, poli = (col, ...p) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
        c.save(); c.translate(x, y + onda(x) + d); c.scale(s, 1); c.save(); c.translate(1.4 * s, 2); poli('rgba(0,0,0,.42)', [-1, -a], [21, -a - 2], [13, -1], [21, a - 2], [-1, a]); c.restore();
        poli('#4d86bd', [-1, -a], [21, -a - 2], [13, -1], [21, a - 2], [-1, a]); poli('#dfe3e2', [-1, -alto * .18], [15.6, -alto * .2], [13, -1], [15.6, alto * .14], [-1, alto * .18]);
        poli('#183f6c', [0, a], [-13, a - d], [0, a - d - 1]); c.lineWidth = .8; c.strokeStyle = '#160705'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-1, -a); c.lineTo(21, -a - 2); c.lineTo(13, -1); c.lineTo(21, a - 2); c.lineTo(0, a); c.lineTo(-13, a - d); c.stroke(); c.restore();
    }
    c.save(); c.translate(1.6, 2.2); franja(-.5, .5, 'rgba(0,0,0,.42)'); c.restore();
    franja(-.54, .54, '#160705'); franja(-.5, .5, CELESTE); franja(-.27, .27, '#fdfbf4'); franja(-.5, -.43, '#b9dcf5'); franja(.42, .5, '#3f78b4');
    const g = c.createLinearGradient(x0, 0, x1, 0); for (const [k, a] of [[0, .4], [.12, 0], [.3, .13], [.44, 0], [.62, .16], [.8, 0], [1, .42]]) g.addColorStop(k, `rgba(10,30,70,${a})`); franja(-.5, .5, g);
}

function letraFileteada(c, texto, x, y, cuerpo) {
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = `400 ${cuerpo}px Milonga`;
    for (let i = 9; i > 0; i--) { c.fillStyle = i > 7 ? 'rgba(0,0,0,.35)' : `rgb(${70 + (7 - i) * 11},${10 + (7 - i) * 2},${12 + (7 - i) * 2})`; c.fillText(texto, x + i * .55, y + i * .62); }
    c.lineWidth = 3.4; c.strokeStyle = '#1b0706'; c.strokeText(texto, x, y);
    const g = c.createLinearGradient(0, y - cuerpo * .46, 0, y + cuerpo * .42); [[0, '#fffbe2'], [.3, '#ffdf74'], [.5, '#f6b22a'], [.52, '#e07d18'], [.8, '#c8431c'], [1, '#8f1d16']].forEach(([k, col]) => g.addColorStop(k, col)); c.fillStyle = g; c.fillText(texto, x, y);
    // El filo: claro arriba a la izquierda, oscuro abajo a la derecha, por adentro de la letra
    const t = c.getTransform(), m = c.canvas;
    const filo = (dx, dy, col) => { const f = document.createElement('canvas'); f.width = m.width; f.height = m.height; const h = f.getContext('2d'); h.setTransform(t); Object.assign(h, { textAlign: 'center', textBaseline: 'middle', font: c.font }); h.fillStyle = col; h.fillText(texto, x, y); h.globalCompositeOperation = 'destination-out'; h.fillStyle = '#000'; h.fillText(texto, x + dx, y + dy); c.save(); c.resetTransform(); c.drawImage(f, 0, 0); c.restore(); };
    filo(.9, 1, 'rgba(255,255,240,.95)'); filo(-.9, -1, 'rgba(70,8,10,.6)'); c.restore();
}

// El cartel: Rock Nacional
const dibujoFileteado = (w = 292, h = 182, e = 6) => lienzo(w * e, h * e, c => {
    c.scale(e, e); const f = c.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * .62); f.addColorStop(0, '#12525e'); f.addColorStop(.6, '#0c3440'); f.addColorStop(1, '#071c26'); c.fillStyle = f; c.fillRect(0, 0, w, h);
    c.translate(w / 2, h / 2);
    // Los filetes del borde
    const marco = (d, g, col) => { c.lineWidth = g; c.strokeStyle = col; c.beginPath(); c.roundRect(-w / 2 + d, -h / 2 + d, w - 2 * d, h - 2 * d, 12 - d * .3); c.stroke(); };
    marco(5, 4.2, '#5e0d12'); marco(4.6, 2.8, '#d23a26'); marco(4.1, .7, '#ffc9a8'); marco(9.2, 1.1, '#e9b93a');
    const mitad = () => {
        // De arriba y de abajo salen dos tallos que se enroscan en las puntas, llenos de hojas
        voluta(c, [[-10, -71], [-36, -75.4], [-68, -75.6], [-96, -71.6]], [-114, -50], 17.5, -1.75, -1, 7.4, 'oro');
        acanto(c, [[-28, -73], [-52, -73.6], [-74, -71], [-92, -65]], 15, -1, ['verde', 'verde', 'oro'], 6);
        acanto(c, [[-131, -50], [-133, -38], [-128, -28], [-116, -24]], 13, -1, ['celeste', 'celeste', 'crema'], 4);
        voluta(c, [[-10, 75], [-38, 78.6], [-70, 78], [-97, 73.8]], [-115, 52], 17.5, 1.75, 1, 7.4, 'crema');
        acanto(c, [[-30, 76], [-54, 76.4], [-76, 73.4], [-94, 67]], 14, 1, ['rojo', 'oro', 'oro'], 6);
        acanto(c, [[-132, 50], [-134, 39], [-129, 29], [-118, 25]], 12, 1, ['verde', 'verde', 'oro'], 4);
        acanto(c, [[-103, -9], [-98, -20], [-100, -30]], 8, 1, ['verde', 'oro'], 3);
        flor(c, -117, 0, 16.5, 'rojo');
        [[-20, -64, 2.1], [-26, -63.4, 1.7], [-31, -62, 1.3]].forEach(([x, y, r]) => perla(c, x, y, r, 'rosa'));
        pincel(c, [[-7, 69], [-18, 62.6], [-32, 62], [-41, 66.4]], 3.4, 'celeste');
    };
    lado = 1; mitad(); c.save(); c.scale(-1, 1); lado = -1; mitad(); c.restore(); lado = 1;
    sol(c, 0, -69, 6.6); flor(c, 0, 72, 10.5, 'rosa');
    letraFileteada(c, 'Rock', 0, -19, 76);
    const onda = x => Math.sin(x * .034) * 3.6; cinta(c, -84, 84, 37, 26, onda);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '400 21px Milonga'; const palabra = 'NACIONAL', anchos = [...palabra].map(l => c.measureText(l).width + 1.7), total = anchos.reduce((a, b) => a + b); let x = -total / 2;
    [...palabra].forEach((l, i) => { const cx = x + anchos[i] / 2; c.save(); c.translate(cx, 38 + onda(cx)); c.rotate(Math.atan(Math.cos(cx * .034) * 3.6 * .034)); c.fillStyle = 'rgba(20,40,90,.3)'; c.fillText(l, .8, 1); c.fillStyle = '#14265a'; c.fillText(l, 0, 0); c.restore(); x += anchos[i]; });
    // Los años: barniz amarillento y algún raspón
    c.translate(-w / 2, -h / 2); const r = dado(1965); for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(${r() > .5 ? '255,235,190' : '0,0,0'},${r(.03, .12)})`; c.lineWidth = r(.15, .6); const a = r(0, w), b = r(0, h); c.beginPath(); c.moveTo(a, b); c.lineTo(a + r(-14, 14), b + r(-6, 6)); c.stroke(); }
    c.fillStyle = 'rgba(190,130,40,.07)'; c.fillRect(0, 0, w, h);
});

export function cartelFileteado(p, op) {
    const g = grupo(p, op), w = 292, h = 182, palo = pintura('#3a2415', { r: .7, bump: grano([8, 2], .5), bf: 1.4 });
    caja(g, [w + 10, h + 10, 9], palo, { en: [0, 0, 0], r: 2 }); plano(g, [w, h], pintura('#ffffff', { map: dibujoFileteado(w, h), r: .36, laca: .5, lacaR: .3, env: .32 }), { en: [0, 0, 4.7], sombra: false });
    for (const [x, y, a, b] of [[0, h / 2 + 2.6, w + 10, 5.4], [0, -h / 2 - 2.6, w + 10, 5.4], [-w / 2 - 2.6, 0, 5.4, h + 10], [w / 2 + 2.6, 0, 5.4, h + 10]]) caja(g, [a, b, 13], palo, { en: [x, y, 1.4], r: 1.6 });
    for (const x of [-w / 2 + 1, w / 2 - 1]) for (const y of [-h / 2 + 1, h / 2 - 1]) bola(g, 2.6, M.bronce(), { en: [x, y, 8], seg: 16, esc: [1, 1, .6] });
    return g;
}

// --------------------------------------------------
//  El bombo legüero: tronco ahuecado, parches con el pelo puesto y tientos
// --------------------------------------------------
export function bomboLeguero(p, op) {
    const g = grupo(p, op), R = 42, H = 86, tronco = madera({ w: 1024, h: 512, tonos: ['#4a2810', '#80501f', '#a87238', '#c08f50'], tablas: 1, vetas: 4, semilla: 21 }), mt = pintura('#ffffff', { map: tronco.map, bump: tronco.bump, bf: 1.6, r: .55, laca: .25 });
    tornoSuave(g, [[R - .6, 0], [R + 1.4, H * .25], [R + 2, H * .5], [R + 1.4, H * .75], [R - .6, H]], mt, { seg: 110 });
    const aroM = pintura('#6d3f1a', { r: .55, bump: grano([10, 1], .6), bf: 1.2 }), cuero = pintura('#e6d2a8', { r: .85 });
    // Los parches van con el pelo del animal, que asoma arriba y abajo de los aros
    const pelo = puntos(2048, 256, (x, y) => { const m = nube(x * .0085, y * .013 + 4, 3), v = ruido(x * .7, y * .06) * .55 + ruido(x * 1.6, y * .12) * .45, k = .5 + v * .75, t = m > .5 ? [240, 230, 208] : [112, 62, 28]; return t.map(a => Math.min(255, a * k)); });
    const pie = puntos(512, 512, (x, y) => { const d = Math.hypot(x - 256, y - 256) / 256, m = nube(x * .02, y * .02, 4), v = ruido(x * .3, y * .3); return d < .74 ? [222 - m * 40, 198 - m * 46, 152 - m * 48] : [150 + v * 70, 112 + v * 66, 70 + v * 60]; });
    for (const s of [0, 1]) {
        const q = grupo(g, { en: [0, s ? H : 0, 0], esc: [1, s ? 1 : -1, 1] });
        superficie(q, (a, b) => {
            const w = a * Math.PI * 2, f = Math.sin(w * 61) * .5 + Math.sin(w * 137 + 2) * .5, l = Math.min(1, b / .3), k = Math.max(0, (b - .3) / .7), r = R - 7 + 12.6 * l + k * (3.4 + f * 1.8);
            return [Math.cos(w) * r, 5.4 - 3.6 * l * l * l - k * (25 + f * 5), Math.sin(w) * r];
        }, 460, 18, pintura('#ffffff', { map: pelo, r: .98, bump: pelo, bf: 4, env: .05, doble: true }));
        disco(q, R - 5, pintura('#ffffff', { map: pie, r: .8, env: .1 }), { en: [0, 5.3, 0], giro: [-90, 0, 0], seg: 90 });
        torno(q, [[R + 5.2, -13], [R + 9.6, -12.6], [R + 10, -9.4], [R + 9.6, -6.2], [R + 5.2, -5.8]], aroM, { seg: 120 });
    }
    // Los tientos, en zigzag de un aro al otro, con sus presillas
    const n = 9, soga = pintura('#eadfbe', { r: .95, bump: tela([2, 40]) }), P = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    for (let i = 0; i < n; i++) { const a = (i + .1) / n * Math.PI * 2, b = (i + .6) / n * Math.PI * 2, d = (i + 1.1) / n * Math.PI * 2; tubo(g, [P(a, R + 11, H - 9), P((a + b) / 2, R + 8.4, H / 2), P(b, R + 11, 9)], 1.15, soga, { pasos: 14, lados: 8 }); tubo(g, [P(b, R + 11, 9), P((b + d) / 2, R + 8.4, H / 2), P(d, R + 11, H - 9)], 1.15, soga, { pasos: 14, lados: 8 }); caja(g, [8, 6.6, 3], cuero, { en: P(b, R + 10, 25), giro: [0, 90 - b * 57.3, 0], r: 1.2 }); }
    // Las baquetas, cruzadas arriba
    for (const [x, z, a] of [[-6, 6, 24], [8, -4, -28]]) { const q = grupo(g, { en: [x, H + 8, z], giro: [0, a, 0] }); cil(q, [1.9, 1.9, 78], mt, { giro: [0, 0, 90], seg: 14 }); bola(q, 5.6, pintura('#f0e6cf', { r: .98, bump: tela([5, 5]), bf: 3 }), { en: [39, 1.4, 0], seg: 24, esc: [1.25, 1, 1] }); }
    return g;
}

// --------------------------------------------------
//  Caminito, al óleo
// --------------------------------------------------
const dibujoCaminito = () => lienzo(1200, 840, (c, W, H) => {
    const e = 4, w = W / e, h = H / e, r = dado(1959); c.scale(e, e);
    let g = c.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#3f8fd0'); g.addColorStop(1, '#cfe7f0'); c.fillStyle = g; c.fillRect(0, 0, w, 130);
    for (const [x, y, k] of [[52, 22, 1], [150, 14, .8], [214, 34, 1.15], [278, 16, .7]]) for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(255,252,244,${r(.25, .6)})`; c.beginPath(); c.ellipse(x + r(-20, 20) * k, y + r(-4, 4) * k, r(8, 17) * k, r(3, 7) * k, 0, 0, 7); c.fill(); }
    const osc = (col, k) => { const n = parseInt(col.slice(1), 16); return `rgb(${[16, 8, 0].map(s => Math.round(Math.max(0, Math.min(255, (n >> s & 255) * k)))).join()})`; };
    // Una casa de chapa: x, ancho, techo, color y sus ventanas [dx, y, ancho, alto, postigos]
    const casa = (x, a, techo, col, techito, vent, piso = 150) => {
        c.fillStyle = col; c.fillRect(x, techo, a, piso - techo); for (let i = 0; i < a; i += 3.4) { c.fillStyle = osc(col, .8); c.fillRect(x + i, techo, 1.1, piso - techo); c.fillStyle = osc(col, 1.16); c.fillRect(x + i + 1.7, techo, .8, piso - techo); }
        for (let y = techo + 26; y < piso; y += 28) { c.fillStyle = osc(col, .68); c.fillRect(x, y, a, .9); }
        c.fillStyle = techito; c.beginPath(); c.moveTo(x - 3, techo + 3); c.lineTo(x + 2, techo - 6); c.lineTo(x + a - 2, techo - 6); c.lineTo(x + a + 3, techo + 3); c.fill(); c.fillStyle = osc(techito, .62); c.fillRect(x - 3, techo + 2.4, a + 6, 1.6);
        c.fillStyle = 'rgba(30,20,50,.3)'; c.fillRect(x, techo + 4, a, 3.4); c.fillRect(x + a - 2.6, techo, 2.6, piso - techo);
        for (const [dx, y, vw, vh, post, balcon] of vent) {
            c.fillStyle = '#f5ead2'; c.fillRect(x + dx - 1.4, y - 1.4, vw + 2.8, vh + 2.8); c.fillStyle = '#2b2a45'; c.fillRect(x + dx, y, vw, vh); c.fillStyle = 'rgba(150,190,220,.5)'; c.fillRect(x + dx + 1, y + 1, vw * .4, vh * .4); c.fillStyle = '#f5ead2'; c.fillRect(x + dx + vw / 2 - .4, y, .8, vh);
            for (const s of [-1, 1]) { const px = s < 0 ? x + dx - vw * .56 - 1.2 : x + dx + vw + 1.2; c.fillStyle = post; c.fillRect(px, y - .8, vw * .56, vh + 1.6); c.fillStyle = osc(post, .7); for (let i = 1; i < vh; i += 2.2) c.fillRect(px + .6, y + i, vw * .56 - 1.2, .8); }
            if (balcon) { c.fillStyle = osc(techito, .8); c.fillRect(x + dx - 9, y + vh + 1, vw + 18, 2.4); c.fillStyle = '#1c1826'; c.fillRect(x + dx - 9, y + vh - 9, vw + 18, .9); for (let i = 0; i <= vw + 17; i += 2.6) c.fillRect(x + dx - 9 + i, y + vh - 9, .55, 10); for (const i of [2, 11]) { c.fillStyle = ['#c8372d', '#e9b93a', '#e2577f'][i % 3]; for (let q = 0; q < 6; q++) { c.beginPath(); c.arc(x + dx - 5 + i + r(-2.4, 2.4), y + vh - 11 + r(-2, 2), 1.3, 0, 7); c.fill(); } c.fillStyle = '#2f7a3c'; c.fillRect(x + dx - 7 + i, y + vh - 9.6, 5, 2); } }
        }
    };
    casa(-6, 58, 40, '#f2c02e', '#c8372d', [[14, 54, 11, 18, '#2f6fb0', true], [36, 54, 10, 17, '#2f8a55'], [13, 100, 13, 34, '#c8372d'], [37, 104, 10, 16, '#2f6fb0']]);
    casa(246, 60, 36, '#e2602a', '#2f8a55', [[14, 50, 11, 18, '#f2c02e', true], [37, 52, 10, 17, '#2f6fb0'], [14, 102, 12, 32, '#1f7a8a'], [37, 104, 10, 16, '#f2c02e']]);
    casa(52, 52, 54, '#2a86b8', '#f2c02e', [[11, 66, 10, 16, '#f2c02e'], [31, 66, 10, 16, '#c8372d'], [9, 106, 11, 30, '#e2602a'], [30, 108, 11, 15, '#f2f0e4']]);
    casa(196, 52, 50, '#c8372d', '#2a86b8', [[11, 62, 10, 16, '#2f8a55'], [30, 62, 10, 16, '#f2c02e'], [10, 104, 11, 32, '#2a86b8'], [31, 108, 10, 15, '#f2c02e']]);
    casa(104, 46, 64, '#3f9a5c', '#c8372d', [[17, 74, 11, 17, '#e2577f', true], [8, 112, 10, 26, '#f2c02e'], [28, 112, 9, 14, '#c8372d']]);
    casa(150, 46, 58, '#8a5fae', '#f2c02e', [[17, 70, 11, 17, '#2a86b8'], [9, 110, 10, 28, '#3f9a5c'], [28, 112, 9, 14, '#f2c02e']]);
    // El cartel de la calle y la ropa tendida de balcón a balcón
    c.fillStyle = '#17264d'; c.fillRect(66, 90, 36, 10); letras(c, 'CAMINITO', 84, 95.6, 7, { color: '#f5ead2', peso: 800, maximo: 32 });
    c.strokeStyle = '#f5ead2'; c.lineWidth = .6; c.beginPath(); c.moveTo(98, 60); c.quadraticCurveTo(150, 74, 200, 58); c.stroke(); [['#f7f5ee', 112], ['#74acdf', 123], ['#f2c02e', 135], ['#e2577f', 150], ['#f7f5ee', 163], ['#c8372d', 176], ['#74acdf', 187]].forEach(([col, x]) => { const y = 60 + Math.sin((x - 98) / 102 * Math.PI) * 7; c.fillStyle = col; c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 4, y); c.lineTo(x + 3.6, y + 10); c.lineTo(x - 3.6, y + 10.6); c.fill(); });
    // La vereda y los adoquines
    c.fillStyle = '#b9a58c'; c.beginPath(); c.moveTo(0, 150); c.lineTo(w, 150); c.lineTo(w, 164); c.lineTo(0, 164); c.fill(); c.fillStyle = '#7a6a66'; c.fillRect(0, 162, w, 2.4);
    c.fillStyle = '#5f5a68'; c.fillRect(0, 164, w, h - 164); for (let y = 164, k = 0; y < h; k++) { const al = 2.4 + (y - 164) * .1, an = 8 + (y - 164) * .26; for (let x = w / 2 - Math.ceil(w / 2 / an + 1) * an + (k % 2) * an / 2; x < w; x += an) { const t = r(.72, 1.25); c.fillStyle = `rgb(${128 * t},${116 * t},${122 * t})`; c.beginPath(); c.roundRect(x + .5, y + .4, an - 1, al - .8, 1); c.fill(); } y += al; }
    g = c.createLinearGradient(0, 164, 0, h); g.addColorStop(0, 'rgba(40,20,60,.42)'); g.addColorStop(.5, 'rgba(40,20,60,.05)'); c.fillStyle = g; c.fillRect(0, 164, w, h - 164); c.fillStyle = 'rgba(255,214,140,.22)'; c.beginPath(); c.ellipse(158, 196, 78, 13, 0, 0, 7); c.fill();
    // El farol
    c.save(); c.translate(-20, 0); c.fillStyle = '#17141f'; c.fillRect(65.6, 98, 2.8, 98); c.beginPath(); c.moveTo(60, 198); c.lineTo(63, 184); c.lineTo(71, 184); c.lineTo(74, 198); c.fill(); c.beginPath(); c.moveTo(61, 98); c.lineTo(58, 80); c.lineTo(76, 80); c.lineTo(73, 98); c.fill(); c.fillStyle = '#ffe9a6'; c.beginPath(); c.moveTo(62.4, 96); c.lineTo(60, 82); c.lineTo(74, 82); c.lineTo(71.6, 96); c.fill(); c.fillStyle = '#17141f'; c.beginPath(); c.moveTo(56, 80.6); c.lineTo(67, 71); c.lineTo(78, 80.6); c.fill(); c.restore();
    // Una pareja bailando el tango: él con traje y sombrero, ella de rojo, en un gancho
    c.save(); c.translate(160, 197); c.scale(.98, .98); c.fillStyle = 'rgba(20,10,30,.45)'; c.beginPath(); c.ellipse(3, 1.4, 25, 3.4, 0, 0, 7); c.fill();
    c.fillStyle = '#1b1828'; c.beginPath(); c.moveTo(-9, -44); c.bezierCurveTo(-15, -40, -14, -28, -12, -22); c.lineTo(-17, 0); c.lineTo(-10, 0); c.lineTo(-5, -18); c.lineTo(3, 0); c.lineTo(10, 0); c.lineTo(3, -22); c.bezierCurveTo(4, -32, 3, -42, -2, -45); c.closePath(); c.fill();
    c.fillStyle = '#b3202a'; c.beginPath(); c.moveTo(7, -41); c.bezierCurveTo(1, -36, 4, -29, 5, -25); c.bezierCurveTo(-1, -16, 1, -10, 4, -8); c.lineTo(13, -9); c.lineTo(22, -14); c.bezierCurveTo(19, -22, 13, -26, 12, -27); c.bezierCurveTo(14, -33, 14, -38, 11, -41); c.closePath(); c.fill();
    c.strokeStyle = '#e6b18c'; c.lineCap = 'round'; c.lineWidth = 2.3; c.beginPath(); c.moveTo(8, -9); c.lineTo(9, -1); c.stroke(); c.beginPath(); c.moveTo(14, -12); c.lineTo(23, -10); c.lineTo(28, -17); c.stroke(); c.fillStyle = '#b3202a'; c.fillRect(6.6, -1.6, 6, 1.8); c.fillRect(27, -20, 1.8, 5);
    c.strokeStyle = '#1b1828'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-6, -40); c.quadraticCurveTo(2, -31, 11, -33); c.stroke(); c.strokeStyle = '#e6b18c'; c.lineWidth = 2.1; c.beginPath(); c.moveTo(9, -38); c.quadraticCurveTo(0, -37, -8, -42); c.stroke(); c.strokeStyle = '#1b1828'; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, -41); c.lineTo(-19, -47); c.stroke(); c.strokeStyle = '#e6b18c'; c.lineWidth = 2; c.beginPath(); c.moveTo(8, -39); c.quadraticCurveTo(-4, -50, -19, -48); c.stroke();
    c.fillStyle = '#d9a27c'; c.beginPath(); c.arc(-4, -49, 4.2, 0, 7); c.fill(); c.beginPath(); c.arc(5.4, -46.6, 3.8, 0, 7); c.fill(); c.fillStyle = '#2a1612'; c.beginPath(); c.arc(7.4, -48, 3.8, 0, 7); c.fill(); c.beginPath(); c.arc(11, -46, 2.2, 0, 7); c.fill(); c.fillStyle = '#c8372d'; c.beginPath(); c.arc(8, -51, 1.4, 0, 7); c.fill();
    c.fillStyle = '#14121c'; c.fillRect(-10.4, -52.6, 13, 1.8); c.beginPath(); c.moveTo(-8.4, -52); c.lineTo(-7.6, -57.4); c.lineTo(-.6, -57.6); c.lineTo(.6, -52); c.fill(); c.restore();
    letras(c, 'La Boca', w - 25, h - 7, 8, { color: '#f2dfb4', familia: 'Caveat Brush', peso: 400 });
});

// Pasa un dibujo a pinceladas: cada una toma el color de donde cae
function alOleo(orig, { n = 30000, semilla = 7 } = {}) {
    const W = orig.width, H = orig.height, d = orig.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, r = dado(semilla), alto = document.createElement('canvas'); alto.width = W; alto.height = H; const a = alto.getContext('2d'); a.fillStyle = '#777'; a.fillRect(0, 0, W, H);
    const luz = (x, y) => { const i = (Math.max(0, Math.min(H - 1, y | 0)) * W + Math.max(0, Math.min(W - 1, x | 0))) * 4; return d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; };
    const map = lienzo(W, H, c => {
        c.drawImage(orig, 0, 0); c.lineCap = a.lineCap = 'round';
        for (let i = 0; i < n; i++) {
            const t = i / n, x = r(0, W), y = r(0, H), k = (Math.floor(y) * W + Math.floor(x)) * 4, gx = luz(x + 4, y) - luz(x - 4, y), gy = luz(x, y + 4) - luz(x, y - 4), borde = Math.hypot(gx, gy);
            const ang = borde > 14 ? Math.atan2(gy, gx) + Math.PI / 2 + r(-.2, .2) : (y < H * .56 && y > H * .3 ? Math.PI / 2 : 0) + r(-.6, .6), l = (borde > 14 ? r(3, 7) : r(7, 19)) * (1.25 - t * .6), g = (borde > 14 ? r(1.4, 2.6) : r(2.6, 6)) * (1.2 - t * .5), j = r(-15, 15), v = r(-7, 7);
            c.strokeStyle = `rgba(${d[k] + j + v},${d[k + 1] + j},${d[k + 2] + j - v},.82)`; c.lineWidth = g; const dx = Math.cos(ang) * l / 2, dy = Math.sin(ang) * l / 2; c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy); c.stroke();
            const q = r(70, 190); a.strokeStyle = `rgba(${q},${q},${q},.6)`; a.lineWidth = g * .8; a.beginPath(); a.moveTo(x - dx, y - dy); a.lineTo(x + dx, y + dy); a.stroke();
        }
    });
    return { map, bump: lienzo(W, H, c => c.drawImage(alto, 0, 0), { gris: true }) };
}
export const oleoDeCaminito = () => alOleo(dibujoCaminito().image);

export function cuadro(p, op, { map, bump }, [w, h]) {
    const g = grupo(p, op), oro = pintura('#c99a45', { m: .85, r: .38, bump: grano([6, 1], .7), bf: 2.4 }), oscuro = pintura('#3b2212', { r: .5, laca: .3 });
    plano(g, [w, h], pintura('#ffffff', { map, bump, bf: 2.6, r: .5, env: .22 }), { en: [0, 0, 4], sombra: false });
    // La moldura: tres escalones, con las puntas a inglete
    const lados = [[w, h, 0], [h, w, 90], [w, h, 180], [h, w, 270]]; lados.forEach(([largo, otro, a]) => { const q = grupo(g, { giro: [0, 0, a] }), d = otro / 2; const s = new THREE.Shape([[0, 3], [1.5, 6], [3.4, 6.2], [4.6, 9], [8, 12.6], [11, 13], [13, 10.6], [14.6, 5], [14.8, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
        const geo = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, steps: 1 }), pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); pos.setXYZ(i, (z - .5) * (largo + 2 * x), d + x, y); } geo.computeVertexNormals(); const m = oro.clone(); m.side = THREE.DoubleSide; pieza(q, geo, m); });
    for (const [x, y, a, b] of [[0, h / 2 - .6, w, 1.6], [0, -h / 2 + .6, w, 1.6], [-w / 2 + .6, 0, 1.6, h], [w / 2 - .6, 0, 1.6, h]]) caja(g, [a, b, 2], oscuro, { en: [x, y, 4.6], r: 0 });
    return g;
}

// --------------------------------------------------
//  El bandoneón, apenas abierto
// --------------------------------------------------
export function bandoneon(p, op) {
    const g = grupo(p, op), L = 29, laca = pintura('#24110b', { r: .22, laca: 1, env: .7 }), nacar = pintura('#f4efe4', { r: .25, laca: .7, env: .9 }), plata = M.cromo(), r = dado(38);
    // Las guardas de nácar que rodean cada caja
    const guarda = lienzo(1024, 288, (c, w, h) => { c.fillStyle = '#2a140c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() > .5 ? '120,60,30' : '0,0,0'},${r(.03, .14)})`; c.fillRect(r(0, w), r(0, h), r(20, 160), r(1, 3)); } c.fillStyle = '#f1ece0'; for (const y of [22, h - 34]) { c.fillRect(0, y, w, 5); for (let x = 0; x < w; x += 32) { c.save(); c.translate(x + 16, y + (y < 99 ? 26 : -20)); c.rotate(Math.PI / 4); c.fillStyle = ['#f6f2e8', '#d9e6e6', '#f0dfe2'][x / 32 % 3]; c.fillRect(-7, -7, 14, 14); c.restore(); } }
        for (let x = 64; x < w; x += 128) { c.save(); c.translate(x, h / 2); for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.fillStyle = i % 2 ? '#f6f2e8' : '#cfe0e4'; c.beginPath(); c.ellipse(0, -22, 9, 19, 0, 0, 7); c.fill(); } c.fillStyle = '#d9a441'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.restore(); } });
    const caja1 = (x, s) => { // una de las dos cajas; s dice para qué lado mira
        const q = grupo(g, { en: [x, L, 0], giro: [0, s > 0 ? 0 : 180, 0] }); caja(q, [21, 2 * L, 2 * L], laca, { r: 3.2 });
        const cinta1 = pintura('#ffffff', { map: guarda, r: .25, laca: .9, env: .6 }); for (const [giro, en] of [[[0, 0, 0], [0, 0, L + .15]], [[0, 180, 0], [0, 0, -L - .15]]]) plano(q, [17.6, 2 * L - 7], cinta1.clone(), { en, giro, sombra: false }).geometry.attributes.uv.array.set([.0, 1, .3, 1, 0, 0, .3, 0].map((v, i) => i % 2 ? (v ? .95 : .05) : v)); plano(q, [17.6, 2 * L - 7], cinta1, { en: [0, L + .15, 0], giro: [-90, 0, 0], sombra: false });
        // La tapa, calada, con los botones y la correa
        const calado = lienzo(640, 640, (c, w) => { c.fillStyle = '#3b1d10'; c.fillRect(0, 0, w, w); c.strokeStyle = '#f1ece0'; c.lineWidth = 9; c.strokeRect(26, 26, w - 52, w - 52); c.fillStyle = '#c99a45'; c.fillRect(54, 54, w - 108, 196); c.fillStyle = '#160a06'; for (let y = 82; y < 236; y += 36) for (let i = 76 + (y / 36 % 2 | 0) * 20; i < w - 80; i += 40) { c.beginPath(); c.arc(i, y, 10, 0, 7); c.fill(); c.beginPath(); c.ellipse(i + 20, y + 18, 6, 13, .6, 0, 7); c.fill(); } });
        plano(q, [2 * L - 5, 2 * L - 5], pintura('#ffffff', { map: calado, r: .35, laca: .5 }), { en: [10.7, 0, 0], giro: [0, 90, 0], sombra: false });
        caja(q, [5, 27, 2 * L - 14], pintura('#4a2413', { r: .35, laca: .6 }), { en: [12, -11, 0], r: 1.4 }); for (let f = 0; f < 4; f++) for (let i = 0; i < 7; i++) cil(q, [1.75, 1.75, 3.4], nacar, { en: [15.4, -2.4 - f * 5.6 - Math.pow((i - 3) / 3, 2) * 2.2, (i - 3) * 5.7 + (f % 2) * 2.6], giro: [0, 0, 90], seg: 16 });
        superficie(q, (a, b) => [13 + Math.sin(a * Math.PI) * 11, 3 + (b - .5) * 8, (a - .5) * (2 * L - 9)], 24, 3, pintura('#2a1710', { r: .6, doble: true, bump: grano([4, 1], .6) }));
        for (const y of [-L + 2, L - 2]) for (const z of [-L + 2, L - 2]) bola(q, 3.4, plata, { en: [0, y, z], seg: 18, esc: [2.2, 1, 1] });
    };
    caja1(-40, -1); caja1(40, 1);
    // El fuelle: un cuadrado que se achica y se agranda en cada pliegue
    const n = 13, F = 60, papel = lienzo(2048, 64, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5e1119'); q.addColorStop(.5, '#8f1f27'); q.addColorStop(1, '#5e1119'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#d9a441'; for (let x = 0; x < w; x += 32) { c.save(); c.translate(x + 16, h / 2); c.rotate(Math.PI / 4); c.fillRect(-7, -7, 14, 14); c.restore(); } });
    const cuadrado = (a, s) => { const w = a * Math.PI * 2, x = Math.cos(w), y = Math.sin(w), k = Math.pow(Math.pow(Math.abs(x), 9) + Math.pow(Math.abs(y), 9), -1 / 9); return [x * k * s, y * k * s]; };
    for (let i = 0; i < n; i++) for (const m of [0, 1]) { const x0 = -F / 2 + (i + m * .5) * F / n, x1 = x0 + F / n / 2; superficie(g, (a, b) => { const t = m ? 1 - b : b, [y, z] = cuadrado(a, L - 7 + t * 6.2 + Math.sin(i / n * Math.PI) * 1.2); return [x0 + (x1 - x0) * b, L + y, z]; }, 72, 1, pintura('#ffffff', { map: papel, r: .7, doble: true, env: .2 })); if (!m) for (const y of [-1, 1]) for (const z of [-1, 1]) bola(g, 1.5, plata, { en: [x1, L + y * (L - 1.4), z * (L - 1.4)], seg: 10 }); }
    for (const x of [-19, 19]) for (const y of [2 * L - 3]) caja(g, [9, 3.4, 5], plata, { en: [x * 1.45, y + 2.2, L - 12], r: 1 });
    return g;
}

// --------------------------------------------------
//  El almanaque de taco: el día lo escribe la página
// --------------------------------------------------
const TACO = { w: 74, h: 104, block: { x: 0, y: -25, w: 44, h: 40 } };
export function almanaque(p, op) {
    const g = grupo(p, op), { w, h, block: b } = TACO;
    const t = lienzo(w * 9, h * 9, c => {
        c.scale(9, 9); c.fillStyle = '#f3e4bf'; c.fillRect(0, 0, w, h); c.save(); c.beginPath(); c.roundRect(5, 14, w - 10, 38, 2); c.clip();
        let q = c.createLinearGradient(0, 14, 0, 52); [[0, '#3d5f9a'], [.45, '#e58a5a'], [.72, '#ffd27a'], [.74, '#8a5a2a'], [1, '#c08a3a']].forEach(([k, col]) => q.addColorStop(k, col)); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#fff1b0'; c.beginPath(); c.arc(50, 40, 6, 0, 7); c.fill(); c.fillStyle = '#8a5a2a'; c.fillRect(0, 42, w, 20); c.fillStyle = '#b98238'; for (let i = 0; i < 60; i++) c.fillRect((i * 37) % 74, 43 + (i * 7) % 9, .5, 2.2);
        // Un gaucho a caballo, al tranco, y un ombú
        c.fillStyle = '#22140f'; c.beginPath(); c.ellipse(13, 33, 11, 7, 0, 0, 7); c.ellipse(20, 30, 7, 5, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(11, 45); c.lineTo(12, 35); c.lineTo(16, 35); c.lineTo(18, 45); c.fill();
        c.save(); c.translate(39, 46); c.scale(.62, .62); c.beginPath(); c.moveTo(-15, -13); c.bezierCurveTo(-13, -19, 6, -18, 10, -17); c.lineTo(17, -26); c.lineTo(19, -29); c.lineTo(20, -26); c.lineTo(25, -20); c.lineTo(23, -18); c.lineTo(18, -19); c.lineTo(13, -9); c.lineTo(12, 0); c.lineTo(10, 0); c.lineTo(9, -7); c.lineTo(5, 0); c.lineTo(3, 0); c.lineTo(5, -8); c.lineTo(-8, -8); c.lineTo(-8, 0); c.lineTo(-10, 0); c.lineTo(-12, -6); c.lineTo(-15, 0); c.lineTo(-17, 0); c.lineTo(-15, -8); c.bezierCurveTo(-19, -8, -20, -4, -20, 0); c.bezierCurveTo(-23, -6, -21, -13, -15, -13); c.fill();
        c.beginPath(); c.moveTo(-4, -17); c.lineTo(-5, -29); c.lineTo(3, -30); c.lineTo(6, -17); c.lineTo(4, -6); c.lineTo(1, -6); c.lineTo(1, -16); c.fill(); c.beginPath(); c.arc(-.6, -32.6, 3.1, 0, 7); c.fill(); c.fillRect(-6.4, -35, 11.6, 1.5); c.fillRect(-3.4, -38, 5.6, 3.4); c.fillStyle = '#c8372d'; c.beginPath(); c.moveTo(-5.4, -29.6); c.lineTo(3.4, -30.4); c.lineTo(5.4, -20); c.lineTo(-6, -19); c.fill(); c.restore(); c.restore();
        c.strokeStyle = '#8f241c'; c.lineWidth = .7; c.strokeRect(2.4, 2.4, w - 4.8, h - 4.8); c.strokeRect(5, 14, w - 10, 38); letras(c, 'ALMACÉN EL ROCK', w / 2, 8.6, 6.2, { color: '#8f241c', peso: 800, maximo: w - 14 }); letras(c, 'ramos generales', w / 2, h - 5.4, 5.2, { color: '#5a3510', familia: 'Caveat Brush', peso: 400 });
    });
    superficie(g, (a, c) => [(a - .5) * w, (.5 - c) * h, 1.2 + Math.pow(c, 4) * 2.4], 14, 14, pintura('#ffffff', { map: t, r: .75, env: .1, doble: true }));
    for (let i = 0; i < 5; i++) caja(g, [b.w - i * .12, b.h - i * .2, 1], M.papel(), { en: [b.x + Math.sin(i * 3) * .3, b.y, 2.6 + i * 1.05], r: 0 });
    superficie(g, (a, c) => [b.x + (a - .5) * b.w, b.y + (.5 - c) * b.h, 8.2 + Math.pow(c, 3) * 2.6 * a], 10, 10, pintura('#fbf8ef', { r: .9, env: .06, doble: true })); caja(g, [b.w + 1, 4.4, 8.6], pintura('#b3261e', { r: .5 }), { en: [b.x, b.y + b.h / 2 - 1, 5.4], r: .6 }); for (const x of [-12, 12]) cil(g, [1.3, 1.3, 1], M.oro(), { en: [b.x + x, b.y + b.h / 2 - 1, 10], giro: [90, 0, 0], seg: 14 });
    cil(g, [2.2, 2.2, 5], M.acero(), { en: [0, h / 2 - 3.4, 4], giro: [90, 0, 0], seg: 16 });
    return g;
}
