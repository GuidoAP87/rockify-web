// ======================================================
//  LA IMAGEN QUE SALE AL COMPARTIR EL ENLACE
// ======================================================
// Fotos desde arriba, de 1200 x 630. La de la portada queda en img/compartir.jpg: el logo es
// el disco que está sonando y el nombre son letras apoyadas en la mesa. Las otras dos son la
// mesa donde tools/enlaces pone la tapa de cada disco y la foto de cada banda.
//
// WhatsApp a veces las recorta en un cuadrado: lo importante tiene que entrar en los 630
// puntos del medio. Lo de los costados se puede perder.

import * as THREE from 'three';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { iluminar, reflejos, grupo, caja, cil, aro, disco, torno, pieza, superficie, pintura, lienzo, letras, madera } from './nucleo.js';
import { tocadiscos, brazoDeArriba, PLATO, EJE, ALTO } from './tocadiscos.js';
import { ESTILO, laqueada } from './mesa.js';
import * as cosas from './cosas.js';
import { ANCHO, ALTO as ALTURA, OJO, DISCO, BANDA } from '../enlaces/medidas.js';

const PX = 1.36;             // puntos por milímetro en la foto final
const ARRIBA = 163;          // lo que se ve por encima del centro del disco, en milímetros
const PUA = 137;             // a qué distancia del centro apoya la púa

// La mesa de siempre; z es la altura del medio de la foto
function mesaDeMadera(p, z = 0) {
    const m = madera({ w: 4096, h: 2048, tonos: ['#1f120b', '#3f2616', '#5a3b24', '#735233'], tablas: 5, vetas: 4, semilla: 8 });
    pieza(p, new THREE.PlaneGeometry(1300, 650), laqueada(m), { en: [0, 0, z], giro: [-90, 0, 0], sombra: false });
}

// La lámpara, arriba a la derecha, y la cámara, que mira derecho hacia abajo
function sacar(escena, r, { z = 0, px, arriba, ...op }) {
    reflejos(r, escena, { techo: '#2a3048', piso: '#1c120b', paneles: [{ de: [40, 34, -50], w: 34, h: 30, color: '#ffb468', k: 9 }, { de: [-60, 50, -10], w: 30, h: 40, color: '#9db8ff', k: 3 }, { de: [10, 60, 30], w: 60, h: 24, color: '#fff2e0', k: 1.4 }] });
    const luz = iluminar(escena, { centro: [0, 0, z], alcance: 560, mapa: 2048, sesgo: .8 })
        .ambiente({ n: 2, k: .36, eje: [.1, 1, -.2], color: d => d[0] < 0 ? [.74, .86, 1.22] : [1.22, 1.0, .8] })
        .punto({ en: [300, 560, z - 270], k: 1.28, ref: 640, color: '#ffc58c', radio: 46 })
        .foco({ en: [-520, 900, z], a: [0, 0, z], k: .4, color: '#cfdcff', radio: 120, angulo: 50 });
    const cam = new THREE.PerspectiveCamera(), w = ANCHO / px, h = ALTURA / px, t = arriba ?? h / 2;
    cam.position.set(0, OJO, 0); cam.rotation.x = -Math.PI / 2; escena.add(cam);
    return { cam, D: OJO, ventana: { l: -w / 2, r: w / 2, t, b: t - h }, px: px * 2, reducida: 2, luz, expo: 1.14, contraste: 1.09, saturacion: 1.06, vineta: .8, pases: 150, ...op };
}

// El logo, dibujado en el tamaño que haga falta
async function logo(lado, cual = 'logo-grande') {
    const svg = (await (await fetch(`../../img/${cual}.svg`)).text()).replace('<svg ', `<svg width="${lado}" height="${lado}" `);
    const im = new Image();
    im.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
    await im.decode();
    return lienzo(lado, lado, c => c.drawImage(im, 0, 0, lado, lado));
}

