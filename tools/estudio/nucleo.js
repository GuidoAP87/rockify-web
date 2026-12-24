// ======================================================
//  EL ESTUDIO: MOTOR DE LUZ, MATERIALES Y PIEZAS
// ======================================================
// Las fotos de la sala (img/sala) se modelan y se iluminan acá, y el sitio solo
// carga las imágenes: quien entra a escuchar no baja nada de esto.
//
// Cada foto es el promedio de cientos de pasadas. En cada una las luces se mueven
// un poquito, y así salen las sombras suaves de una lámpara de verdad.
//
// Unidades: milímetros. X a la derecha, Y hacia arriba, Z hacia quien mira.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };

// --------------------------------------------------
//  Azar con semilla: las fotos salen siempre iguales
// --------------------------------------------------
export function dado(semilla) {
    let s = semilla % 2147483647;
    return (a = 0, b = 1) => a + (b - a) * ((s = (s * 16807) % 2147483647) / 2147483647);
}

function ruidoDe(semilla) {
    const r = dado(semilla), p = new Uint8Array(512), v = new Float32Array(256);
    for (let i = 0; i < 256; i++) { p[i] = i; v[i] = r(); }
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 256; i++) p[i + 256] = p[i];
    const s = t => t * t * (3 - 2 * t);
    return (x, y) => {
        const xi = Math.floor(x), yi = Math.floor(y), a = s(x - xi), b = s(y - yi);
        const X = xi & 255, Y = yi & 255, X1 = (X + 1) & 255, Y1 = (Y + 1) & 255;
        const n00 = v[p[p[X] + Y]], n10 = v[p[p[X1] + Y]], n01 = v[p[p[X] + Y1]], n11 = v[p[p[X1] + Y1]];
        return (n00 + (n10 - n00) * a) * (1 - b) + (n01 + (n11 - n01) * a) * b;
    };
}
export const ruido = ruidoDe(1986);
export function nube(x, y, capas = 4) {
    let t = 0, k = .5, suma = 0;
    for (let i = 0; i < capas; i++) { t += ruido(x, y) * k; suma += k; x = x * 2.03 + 17.1; y = y * 2.01 + 9.7; k *= .5; }
    return t / suma;
}

// --------------------------------------------------
//  Texturas dibujadas
// --------------------------------------------------
export function lienzo(w, h, dibujar, { rep, gris = false } = {}) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    dibujar(c.getContext('2d', { willReadFrequently: true }), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = gris ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
}

const hexa = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

// Pinta punto por punto: f(x, y) devuelve [r, g, b] de 0 a 255
export function puntos(w, h, f, op) {
    return lienzo(w, h, c => {
        const im = c.createImageData(w, h), d = im.data;
        for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
            const p = f(x, y);
            d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
        }
        c.putImageData(im, 0, 0);
    }, op);
}

export function rampa(tonos) {
    const t = tonos.map(hexa);
    return k => {
        const p = Math.max(0, Math.min(.9999, k)) * (t.length - 1), i = Math.floor(p), f = p - i;
        return [0, 1, 2].map(j => t[i][j] + (t[i + 1][j] - t[i][j]) * f);
    };
}

// Madera en tablas, con la veta a lo largo de x. Devuelve { map, bump }
export function madera({ w = 2048, h = 1024, tonos = ['#3a2010', '#74451f', '#a56c38', '#bd854c'], tablas = 4, semilla = 3, vetas = 5, rep } = {}) {
    const r = dado(semilla * 7919), tono = rampa(tonos);
    const desvio = Array.from({ length: tablas + 1 }, () => [r(0, 90), r(-.1, .1), r(.7, 1.3)]);
    const relieve = new Float32Array(w * h);
    const map = puntos(w, h, (x, y) => {
        const p = y / h * tablas, n = Math.floor(p), v = p - n, [o, claro, ancho] = desvio[n];
        const u = x / w * 5;
        const onda = nube(u * .55 + o, v * 1.4 + o, 3);
        const anillo = Math.pow(Math.abs(Math.sin((v * vetas * ancho * .5 + onda * 3.4 + o) * Math.PI)), .7);
        const fibra = ruido(u * 7 + o, y * .55) * .6 + ruido(u * 26 + o, y * 1.3) * .4;
        const poro = ruido(u * 34 + o, y * .95) > .8 ? .16 : 0;
        const junta = tablas > 1 ? Math.min(1, Math.min(v, 1 - v) * h / tablas / 2.6) : 1;
        const k = (.2 + anillo * .42 + fibra * .34 + claro - poro) * (.35 + .65 * junta);
        relieve[y * w + x] = Math.max(0, Math.min(1, (.55 + fibra * .3 + anillo * .15 - poro) * junta));
        return tono(k);
    }, { rep });
    const bump = puntos(w, h, (x, y) => { const g = relieve[y * w + x] * 255; return [g, g, g]; }, { rep, gris: true });
    return { map, bump };
}

