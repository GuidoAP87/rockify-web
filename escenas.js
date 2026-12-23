// ======================================================
//  LOS LUGARES DONDE SE ESCUCHA
// ======================================================
// Cada lugar es un dibujo SVG de 1600x900. La mitad de abajo queda detrás del
// mueble del tocadiscos, así que lo importante va arriba. En el celular se ve
// solo la franja central (x entre 590 y 1010, más o menos).
//
// dibujar(p, banda) recibe:
//   p      prefijo para los id internos: puede haber varios dibujos en la página
//   banda  { nombre, tapas } de lo que está sonando, para vestir la habitación

const ESCENAS = (() => {

    const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g,
        c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // Azar con semilla: los edificios salen siempre iguales
    function dado(semilla) {
        let s = semilla;
        return () => (s = (s * 16807) % 2147483647) / 2147483647;
    }

    function edificios({ x0, x1, base, alto, ancho, color, luz, semilla, encendidas }) {
        const r = dado(semilla);
        let salida = '';
        for (let x = x0; x < x1;) {
            const w = Math.round(ancho[0] + r() * (ancho[1] - ancho[0]));
            const h = Math.round(alto[0] + r() * (alto[1] - alto[0]));
            const y = base - h;
            salida += `<rect x="${x}" y="${y}" width="${w}" height="${h + 40}" fill="${color}"/>`;
            if (r() > 0.6) salida += `<rect x="${x + w * 0.3}" y="${y - 16}" width="${w * 0.3}" height="18" fill="${color}"/>`;
            if (luz) {
                for (let vy = y + 14; vy < base - 6; vy += 17) {
                    for (let vx = x + 8; vx < x + w - 10; vx += 14) {
                        if (r() < encendidas) {
                            const titila = r() < 0.12 ? ' class="titila"' : '';
                            salida += `<rect${titila} x="${vx}" y="${vy}" width="6" height="8" fill="${luz}" opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`;
                        }
                    }
                }
            }
            x += w + Math.round(r() * 5);
        }
        return salida;
    }

    const svg = contenido =>
        `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">${contenido}</svg>`;

    // Una tapa colgada en la pared, con cinta o con marco
    function poster(src, x, y, lado, giro, cinta = true) {
        const cintas = cinta
            ? `<rect x="${x + lado / 2 - 24}" y="${y - 9}" width="48" height="17" fill="#efe6c8" opacity=".62" transform="rotate(-4 ${x + lado / 2} ${y})"/>`
            : '';
        return `<g transform="rotate(${giro} ${x + lado / 2} ${y + lado / 2})">
            <rect x="${x + 5}" y="${y + 7}" width="${lado}" height="${lado}" fill="#000" opacity=".35"/>
            <rect x="${x - 5}" y="${y - 5}" width="${lado + 10}" height="${lado + 10}" fill="#e9e2d2"/>
            <image href="${esc(src)}" x="${x}" y="${y}" width="${lado}" height="${lado}" preserveAspectRatio="xMidYMid slice"/>
            <rect x="${x}" y="${y}" width="${lado}" height="${lado}" fill="#1a1230" opacity=".22"/>
            ${cintas}
        </g>`;
    }

    // Texto que entra siempre en su lugar, por largo que sea el nombre
    function rotulo(texto, x, y, maximo, cuerpo, color, extra = '') {
        const estimado = texto.length * cuerpo * 0.62;
        const tam = estimado > maximo ? cuerpo * maximo / estimado : cuerpo;
        return `<text x="${x}" y="${y + tam * 0.34}" text-anchor="middle" font-family="Mundial86, Archivo, sans-serif" font-size="${tam.toFixed(1)}" fill="${color}" ${extra}>${esc(texto.toUpperCase())}</text>`;
    }

    // --------------------------------------------------
    //  La pieza: de noche, con los pósters de la banda
    // --------------------------------------------------
    function pieza(p, banda) {
        const t = banda.tapas;
        const libros = [
            [0, 74, 16, '#c8553d'], [18, 82, 13, '#e6c35c'], [33, 70, 18, '#4f7ea8'], [53, 78, 12, '#e9e2d2'],
            [67, 66, 20, '#7a4b8c'], [89, 80, 14, '#3f8f6b'], [105, 72, 16, '#d98c3f']
        ].map(([x, h, w, c]) => `<rect x="${1108 + x}" y="${214 - h}" width="${w}" height="${h}" fill="${c}"/>
            <rect x="${1108 + x}" y="${214 - h + 12}" width="${w}" height="4" fill="#000" opacity=".25"/>`).join('');
        const casetes = Array.from({ length: 9 }, (_, i) =>
            `<rect x="${1262 + (i % 2) * 3}" y="${204 - i * 10}" width="66" height="9" fill="${['#2f3b52', '#a43d3d', '#e9e2d2', '#c79a3c'][i % 4]}"/>
             <rect x="${1272 + (i % 2) * 3}" y="${206 - i * 10}" width="34" height="5" fill="#fff" opacity=".35"/>`).join('');

        return svg(`
        <defs>
            <linearGradient id="${p}pared" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#20304a"/><stop offset=".55" stop-color="#2c3350"/><stop offset="1" stop-color="#4a3346"/>
            </linearGradient>
            <pattern id="${p}rayas" width="56" height="56" patternUnits="userSpaceOnUse">
                <rect width="26" height="56" fill="#fff" opacity=".032"/><rect x="26" width="2" height="56" fill="#000" opacity=".16"/>
            </pattern>
            <linearGradient id="${p}noche" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#0b1230"/><stop offset=".7" stop-color="#2a3566"/><stop offset="1" stop-color="#6b4f7d"/>
            </linearGradient>
            <radialGradient id="${p}velador"><stop offset="0" stop-color="#ffd58a" stop-opacity=".95"/><stop offset=".28" stop-color="#ffb35c" stop-opacity=".42"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
            <radialGradient id="${p}luna"><stop offset="0" stop-color="#dfe8ff" stop-opacity=".5"/><stop offset="1" stop-color="#dfe8ff" stop-opacity="0"/></radialGradient>
            <clipPath id="${p}vidrio"><rect x="176" y="58" width="352" height="372"/></clipPath>
        </defs>
        <rect width="1600" height="900" fill="url(#${p}pared)"/>
        <rect width="1600" height="900" fill="url(#${p}rayas)"/>

        <g clip-path="url(#${p}vidrio)">
            <rect x="176" y="58" width="352" height="372" fill="url(#${p}noche)"/>
            <circle cx="432" cy="126" r="92" fill="url(#${p}luna)"/><circle cx="432" cy="126" r="25" fill="#f3f0de"/>
            <circle cx="424" cy="120" r="4" fill="#d6d0b4"/><circle cx="440" cy="133" r="6" fill="#d6d0b4"/>
            <g fill="#fff"><circle class="titila" cx="220" cy="96" r="1.8"/><circle cx="268" cy="138" r="1.4"/><circle class="titila" cx="330" cy="92" r="1.6"/><circle cx="356" cy="168" r="1.3"/><circle cx="205" cy="178" r="1.3"/><circle cx="492" cy="196" r="1.5"/></g>
            ${edificios({ x0: 170, x1: 540, base: 430, alto: [90, 190], ancho: [34, 60], color: '#1a2147', semilla: 11 })}
            ${edificios({ x0: 164, x1: 540, base: 430, alto: [40, 130], ancho: [44, 78], color: '#0c1128', luz: '#ffd27a', semilla: 29, encendidas: .34 })}
        </g>
        <g fill="none" stroke="#6e4a35" stroke-width="16"><rect x="170" y="52" width="364" height="384"/></g>
        <g stroke="#6e4a35" stroke-width="9"><path d="M352 58V430M176 238H528"/></g>
        <rect x="150" y="430" width="404" height="20" fill="#7f5840"/><rect x="150" y="450" width="404" height="7" fill="#000" opacity=".28"/>
        <rect x="112" y="30" width="480" height="9" rx="4" fill="#3c2a22"/>
        <path d="M118 34C126 170 116 300 104 470H196C214 330 204 170 228 34Z" fill="#8c3b46"/>
        <path d="M148 34C152 190 142 330 134 470M184 34C184 190 174 340 168 470" stroke="#5f2530" stroke-width="7" fill="none" opacity=".65"/>
        <path d="M584 34C576 170 588 300 600 470H512C494 330 502 170 482 34Z" fill="#8c3b46"/>
        <path d="M554 34C550 190 560 330 570 470M520 34C520 190 530 340 536 470" stroke="#5f2530" stroke-width="7" fill="none" opacity=".65"/>

        ${poster(t[1], 652, 66, 142, -4)}
        ${poster(t[2], 826, 92, 158, 3)}
        ${poster(t[3], 676, 250, 126, 2.5)}
        <g transform="rotate(5 1000 300)">
            <path d="M838 292H990L914 420Z" fill="#75AADB"/><path d="M863 334H965L939 378H889Z" fill="#f4f1e6"/>
            <circle cx="914" cy="354" r="11" fill="#f6b40e"/><path d="M832 286H996V296H832Z" fill="#e9e2d2"/>
        </g>

        <rect x="1084" y="214" width="340" height="15" fill="#80563a"/><rect x="1084" y="229" width="340" height="9" fill="#000" opacity=".3"/>
        <path d="M1116 229V262H1128ZM1392 229V262H1380Z" fill="#5e3d29"/>
        ${libros}${casetes}
        <g transform="translate(1352 142)"><path d="M10 0H42C42 26 36 38 28 42V58H38V72H14V58H24V42C16 38 10 26 10 0Z" fill="#e0b43c"/><path d="M10 6H0C0 22 6 28 14 30M42 6H52C52 22 46 28 38 30" stroke="#e0b43c" stroke-width="4" fill="none"/></g>

        <g transform="translate(1452 214) rotate(6)">
            <rect x="53" y="-178" width="13" height="216" fill="#c99858"/><g stroke="#8b6532" stroke-width="1.5"><path d="M53 -150H66M53 -124H66M53 -99H66M53 -76H66M53 -54H66M53 -34H66M53 -15H66"/></g>
            <path d="M50 -178C46 -200 44 -226 56 -238C70 -236 76 -214 68 -178Z" fill="#c99858"/>
            <g fill="#ddd"><circle cx="47" cy="-190" r="3.4"/><circle cx="46" cy="-203" r="3.4"/><circle cx="46" cy="-216" r="3.4"/></g>
            <path d="M60 20C48 8 30 2 26 18C22 34 34 44 30 60C26 78 6 92 6 122C6 154 32 170 60 170C90 170 114 152 114 122C114 94 94 80 90 62C87 46 98 38 96 24C94 10 78 10 72 20Z" fill="#b3262b"/>
            <path d="M50 30C40 44 42 58 38 74C32 96 30 120 52 132C78 138 94 118 88 94C82 74 78 60 78 34Z" fill="#f1ead8"/>
            <g fill="#222"><rect x="44" y="50" width="32" height="8" rx="4"/><rect x="42" y="72" width="34" height="8" rx="4"/><rect x="40" y="94" width="36" height="8" rx="4" transform="rotate(-8 58 98)"/></g>
            <rect x="42" y="114" width="34" height="15" fill="#ccc"/><g stroke="#eee" stroke-width=".8"><path d="M56 -180V118M59 -180V118M62 -180V118"/></g>
        </g>

        <g class="luz-velador"><circle cx="1210" cy="360" r="420" fill="url(#${p}velador)"/></g>
        <path d="M1210 384V520" stroke="#2a2230" stroke-width="9"/><path d="M1158 384L1182 306H1238L1262 384Z" fill="#ffe2a6"/><path d="M1158 384L1182 306H1192L1172 384Z" fill="#f2b968"/>
        `);
    }

    // --------------------------------------------------
    //  La sala de ensayo: telgopor, equipos y luz roja
    // --------------------------------------------------
    function ensayo(p, banda) {
        const parlante = (x, y, r) => `<g class="late"><circle cx="${x}" cy="${y}" r="${r}" fill="#0c0b0f"/><circle cx="${x}" cy="${y}" r="${r * .82}" fill="#1f1d25"/><circle cx="${x}" cy="${y}" r="${r * .56}" fill="#141318"/><circle cx="${x}" cy="${y}" r="${r * .26}" fill="#2d2a35"/></g>`;
        const equipo = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="#17151b"/><rect x="${x + 13}" y="${y + 13}" width="${w - 26}" height="${h - 26}" fill="url(#${p}rejilla)"/>
            ${[[.28, .28], [.72, .28], [.28, .73], [.72, .73]].map(([a, b]) => parlante(x + w * a, y + h * b, h * .19)).join('')}
            <rect x="${x + 13}" y="${y + 13}" width="${w - 26}" height="${h - 26}" fill="url(#${p}rejilla)" opacity=".5"/>`;
        const cabezal = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="72" rx="7" fill="#1b191f"/><rect x="${x + 11}" y="${y + 12}" width="${w - 22}" height="26" fill="url(#${p}rejilla)"/><rect x="${x + 11}" y="${y + 42}" width="${w - 22}" height="20" fill="#c9a45c"/>
            ${Array.from({ length: 8 }, (_, i) => `<circle cx="${x + 34 + i * (w - 96) / 7}" cy="${y + 52}" r="6" fill="#141216"/>`).join('')}
            <circle class="titila" cx="${x + w - 28}" cy="${y + 52}" r="5" fill="#ff3b30"/><path d="M${x + w / 2 - 38} ${y}C${x + w / 2 - 34} ${y - 15} ${x + w / 2 + 34} ${y - 15} ${x + w / 2 + 38} ${y}" stroke="#0c0b0f" stroke-width="7" fill="none"/>`;
        const platillo = (x, y, r, g) => `<g transform="rotate(${g} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .16}" fill="#d9a441"/><ellipse cx="${x}" cy="${y - 3}" rx="${r * .9}" ry="${r * .11}" fill="#f2cf7c" opacity=".7"/><ellipse cx="${x}" cy="${y - 7}" rx="${r * .18}" ry="${r * .08}" fill="#c08c30"/></g>`;
        const tambor = (x, y, w, h) => `<path d="M${x} ${y}V${y + h}A${w / 2} ${w * .13} 0 0 0 ${x + w} ${y + h}V${y}Z" fill="url(#${p}casco)"/><ellipse cx="${x + w / 2}" cy="${y}" rx="${w / 2}" ry="${w * .13}" fill="#ece7dd"/><ellipse cx="${x + w / 2}" cy="${y}" rx="${w / 2}" ry="${w * .13}" fill="none" stroke="#a9a6b0" stroke-width="5"/>
            <path d="M${x} ${y + h}A${w / 2} ${w * .13} 0 0 0 ${x + w} ${y + h}" fill="none" stroke="#a9a6b0" stroke-width="6"/>`;

        return svg(`
        <defs>
            <pattern id="${p}espuma" width="64" height="64" patternUnits="userSpaceOnUse">
                <path d="M0 0H64L32 32Z" fill="#3b3444"/><path d="M64 0V64L32 32Z" fill="#241f2b"/><path d="M0 64H64L32 32Z" fill="#17141c"/><path d="M0 0V64L32 32Z" fill="#2e2936"/>
            </pattern>
            <pattern id="${p}rejilla" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#26232c"/><path d="M0 0L6 6M6 0L0 6" stroke="#0f0e12" stroke-width="1.3"/></pattern>
            <linearGradient id="${p}casco" x1="0" x2="1"><stop offset="0" stop-color="#5a0f18"/><stop offset=".3" stop-color="#d8303c"/><stop offset=".5" stop-color="#f0727a"/><stop offset=".75" stop-color="#a81e29"/><stop offset="1" stop-color="#4a0c13"/></linearGradient>
            <radialGradient id="${p}roja"><stop offset="0" stop-color="#ff4a3a" stop-opacity=".6"/><stop offset=".45" stop-color="#e0245e" stop-opacity=".22"/><stop offset="1" stop-color="#a0104a" stop-opacity="0"/></radialGradient>
            <radialGradient id="${p}azul"><stop offset="0" stop-color="#4a7dff" stop-opacity=".42"/><stop offset="1" stop-color="#3344cc" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="1600" height="900" fill="#1b1820"/>
        <rect width="1600" height="900" fill="url(#${p}espuma)"/>
        <rect y="0" width="1600" height="34" fill="#0f0d13"/>
        <circle cx="800" cy="40" r="640" fill="url(#${p}roja)"/><circle cx="1480" cy="240" r="560" fill="url(#${p}azul)"/><circle cx="60" cy="380" r="460" fill="url(#${p}azul)"/>

        <g class="cartel-aire" transform="translate(0 62)">
            <path d="M716 -30V66M884 -30V66" stroke="#0a090c" stroke-width="5"/>
            <rect x="664" y="64" width="272" height="78" rx="9" fill="#0d0b10" stroke="#3a3441" stroke-width="4"/>
            <rect class="cartel-luz" x="676" y="75" width="248" height="56" rx="4" fill="#ff3528"/>
            <text x="800" y="116" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="800" font-size="36" letter-spacing="4" fill="#fff4ea">EN EL AIRE</text>
        </g>

        ${equipo(66, 206, 330, 290)}${cabezal(66, 132, 330)}
        ${equipo(410, 300, 178, 200)}
        <g transform="translate(-30 52)"><g stroke="#8d8996" stroke-width="7" stroke-linecap="round" fill="none"><path d="M632 520V266"/><path d="M632 272L716 214"/></g>
        <g transform="translate(716 214) rotate(-34)"><rect x="0" y="-9" width="38" height="18" rx="6" fill="#26232c"/><circle cx="50" cy="0" r="16" fill="#8d8996"/><path d="M36 -8L64 8M36 8L64 -8M50 -16V16" stroke="#4a4753" stroke-width="2"/></g></g>

        <g stroke="#a9a6b0" stroke-width="6" stroke-linecap="round"><path d="M1040 236V520M1500 214V520M1108 340V470"/></g>
        ${tambor(1152, 262, 128, 78)}${tambor(1302, 262, 136, 84)}
        ${tambor(1030, 392, 128, 60)}${tambor(1420, 372, 150, 130)}
        <circle cx="1290" cy="446" r="124" fill="#8f1722"/><circle cx="1290" cy="446" r="124" fill="none" stroke="#d4d0da" stroke-width="9"/><circle cx="1290" cy="446" r="107" fill="#efeae0"/>
        ${rotulo(banda.nombre, 1290, 418, 176, 46, '#17141c')}
        ${platillo(1040, 232, 104, -9)}${platillo(1500, 208, 118, 8)}
        <path d="M396 470C470 540 520 420 632 512" stroke="#0a090c" stroke-width="8" fill="none"/>
        <path d="M0 0H1600V900H0Z" fill="#ff2a2a" opacity=".05"/>
        `);
    }

    // --------------------------------------------------
    //  La terraza: atardecer porteño, lucecitas y un trapo
    // --------------------------------------------------
    function terraza(p, banda) {
        const luces = [];
        for (let i = 0; i <= 26; i++) {
            const t = i / 26, x = -20 + t * 1640;
            const tramo = (t * 3) % 1, y = 44 + Math.sin(tramo * Math.PI) * 66;
            luces.push([x, y]);
        }
        const guirnalda = `<path d="M${luces.map(([x, y]) => `${x.toFixed(0)} ${y.toFixed(0)}`).join('L')}" fill="none" stroke="#1a1020" stroke-width="3.5"/>` +
            luces.map(([x, y], i) => `<g class="${i % 5 === 2 ? 'titila' : ''}"><circle cx="${x.toFixed(0)}" cy="${(y + 13).toFixed(0)}" r="27" fill="url(#${p}foco)"/><rect x="${(x - 3).toFixed(0)}" y="${y.toFixed(0)}" width="6" height="8" fill="#1a1020"/><circle cx="${x.toFixed(0)}" cy="${(y + 14).toFixed(0)}" r="6.5" fill="#fff0c2"/></g>`).join('');
        const tanque = (x, y, w, h) => `<path d="M${x + 8} ${y + h}V${y + h + 64}M${x + w - 8} ${y + h}V${y + h + 64}M${x + w / 2} ${y + h}V${y + h + 64}" stroke="#1d1230" stroke-width="7"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#33214a"/><path d="M${x - 5} ${y}H${x + w + 5}L${x + w / 2} ${y - 26}Z" fill="#271838"/><path d="M${x} ${y + h * .33}H${x + w}M${x} ${y + h * .66}H${x + w}" stroke="#221433" stroke-width="4"/><rect x="${x + w - 16}" y="${y}" width="16" height="${h}" fill="#f0835e" opacity=".32"/>`;
        const remera = (x, y, cuerpo) => `<g transform="translate(${x} ${y})"><path d="M22 0L0 16L12 38L24 30V96H84V30L96 38L108 16L86 0H68C64 12 44 12 40 0Z" fill="#f4f1e6"/>${cuerpo}</g>`;
        const rayas = `<path d="M30 6V96H40V4ZM50 9V96H60V9ZM70 4V96H80V6Z" fill="#75AADB"/>`;

        return svg(`
        <defs>
            <linearGradient id="${p}cielo" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#1b1a45"/><stop offset=".2" stop-color="#4b2c6e"/><stop offset=".36" stop-color="#b0486f"/><stop offset=".47" stop-color="#ef7d57"/><stop offset=".56" stop-color="#ffc36b"/>
            </linearGradient>
            <radialGradient id="${p}sol"><stop offset="0" stop-color="#fff0b8"/><stop offset=".16" stop-color="#ffd97a" stop-opacity=".9"/><stop offset="1" stop-color="#ff9a55" stop-opacity="0"/></radialGradient>
            <radialGradient id="${p}foco"><stop offset="0" stop-color="#ffdf94" stop-opacity=".8"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
            <linearGradient id="${p}piedra" x1="0" x2="1"><stop offset="0" stop-color="#f3dccb"/><stop offset=".55" stop-color="#d9a89a"/><stop offset="1" stop-color="#8c5a74"/></linearGradient>
            <pattern id="${p}ladrillo" width="58" height="30" patternUnits="userSpaceOnUse"><rect width="58" height="30" fill="#5d3145"/><path d="M0 0H58M0 15H58M14 0V15M43 15V30" stroke="#3f2036" stroke-width="2.4"/></pattern>
        </defs>
        <rect width="1600" height="900" fill="url(#${p}cielo)"/>
        <circle cx="1130" cy="400" r="330" fill="url(#${p}sol)"/>
        <g class="nubes" fill="#ffb59a" opacity=".5"><path d="M150 214H470C450 190 410 194 392 200C370 172 316 174 300 196C262 184 200 190 150 214Z"/><path d="M930 172H1230C1206 152 1176 154 1160 160C1140 138 1086 140 1072 158C1030 148 972 154 930 172Z" opacity=".75"/><path d="M1290 268H1560C1540 250 1512 252 1498 257C1476 236 1430 240 1418 254C1380 246 1330 250 1290 268Z"/></g>
        <g stroke="#2a1638" stroke-width="3" fill="none"><path d="M540 250q9 -9 18 0q9 -9 18 0M590 226q7 -7 14 0q7 -7 14 0M610 262q6 -6 12 0q6 -6 12 0"/></g>

        ${edificios({ x0: -10, x1: 1620, base: 486, alto: [40, 150], ancho: [44, 88], color: '#8d4a72', semilla: 7 })}
        <path d="M781 486L788 226L800 196L812 226L819 486Z" fill="url(#${p}piedra)"/><path d="M788 226L800 196L812 226Z" fill="#fbe9d8"/><rect x="796" y="236" width="8" height="10" fill="#6b3d5c"/>
        ${edificios({ x0: -20, x1: 742, base: 490, alto: [50, 176], ancho: [54, 104], color: '#4a2654', luz: '#ffd591', semilla: 41, encendidas: .26 })}
        ${edificios({ x0: 858, x1: 1620, base: 490, alto: [40, 150], ancho: [54, 104], color: '#4a2654', luz: '#ffd591', semilla: 63, encendidas: .26 })}

        ${tanque(74, 250, 116, 112)}${tanque(212, 296, 88, 82)}
        <g stroke="#24132f" stroke-width="5" fill="none"><path d="M388 470V214M344 236H432M354 258H422M364 280H412M388 214L374 196M388 214L402 196"/></g>

        <rect y="446" width="1600" height="460" fill="url(#${p}ladrillo)"/><rect y="432" width="1600" height="20" fill="#8a5566"/><rect y="432" width="1600" height="6" fill="#f0a07e" opacity=".6"/>

        <path d="M1110 262C1250 296 1420 296 1610 250" stroke="#2a1638" stroke-width="3" fill="none"/>
        ${remera(1160, 272, rayas)}${remera(1296, 284, '<path d="M24 30V96H84V30L60 52Z" fill="#26304f"/>')}${remera(1432, 276, rayas)}

        <g transform="translate(0 -40)"><g class="trapo"><path d="M596 330C660 342 730 322 800 334C872 346 940 324 1004 334V436C940 426 872 448 800 436C730 424 660 444 596 432Z" fill="#f4f1e6"/>
        <path d="M596 330C660 342 730 322 800 334C872 346 940 324 1004 334V362C940 352 872 374 800 362C730 350 660 370 596 358ZM596 404C660 416 730 396 800 408C872 420 940 398 1004 408V436C940 426 872 448 800 436C730 424 660 444 596 432Z" fill="#75AADB"/>
        ${rotulo(banda.nombre, 800, 385, 366, 54, '#17141c')}</g></g>
        ${guirnalda}
        <rect width="1600" height="900" fill="#3a1440" opacity=".12"/>
        `);
    }

    // --------------------------------------------------
    //  El living: los setenta, con dos parlantes enormes
    // --------------------------------------------------
    function living(p, banda) {
        const bafle = x => `<rect x="${x - 10}" y="150" width="236" height="420" fill="#000" opacity=".28"/><rect x="${x}" y="140" width="216" height="420" rx="4" fill="url(#${p}nogal)"/><rect x="${x + 14}" y="154" width="188" height="392" fill="#1b1512"/>
            <g class="late"><circle cx="${x + 108}" cy="392" r="82" fill="#0e0b0a"/><circle cx="${x + 108}" cy="392" r="68" fill="#2b2320"/><circle cx="${x + 108}" cy="392" r="48" fill="#1d1715"/><circle cx="${x + 108}" cy="392" r="21" fill="#4a3d36"/></g>
            <g class="late"><circle cx="${x + 108}" cy="252" r="42" fill="#0e0b0a"/><circle cx="${x + 108}" cy="252" r="33" fill="#2b2320"/><circle cx="${x + 108}" cy="252" r="12" fill="#4a3d36"/></g>
            <circle cx="${x + 108}" cy="186" r="15" fill="#c8a25a"/><circle cx="${x + 108}" cy="186" r="7" fill="#3b2d1f"/>`;
        const hoja = (a, l) => `<path d="M0 0C${l * .3} ${-l * .2} ${l * .8} ${-l * .16} ${l} 0C${l * .8} ${l * .12} ${l * .3} ${l * .16} 0 0Z" transform="rotate(${a})"/>`;
        const rayos = Array.from({ length: 24 }, (_, i) => {
            const largo = i % 2 ? 60 : 84;
            return `<path d="M0 -36L4 -${largo}L0 -${largo + 8}L-4 -${largo}Z" transform="rotate(${i * 15})"/>`;
        }).join('');

        return svg(`
        <defs>
            <pattern id="${p}papel" width="120" height="120" patternUnits="userSpaceOnUse">
                <rect width="120" height="120" fill="#b5642a"/>
                <circle cx="60" cy="60" r="54" fill="#c9812f"/><circle cx="60" cy="60" r="38" fill="#7d3b1f"/><circle cx="60" cy="60" r="23" fill="#e3a848"/><circle cx="60" cy="60" r="9" fill="#7d3b1f"/>
                <path d="M0 0L14 0L0 14ZM120 0V14L106 0ZM0 120V106L14 120ZM120 120H106L120 106Z" fill="#7d3b1f"/>
            </pattern>
            <linearGradient id="${p}nogal" x1="0" x2="1"><stop offset="0" stop-color="#5a3219"/><stop offset=".5" stop-color="#8a5630"/><stop offset="1" stop-color="#4f2b15"/></linearGradient>
            <linearGradient id="${p}sombra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c0d0a" stop-opacity=".72"/><stop offset=".45" stop-color="#1c0d0a" stop-opacity=".34"/><stop offset="1" stop-color="#1c0d0a" stop-opacity=".6"/></linearGradient>
            <radialGradient id="${p}globo"><stop offset="0" stop-color="#fff0c4" stop-opacity=".9"/><stop offset=".2" stop-color="#ffcf7d" stop-opacity=".5"/><stop offset="1" stop-color="#ff9f45" stop-opacity="0"/></radialGradient>
            <pattern id="${p}tabla" width="100" height="240" patternUnits="userSpaceOnUse"><rect width="100" height="240" fill="#6a3f22"/><rect width="4" height="240" fill="#3a200f"/><path d="M30 0C36 80 24 150 34 240M66 0C58 90 72 160 64 240" stroke="#57321a" stroke-width="3" fill="none"/></pattern>
        </defs>
        <rect width="1600" height="900" fill="url(#${p}papel)"/>
        <rect width="1600" height="900" fill="url(#${p}sombra)"/>
        <rect y="410" width="1600" height="490" fill="url(#${p}tabla)"/><rect y="398" width="1600" height="16" fill="#8a5630"/><rect y="414" width="1600" height="9" fill="#000" opacity=".3"/>
        <circle class="luz-velador" cx="1050" cy="150" r="470" fill="url(#${p}globo)"/>

        <g transform="translate(676 148)"><g fill="#e0b13f">${rayos}</g><circle r="38" fill="#4a2814"/><circle r="31" fill="#f1e6cc"/><path d="M0 0V-20M0 0L14 8" stroke="#2a1a10" stroke-width="4" stroke-linecap="round"/><circle r="4" fill="#2a1a10"/></g>

        <rect x="780" y="78" width="184" height="184" fill="#000" opacity=".3" transform="translate(7 9)"/><rect x="780" y="78" width="184" height="184" fill="url(#${p}nogal)"/><rect x="792" y="90" width="160" height="160" fill="#efe6d2"/>
        <image href="${esc(banda.tapas[1])}" x="808" y="106" width="128" height="128" preserveAspectRatio="xMidYMid slice"/><rect x="808" y="106" width="128" height="128" fill="#4a1e0c" opacity=".18"/>

        <path d="M1218 520C1246 300 1200 96 1050 96V116" fill="none" stroke="#c9c2b4" stroke-width="8"/>
        <circle cx="1050" cy="158" r="44" fill="#fff3d2"/><path d="M1007 150A44 44 0 0 1 1093 150Z" fill="#e8b04a"/>

        ${bafle(96)}${bafle(1290)}

        <g transform="translate(456 420)"><g fill="#2f6b45">${hoja(-160, 150)}${hoja(-128, 190)}${hoja(-96, 210)}${hoja(-62, 196)}${hoja(-28, 158)}</g><g fill="#4a9160">${hoja(-146, 168)}${hoja(-112, 200)}${hoja(-78, 206)}${hoja(-44, 170)}</g>
        <path d="M-52 -6H52L38 100H-38Z" fill="#d9cbb0"/><path d="M-52 -6H52L50 12H-50Z" fill="#efe6d2"/></g>
        `);
    }

    // --------------------------------------------------
    //  Solo la tapa: sin habitación
    // --------------------------------------------------
    function tapa(p, banda) {
        return `<div class="fondo-tapa" style="background-image:url('${esc(banda.tapas[0]).replace(/&#39;/g, '%27')}')"></div>`;
    }

    return {
        pieza:   { nombre: 'La pieza',       detalle: 'De noche, con los pósters de la banda',  dibujar: pieza },
        ensayo:  { nombre: 'Sala de ensayo', detalle: 'Luz roja, equipos y batería',            dibujar: ensayo },
        terraza: { nombre: 'La terraza',     detalle: 'Atardece y el trapo está colgado',       dibujar: terraza },
        living:  { nombre: 'El living',      detalle: 'Los setenta, dos parlantes enormes',     dibujar: living },
        tapa:    { nombre: 'Solo la tapa',   detalle: 'La portada y el vinilo, nada más',       dibujar: tapa }
    };
})();
