// Revisa que los videos de data/audio/ coincidan con los discos de data/artists.json.
// Uso: node tools/audio.js            el resumen y los errores
//      node tools/audio.js --faltan   también los temas que todavía no suenan
const fs = require('fs'), path = require('path');

const DATOS = path.join(__dirname, '..', 'data');
const leer = f => JSON.parse(fs.readFileSync(path.join(DATOS, f), 'utf8'));
const errores = [], faltan = [];
let temas = 0, suenan = 0, otras = 0;

for (const banda of leer('artists.json')) {
    const archivo = `audio/${banda.id}.json`;
    const videos = fs.existsSync(path.join(DATOS, archivo)) ? leer(archivo) : {};
    const usados = new Set();

    for (const disco of banda.discography) {
        // Los mismos nombres que busca sonido.js: si hay dos iguales, el disco lleva el año y el tema un (2)
        const conAnio = `${disco.title} (${disco.year})`, clave = videos[conAnio] ? conAnio : disco.title;
        const anotados = videos[clave] || {}, veces = {}, sueltos = new Set(Object.keys(anotados));
        usados.add(clave);
        for (const cancion of disco.songs) {
            const titulo = cancion.title || cancion;
            veces[titulo] = (veces[titulo] || 0) + 1;
            const nombre = veces[titulo] > 1 ? `${titulo} (${veces[titulo]})` : titulo, video = anotados[nombre];
            const donde = `${banda.name} / ${clave} / ${nombre}`;
            temas++;
            sueltos.delete(nombre);
            if (cancion.file) {
                suenan++;
                if (!fs.existsSync(path.join(DATOS, '..', 'audio', cancion.file))) errores.push(`${donde}: falta audio/${cancion.file}`);
            } else if (!video) faltan.push(donde);
            else if (!/^[\w-]{11}( otra)?$/.test(video)) errores.push(`${donde}: "${video}" no es un código de YouTube`);
            else { suenan++; if (video.endsWith(' otra')) otras++; }
        }
        sueltos.forEach(t => errores.push(`${archivo}: "${t}" no está en el disco ${clave}`));
    }
    Object.keys(videos).filter(d => !usados.has(d)).forEach(d => errores.push(`${archivo}: no hay ningún disco "${d}"`));
}

console.log(`${suenan} de ${temas} temas suenan (${otras} en otra versión), ${faltan.length} no.`);
if (process.argv.includes('--faltan')) console.log(`\nNo suenan:\n${faltan.join('\n')}`);
if (errores.length) {
    console.log(`\nPara corregir:\n${errores.join('\n')}`);
    process.exitCode = 1;
}