// Metal cepillado: rayitas a lo largo de x
export const cepillado = (rep = [1, 1], base = 190, fuerza = 60) => puntos(1024, 512, (x, y) => {
    const g = base + (ruido(x * .012, y * 1.7) - .5) * fuerza + (ruido(x * .05, y * 3.1) - .5) * fuerza * .6;
    return [g, g, g];
}, { rep, gris: true });

// Grano fino, para pinturas, revoques y cuerinas
export const grano = (rep = [1, 1], escala = .5, contraste = 90) => puntos(512, 512, (x, y) => {
    const g = 128 + (nube(x * escala, y * escala, 3) - .5) * contraste;
    return [g, g, g];
}, { rep, gris: true });

export const tela = (rep = [1, 1]) => puntos(256, 256, (x, y) => {
    const g = 128 + 62 * Math.sin(x * Math.PI / 4) * Math.cos(y * Math.PI / 4) + (ruido(x * .4, y * .4) - .5) * 60;
    return [g, g, g];
}, { rep, gris: true });

export function letras(c, texto, x, y, cuerpo, { color = '#111', familia = 'Archivo', peso = 700, alin = 'center', maximo } = {}) {
    c.fillStyle = color; c.textAlign = alin; c.textBaseline = 'middle';
    c.font = `${peso} ${cuerpo}px ${familia}`;
    if (maximo) { const m = c.measureText(texto).width; if (m > maximo) c.font = `${peso} ${cuerpo * maximo / m}px ${familia}`; }
    c.fillText(texto, x, y);
}

// --------------------------------------------------
//  Materiales
// --------------------------------------------------
export function pintura(color, { r = .55, m = 0, map = null, bump = null, bf = 1, rug = null, laca = 0, lacaR = .12, env, luz = 0, op = 1, doble = false, plano = false } = {}) {
    const clase = laca ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const mat = new clase({ color: map ? (color || '#ffffff') : color, roughness: r, metalness: m, map, bumpMap: bump, bumpScale: bf, roughnessMap: rug, flatShading: plano });
    if (laca) { mat.clearcoat = laca; mat.clearcoatRoughness = lacaR; }
    mat.envMapIntensity = env ?? (m > .4 ? 1.7 : laca ? .5 : .28);
    if (luz) { mat.emissive = new THREE.Color(color); mat.emissiveIntensity = luz; if (map) mat.emissiveMap = map; }
    if (op < 1) { mat.transparent = true; mat.opacity = op; mat.depthWrite = false; }
    if (doble) mat.side = THREE.DoubleSide;
    return mat;
}
export const brilla = (color, k = 1, map = null) => { const m = new THREE.MeshBasicMaterial({ color, map }); m.color.multiplyScalar(k); m.toneMapped = false; return m; };

// --------------------------------------------------
//  Piezas
// --------------------------------------------------
function ubicar(o, { en = [0, 0, 0], giro = [0, 0, 0], esc: e } = {}) {
    o.position.set(...en); o.rotation.set(...giro.map(g => g * Math.PI / 180));
    if (e) Array.isArray(e) ? o.scale.set(...e) : o.scale.setScalar(e);
    return o;
}
export function grupo(padre, op) { const g = new THREE.Group(); padre.add(g); return ubicar(g, op); }
export function pieza(padre, geo, mat, op = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = op.sombra !== false && !mat.isMeshBasicMaterial; m.receiveShadow = !mat.isMeshBasicMaterial;
    if (op.orden) m.renderOrder = op.orden;
    padre.add(m);
    return ubicar(m, op);
}
export const caja = (p, [w, h, d], mat, op = {}) => pieza(p, op.r === 0 ? new THREE.BoxGeometry(w, h, d)
    : new RoundedBoxGeometry(w, h, d, 3, Math.min(op.r ?? 2, w / 2.01, h / 2.01, d / 2.01)), mat, op);
