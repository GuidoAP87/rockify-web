// ======================================================
//  QUÉ FOTOS SE SACAN Y DESDE DÓNDE
// ======================================================
import * as THREE from 'three';
import { iluminar, reflejos, revelar, compactar, lienzo, dado } from './nucleo.js';
import { armarMesa, LUCES } from './mesa.js';
import { platoDeArriba, brazoDeArriba } from './tocadiscos.js';
import { CUARTOS } from './cuartos.js';
import { tele } from './teles.js';
import { adornar, adornoDeLaTapa, carrete, FUNDA_A_LA_VISTA } from './adornos.js';
import { compartir, mesaDeDisco, mesaDeBanda } from './compartir.js';

// Las dos cámaras de la mesa. Son las mismas de VISTAS en sala.js: si se cambia
// una, hay que cambiar la otra y volver a sacar las fotos.
//   D  distancia del ojo; ojo  altura sobre el centro; pique  grados hacia abajo
export const VISTAS = {
    ancha: { D: 1500, ojo: 221, pique: 32, marco: { l: -960, r: 960, t: 340, b: -370 }, px: 1.8 },
    alta: { D: 1500, ojo: 300, pique: 34, marco: { l: -400, r: 400, t: 400, b: -450 }, px: 2 }
};

// Lo que abarca la foto de los adornos, en las unidades de la mesa. Es el ADORNO de sala.js
export const ADORNO = {
    ancha: { l: 200, r: 640, t: 420, b: -110 },
    alta: { l: -330, r: 330, t: 430, b: 0 }
};

const rad = g => g * Math.PI / 180;

function camaraDeMesa(escena, v) {
    const cam = new THREE.PerspectiveCamera(), eje = new THREE.Group();
    eje.rotation.x = -rad(v.pique); cam.position.set(0, v.ojo, v.D); eje.add(cam); escena.add(eje);
    const m = v.marco;
    return { cam, D: v.D, ventana: { l: m.l, r: m.r, t: m.t - v.ojo, b: m.b - v.ojo } };
}

function camaraDeArriba(escena, m) {
    const cam = new THREE.PerspectiveCamera(), D = 4000;
    cam.position.set(0, D, 0); cam.rotation.x = -Math.PI / 2; escena.add(cam);
    return { cam, D, ventana: m };
}

// El plato gira: solo lo alumbra el aire del lugar, sin una lámpara que gire con él
const luzPareja = (e, L) => iluminar(e, { alcance: 260, mapa: 1024, sesgo: .5 }).ambiente({ n: 3, k: .78, color: () => L.aire });
const luzDeCostado = (e, L) => {
    const l = iluminar(e, { alcance: 260, mapa: 1024, sesgo: .5 }).ambiente({ n: 2, k: .5, color: () => L.aire });
    L.destellos.slice(0, 2).forEach(d => { const k = 640 / Math.hypot(...d.en); l.foco({ en: d.en.map(x => x * k), a: [0, 0, 0], k: d.k * .8, color: claro(d.color), radio: 60, angulo: 40 }); });
    return l;
};
const reflejosDeCostado = (e, r, L) => reflejos(r, e, { techo: '#5a5c66', piso: '#17151a', paneles: [{ de: [-34, 60, -10], w: 22, h: 90, color: claro(L.destellos[1].color), k: 3 }, { de: [60, 34, 0], w: 12, h: 90, color: claro(L.destellos[0].color), k: 4 }] });
const claro = c => '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), .68).getHexString(); // apenas teñido

