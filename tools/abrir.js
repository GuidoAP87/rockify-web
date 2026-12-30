// Abre Rockify en esta PC, con los temas propios.
//
//     node tools/abrir.js          (o doble clic en «Abrir Rockify.bat»)
//
// Es el mismo sitio que está publicado. Lo único que cambia es data/artists.json, que sale con los
// temas de data/catalog.json ya puestos: cada uno en su disco y, al final, los discos y las bandas
// que no están en Rockify. El archivo no se toca, y nada de esto llega al sitio publicado.
//
// Se arma cada vez que se abre la página: después de correr tools/preparar_musica.py alcanza con
// recargarla. Solo contesta a esta misma PC.
//
// Opciones: el número de un puerto, --sin-navegador para que no abra nada y --como-publicado para
// que no ponga los temas propios.

// La carpeta de los temas, contada desde la del sitio. Está escrita solo acá: también la lee
// tools/preparar_musica.py, que los guarda ahí. Si cambia, hay que cambiarla en .gitignore, porque
// esos archivos no se publican.
const AUDIO_BASE_URL = './assets/music';

const { createReadStream, readFileSync } = require('fs');
const { stat } = require('fs/promises');
const { spawn } = require('child_process');
const { pipeline } = require('stream');
const http = require('http');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const COMO_PUBLICADO = process.argv.includes('--como-publicado');
const PUERTO = Number(process.argv.slice(2).find(Number)) || 8787;
const TIPOS = {
    html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8',
    json: 'application/json; charset=utf-8', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml',
    jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', ttf: 'font/ttf', mp3: 'audio/mpeg'
};

// --------------------------------------------------
//  Los temas propios, en su lugar
// --------------------------------------------------
const leer = archivo => JSON.parse(readFileSync(path.join(RAIZ, 'data', archivo), 'utf8'));
const titulo = tema => tema.title || tema;

// La dirección de un archivo de esa carpeta. relativePath va como está en el disco, con sus
// mayúsculas, tildes y espacios
const getAudioUrl = relativePath => `${AUDIO_BASE_URL}/${relativePath.split('/').map(encodeURIComponent).join('/')}`;

function leerPropios() {
    try { return leer('catalog.json'); } catch (e) { return []; /* todavía no preparó ninguno */ }
}

// Un número que no cambie de una vez a la otra: con él se guarda lo último que se escuchó
const numero = nombre => 1000 + [...nombre].reduce((n, letra) => (n * 31 + letra.codePointAt(0)) % 1e9, 7);

// El nombre de una banda o de un disco, sin mayúsculas, tildes, signos ni artículo: "El Indio Solari" es "indio solari"
const pelado = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(los|las|la|el) /, '');

// Los temas de un disco. Si uno se repite, el segundo lleva (2), igual que en data/audio/
function nombres(disco) {
    return disco.songs.map((tema, i) => {
        const antes = disco.songs.slice(0, i).filter(x => titulo(x) === titulo(tema)).length;
        return antes ? `${titulo(tema)} (${antes + 1})` : titulo(tema);
    });
}

function conLosPropios(bandas, propios) {
    for (const { title, artist, album, year, audio_url, cover_url } of propios) {
        const file = `../${getAudioUrl(audio_url)}`; // la página los busca desde audio/
        const tapa = cover_url ? getAudioUrl(cover_url) : 'img/default.png';

        let banda = bandas.find(b => [b.name, ...(b.alias || [])].some(n => pelado(n) === pelado(artist)));
        if (!banda) bandas.push(banda = {
            id: numero(artist), name: artist, image: tapa, topSongs: [], discography: [],
            bio: 'Está en la música de esta PC. Su historia todavía no llegó a Rockify.'
        });

        // Un tema suelto hace de disco
        const cual = album || title;
        let disco = banda.discography.find(d => pelado(d.title) === pelado(cual) && (!year || d.year === year));
        if (!disco) banda.discography.push(disco = { title: cual, year: year || '', cover: tapa, songs: [] });

        const i = nombres(disco).indexOf(title);
        if (i < 0) disco.songs.push({ title, file });
        else disco.songs[i] = { title: titulo(disco.songs[i]), file };
        if (banda.id >= 1000 && banda.topSongs.length < 3) banda.topSongs.push(title);
    }
    return bandas;
}

// --------------------------------------------------
//  El servidor
// --------------------------------------------------
const NO_ESTA = `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ROCKIFY</title>
<body style="margin:0;height:100vh;display:grid;place-content:center;text-align:center;background:#0b0b0d;color:#f4f1ea;font:18px sans-serif">
<p>Esta página no existe.</p><a href="/" style="color:#fbc02d">Volver a Rockify</a>`;