export const cil = (p, [r1, r2, h], mat, op = {}) => pieza(p, new THREE.CylinderGeometry(r1, r2, h, op.seg || 48, 1, !!op.hueco), mat, op);
export const bola = (p, r, mat, op = {}) => pieza(p, new THREE.SphereGeometry(r, op.seg || 32, (op.seg || 32) / 2), mat, op);
export const aro = (p, [r, t], mat, op = {}) => pieza(p, new THREE.TorusGeometry(r, t, op.lados || 12, op.seg || 64, op.arco || Math.PI * 2), mat, op);
export const plano = (p, [w, h], mat, op = {}) => pieza(p, new THREE.PlaneGeometry(w, h, op.sx || 1, op.sy || 1), mat, op);
export const disco = (p, r, mat, op = {}) => pieza(p, new THREE.CircleGeometry(r, op.seg || 64), mat, op);

// Perfil [[radio, altura], ...] girado alrededor de Y; las esquinas repetidas quedan filosas
export const torno = (p, perfil, mat, op = {}) => pieza(p, new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), op.seg || 64), mat, op);

// Perfil suave que pasa por pocos puntos
export const tornoSuave = (p, perfil, mat, op = {}) => {
    const c = new THREE.SplineCurve(perfil.map(([x, y]) => new THREE.Vector2(x, y)));
    return pieza(p, new THREE.LatheGeometry(c.getPoints(op.pasos || 40).map(v => new THREE.Vector2(Math.max(0, v.x), v.y)), op.seg || 64), mat, op);
};

export const curva = (pts, op = {}) => new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)), !!op.cerrado, op.tipo || 'catmullrom', op.tension ?? .5);
export const tubo = (p, pts, r, mat, op = {}) => pieza(p, new THREE.TubeGeometry(curva(pts, op), op.pasos || pts.length * 10, r, op.lados || 10, !!op.cerrado), mat, op);

// Silueta a partir de un trazo SVG con comandos absolutos (M L C Q Z). En SVG la Y va hacia abajo
export function silueta(d) {
    const s = new THREE.Shape();
    const re = /([MLCQZ])([^MLCQZ]*)/g;
    let m;
    while ((m = re.exec(d))) {
        const n = (m[2].match(/-?\d*\.?\d+/g) || []).map(Number);
        if (m[1] === 'M') s.moveTo(n[0], -n[1]);
        else if (m[1] === 'L') for (let i = 0; i < n.length; i += 2) s.lineTo(n[i], -n[i + 1]);
        else if (m[1] === 'C') for (let i = 0; i < n.length; i += 6) s.bezierCurveTo(n[i], -n[i + 1], n[i + 2], -n[i + 3], n[i + 4], -n[i + 5]);
        else if (m[1] === 'Q') for (let i = 0; i < n.length; i += 4) s.quadraticCurveTo(n[i], -n[i + 1], n[i + 2], -n[i + 3]);
    }
    return s;
}
export const relieve = (p, d, alto, mat, op = {}) => {
    const s = typeof d === 'string' ? silueta(d) : d;
    (op.agujeros || []).forEach(h => s.holes.push(typeof h === 'string' ? silueta(h) : h));
    const b = op.bisel ?? 1.5;
    return pieza(p, new THREE.ExtrudeGeometry(s, { depth: Math.max(.01, alto - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 4, curveSegments: op.curvas || 20 }), mat, op);
};

// Superficie cualquiera: f(u, v) devuelve [x, y, z]
export function superficie(p, f, nu, nv, mat, op = {}) {
    const g = new THREE.PlaneGeometry(1, 1, nu, nv), pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...f(uv.getX(i), 1 - uv.getY(i)));
    g.computeVertexNormals();
    return pieza(p, g, mat, op);
}

