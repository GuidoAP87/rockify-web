// Saca las fotos de la sala y las guarda en img/sala.
//
//   node tools/estudio/revelar.js                    todas
//   node tools/estudio/revelar.js mesa-pieza plato   solo esas
//   node tools/estudio/revelar.js --prueba mesa-pieza   chica y rápida, en la carpeta temporal
//
// Usa el Edge o el Chrome instalado (con placa de video) y three.js desde internet.
const fs = require('fs'), os = require('os'), path = require('path');
const { abrir, RAIZ } = require('./navegador.js');

const args = process.argv.slice(2);
const opcion = n => { const a = args.find(x => x.startsWith(`--${n}=`)); return a && a.split('=')[1]; };
const prueba = args.includes('--prueba');
const SALA = path.join(RAIZ, 'img', 'sala');
const destino = opcion('en') || (prueba ? path.join(os.tmpdir(), 'rockify-estudio') : SALA);
const pedidas = args.filter(a => !a.startsWith('--'));

(async () => {
    const navegador = await abrir();
    fs.mkdirSync(destino, { recursive: true });
    const { FOTOS } = await import('./lista.mjs');
    let mal = 0;
    for (const foto of pedidas.length ? pedidas : FOTOS) {
        const q = new URLSearchParams({ foto });
        if (prueba) { q.set('escala', opcion('escala') || .6); q.set('pases', opcion('pases') || 40); }
        else { if (opcion('pases')) q.set('pases', opcion('pases')); if (opcion('escala')) q.set('escala', opcion('escala')); }
        await navegador.ir(`tools/estudio/index.html?${q}`);
        let e;
        do { await new Promise(r => setTimeout(r, 250)); e = JSON.parse(await navegador.evaluar('JSON.stringify(window.estado||{})') || '{}'); } while (!e.listo);
        if (e.error) { console.log(`${foto}: ${e.error}`); mal = 1; continue; }
        const tipo = e.tipo || 'webp';
        const dato = await navegador.evaluar(`window.lienzo.toDataURL('image/${tipo}', ${opcion('calidad') || e.calidad || .84})`);
        const f = path.join(e.carpeta && destino === SALA ? path.join(RAIZ, e.carpeta) : destino, `${foto}.${tipo === 'jpeg' ? 'jpg' : tipo}`);
        fs.writeFileSync(f, Buffer.from(dato.split(',')[1], 'base64'));
        console.log(`${foto}: ${e.ancho}x${e.alto}, ${Math.round(fs.statSync(f).size / 1024)} KB, ${e.pases} pasadas en ${e.segundos} s, ${e.lotes} lotes`);
        if (e.marcas && Object.keys(e.marcas).length) console.log(`  ${JSON.stringify(e.marcas)}`); // van en MARCAS, en escenas.js
    }
    await navegador.cerrar();
    process.exit(mal);
})().catch(e => { console.error(e.message); process.exit(1); });