// El disco con el logo impreso. El sol va en relieve, tapando el eje
function vinilo(p, op, mapa, luz) {
    const g = grupo(p, op), negro = pintura('#0d0c10', { r: .4, laca: .3 });
    cil(g, [153, 153, .6], pintura('#0b0a0d', { r: .95 }), { en: [0, .3, 0], seg: 180 }); // el paño, que asoma apenas
    torno(g, [[0, .6], [149, .6], [150, 1.4], [149.4, 2.4], [148.6, 2.6], [0, 2.6]], negro, { seg: 220 });
    disco(g, 149.4, pintura('#ffffff', { map: mapa, r: .5, laca: .25, lacaR: .3, env: .25 }), { en: [0, 2.66, 0], giro: [-90, 0, 0], seg: 220, sombra: false });
    const m = pintura('#ffffff', { map: luz, r: 1, op: .999 });
    m.opacity = .4; m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = luz; m.emissiveIntensity = .45;
    disco(g, 149, m, { en: [0, 2.8, 0], giro: [-90, 0, 0], seg: 180, sombra: false, orden: 2 }).castShadow = false;
    torno(g, [[7.4, 2.6], [7.4, 9.6], [6.6, 11.2], [4.6, 12.2], [0, 12.6]], pintura('#ffab10', { r: .34, laca: .6 }), { seg: 60 });
    return g;
}

// Las letras del encabezado, con volumen
async function nombre(p, texto, { ancho, z, alto = 17, aire = 7 }) {
    const f = new Font(await new TTFLoader().loadAsync('../../fonts/mundial86.ttf'));
    const cuerpo = 100, k = cuerpo / f.data.resolution, g = grupo(p);
    const mat = pintura('#f6f1e7', { r: .36, laca: .5, lacaR: .22, luz: .1 });
    const area = p => Math.abs(THREE.ShapeUtils.area(p));
    const letras = [...texto].map(c => { // el contorno más grande es la letra; los otros, sus huecos
        const [letra, ...huecos] = f.generateShapes(c, cuerpo).flatMap(s => [s, ...s.holes]).map(s => s.getPoints(16)).sort((a, b) => area(b) - area(a));
        const forma = new THREE.Shape(letra);
        forma.holes = huecos.map(h => new THREE.Path(h));
        return { avance: f.data.glyphs[c].ha * k, forma };
    });
    const total = letras.reduce((s, l) => s + l.avance, 0), esc = (ancho - aire * (texto.length - 1)) / total;
    let x = -ancho / 2;
    for (const l of letras) {
        const geo = new THREE.ExtrudeGeometry(l.forma, { depth: (alto - 3) / esc, bevelEnabled: true, bevelThickness: 1.5 / esc, bevelSize: 1.1 / esc, bevelOffset: -.6 / esc, bevelSegments: 4, curveSegments: 16 });
        pieza(g, geo, mat, { en: [x, 1.5, z], giro: [-90, 0, 0], esc });
        x += l.avance * esc + aire;
    }
    return g;
}

