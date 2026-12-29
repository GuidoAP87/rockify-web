// Saca las fotos de la sala y las guarda en img/sala.
//
//   node tools/estudio/revelar.js                    todas
//   node tools/estudio/revelar.js mesa-pieza plato   solo esas
//   node tools/estudio/revelar.js --prueba mesa-pieza   chica y rápida, en la carpeta temporal
//
// Usa el Edge o el Chrome instalado (con placa de video) y three.js desde internet.
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');

const RAIZ = path.resolve(__dirname, '..', '..');
const NAVEGADORES = [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'
];
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };

const args = process.argv.slice(2);
const opcion = n => { const a = args.find(x => x.startsWith(`--${n}=`)); return a && a.split('=')[1]; };
const prueba = args.includes('--prueba');
const SALA = path.join(RAIZ, 'img', 'sala');
const destino = opcion('en') || (prueba ? path.join(os.tmpdir(), 'rockify-estudio') : SALA);
const pedidas = args.filter(a => !a.startsWith('--'));

const servidor = http.createServer((q, s) => {
    const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(RAIZ) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { s.writeHead(404); s.end(); return; }
    s.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(s);
});

(async () => {
    await new Promise(r => servidor.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${servidor.address().port}/tools/estudio/index.html`;
    const navegador = NAVEGADORES.find(fs.existsSync);
    if (!navegador) throw new Error('No encontré Edge ni Chrome.');
    const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'estudio-'));
    const p = spawn(navegador, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--disable-gpu-watchdog', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
    const ws = new WebSocket(await new Promise((ok, mal) => {
        let b = '';
        p.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); });
        setTimeout(() => mal(new Error('El navegador no arrancó. ' + b)), 20000);
    }));
    await new Promise(r => { ws.onopen = r; });
    let id = 0, sesion;
    const espera = {};
    ws.onmessage = m => { const d = JSON.parse(m.data); if (espera[d.id]) { espera[d.id](d); delete espera[d.id]; } };
    const pedir = (method, params = {}) => new Promise(r => { espera[++id] = r; ws.send(JSON.stringify({ id, method, params, sessionId: sesion })); });
    const { result: { targetId } } = await pedir('Target.createTarget', { url: 'about:blank' });
    sesion = (await pedir('Target.attachToTarget', { targetId, flatten: true })).result.sessionId;
    const evaluar = async js => { const r = await pedir('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); return r.result.result.value; };

    fs.mkdirSync(destino, { recursive: true });
    const { FOTOS } = await import('./lista.mjs');
    let mal = 0;
    for (const foto of pedidas.length ? pedidas : FOTOS) {
        const q = new URLSearchParams({ foto });
        if (prueba) { q.set('escala', opcion('escala') || .6); q.set('pases', opcion('pases') || 40); }
        else { if (opcion('pases')) q.set('pases', opcion('pases')); if (opcion('escala')) q.set('escala', opcion('escala')); }
        await pedir('Page.navigate', { url: `${base}?${q}` });
        let e;
        do { await new Promise(r => setTimeout(r, 250)); e = JSON.parse(await evaluar('JSON.stringify(window.estado||{})') || '{}'); } while (!e.listo);
        if (e.error) { console.log(`${foto}: ${e.error}`); mal = 1; continue; }
        const tipo = e.tipo || 'webp';
        const dato = await evaluar(`window.lienzo.toDataURL('image/${tipo}', ${opcion('calidad') || e.calidad || .84})`);
        const f = path.join(e.carpeta && destino === SALA ? path.join(RAIZ, e.carpeta) : destino, `${foto}.${tipo === 'jpeg' ? 'jpg' : tipo}`);
        fs.writeFileSync(f, Buffer.from(dato.split(',')[1], 'base64'));
        console.log(`${foto}: ${e.ancho}x${e.alto}, ${Math.round(fs.statSync(f).size / 1024)} KB, ${e.pases} pasadas en ${e.segundos} s, ${e.lotes} lotes`);
    }
    await Promise.race([pedir('Browser.close'), new Promise(r => setTimeout(r, 1500))]);
    servidor.close();
    setTimeout(() => { try { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 }); } catch (x) { /* lo borra el sistema */ } process.exit(mal); }, 700);
})().catch(e => { console.error(e.message); process.exit(1); });
