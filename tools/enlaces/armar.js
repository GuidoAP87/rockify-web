// Le da a cada banda y a cada disco su propia dirección, para que al compartirla se vean su
// tapa y su nombre. WhatsApp y las redes leen el HTML sin ejecutar los scripts: cada una
// necesita un archivo con sus datos ya escritos. Todo queda en bandas/:
//
//   bandas/soda-stereo/                   la ficha de la banda, a partir de detalle.html
//   bandas/soda-stereo/cancion-animal/    el disco, a partir de album.html
//
//   node tools/enlaces/armar.js             hace lo que falta o cambió y borra lo que sobra
//   node tools/enlaces/armar.js --revisar   solo cuenta qué haría
//
// Hay que correrlo después de sumar o corregir un disco, de cambiar una tapa o de tocar
// detalle.html o album.html. Usa el Edge o el Chrome instalado, y las letras de Google Fonts.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const { abrir, RAIZ } = require('../estudio/navegador.js');

const SITIO = 'https://guidoap87.github.io/rockify-web/';
const CALIDAD = .72;
const NAVEGADORES = 2;   // las fotos se reparten entre dos
const revisar = process.argv.includes('--revisar');

const ruta = f => path.join(RAIZ, f);
const leer = f => fs.readFileSync(ruta(f));
const leerTexto = f => leer(f).toString('utf8').replace(/\r/g, '');
const RENGLON = leer('album.html').includes('\r\n') ? '\r\n' : '\n';
const contar = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const escapar = t => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const nombreDe = tema => typeof tema === 'object' ? tema.title : tema;

// La banda o el disco que tiene su foto en otro sitio no lleva página: no hay con qué armarle la
// imagen. Se ve igual, con detalle.html?id=… y album.html?artistId=…
const deAca = cosa => !/^https?:/i.test(cosa.image || cosa.cover);

// --------------------------------------------------
//  Las direcciones
// --------------------------------------------------
// Salen del nombre y quedan anotadas en los datos, en «pagina». Una vez puestas no cambian
// aunque se corrija el título: así los enlaces que la gente ya mandó siguen andando.
const direccion = t => t.replace(/año/gi, 'anio').normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function asignar(cosas, propuesta, distinguir) {
    const usadas = new Set(cosas.map(c => c.pagina).filter(Boolean)), veces = {};
    cosas.forEach(c => { const d = direccion(propuesta(c)); veces[d] = (veces[d] || 0) + 1; });
    return cosas.map(c => {
        if (c.pagina || !deAca(c)) return c;
        let d = direccion(propuesta(c));
        if (!d) d = `disco-${distinguir(c)}`;               // el disco «?» de Bersuit
        else if (veces[d] > 1) d += `-${distinguir(c)}`;    // los dos que se llaman Ratones Paranoicos
        for (let base = d, n = 2; usadas.has(d); n++) d = `${base}-${n}`;
        usadas.add(d);
        const { id, name, alias, title, ...resto } = c;     // queda al lado del nombre
        return JSON.parse(JSON.stringify({ id, name, alias, title, pagina: d, ...resto }));
    });
}

// --------------------------------------------------
//  Qué tapas acompañan a cada banda
// --------------------------------------------------
const normalizar = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// En orden: las de sus canciones más conocidas, otras repartidas a lo largo de su historia y, al
// final, los discos en vivo. componer.js se queda con las tres primeras que se vean bien.
function tapasDe(banda) {
    const discos = banda.discography.filter(deAca), n = discos.length;
    const conocidas = banda.topSongs.map(t => normalizar(nombreDe(t))).map(t => discos.find(d => d.songs.some(s => normalizar(nombreDe(s)) === t))).filter(Boolean);
    const repartidos = [.5, .15, .85, .3, .7, 0, .4, .6, 1].map(x => discos[Math.round(x * (n - 1))]);
    const estudio = d => !/en vivo/i.test(d.title);
    return [...new Set([...conocidas, ...repartidos.filter(estudio), ...discos.filter(estudio), ...discos].map(d => d.cover))];
}

// --------------------------------------------------
//  Las páginas
// --------------------------------------------------
const COMPARTIR = /    <!-- Lo que se ve al compartir el enlace[\s\S]*?<meta name="twitter:card"[^>]*>\n/;