export async function compartir(escena, r, brillo) {
    const g = grupo(escena);
    mesaDeMadera(g, 95);

    // El equipo, con el disco justo en el medio de la foto
    const x = -PLATO.x;
    const lema = t => ['EL TEMPLO DEL', 'ROCK NACIONAL'].forEach((s, i) => t(s, 118, 138 + i * 15, i ? 14.6 : 11, { familia: 'Mundial86', peso: 400 }));
    tocadiscos(g, { ...ESTILO.pieza(), marca: lema }, { en: [x, 0, 0] });
    const luces = [{ en: [520, 900, -760], color: '#ffd9ae', k: .8 }, { en: [-900, 700, -300], color: '#a9c2ff', k: .5 }];
    vinilo(g, { en: [0, ALTO + 14, 0] }, await logo(2048), brillo({ ojo: [0, 4000, 0], centro: [0, 63, 0], u: [1, 0, 0], w: [0, 0, 1], n: [0, 1, 0], luces }, 1024));

    // El brazo, girado hasta que la púa apoya en el borde del disco
    const ex = EJE.x + x, ez = EJE.z, d = Math.hypot(ex, ez), hacia = Math.atan2(-ex, -ez);
    const abre = Math.acos((240 * 240 + d * d - PUA * PUA) / (2 * 240 * d));
    brazoDeArriba(grupo(g, { en: [ex, ALTO + 27, ez], giro: [0, (hacia + abre) * 180 / Math.PI, 0] }));

    await nombre(g, 'ROCKIFY', { ancho: 400, z: 269 });

    // Lo de siempre, alrededor
    cosas.mate(g, { en: [-262, 0, -58], giro: [0, 200, 0] });
    cosas.hojas(g, { en: [-372, 0, 120], giro: [0, 9, 0] }); cosas.lapiz(g, { en: [-352, 11, 196], giro: [0, 16, 0] });
    cosas.casete(g, 'Rock nacional', { en: [-372, 0, -92], giro: [0, 14, 0] }, '#e4ddcb', '#3f77ad');
    cosas.pua(g, '#75aadb', { en: [-236, 0, 206], giro: [0, 24, 0] }); cosas.pua(g, '#e8b52c', { en: [-222, 0, 244], giro: [0, -40, 0] });
    cosas.auriculares(g, { en: [402, 0, -70], giro: [0, -18, 0] }, '#2a2830');
    cosas.entrada(g, '01873', { en: [366, 0, 178], giro: [0, 14, 0] }); cosas.entrada(g, '01874', { en: [352, 1.6, 226], giro: [0, -8, 0] }, '#75aadb');

    return sacar(escena, r, { z: 60, px: PX, arriba: ARRIBA, calidad: .9, tipo: 'jpeg', carpeta: 'img' });
}

// --------------------------------------------------
//  Las mesas de los discos y de las bandas
// --------------------------------------------------
// De cada una se sacan dos fotos iguales, con lo que va impreso en blanco y en negro. Lo que
// cambia de una a otra es la luz que recibe el papel: con eso componer.js le pone encima
// cualquier tapa y queda alumbrada como todo lo demás. Las medidas son las de medidas.js.
const TONOS = { blanco: '#ebe9e6', negro: '#000000' };

// Una funda acostada, apenas inflada en el medio
function funda(p, { x, z, alto, lado, giro }, tono) {
    const g = grupo(p, { en: [x, 0, z], giro: [0, giro, 0] }), panza = t => 1 - Math.pow(Math.abs(t * 2 - 1), 5);
    caja(g, [lado, 4.2, lado], pintura('#d8d0bf', { r: .9 }), { en: [0, alto - 2.2, 0], r: 1.4 });
    superficie(g, (u, v) => [(u - .5) * lado, alto + panza(u) * panza(v) * 1.5, (v - .5) * lado], 40, 40, pintura(TONOS[tono], { r: .62, laca: .2, lacaR: .32, env: .12 }), { sombra: false });
    return g;
}

// El vinilo que asoma. Los surcos y la etiqueta también se imprimen después
function viniloLiso(p, { x, z, alto }, tono, luz) {
    const g = grupo(p, { en: [x, 0, z] });
    torno(g, [[0, 0], [149, 0], [150, 1], [149.4, alto - .2], [148.6, alto], [0, alto]], pintura('#040405', { r: .66, env: .05 }), { seg: 220 });
    const m = pintura('#ffffff', { map: luz, r: 1, op: .999 });
    m.opacity = .3; m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = luz; m.emissiveIntensity = .6;
    disco(g, 149, m, { en: [0, alto + .1, 0], giro: [-90, 0, 0], seg: 180, sombra: false, orden: 2 }).castShadow = false;
    disco(g, 51.5, pintura(TONOS[tono], { r: .72 }), { en: [0, alto + .3, 0], giro: [-90, 0, 0], seg: 120, sombra: false });
    disco(g, 3.7, pintura('#160d08', { r: 1 }), { en: [0, alto + .5, 0], giro: [-90, 0, 0], seg: 40, sombra: false });
}

