// ======================================================
//  LA IMAGEN QUE SALE AL COMPARTIR EL ENLACE
// ======================================================
// Una foto desde arriba: el logo es el disco que está sonando y el nombre son letras
// apoyadas en la mesa. Queda en img/compartir.jpg, de 1200 x 630.
//
// WhatsApp a veces la recorta en un cuadrado: el disco y el nombre tienen que entrar
// en los 630 puntos del medio. Lo de los costados se puede perder.

import * as THREE from 'three';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { iluminar, reflejos, grupo, cil, disco, torno, pieza, pintura, lienzo, madera } from './nucleo.js';
import { tocadiscos, brazoDeArriba, PLATO, EJE, ALTO } from './tocadiscos.js';
import { ESTILO, laqueada } from './mesa.js';
import * as cosas from './cosas.js';

const PX = 1.36;             // puntos por milímetro en la foto final
const ARRIBA = 163;          // lo que se ve por encima del centro del disco, en milímetros
const PUA = 137;             // a qué distancia del centro apoya la púa

// El logo, dibujado en el tamaño que haga falta
async function logo(lado) {
    const svg = (await (await fetch('../../img/logo-grande.svg')).text()).replace('<svg ', `<svg width="${lado}" height="${lado}" `);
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
    const m = madera({ w: 4096, h: 2048, tonos: ['#1f120b', '#3f2616', '#5a3b24', '#735233'], tablas: 5, vetas: 4, semilla: 8 });
    pieza(g, new THREE.PlaneGeometry(1300, 650), laqueada(m), { en: [0, 0, 95], giro: [-90, 0, 0], sombra: false });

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

    reflejos(r, escena, { techo: '#2a3048', piso: '#1c120b', paneles: [{ de: [40, 34, -50], w: 34, h: 30, color: '#ffb468', k: 9 }, { de: [-60, 50, -10], w: 30, h: 40, color: '#9db8ff', k: 3 }, { de: [10, 60, 30], w: 60, h: 24, color: '#fff2e0', k: 1.4 }] });
    const luz = iluminar(escena, { centro: [0, 0, 60], alcance: 560, mapa: 2048, sesgo: .8 })
        .ambiente({ n: 2, k: .36, eje: [.1, 1, -.2], color: d => d[0] < 0 ? [.74, .86, 1.22] : [1.22, 1.0, .8] })
        .punto({ en: [300, 560, -210], k: 1.28, ref: 640, color: '#ffc58c', radio: 46 })
        .foco({ en: [-520, 900, 60], a: [0, 0, 60], k: .4, color: '#cfdcff', radio: 120, angulo: 50 });

    const cam = new THREE.PerspectiveCamera(), D = 4000;
    cam.position.set(0, D, 0); cam.rotation.x = -Math.PI / 2; escena.add(cam);
    const w = 1200 / PX, h = 630 / PX;
    return { cam, D, ventana: { l: -w / 2, r: w / 2, t: ARRIBA, b: ARRIBA - h }, px: PX * 2, reducida: 2, luz, expo: 1.14, contraste: 1.09, saturacion: 1.06, vineta: .8, pases: 150, calidad: .9, tipo: 'jpeg', carpeta: 'img' };
}