// Junta todo lo que comparte material: menos trabajo para la placa de video
export function compactar(raiz) {
    raiz.updateMatrixWorld(true);
    const lotes = new Map(), fuera = [];
    raiz.traverse(o => {
        if (!o.isMesh || o.userData.suelto || o.material.transparent) return;
        const k = [o.material.uuid, o.castShadow, o.receiveShadow].join();
        let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
        g.applyMatrix4(o.matrixWorld);
        if (o.matrixWorld.determinant() < 0) { // espejado: hay que dar vuelta los triángulos
            for (const a of Object.values(g.attributes)) {
                const n = a.itemSize, v = a.array;
                for (let i = 0; i < v.length; i += n * 3) for (let j = 0; j < n; j++) { const t = v[i + j]; v[i + j] = v[i + 2 * n + j]; v[i + 2 * n + j] = t; }
            }
        }
        if (!lotes.has(k)) lotes.set(k, { mat: o.material, c: o.castShadow, r: o.receiveShadow, geos: [] });
        lotes.get(k).geos.push(g);
        fuera.push(o);
    });
    fuera.forEach(o => o.parent.remove(o));
    lotes.forEach(({ mat, c, r, geos }) => {
        const m = new THREE.Mesh(mergeGeometries(geos), mat);
        m.castShadow = c; m.receiveShadow = r;
        raiz.add(m);
    });
    return lotes.size;
}

// --------------------------------------------------
//  Luces: en cada pasada se corren un poco
// --------------------------------------------------
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const PRIMOS = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43];

export function iluminar(escena, { centro = [0, 0, 0], alcance = 900, mapa = 2048, sesgo = 1 } = {}) {
    const luces = [], C = new THREE.Vector3(...centro);
    let dim = 2;
    const sortear = () => { const a = PRIMOS[dim++ % PRIMOS.length], b = PRIMOS[dim++ % PRIMOS.length], c = PRIMOS[dim++ % PRIMOS.length], d = dim * 37; return i => [halton(i + d, a), halton(i + d, b), halton(i + d, c)]; };

    function lejana() {
        const l = new THREE.DirectionalLight(0xffffff, 1);
        l.castShadow = true; l.shadow.mapSize.set(mapa, mapa); l.shadow.normalBias = sesgo; l.shadow.bias = -.0004;
        Object.assign(l.shadow.camera, { left: -alcance, right: alcance, top: alcance, bottom: -alcance, near: 1, far: alcance * 5 });
        escena.add(l, l.target); l.target.position.copy(C);
        return l;
    }
    const api = {
        luces,
        // Luz de ambiente: llega de todo el cielo. color(dir) da [r, g, b] según de dónde viene
        ambiente({ n = 2, k = .5, eje = [0, 1, 0], color = () => [1, 1, 1] }) {
            const E = new THREE.Vector3(...eje).normalize();
            const T = new THREE.Vector3(0, 1, 0).cross(E); if (T.length() < .1) T.set(1, 0, 0); T.normalize();
            const B = E.clone().cross(T);
            for (let j = 0; j < n; j++) {
                const l = lejana(), s = sortear();
                luces.push(i => {
                    const [a, b, c] = s(i), z = a, h = Math.sqrt(1 - z * z), f = b * Math.PI * 2;
                    const d = T.clone().multiplyScalar(h * Math.cos(f)).addScaledVector(B, h * Math.sin(f)).addScaledVector(E, z);
                    const col = color([d.x, d.y, d.z]);
                    l.color.setRGB(col[0], col[1], col[2]); l.intensity = 2 * Math.PI * k / n;
                    l.position.copy(C).addScaledVector(d, alcance * 2.4).addScaledVector(T, (c - .5) * 3);
                });
            }
            return api;
        },
        // Sol o luna: viene de lejos; ancho es cuánto se abre, en grados
        sol({ de, k = 1, color = '#ffffff', ancho = 3 }) {
            const l = lejana(), s = sortear(), D = new THREE.Vector3(...de).normalize(), a = ancho * Math.PI / 180;
            l.color.set(color); l.intensity = k * Math.PI;
            luces.push(i => { const [p, q, t] = s(i); l.position.copy(C).addScaledVector(D.clone().add(new THREE.Vector3(p - .5, q - .5, t - .5).multiplyScalar(2 * a)).normalize(), alcance * 2.4); });
            return api;
        },
        // Lámpara: k es el brillo sobre algo blanco a la distancia ref
        punto({ en, k = 1, ref = 300, color = '#ffffff', radio = 10, sombra = true }) {
            const l = new THREE.PointLight(color, k * Math.PI * ref * ref, 0, 2), s = sortear(), P = new THREE.Vector3(...en);
            l.castShadow = sombra;
            if (sombra) { l.shadow.mapSize.set(1024, 1024); l.shadow.normalBias = sesgo; l.shadow.bias = -.002; l.shadow.camera.near = 1; l.shadow.camera.far = 4000; }
            escena.add(l); l.position.copy(P);
            luces.push(i => { const [a, b, c] = s(i); l.position.set(P.x + (a - .5) * 2 * radio, P.y + (b - .5) * 2 * radio, P.z + (c - .5) * 2 * radio); });
            return api;
        },
        foco({ en, a, k = 1, color = '#ffffff', radio = 14, angulo = 40, borde = .6 }) {
            const P = new THREE.Vector3(...en), d = P.distanceTo(new THREE.Vector3(...a));
            const l = new THREE.SpotLight(color, k * Math.PI * d * d, 0, angulo * Math.PI / 180, borde, 2), s = sortear();
            l.castShadow = true; l.shadow.mapSize.set(mapa, mapa); l.shadow.normalBias = sesgo; l.shadow.bias = -.0006;
            l.shadow.camera.near = d * .1; l.shadow.camera.far = d * 4;
            l.target.position.set(...a); escena.add(l, l.target);
            luces.push(i => { const [p, q, t] = s(i); l.position.set(P.x + (p - .5) * 2 * radio, P.y + (q - .5) * 2 * radio, P.z + (t - .5) * 2 * radio); });
            return api;
        }
    };
    return api;
}