// El brillo del vinilo. Los surcos son círculos: cada lámpara deja dos destellos que
// salen del centro, donde la luz se refleja justo hacia quien mira.
const ES_LA_TAPA = { ojo: [0, 0, 1500], centro: [158, 0, 0], u: [1, 0, 0], w: [0, -1, 0], n: [0, 0, 1], luces: [{ en: [-420, 900, 620], color: '#ffffff', k: .8 }, { en: [900, 260, 500], color: '#cfd8ff', k: .4 }] };
function brilloDelVinilo(lugar) {
    const v = VISTAS.ancha, a = rad(v.pique), L = LUCES[lugar];
    return { lienzo: brillo(L ? { ojo: [0, v.ojo * Math.cos(a) + v.D * Math.sin(a), v.D * Math.cos(a) - v.ojo * Math.sin(a)], centro: [-58, 64, 4], u: [1, 0, 0], w: [0, 0, 1], n: [0, 1, 0], luces: L.destellos } : ES_LA_TAPA).image, calidad: .68 };
}
function brillo({ ojo, centro, u, w, n, luces }, lado = 512) {
    const R = 148, azar = dado(33), banda = Array.from({ length: 72 }, () => azar(.66, 1.1)), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], uni = p => { const l = Math.hypot(...p); return p.map(x => x / l); };
    const col = luces.map(l => { const c = new THREE.Color(l.color).convertLinearToSRGB(); return [c.r, c.g, c.b].map(x => x * l.k); });
    return lienzo(lado, lado, c => {
        const im = c.createImageData(lado, lado);
        for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
            const p = (x + .5) / lado * 2 - 1, q = (y + .5) / lado * 2 - 1, r = Math.hypot(p, q);
            if (r < .36 || r > 1) continue;
            const rad2 = u.map((_, i) => (u[i] * p + w[i] * q) / r), tan = u.map((_, i) => (-u[i] * q + w[i] * p) / r), P = centro.map((_, i) => centro[i] + rad2[i] * r * R), V = uni(ojo.map((_, i) => ojo[i] - P[i]));
            const surco = r > .43 && r < .93, f = surco ? banda[Math.floor(r * 71)] : .34, borde = r > .975 ? 1.5 : 1, s = [0, 0, 0];
            luces.forEach((l, i) => { const Q = uni(l.en.map((_, k) => l.en[k] - P[k])), H = uni(Q.map((_, k) => Q[k] + V[k])), ht = dot(H, tan), fi = Math.atan2(dot(H, rad2), dot(H, n)); const g = (Math.exp(-ht * ht / .0032) * .62 + Math.exp(-ht * ht / .032) * .2) * (.45 + .55 * Math.min(1, Math.abs(fi) / .3)) * f * borde; for (let k = 0; k < 3; k++) s[k] += col[i][k] * g; });
            const m = Math.min(1, Math.max(...s)), o = (y * lado + x) * 4, suave = Math.min(1, (1 - r) * 90, (r - .36) * 60);
            if (m > 0) { const e = Math.max(...s); for (let k = 0; k < 3; k++) im.data[o + k] = 255 * s[k] / e; im.data[o + 3] = 255 * m * suave * .82; }
        }
        c.putImageData(im, 0, 0);
    });
}

const TOMAS = { 'brillo-tapa': () => brilloDelVinilo('tapa') };
for (const lugar of Object.keys(LUCES)) {
    const L = LUCES[lugar];
    TOMAS[`brillo-${lugar}`] = () => brilloDelVinilo(lugar);
    TOMAS[`plato-${lugar}`] = (e, r) => { platoDeArriba(e); reflejosDeCostado(e, r, L); return { ...camaraDeArriba(e, { l: -160, r: 160, t: 160, b: -160 }), px: 2.2, luz: luzPareja(e, L), expo: 1.05, pases: 120, calidad: .84 }; };
    TOMAS[`brazo-${lugar}`] = (e, r) => { brazoDeArriba(e); reflejosDeCostado(e, r, L); return { ...camaraDeArriba(e, { l: -36, r: 36, t: 72, b: -256 }), px: 4, luz: luzDeCostado(e, L), expo: 1.12, pases: 160, calidad: .88 }; };
    for (const [v, vista] of Object.entries(VISTAS)) {
        const mesa = (e, r, marco = vista.marco, conAdornos) => {
            armarMesa(e, lugar, v, conAdornos && FUNDA_A_LA_VISTA[v]);
            if (conAdornos) adornar(e, lugar, v);
            reflejos(r, e, L.reflejos);
            return { ...camaraDeMesa(e, { ...vista, marco }), px: vista.px, luz: L.armar(iluminar(e, { centro: [0, 0, 0], alcance: 760, sesgo: .9 })), expo: L.expo, contraste: L.contraste, saturacion: L.saturacion, apertura: 5, pases: 200, calidad: .82 };
        };
        TOMAS[`mesa-${lugar}${v === 'alta' ? '-alta' : ''}`] = (e, r) => mesa(e, r);
        TOMAS[`adorno-${lugar}${v === 'alta' ? '-alta' : ''}`] = { con: (e, r) => mesa(e, r, ADORNO[v], true), sin: (e, r) => mesa(e, r, ADORNO[v]) };
    }
}
TOMAS.compartir = (e, r) => compartir(e, r, brillo);
for (const tono of ['blanco', 'negro']) {
    TOMAS[`mesa-disco-${tono}`] = (e, r) => mesaDeDisco(e, r, brillo, tono);
    TOMAS[`mesa-banda-${tono}`] = (e, r) => mesaDeBanda(e, r, brillo, tono);
}
TOMAS['tele-tapa'] = (e, r) => tele(e, r, 'tapa', 'ancha', VISTAS.ancha);
TOMAS['adorno-tapa'] = (e, r) => adornoDeLaTapa(e, r, VISTAS.ancha);
TOMAS['carrete-ensayo'] = (e, r) => { const L = LUCES.ensayo; carrete(e, { giro: [-90, 0, 0] }); reflejosDeCostado(e, r, L); return { ...camaraDeArriba(e, { l: -51, r: 51, t: 51, b: -51 }), px: 3.6, luz: luzPareja(e, L), expo: .8, pases: 120, calidad: .86 }; };
for (const [lugar, cuarto] of Object.entries(CUARTOS)) {
    TOMAS[`tele-${lugar}`] = (e, r) => tele(e, r, lugar, 'ancha', VISTAS.ancha);
    TOMAS[`tele-${lugar}-alta`] = (e, r) => tele(e, r, lugar, 'alta', VISTAS.alta);
    TOMAS[`fondo-${lugar}`] = (e, r) => cuarto(e, r, false);
    TOMAS[`fondo-${lugar}-alta`] = (e, r) => cuarto(e, r, true);
}

