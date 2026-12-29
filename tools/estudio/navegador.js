// Un navegador sin ventana, para sacar fotos y armar imágenes. Sirve la carpeta del sitio, abre
// una página y le pide cosas. Usa el Edge o el Chrome que haya instalado.
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');

const RAIZ = path.resolve(__dirname, '..', '..');
const NAVEGADORES = [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'
];
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };

async function abrir() {
    const servidor = http.createServer((q, s) => {
        const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]));
        if (!f.startsWith(RAIZ) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { s.writeHead(404); s.end(); return; }
        s.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
        fs.createReadStream(f).pipe(s);
    });
    await new Promise(r => servidor.listen(0, '127.0.0.1', r));
    const navegador = NAVEGADORES.find(fs.existsSync);
    if (!navegador) throw new Error('No encontré Edge ni Chrome.');
    const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'estudio-'));
    const p = spawn(navegador, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--disable-gpu-watchdog', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
    process.once('exit', () => p.kill()); // si algo falla en el medio, que no quede abierto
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

    return {
        ir: pagina => pedir('Page.navigate', { url: `http://127.0.0.1:${servidor.address().port}/${pagina}` }),
        async evaluar(js) {
            const { result: { result, exceptionDetails: e } } = await pedir('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true });
            if (e) throw new Error(e.exception && e.exception.description || e.text);
            return result.value;
        },
        async cerrar() {
            await Promise.race([pedir('Browser.close'), new Promise(r => setTimeout(r, 1500))]);
            servidor.close();
            await new Promise(r => setTimeout(r, 700));
            try { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 }); } catch (x) { /* lo borra el sistema */ }
        }
    };
}

module.exports = { abrir, RAIZ };