// Lo que se refleja en metales y vidrios: un cuarto con sus lámparas
export function reflejos(r, escena, { techo = '#3a3a44', piso = '#120d0a', paneles = [] }) {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(techo) }, b: { value: new THREE.Color(piso) } },
        vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec3 p;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-40.,70.,p.y)),1.);}'
    })));
    paneles.forEach(({ de, w, h, color = '#ffffff', k = 6 }) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
        m.position.set(...de).normalize().multiplyScalar(60); m.lookAt(0, 0, 0); s.add(m);
    });
    const g = new THREE.PMREMGenerator(r);
    escena.environment = g.fromScene(s, .015, 1, 300).texture;
}

// --------------------------------------------------
//  Revelado
// --------------------------------------------------
// ventana = { l, r, t, b }: lo que se ve en el plano que está a distancia D del ojo
function proyectar(cam, v, D, W, H, jx, jy, ex = 0, ey = 0, foco = D) {
    const n = 40, k = n / D, dx = (v.r - v.l) / W * jx - ex * D / foco, dy = (v.t - v.b) / H * jy - ey * D / foco;
    cam.projectionMatrix.makePerspective((v.l + dx) * k, (v.r + dx) * k, (v.t + dy) * k, (v.b + dy) * k, n, 12000);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}

const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';