// Dónde quedó en la foto cada marca() que dejaron los adornos: el centro, lo que mide y cómo hay
// que deformarlo para que siga a su cara. Va en unidades, desde la esquina de arriba a la izquierda
function buscarMarcas(escena, { cam, D, ventana }) {
    const marcas = {}, inversa = cam.matrixWorld.clone().invert(), n = x => Math.round(x * 1000) / 1000;
    escena.traverse(o => {
        const m = o.userData.marca;
        if (!m) return;
        const ver = (x, y) => { const p = new THREE.Vector3(x, y, 0).applyMatrix4(o.matrixWorld).applyMatrix4(inversa), k = D / -p.z; return [p.x * k - ventana.l, ventana.t - p.y * k]; };
        const [c, i, d, a, b] = [ver(0, 0), ver(-m.w / 2, 0), ver(m.w / 2, 0), ver(0, m.h / 2), ver(0, -m.h / 2)];
        marcas[m.nombre] = [Math.round(c[0] * 10) / 10, Math.round(c[1] * 10) / 10, m.w, m.h, ...[(d[0] - i[0]) / m.w, (d[1] - i[1]) / m.w, (b[0] - a[0]) / m.h, (b[1] - a[1]) / m.h].map(n)];
    });
    return marcas;
}

async function tomar(toma, { escala, pases }) {
    const r = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    const escena = new THREE.Scene();
    const t = await toma(escena, r);
    if (t.lienzo) return { t, foto: t.lienzo, pases: 1, lotes: 0 };
    const lotes = compactar(escena), k = escala || 1, v = t.ventana, marcas = buscarMarcas(escena, t);
    const W = Math.round((v.r - v.l) * t.px * k), H = Math.round((v.t - v.b) * t.px * k), n = pases || t.pases || 256;
    await revelar({ r, escena, W, H, ...t, pases: n, luces: t.luz.luces });
    const achicar = t.reducida || 1; // se saca más grande y se achica: queda más nítida
    const foto = achicar === 1 ? r.domElement : lienzo(W / achicar, H / achicar, (c, w, h) => { c.imageSmoothingQuality = 'high'; c.drawImage(r.domElement, 0, 0, w, h); }).image;
    return { t, foto, pases: n, lotes, marcas };
}

// Dos fotos iguales, una con los adornos y otra sin: queda lo que cambió (las cosas y su sombra),
// que se desvanece en los bordes. Lo demás es transparente
async function diferencia({ con, sin }, op) {
    const copiar = async toma => { const x = await tomar(toma, op), q = lienzo(x.foto.width, x.foto.height, c => c.drawImage(x.foto, 0, 0)).image; return { ...x, foto: q }; };
    const antes = await copiar(sin), x = await copiar(con), w = x.foto.width, h = x.foto.height, k = (op.escala || 1) * x.t.px;
    const leer = q => q.getContext('2d').getImageData(0, 0, w, h), a = leer(antes.foto).data, im = leer(x.foto), b = im.data;
    const mascara = lienzo(w, h, c => {
        const m = c.createImageData(w, h);
        for (let i = 0; i < b.length; i += 4) {
            const p = a[i + 3] / 255, q = b[i + 3] / 255, d = Math.max(...[0, 1, 2].map(j => Math.abs(a[i + j] * p - b[i + j] * q)), Math.abs(a[i + 3] - b[i + 3]));
            m.data[i] = m.data[i + 1] = m.data[i + 2] = 255; m.data[i + 3] = 255 * Math.min(1, Math.max(0, (d - 1.2) / 3));
        }
        c.putImageData(m, 0, 0);
    }).image;
    // se agranda un poco, para que el borde suave caiga donde ya no cambia nada
    const suave = leer(lienzo(w, h, c => { c.filter = `blur(${2.4 * k}px)`; for (let i = 0; i < 3; i++) c.drawImage(mascara, 0, 0); }).image).data, orilla = 16 * k;
    for (let y = 0; y < h; y++) for (let z = 0; z < w; z++) { const i = (y * w + z) * 4 + 3, o = Math.min(1, z / orilla, (w - 1 - z) / orilla, (h - 1 - y) / orilla); b[i] = b[i] * Math.min(1, suave[i] / 255 * 1.6) * o; }
    return { ...x, foto: lienzo(w, h, c => c.putImageData(im, 0, 0)).image, pases: x.pases * 2 };
}

export async function sacarFoto(nombre, op) {
    const toma = TOMAS[nombre];
    if (!toma) throw new Error(`No hay ninguna foto que se llame ${nombre}. Hay: ${Object.keys(TOMAS).join(', ')}`);
    const { t, foto, pases, lotes, marcas } = await (toma.con ? diferencia : tomar)(toma, op);
    return { lienzo: foto, datos: { ancho: foto.width, alto: foto.height, pases, lotes, calidad: t.calidad, tipo: t.tipo, carpeta: t.carpeta, marcas } };
}