// Una chapita con el logo, de las que se prenden en la campera
function chapita(p, op, mapa, R = 29) {
    const g = grupo(p, op), cupula = superficie(g, (u, v) => { const a = u * Math.PI * 2, d = v * R; return [Math.cos(a) * d, 2 + 6.4 * Math.sqrt(1 - Math.pow(v * .97, 2)), Math.sin(a) * d]; }, 96, 24, pintura('#ffffff', { map: mapa, r: .3, laca: 1, lacaR: .07, env: .5, doble: true }));
    const { position: q, uv } = cupula.geometry.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + q.getX(i) / R / 2, .5 - q.getZ(i) / R / 2);
    aro(g, [R - .2, 1.5], cosas.M.cromo(), { en: [0, 2.6, 0], giro: [90, 0, 0], seg: 96, lados: 12 });
}

export async function mesaDeDisco(escena, r, brillo, tono) {
    const g = grupo(escena), f = DISCO.funda, v = DISCO.vinilo, h = DISCO.hoja, giro = f.giro * Math.PI / 180;
    mesaDeMadera(g);
    const centro = [f.x + Math.cos(giro) * v.x, v.alto, f.z - Math.sin(giro) * v.x];
    const luces = [{ en: [470, 900, -640], color: '#ffd9ae', k: .8 }, { en: [-900, 700, -300], color: '#a9c2ff', k: .5 }];
    viniloLiso(funda(g, f, tono), v, tono, brillo({ ojo: [0, OJO, 0], centro, u: [Math.cos(giro), 0, -Math.sin(giro)], w: [Math.sin(giro), 0, Math.cos(giro)], n: [0, 1, 0], luces }, 1024));

    // El cuaderno donde se anota qué disco es
    const marca = await logo(300, 'logo');
    cosas.hojas(g, { en: [h.x, 0, h.z], giro: [0, h.giro, 0] }, c => {
        c.drawImage(marca.image, 27, 4.4, 14, 14);
        letras(c, 'ROCKIFY', 44, 12, 11.5, { color: '#23406e', familia: 'Mundial86', peso: 400, alin: 'left' });
    });
    cosas.lapiz(g, { en: [-288, 3.6, 66], giro: [0, 10, 0] });
    cosas.mate(g, { en: [-304, 0, 132], giro: [0, 160, 0] });
    cosas.pua(g, '#75aadb', { en: [-228, 0, 112], giro: [0, 24, 0] }); cosas.pua(g, '#e8b52c', { en: [-214, 0, 150], giro: [0, -40, 0] });
    chapita(g, { en: [310, 0, 142], giro: [0, 8, 0] }, await logo(512, 'logo'));
    cosas.entrada(g, '01873', { en: [328, 0, -146], giro: [0, -24, 0] });
    return sacar(escena, r, { px: DISCO.px, calidad: .94, carpeta: 'tools/enlaces' });
}

export async function mesaDeBanda(escena, r, brillo, tono) {
    const g = grupo(escena), f = BANDA.foto, m = f.imagen;
    mesaDeMadera(g);
    BANDA.fundas.forEach(x => funda(g, x, tono));

    // La foto de la banda, con el borde blanco para escribir el nombre
    const papel = grupo(g, { en: [f.x, 0, f.z], giro: [0, f.giro, 0] }), comba = u => Math.pow(Math.abs(u * 2 - 1), 3) * 1.6;
    superficie(papel, (u, v) => [(u - .5) * f.w, f.alto - .3 + comba(u), (v - .5) * f.h], 40, 4, pintura('#f8f4ea', { r: .62, laca: .2, lacaR: .4, env: .2, doble: true }));
    superficie(papel, (u, v) => { const x = m.x + (u - .5) * m.w; return [x, f.alto + comba(x / f.w + .5), m.z + (v - .5) * m.h]; }, 40, 4, pintura(TONOS[tono], { r: .5, laca: .3, lacaR: .24, env: .14 }), { sombra: false });

    cosas.mate(g, { en: [392, 0, 168], giro: [0, 160, 0] });
    chapita(g, { en: [290, 0, 176], giro: [0, 8, 0] }, await logo(512, 'logo'), 34);
    cosas.pua(g, '#75aadb', { en: [246, 0, 128], giro: [0, 24, 0] });
    return sacar(escena, r, { px: BANDA.px, calidad: .94, carpeta: 'tools/enlaces' });
}
