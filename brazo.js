// ======================================================
//  EL BRAZO DEL TOCADISCOS
// ======================================================
// Es lo único de la mesa que se mueve y tiene volumen, así que no puede ser una foto: se dibuja
// en el momento, con la cámara y las lámparas con que se sacaron las fotos de cada cuarto. Tiene
// las medidas del brazo de tools/estudio/tocadiscos.js, y su base ya está en la foto de la mesa.
//
// El lienzo está acostado a la altura del eje, entre las demás cosas de la sala, y cada punto se
// dibuja donde lo vería quien mira a través de esa ventana: por eso el disco que vuela lo tapa bien.
// Lleva tres dibujos: la sombra sobre el equipo, el reflejo en el vinilo y el brazo.
//
// Medidas en milímetros, desde el centro de la tapa del equipo: x a la derecha, y hacia quien
// mira, z para arriba. En el modelo del brazo, y va del eje a la púa.
//
// Si el navegador no puede, crear() devuelve null y queda la foto del brazo (sala.js).

const Brazo = (() => {
    const MARCO = { x: -72, y: -216, w: 316, h: 408 }; // lo que abarca el lienzo
    const EJE = [166, -118, 32], LARGO = 240, PLATO = [-58, 0], DISCO = 148, SURCO = 18.2;
    const CABEZAL = -22 * Math.PI / 180; // el cabezal va apenas girado, para seguir el surco
    const GUARDADO = 7.4, EN_EL_AIRE = 4.6; // grados: acostado en su descanso, y con la púa levantada

    // Color, qué tan áspero es y si es de metal. El orden es el que usan las piezas
    const MATERIALES = [
        ['#efece6', .1, 1], ['#cbc8c1', .3, 1], ['#54515a', .33, 1], ['#1b1a20', .3, 0], ['#0e0d10', .85, 0], ['#f3f0e8', .5, 0],
        ['#ffc21f', .28, 0], ['#d8382c', .45, 0], ['#f4f1ea', .45, 0], ['#2f6fd0', .45, 0], ['#2f9f4c', .45, 0], ['#8f8d98', .33, 1]
    ];
    const [CROMO, ACERO, PESO, LACA, GOMA, DIAL, CAPSULA, ROJO, BLANCO, AZUL, VERDE, CABEZA] = MATERIALES.map((_, i) => i);

    // Las lámparas de cada cuarto (LUCES, en tools/estudio/mesa.js). luz es la principal, la que
    // hace sombra; paneles, lo que se refleja en el cromo: de dónde viene, ancho, alto y color
    const CUARTOS = {
        pieza: { luz: [320, -360, 394], color: '#ffb876', k: 2.1, aire: '#7f7d92', techo: '#7f86a8', piso: '#2a1c14', chapa: '#d8c49c', sombra: .5,
            paneles: [[40, -50, 34, 40, 34, '#ffd2a0', 5], [-60, -10, 50, 36, 50, '#c4d4ff', 2.4], [10, 30, 60, 90, 44, '#fff6ea', 1.5]] },
        ensayo: { luz: [-260, 540, 900], color: '#fff0de', k: 1.7, aire: '#7a6472', techo: '#6a4f5c', piso: '#170f16', chapa: '#5c3440', sombra: .55,
            paneles: [[44, -30, 56, 30, 30, '#fff0ea', 3.6], [60, -4, 20, 60, 26, '#6f90ff', 1.9], [0, -56, 26, 90, 24, '#ff8a7c', 2.2]] },
        terraza: { luz: [.52, -.75, .7], color: '#ff9a52', k: 2.3, aire: '#8e7fa8', techo: '#7a6da2', piso: '#4a2430', chapa: '#d2bcc4', sombra: .42,
            paneles: [[46, -26, 54, 32, 34, '#fdf4ff', 2.6], [24, -60, 22, 110, 32, '#ffb27a', 3.4], [60, -8, 14, 70, 22, '#ff9e86', 1.1]] },
        living: { luz: [70, -130, 454], color: '#ffc27a', k: 1.9, aire: '#8b7a68', techo: '#7d644b', piso: '#24140c', chapa: '#c8b99e', sombra: .5,
            paneles: [[38, -30, 52, 34, 34, '#ffe9c8', 4.2], [6, -58, 30, 90, 30, '#ffb877', 1.7], [60, 6, 24, 60, 30, '#d9c3a4', 1.1]] }
    };

    // --------------------------------------------------
    //  El modelo
    // --------------------------------------------------
    // Cada punto lleva su lugar, hacia dónde mira, el material y dos números para lo que está
    // impreso (las rayitas del dial). Todo sale de tres formas: un caño, algo torneado y una placa.
    const resta = (a, b) => a.map((x, i) => x - b[i]), suma = (a, b, k = 1) => a.map((x, i) => x + b[i] * k);
    const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unidad = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };

    function modelar() {
        const puntos = [], caras = [];
        let lugar = p => p, rumbo = v => v; // dónde se arma: el brazo, o el cabezal que va girado
        const punto = (p, m, normal, u = 0, v = 0) => puntos.push(...lugar(p), ...rumbo(normal), m, u, v) / 9 - 1;

        function red(filas, columnas, f) {
            const base = puntos.length / 9, paso = columnas + 1;
            for (let i = 0; i <= filas; i++) for (let j = 0; j <= columnas; j++) punto(...f(i, j));
            for (let i = 0; i < filas; i++) for (let j = 0; j < columnas; j++) {
                const a = base + i * paso + j;
                caras.push(a, a + 1, a + paso, a + 1, a + paso + 1, a + paso);
            }
        }

        // Un caño que pasa por esos puntos, curvándose
        function caño(guia, r, m, { pasos = 60, lados = 18 } = {}) {
            const en = k => guia[Math.max(0, Math.min(guia.length - 1, k))];
            const curva = t => {
                const x = Math.min(guia.length - 1.0001, t * (guia.length - 1)), i = Math.floor(x), f = x - i, [a, b, c, d] = [en(i - 1), en(i), en(i + 1), en(i + 2)];
                return b.map((q, k) => .5 * (2 * q + (c[k] - a[k]) * f + (2 * a[k] - 5 * q + 4 * c[k] - d[k]) * f * f + (3 * q - a[k] - 3 * c[k] + d[k]) * f * f * f));
            };
            const anillos = Array.from({ length: pasos + 1 }, (_, i) => {
                const t = i / pasos, eje = unidad(resta(curva(Math.min(1, t + .002)), curva(Math.max(0, t - .002)))), lado = unidad(cruz(eje, [0, 0, 1]));
                return { centro: curva(t), lado, alto: cruz(lado, eje) };
            });
            red(pasos, lados, (i, j) => {
                const { centro, lado, alto } = anillos[i], a = j / lados * 2 * Math.PI, normal = suma(lado.map(x => x * Math.cos(a)), alto, Math.sin(a));
                return [suma(centro, normal, r), m, normal, i / pasos, j / lados];
            });
        }

        // Algo torneado alrededor de un eje ('x', 'y' o 'z'). perfil: [radio, posición] de punta a punta.
        // Cada tramo es una cara con su canto, salvo en lo que es redondo
        function torno(perfil, m, { eje = 'y', en = [0, 0, 0], lados = 40, redondo = false } = {}) {
            const armar = (r, t, a) => { const c = r * Math.cos(a), s = r * Math.sin(a); return eje === 'y' ? [c, t, s] : eje === 'z' ? [c, s, t] : [t, c, s]; };
            const tramos = perfil.slice(1).map(([r2, t2], i) => unidad([t2 - perfil[i][1], perfil[i][0] - r2]));
            const n = tramos.length, junta = i => unidad(suma(tramos[(i + n - 1) % n], tramos[i % n]));
            tramos.forEach((tramo, i) => red(1, lados, (k, j) => {
                const a = j / lados * 2 * Math.PI, [r, t] = perfil[i + k], [x, y] = redondo ? junta(i + k) : tramo;
                return [suma(armar(r, t, a), en), m, armar(x, y, a), j / lados, k];
            }));
        }
        const cilindro = (r, desde, hasta, m, op = {}) => {
            const b = op.bisel || 0;
            torno([[0, desde], [r - b, desde], ...(b ? [[r, desde + b], [r, hasta - b]] : [[r, hasta]]), ...(b ? [[r - b, hasta]] : []), [0, hasta]], m, op);
        };

        // Una placa con el canto matado, a partir de su contorno visto de arriba
        function placa(contorno, z1, z2, m, bisel = .6, comba = 0) {
            const n = contorno.length, [cx, cy] = [0, 1].map(k => contorno.reduce((s, p) => s + p[k], 0) / n);
            const afuera = contorno.map((p, i) => {
                const q = contorno[(i + 1) % n], d = unidad([q[1] - p[1], p[0] - q[0]]);
                return d[0] * (p[0] - cx) + d[1] * (p[1] - cy) < 0 ? d.map(x => -x) : d;
            });
            const adentro = contorno.map((p, i) => {
                const a = afuera[(i + n - 1) % n], b = afuera[i], k = bisel / (1 + a[0] * b[0] + a[1] * b[1]);
                return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k];
            });
            [[z2, 1], [z1, -1]].forEach(([z, s]) => {
                const c = punto([cx, cy, z], m, [0, 0, s]);
                const orilla = p => punto([...p, z], m, unidad([...unidad([p[0] - cx, p[1] - cy]).map(x => x * comba), s]));
                adentro.forEach((p, i) => caras.push(c, orilla(p), orilla(adentro[(i + 1) % n])));
            });
            contorno.forEach((p, i) => {
                const j = (i + 1) % n, d = afuera[i], q = contorno[j], canto = Math.SQRT1_2;
                red(1, 1, (k, l) => [[...(l ? q : p), k ? z2 - bisel : z1 + bisel], m, [...d, 0]]);
                [[z2, 1], [z1, -1]].forEach(([z, s]) => red(1, 1, (k, l) => [k ? [...adentro[l ? j : i], z] : [...(l ? q : p), z - s * bisel], m, [d[0] * canto, d[1] * canto, s * canto]]));
            });
        }
        const rectangulo = (x, y, w, h, r = 1.2) => [[x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r], [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r]];

        // Atrás del eje: el contrapeso, con su goma y el dial que marca los gramos
        cilindro(4.2, -66, 6, CROMO, { lados: 24 });
        cilindro(15.5, -63, -37, PESO, { bisel: 1.3, lados: 56 });
        cilindro(15.9, -58.6, -55.4, GOMA, { bisel: .5, lados: 56 });
        cilindro(15.75, -43.4, -42.2, CROMO, { lados: 56 });
        cilindro(13.5, -37, -29.6, BLANCO, { bisel: .5, lados: 56 });
        torno([[13.6, -36.4], [13.6, -30.1]], DIAL, { lados: 56 });
        cilindro(7.4, -29.6, -27.4, LACA, { bisel: .5, lados: 32 });

        // El cardán: el aro, los dos pernos de los costados y el bloque del medio con su tornillo
        torno(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 2 * Math.PI; return [16.6 + 2.7 * Math.cos(a), 2.7 * Math.sin(a)]; }), CROMO, { eje: 'z', lados: 64, redondo: true });
        [[-20.4, -9], [9, 20.4]].forEach(([a, b]) => cilindro(3.1, a, b, ACERO, { eje: 'x', bisel: .5, lados: 24 }));
        placa(rectangulo(-10.5, -8.5, 21, 17, 2.4), -6.4, 6.6, LACA, 1.2);
        cilindro(3.6, 6.4, 8.4, CROMO, { eje: 'z', bisel: .6, lados: 28 });
        placa(rectangulo(-2.9, -.45, 5.8, .9, .1), 8.3, 8.55, GOMA, .05);
        cilindro(5.6, 8, 15.5, ACERO, { bisel: .7, lados: 32 });

        // El caño, en forma de S
        caño([[0, 6, 0], [0, 46, 0], [1, 78, 0], [8, 112, 0], [17.5, 146, 0], [22, 172, 0], [18.8, 192.6, 0]], 4, CROMO, { pasos: 110, lados: 24 });

        // El cabezal, medido desde la punta de la púa
        const [co, se] = [Math.cos(CABEZAL), Math.sin(CABEZAL)];
        rumbo = ([x, y, z]) => [x * co + y * se, y * co - x * se, z];
        lugar = p => { const [x, y, z] = rumbo(p); return [x, y + LARGO, z]; };
        cilindro(6, -51, -40.5, ACERO, { bisel: .8, lados: 36 });
        [-48.4, -45.8, -43.2].forEach(y => cilindro(6.25, y - .45, y + .45, GOMA, { lados: 36 }));
        placa([[-6.4, -41], [6.4, -41], [9.2, -33], [9.2, -4.6], [6.6, -1.4], [-6.6, -1.4], [-9.2, -4.6], [-9.2, -33]], -1.5, 2, CABEZA, .8, .16);
        [-4.4, 0, 4.4].forEach(x => placa(rectangulo(x - .95, -37, 1.9, 12, .5), 1.9, 2.1, GOMA, .05));
        [[-4.8, -9], [4.8, -9], [-4.8, -19], [4.8, -19]].forEach(([x, y]) => {
            cilindro(2.5, 1.9, 3.3, CROMO, { eje: 'z', en: [x, y, 0], bisel: .5, lados: 20 });
            placa(rectangulo(x - 1.8, y - .35, 3.6, .7, .1), 3.25, 3.4, GOMA, .05);
        });
        // La uñita para levantarlo con el dedo
        caño([[8, -29, .2], [14, -28.6, .8], [20.4, -26.4, 2.4], [25, -21.6, 4], [26.4, -15, 5.2]], 1.2, CROMO, { pasos: 28, lados: 12 });
        torno([[1.2, 0], [1.05, .7], [.6, 1.1], [0, 1.25]], CROMO, { en: [26.4, -15.1, 5.2], lados: 12, redondo: true });

        // La cápsula, los cuatro cablecitos y la púa: el portapúa, la barrita y la punta
        placa(rectangulo(-7.9, -23, 15.8, 18.4, 1.5), -10.2, -1.4, CAPSULA, .8);
        placa(rectangulo(-8, -23.1, 16, 18.6, 1.5), -6.5, -5.7, BLANCO, .1);
        placa([[-4.2, -17], [4.2, -17], [4.2, -5.4], [2.4, -2.9], [-2.4, -2.9], [-4.2, -5.4]], -12.4, -10.1, BLANCO, .5);
        [[-3.6, ROJO], [-1.2, BLANCO], [1.2, AZUL], [3.6, VERDE]].forEach(([x, m]) =>
            caño([[x * .8, -41, -1.2], [x * 1.1, -36, -4.2], [x * 1.5, -29, -6.4], [x * 1.6, -22.6, -5]], .6, m, { pasos: 14, lados: 7 }));
        caño([[0, -4.4, -11.6], [0, -2.2, -12.2], [0, .25, -12.9]], .62, CROMO, { pasos: 6, lados: 10 });
        torno([[0, -12.1], [.8, -12.5], [.62, -13.1], [.08, SURCO - EJE[2]]], CROMO, { eje: 'z', lados: 10 });

        return { puntos: new Float32Array(puntos), caras: new Uint16Array(caras) };
    }

    // Lo que hace sombra, en rayas gruesas: [x, y, z, radio]
    const SOMBRA = [[0, -62, 0, 15], [0, -37, 0, 15], [0, -30, 0, 13], [0, -18, 0, 5], [0, 0, 0, 13], [0, 14, 0, 5], [0, 46, 0, 4], [1, 78, 0, 4], [8, 112, 0, 4], [17.5, 146, 0, 4], [22, 172, 0, 4.4], [18.8, 193, 0, 5.4],
        ...[[-38, 0, 7], [-24, 0, 8.8], [-10, -2, 8.8], [-10, -9, 7], [-3, -11.6, 2.4], [0, SURCO - EJE[2], .5]].map(([y, z, r]) => [y * Math.sin(CABEZAL), LARGO + y * Math.cos(CABEZAL), z, r])];

    // --------------------------------------------------
    //  Los programas de la placa de video
    // --------------------------------------------------
    const COMUN = `
        precision highp float;
        uniform vec3 ojo; uniform vec4 marco; uniform vec2 plato;
        const float PLANO = ${EJE[2].toFixed(1)}, DISCO = ${DISCO.toFixed(1)}, SURCO = ${SURCO.toFixed(1)};`;

    const PUNTOS = `${COMUN}
        attribute vec3 p, n, m;
        uniform mat3 giro; uniform vec3 eje; uniform vec4 materiales[${MATERIALES.length}]; uniform float espejo;
        varying vec3 P, N, Q; varying vec4 C; varying vec3 M;
        void main() {
            P = eje + giro * p; N = giro * n; M = m; C = materiales[int(m.x + .5)];
            Q = vec3(P.xy, mix(P.z, 2. * SURCO - P.z, espejo));
            float w = (ojo.z - Q.z) / (ojo.z - PLANO);
            vec2 c = ojo.xy * w + Q.xy - ojo.xy;
            gl_Position = vec4(2. * (c.x - marco.x * w) / marco.z - w, w - 2. * (c.y - marco.y * w) / marco.w, 15.461 * w - 15.473, w);
        }`;

    const PINTAR = `#extension GL_OES_standard_derivatives : enable
        ${COMUN}
        varying vec3 P, N, Q; varying vec4 C; varying vec3 M;
        uniform vec3 luz, color, aire, techo, piso, chapa; uniform float espejo, lejana, fino;
        uniform vec3 paneles[9]; uniform vec4 brillos[3]; uniform vec2 medidas[3];

        // Lo que se ve desde un punto del brazo mirando para un lado: el cuarto o, para abajo, el equipo
        vec3 alrededor(vec3 p, vec3 d, float r) {
            vec3 c = mix(piso, techo, smoothstep(-.3 - r, .8 + r, d.z));
            float b = .05 + r * .9;
            for (int i = 0; i < 3; i++) {
                float z = dot(d, paneles[i * 3]);
                vec2 q = abs(vec2(dot(d, paneles[i * 3 + 1]), dot(d, paneles[i * 3 + 2]))) / max(z, .02), a = medidas[i], f = 1. - smoothstep(a - b, a + b, q);
                c += step(.02, z) * brillos[i].rgb * f.x * f.y * a.x * a.y / ((a.x + .5 * b) * (a.y + .5 * b));
            }
            vec2 q = p.xy + d.xy * clamp((p.z - SURCO) / max(-d.z, .01), 0., 500.);
            float s = 1. + r * 40.;
            vec3 t = mix(vec3(.012), chapa, smoothstep(DISCO - s, DISCO + s, length(q - plato)));
            t = mix(t, piso, smoothstep(-s, s, max(abs(q.x) - 226., abs(q.y) - 172.)));
            return mix(c, t, smoothstep(0., .1 + r * .5, -d.z));
        }

        void main() {
            vec3 o = vec3(ojo.xy, mix(ojo.z, 2. * SURCO - ojo.z, espejo)), v = normalize(o - P), n = normalize(N);
            float metal = step(1.5, C.a), r = C.a - 2. * metal;
            #ifdef GL_OES_standard_derivatives
            r = min(1., r + .45 * length(fwidth(n))); // donde un punto de la pantalla abarca mucha curva, el reflejo se promedia
            #endif
            vec3 tinta = C.rgb;
            if (abs(M.x - ${DIAL.toFixed(1)}) < .5) { // las rayitas del dial, una de cada cinco más larga
                float k = M.y * 40., raya = abs(fract(k + .5) - .5) * 2.1, larga = 1. - step(.5, mod(floor(k + .5), 5.));
                tinta = mix(tinta, vec3(.02), (1. - smoothstep(.2, .2 + fino, raya)) * step(1. - M.z, mix(.5, .85, larga)));
            }
            vec3 l = normalize(mix(luz - P, luz, lejana)), h = normalize(l + v);
            float nl = max(dot(n, l), 0.), nv = max(dot(n, v), .001), nh = max(dot(n, h), 0.), a = max(r * r, .012), e = nh * nh * (a * a - 1.) + 1.;
            vec3 f0 = mix(vec3(.05), tinta, metal), f = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - .6 * r);
            float tapado = .45 + .55 * smoothstep(-.9, .5, n.z); // de abajo le llega menos luz
            vec3 c = (1. - metal) * tinta * (aire * (tapado * (.62 + .38 * n.z) + .55 * nv) + color * nl)
                + f * alrededor(P, reflect(-v, n), r) * mix(tapado, 1., metal)
                + f * color * nl * min(a * a / (12.6 * e * e), 14.) * .5;
            c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); // como revela la foto
            c = pow(clamp(c, 0., 1.), vec3(.4545));
            if (espejo < .5) { gl_FragColor = vec4(c, 1.); return; }
            // El reflejo: solo en el vinilo, y más tenue cuanto más lejos del disco
            vec2 q = ojo.xy + (Q.xy - ojo.xy) * (ojo.z - SURCO) / (ojo.z - Q.z);
            float d = length(q - plato), k = .42 * exp(-max(P.z - SURCO, 0.) / 4.5) * (1. - smoothstep(DISCO - 2., DISCO, d)) * smoothstep(49., 51., d);
            gl_FragColor = vec4(c * k, k * .5);
        }`;

    const ESQUINAS = `${COMUN} attribute vec2 e; varying vec2 q;
        void main() { q = marco.xy + e * marco.zw; gl_Position = vec4(e.x * 2. - 1., 1. - e.y * 2., 0., 1.); }`;

    // La sombra cae en lo primero que hay debajo: los escalones de la base, el disco, el plato o la chapa
    const SOMBREAR = `${COMUN} varying vec2 q;
        uniform vec4 rayas[${SOMBRA.length}]; uniform vec2 cae; uniform vec3 eje; uniform float fuerza;
        vec2 abajo(float z) { return ojo.xy + (q - ojo.xy) * (ojo.z - z) / (ojo.z - PLANO); }
        bool en(float z, vec2 c, float r) { return distance(abajo(z), c) < r; }
        void main() {
            float z = en(28., eje.xy, 17.) ? 28. : en(21., eje.xy, 26.) ? 21. : en(SURCO, plato, DISCO) ? SURCO : en(14., plato, 156.) ? 14. : en(14., eje.xy, 37.) ? 14. : en(4., eje.xy, 45.5) ? 4. : 0.;
            vec2 r = abajo(z), borde = smoothstep(vec2(227., 172.), vec2(224., 169.), abs(r));
            float s = 0.;
            for (int i = 0; i < ${SOMBRA.length - 1}; i++) {
                vec4 a = rayas[i], b = rayas[i + 1];
                vec2 A = a.xy + cae * (a.z - z), d = b.xy + cae * (b.z - z) - A;
                float t = clamp(dot(r - A, d) / dot(d, d), 0., 1.), alto = max(mix(a.z, b.z, t) - z, 0.), radio = mix(a.w, b.w, t), suave = .7 + alto * .17;
                s = max(s, (1. - smoothstep(radio - suave, radio + suave, distance(r, A + d * t))) * step(z, max(a.z, b.z) + .5) / (1. + alto * .008));
            }
            gl_FragColor = vec4(0., 0., 0., s * fuerza * borde.x * borde.y);
        }`;

    // El brazo se dibuja aparte, más grande, y acá se promedia: así los bordes salen parejos en
    // cualquier placa, también en las que no los suavizan
    const ACHICAR = `precision highp float; uniform sampler2D foto; uniform vec2 lado;
        void main() {
            vec4 s = vec4(0.);
            for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) s += texture2D(foto, (gl_FragCoord.xy + (vec2(i, j) - 1.) * .36) / lado);
            gl_FragColor = s / 9.;
        }`;

    // --------------------------------------------------
    //  Armado
    // --------------------------------------------------
    const lineal = (hex, k = 1) => [1, 3, 5].map(i => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2) * k);

    function crear() {
        const lienzo = document.createElement('canvas');
        lienzo.className = 'brazo-3d';
        Object.assign(lienzo.style, { left: `${MARCO.x}px`, top: `${MARCO.y}px`, width: `${MARCO.w}px`, height: `${MARCO.h}px` });
        const gl = lienzo.getContext('webgl', { antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
        if (!gl) return null;

        let armar = null, trazar = null, achicar = null, aparte = null, cuantas = 0, listo = false;
        const camara = { ojo: [0, 1151, 936], escala: 1, fino: .3 }, pose = { angulo: 0, alzado: 0 };
        let cuarto = CUARTOS.pieza;

        function programa(puntos, colores, atributos) {
            const p = gl.createProgram();
            [[gl.VERTEX_SHADER, puntos], [gl.FRAGMENT_SHADER, colores]].forEach(([tipo, texto]) => {
                const s = gl.createShader(tipo);
                gl.shaderSource(s, texto); gl.compileShader(s); gl.attachShader(p, s);
            });
            atributos.forEach((a, i) => gl.bindAttribLocation(p, i, a));
            gl.linkProgram(p);
            const donde = {};
            return { p, u: nombre => nombre in donde ? donde[nombre] : donde[nombre] = gl.getUniformLocation(p, nombre) };
        }

        // La placa arma los programas aparte. Preguntarle antes de tiempo si están frena la página
        async function preparar() {
            gl.getExtension('OES_standard_derivatives');
            armar = programa(PUNTOS, PINTAR, ['p', 'n', 'm']);
            trazar = programa(ESQUINAS, SOMBREAR, ['e']);
            achicar = programa(ESQUINAS, ACHICAR, ['e']);
            const avisa = gl.getExtension('KHR_parallel_shader_compile'), programas = [armar.p, trazar.p, achicar.p];
            while (avisa && !gl.isContextLost() && !programas.every(p => gl.getProgramParameter(p, avisa.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 30));
            if (!programas.every(p => gl.getProgramParameter(p, gl.LINK_STATUS))) return false;
            const { puntos, caras } = modelar(), guardar = (tipo, datos) => { const b = gl.createBuffer(); gl.bindBuffer(tipo, b); gl.bufferData(tipo, datos, gl.STATIC_DRAW); return b; };
            cuantas = caras.length;
            armar.puntos = guardar(gl.ARRAY_BUFFER, puntos);
            armar.caras = guardar(gl.ELEMENT_ARRAY_BUFFER, caras);
            trazar.puntos = guardar(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
            gl.useProgram(armar.p);
            gl.uniform4fv(armar.u('materiales[0]'), MATERIALES.flatMap(([c, r, metal]) => [...lineal(c), r + 2 * metal]));
            aparte = { marco: gl.createFramebuffer(), foto: gl.createTexture(), fondo: gl.createRenderbuffer(), w: 0, h: 0 };
            listo = true;
            pintar();
            return true;
        }

        // Dónde se dibuja el brazo antes de achicarlo: tres veces más grande, o dos si la pantalla ya es fina
        function medirAparte() {
            const veces = camara.escala < 1.6 ? 3 : 2, w = lienzo.width * veces, h = lienzo.height * veces;
            gl.bindFramebuffer(gl.FRAMEBUFFER, aparte.marco);
            if (aparte.w === w && aparte.h === h) return;
            Object.assign(aparte, { w, h });
            gl.bindTexture(gl.TEXTURE_2D, aparte.foto);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
            gl.bindRenderbuffer(gl.RENDERBUFFER, aparte.fondo);
            gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, aparte.foto, 0);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, aparte.fondo);
        }

        // Una pasada por todo el lienzo
        function cubrir() {
            gl.bindBuffer(gl.ARRAY_BUFFER, trazar.puntos);
            [1, 2].forEach(i => gl.disableVertexAttribArray(i));
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        function comunes(prog) {
            gl.useProgram(prog.p);
            gl.uniform3fv(prog.u('ojo'), camara.ojo);
            gl.uniform4f(prog.u('marco'), MARCO.x, MARCO.y, MARCO.w, MARCO.h);
            gl.uniform2fv(prog.u('plato'), PLATO);
            gl.uniform3fv(prog.u('eje'), EJE);
        }

        // De la pose que lleva la sala (la misma que tiene la foto) a la de verdad: guardado, el caño
        // va acostado en su descanso; con la púa en el surco queda a nivel, y si no, en el aire
        function posar() {
            const { angulo, alzado } = pose, en = Math.min(1, Math.max(0, angulo / 25));
            const sube = Math.max(0, alzado) / 4, baja = (alzado + 2.8) / 6.8;
            const alto = EN_EL_AIRE * ((1 - en) * Math.pow(sube, .3) + en * Math.max(0, baja));
            const a = (angulo + GUARDADO * (1 - en)) * Math.PI / 180, b = alto * Math.PI / 180, [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
            return [ca, sa, 0, -sa * cb, ca * cb, sb, sa * sb, -ca * sb, cb]; // por columnas
        }

        function pintar(angulo = pose.angulo, alzado = pose.alzado) {
            Object.assign(pose, { angulo, alzado });
            if (!listo) return;
            const G = posar(), llevar = ([x, y, z, r]) => [0, 1, 2].map(i => EJE[i] + G[i] * x + G[i + 3] * y + G[i + 6] * z).concat(r);
            gl.clearColor(0, 0, 0, 0);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

            // Aparte, el reflejo y, encima, el brazo
            medirAparte();
            gl.viewport(0, 0, aparte.w, aparte.h);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.enable(gl.DEPTH_TEST);
            comunes(armar);
            gl.uniformMatrix3fv(armar.u('giro'), false, G);
            gl.uniform1f(armar.u('fino'), camara.fino);
            gl.uniform3fv(armar.u('luz'), Math.hypot(...cuarto.luz) < 2 ? unidad(cuarto.luz) : suma(cuarto.luz, [100, -20, 20]));
            gl.uniform1f(armar.u('lejana'), Math.hypot(...cuarto.luz) < 2 ? 1 : 0);
            gl.uniform3fv(armar.u('color'), lineal(cuarto.color, cuarto.k));
            ['aire', 'techo', 'piso', 'chapa'].forEach(k => gl.uniform3fv(armar.u(k), lineal(cuarto[k])));
            gl.uniform3fv(armar.u('paneles[0]'), cuarto.paneles.flatMap(([x, y, z]) => { const d = unidad([x, y, z]), u = unidad(cruz(d, [0, 0, 1])); return [...d, ...u, ...cruz(u, d)]; }));
            gl.uniform2fv(armar.u('medidas[0]'), cuarto.paneles.flatMap(p => [p[3] / 120, p[4] / 120]));
            gl.uniform4fv(armar.u('brillos[0]'), cuarto.paneles.flatMap(p => [...lineal(p[5], p[6]), 1]));
            gl.bindBuffer(gl.ARRAY_BUFFER, armar.puntos);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, armar.caras);
            [0, 1, 2].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); });
            [1, 0].forEach(espejo => {
                gl.clear(gl.DEPTH_BUFFER_BIT);
                gl.uniform1f(armar.u('espejo'), espejo);
                gl.drawElements(gl.TRIANGLES, cuantas, gl.UNSIGNED_SHORT, 0);
            });

            // En el lienzo, la sombra y eso achicado
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, lienzo.width, lienzo.height);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.disable(gl.DEPTH_TEST);
            comunes(trazar);
            const [lx, ly, lz] = cuarto.luz;
            gl.uniform2f(trazar.u('cae'), -lx / lz, -ly / lz);
            gl.uniform1f(trazar.u('fuerza'), cuarto.sombra);
            gl.uniform4fv(trazar.u('rayas[0]'), SOMBRA.flatMap(llevar));
            cubrir();
            comunes(achicar);
            gl.bindTexture(gl.TEXTURE_2D, aparte.foto);
            gl.uniform2f(achicar.u('lado'), lienzo.width, lienzo.height);
            cubrir();
        }

        return {
            nodo: lienzo,
            pintar,
            // Avisa con un sí cuando ya se puede mostrar, y con un no si hay que volver a la foto: la
            // placa de video se puede quedar sin memoria, y en ese caso lo rearma cuando la recupera
            async armar(aviso) {
                lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); listo = false; aviso(false); });
                lienzo.addEventListener('webglcontextrestored', async () => aviso(await preparar()));
                aviso(await preparar());
            },
            // Desde dónde se mira, y cuántos puntos de la pantalla ocupa cada milímetro
            acomodar(ojo, escala) {
                const k = Math.max(.8, Math.min(3.4, escala * 1.15)), w = Math.round(MARCO.w * k), h = Math.round(MARCO.h * k * ojo[2] / Math.hypot(ojo[1], ojo[2]));
                Object.assign(camara, { ojo, escala, fino: .3 / escala });
                if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
                pintar();
            },
            iluminar(lugar) { cuarto = CUARTOS[lugar] || cuarto; pintar(); }
        };
    }

    return { crear };
})();