async function contestar(pedido, respuesta) {
    const cortar = (codigo, mas = {}) => respuesta.writeHead(codigo, mas).end();
    const noEsta = () => respuesta.writeHead(404, { 'content-type': TIPOS.html }).end(NO_ESTA);
    respuesta.setHeader('server', 'Rockify');
    respuesta.setHeader('cache-control', 'no-cache');

    // Una página de internet no puede leer la música haciéndose pasar por esta PC
    if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(pedido.headers.host)) { cortar(403); return; }
    if (!['GET', 'HEAD'].includes(pedido.method)) { cortar(405); return; }

    let ruta;
    try { ruta = decodeURIComponent(new URL(pedido.url, 'http://localhost').pathname); } catch (e) { cortar(400); return; }
    if (/\/\.|[\\:\0]/.test(ruta)) { noEsta(); return; } // ni lo escondido ni lo de afuera de la carpeta

    if (ruta === '/data/artists.json' && !COMO_PUBLICADO) {
        const datos = Buffer.from(JSON.stringify(conLosPropios(leer('artists.json'), leerPropios())));
        respuesta.writeHead(200, { 'content-type': TIPOS.json, 'content-length': datos.length });
        respuesta.end(pedido.method === 'HEAD' ? undefined : datos);
        return;
    }

    let archivo = path.join(RAIZ, ruta), datos = await stat(archivo).catch(() => null);
    if (datos && datos.isDirectory()) {
        if (!ruta.endsWith('/')) { cortar(301, { location: `${encodeURI(ruta)}/` }); return; }
        archivo = path.join(archivo, 'index.html');
        datos = await stat(archivo).catch(() => null);
    }
    if (!datos || !datos.isFile()) { noEsta(); return; }

    const marca = `"${datos.size}-${Math.trunc(datos.mtimeMs)}"`;
    const cabeza = { 'content-type': TIPOS[path.extname(archivo).slice(1).toLowerCase()] || 'application/octet-stream', etag: marca, 'accept-ranges': 'bytes' };
    if (pedido.headers['if-none-match'] === marca) { cortar(304, cabeza); return; }

    // Para saltar a cualquier parte de un tema, el navegador pide solo ese pedazo
    let start = 0, end = datos.size - 1, codigo = 200;
    const [, desde, hasta] = /^bytes=(\d*)-(\d*)$/.exec(pedido.headers.range) || [];
    if ((desde || hasta) && (pedido.headers['if-range'] || marca) === marca) {
        if (desde) { start = Number(desde); end = hasta ? Math.min(Number(hasta), end) : end; }
        else start = Math.max(0, datos.size - Number(hasta));
        if (start > end) { cortar(416, { 'content-range': `bytes */${datos.size}` }); return; }
        codigo = 206;
        cabeza['content-range'] = `bytes ${start}-${end}/${datos.size}`;
    }
    respuesta.writeHead(codigo, { ...cabeza, 'content-length': end - start + 1 });
    if (pedido.method === 'HEAD' || !datos.size) { respuesta.end(); return; }
    pipeline(createReadStream(archivo, { start, end }), respuesta, () => {}); // si dejan de escuchar, se suelta el archivo
}

const atender = (pedido, respuesta) => contestar(pedido, respuesta).catch(e => {
    console.error(`  No pude mostrar ${pedido.url}: ${e.message}`);
    if (!respuesta.headersSent) respuesta.writeHead(500);
    respuesta.end();
});

const prender = (puerto, donde) => new Promise((listo, mal) => {
    http.createServer(atender).once('error', mal).listen(puerto, donde, listo);
});

const esRockify = puerto => fetch(`http://127.0.0.1:${puerto}/`, { method: 'HEAD', signal: AbortSignal.timeout(2000) })
    .then(r => r.headers.get('server') === 'Rockify', () => false);

function mostrar(direccion) {
    if (process.argv.includes('--sin-navegador')) return;
    const [programa, ...con] = { win32: ['cmd', '/c', 'start', ''], darwin: ['open'] }[process.platform] || ['xdg-open'];
    spawn(programa, [...con, direccion], { stdio: 'ignore', detached: true, windowsHide: true }).on('error', () => {}).unref();
}

(async () => {
    for (let puerto = PUERTO; puerto < PUERTO + 10; puerto++) {
        const direccion = `http://localhost:${puerto}/`;
        try {
            await prender(puerto, '127.0.0.1');
        } catch (e) {
            if (!(await esRockify(puerto))) continue; // lo está usando otro programa
            console.log(`\n  Rockify ya estaba abierto: ${direccion}\n`);
            mostrar(direccion);
            return;
        }
        await prender(puerto, '::1').catch(() => {}); // "localhost" también puede ser esta

        const propios = leerPropios(), discos = new Set(propios.map(t => `${t.artist}/${t.album || t.title}`)).size;
        console.log(`\n  Rockify está abierto en tu navegador: ${direccion}`);
        console.log(`  ${propios.length ? `Con ${propios.length} temas tuyos, de ${discos} ${discos === 1 ? 'disco' : 'discos'}.` : 'Todavía no hay temas tuyos: los prepara tools/preparar_musica.py.'}`);
        console.log('\n  Dejá esta ventana abierta mientras escuchás; la podés minimizar.\n  Para apagarlo, cerrala.\n');
        mostrar(direccion);
        return;
    }
    console.error('\n  No pude abrir Rockify: hay otros programas usando su lugar. Reiniciá la PC y probá de nuevo.\n');
    process.exitCode = 1;
})();