function pagina(plantilla, carpeta, { datos, titulo, tipo, nombre, resumen, foto, clave }) {
    const raiz = '../'.repeat(carpeta.split('/').length), url = `${SITIO}${carpeta}/`, cambiar = (t, de, a) => {
        if (t.split(de).length !== 2) throw new Error(`${plantilla} cambió: no encuentro una sola vez ${de}`);
        return t.replace(de, () => a);
    };
    let t = leerTexto(plantilla);
    t = cambiar(t, '<html lang="es">', `<html lang="es" ${Object.entries(datos).map(([k, v]) => `data-${k}="${v}"`).join(' ')}>`);
    t = cambiar(t, /    <title>.*<\/title>\n/, `    <!-- La arma tools/enlaces/armar.js a partir de ${plantilla}: los cambios van allá -->
    <base href="${raiz}">
    <title>${escapar(titulo)}</title>
`);
    return cambiar(t, COMPARTIR, `    <link rel="canonical" href="${url}">
    <meta name="description" content="${escapar(resumen)}">
    <meta property="og:type" content="${tipo}">
    <meta property="og:site_name" content="Rockify">
    <meta property="og:locale" content="es_AR">
    <meta property="og:title" content="${escapar(nombre)}">
    <meta property="og:description" content="${escapar(resumen)}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${url}compartir.jpg?v=${clave}">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${escapar(foto)}">
    <meta name="twitter:card" content="summary_large_image">
`);
}

// Si cambia algo de lo que se ve en la foto cambia su clave, que va en la dirección: las redes
// guardan cada foto por su dirección, y con la misma seguirían mostrando la anterior.
const propios = ['componer.js', 'medidas.js'].map(f => leerTexto(`tools/enlaces/${f}`));
const mesas = Object.fromEntries(['disco', 'banda'].map(m => [m, ['blanco', 'negro'].map(t => leer(`tools/enlaces/mesa-${m}-${t}.webp`))]));
function claveDe(pedido, imagenes) {
    const h = crypto.createHash('sha1');
    [...propios, ...mesas[pedido.tipo], String(CALIDAD), JSON.stringify(pedido), ...imagenes.map(leer)].forEach(p => h.update(p));
    return h.digest('hex').slice(0, 10);
}

function deLaBanda(a) {
    const tapas = tapasDe(a), temas = a.discography.reduce((s, d) => s + d.songs.length, 0);
    const pedido = { tipo: 'banda', foto: a.image, nombre: a.name, tapas }, clave = claveDe(pedido, [a.image, ...tapas]), carpeta = `bandas/${a.pagina}`;
    return { carpeta, clave, pedido, html: pagina('detalle.html', carpeta, {
        datos: { banda: a.pagina }, titulo: `ROCKIFY | ${a.name}`, tipo: 'website', clave,
        nombre: `${a.name}: historia, discos y canciones`,
        resumen: `${contar(a.discography.length, 'disco', 'discos')} y ${contar(temas, 'canción', 'canciones')}. Elegí uno y ponelo en el tocadiscos.`,
        foto: `Una foto de ${a.name} arriba de tres de sus discos`
    }) };
}

function delDisco(a, d, audio) {
    const temas = d.songs.map(nombreDe), anotados = audio[`${d.title} (${d.year})`] || audio[d.title] || {};
    const suena = d.songs.some(s => typeof s === 'object' && s.file || anotados[nombreDe(s)]), carpeta = `bandas/${a.pagina}/${d.pagina}`;
    const pedido = { tipo: 'disco', tapa: d.cover, artista: a.name, titulo: d.title, anio: d.year, temas: temas.map(titulo => ({ titulo })), clave: d.pagina }, clave = claveDe(pedido, [d.cover]);
    return { carpeta, clave, pedido, html: pagina('album.html', carpeta, {
        datos: { banda: a.pagina, disco: d.pagina }, titulo: `ROCKIFY | ${d.title}, de ${a.name}`, tipo: 'music.album', clave,
        nombre: `${d.title}, de ${a.name}`,
        resumen: `${d.year ? `Disco de ${d.year}, ${contar(temas.length, 'tema', 'temas')}` : contar(temas.length, 'tema', 'temas')}. ${suena ? 'Ponelo en el tocadiscos y escuchalo.' : 'Mirá la tapa y la lista de temas.'}`,
        foto: `La tapa de ${d.title}, con el vinilo asomando de la funda`
    }) };
}