export async function revelar({ r, escena, cam, ventana, D, W, H, luces, pases = 60, apertura = 0, foco, expo = 1, halo = 0, umbral = 1, vineta = 0, saturacion = 1, contraste = 1, tinte = [1, 1, 1] }) {
    r.setPixelRatio(1); r.setSize(W, H, false);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping;
    r.setClearColor(0, 0);
    const F = { type: THREE.FloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter };
    const uno = new THREE.WebGLRenderTarget(W, H, { ...F, depthBuffer: true });
    let A = new THREE.WebGLRenderTarget(W, H, F), B = new THREE.WebGLRenderTarget(W, H, F);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), oc = new THREE.Camera();
    q.frustumCulled = false; qs.add(q);
    const pasar = (mat, destino) => { q.material = mat; r.setRenderTarget(destino); r.render(qs, oc); };
    // Un reflejo mil veces más claro que el blanco deja el borde dentado por más que se promedie: se recorta
    const suma = new THREE.ShaderMaterial({ uniforms: { a: {}, b: {}, n: { value: 0 } }, vertexShader: VERT, depthTest: false, blending: THREE.NoBlending,
        fragmentShader: 'varying vec2 u;uniform sampler2D a,b;uniform float n;void main(){vec4 c=texture2D(a,u);c.rgb=min(c.rgb,vec3(4.5));gl_FragColor=mix(texture2D(b,u),c,1./(n+1.));}' });
    const base = cam.position.clone();
    for (let i = 0; i < pases; i++) {
        luces.forEach(l => l(i + 1));
        const ang = halton(i + 1, 5) * Math.PI * 2, rad = Math.sqrt(halton(i + 1, 7)) * apertura, ex = Math.cos(ang) * rad, ey = Math.sin(ang) * rad;
        cam.position.set(base.x + ex, base.y + ey, base.z);
        proyectar(cam, ventana, D, W, H, (halton(i + 1, 2) - .5) * 1.5, (halton(i + 1, 3) - .5) * 1.5, ex, ey, foco || D);
        r.setRenderTarget(uno); r.clear(); r.render(escena, cam);
        suma.uniforms.a.value = uno.texture; suma.uniforms.b.value = A.texture; suma.uniforms.n.value = i;
        pasar(suma, B); [A, B] = [B, A];
        if (i % 4 === 3) { r.readRenderTargetPixels(A, 0, 0, 1, 1, new Float32Array(4)); await new Promise(requestAnimationFrame); }
    }
    cam.position.copy(base);

    // El halo de las lámparas: lo más brillante, desenfocado
    let luzHalo = null;
    if (halo) {
        const w = Math.round(W / 4), h = Math.round(H / 4);
        let X = new THREE.WebGLRenderTarget(w, h, F), Y = new THREE.WebGLRenderTarget(w, h, F);
        pasar(new THREE.ShaderMaterial({ uniforms: { a: { value: A.texture }, z: { value: umbral } }, vertexShader: VERT, depthTest: false, blending: THREE.NoBlending,
            fragmentShader: 'varying vec2 u;uniform sampler2D a;uniform float z;void main(){vec3 c=texture2D(a,u).rgb;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(z,z*2.,m),1.);}' }), X);
        const difuso = new THREE.ShaderMaterial({ uniforms: { a: {}, d: { value: new THREE.Vector2() } }, vertexShader: VERT, depthTest: false, blending: THREE.NoBlending,
            fragmentShader: 'varying vec2 u;uniform sampler2D a;uniform vec2 d;void main(){vec4 s=vec4(0.);float t=0.;for(int i=-12;i<=12;i++){float g=exp(-float(i*i)/60.);s+=texture2D(a,u+d*float(i))*g;t+=g;}gl_FragColor=s/t;}' });
        for (const e of [1, 2.2, 4.5]) for (const eje of [[1, 0], [0, 1]]) { difuso.uniforms.a.value = X.texture; difuso.uniforms.d.value.set(eje[0] * e / w, eje[1] * e / h); pasar(difuso, Y); [X, Y] = [Y, X]; }
        luzHalo = X.texture;
    }
    pasar(new THREE.ShaderMaterial({
        uniforms: { a: { value: A.texture }, h: { value: luzHalo }, kh: { value: luzHalo ? halo : 0 }, e: { value: expo }, v: { value: vineta }, s: { value: saturacion }, c: { value: contraste }, t: { value: new THREE.Vector3(...tinte) } },
        vertexShader: VERT, depthTest: false, blending: THREE.NoBlending,
        fragmentShader: `varying vec2 u;uniform sampler2D a,h;uniform float kh,e,v,s,c;uniform vec3 t;
            float az(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
            void main(){vec4 p=texture2D(a,u);vec3 x=p.rgb/clamp(p.a,1e-4,1.);
            if(kh>0.)x+=texture2D(h,u).rgb*kh;
            x*=e*t;vec2 d=u-.5;x*=1.-v*dot(d,d)*2.;
            float g=dot(x,vec3(.2126,.7152,.0722));x=max(vec3(0.),mix(vec3(g),x,s));
            x=x*.6;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
            x=mix(12.92*x,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x));
            x=clamp((x-.5)*c+.5,0.,1.);
            x+=(az(gl_FragCoord.xy)-.5)/190.;
            float al=clamp(p.a,0.,1.);gl_FragColor=vec4(x*al,al);}`
    }), null);
    [uno, A, B].forEach(x => x.dispose());
}