// --------------------------------------------------
//  A trabajar
// --------------------------------------------------
(async () => {
    const inicio = Date.now(), antes = leer('data/artists.json').toString('utf8');
    const bandas = asignar(JSON.parse(antes), a => a.name, a => a.id).map(a => ({ ...a, discography: asignar(a.discography, d => d.title, d => d.year || 's-f') }));
    const datos = JSON.stringify(bandas, null, 2).replace(/\n/g, antes.includes('\r\n') ? '\r\n' : '\n') + /\s*$/.exec(antes)[0];
    const conPagina = bandas.filter(deAca), paginas = conPagina.flatMap(a => {
        const audio = fs.existsSync(ruta(`data/audio/${a.id}.json`)) ? JSON.parse(leer(`data/audio/${a.id}.json`)) : {};
        return [deLaBanda(a), ...a.discography.filter(deAca).map(d => delDisco(a, d, audio))];
    });

    // Lo que cambió desde la última vez
    const deAntes = p => fs.existsSync(ruta(`${p.carpeta}/index.html`)) ? leerTexto(`${p.carpeta}/index.html`) : '';
    const cambiadas = paginas.filter(p => deAntes(p) !== p.html);
    const fotos = paginas.filter(p => !fs.existsSync(ruta(`${p.carpeta}/compartir.jpg`)) || !deAntes(p).includes(`compartir.jpg?v=${p.clave}"`));
    const estan = new Set(paginas.map(p => p.carpeta)), carpetas = d => fs.existsSync(ruta(d)) ? fs.readdirSync(ruta(d), { withFileTypes: true }).filter(x => x.isDirectory()).map(x => `${d}/${x.name}`) : [];
    const sobran = carpetas('bandas').flatMap(b => [...carpetas(b), b]).filter(c => !estan.has(c));
    const resumen = `${contar(cambiadas.length, 'página', 'páginas')} y ${contar(fotos.length, 'foto', 'fotos')}${sobran.length ? `, y ${sobran.length} que ya no ${sobran.length === 1 ? 'va' : 'van'}: ${sobran.join(', ')}` : ''}`;
    if (revisar) { console.log(datos === antes && !cambiadas.length && !fotos.length && !sobran.length ? 'Está todo al día.' : `Falta hacer ${resumen}.`); return; }

    if (datos !== antes) fs.writeFileSync(ruta('data/artists.json'), datos);
    const cola = [...fotos];
    let hechas = 0;
    await Promise.all(Array.from({ length: Math.min(NAVEGADORES, Math.ceil(fotos.length / 10)) }, async () => {
        const navegador = await abrir();
        await navegador.ir('tools/enlaces/componer.html');
        for (let n = 0; !await navegador.evaluar('Boolean(window.componer)'); n++) {
            if (n > 200) throw new Error('No abrió componer.html. ¿Hay internet?');
            await new Promise(r => setTimeout(r, 100));
        }
        for (let p; p = cola.shift();) {
            const dato = await navegador.evaluar(`componer(${JSON.stringify({ ...p.pedido, calidad: CALIDAD })})`);
            fs.mkdirSync(ruta(p.carpeta), { recursive: true });
            fs.writeFileSync(ruta(`${p.carpeta}/compartir.jpg`), Buffer.from(dato.split(',')[1], 'base64'));
            if (++hechas % 100 === 0) console.log(`${hechas} de ${fotos.length}`);
        }
        await navegador.cerrar();
    }));
    cambiadas.forEach(p => fs.writeFileSync(ruta(`${p.carpeta}/index.html`), p.html.replace(/\n/g, RENGLON)));
    sobran.forEach(c => { // solo lo que hizo esta herramienta: si hay algo más, la carpeta queda
        ['index.html', 'compartir.jpg'].forEach(f => fs.rmSync(ruta(`${c}/${f}`), { force: true }));
        if (!fs.readdirSync(ruta(c)).length) fs.rmdirSync(ruta(c));
    });
    console.log(`Listo en ${Math.round((Date.now() - inicio) / 1000)} s: ${resumen}. En total, ${contar(conPagina.length, 'banda', 'bandas')} y ${contar(paginas.length - conPagina.length, 'disco', 'discos')}.`);
    process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
