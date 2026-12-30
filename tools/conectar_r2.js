const fs = require('fs');
const path = require('path');

const R2_BASE_URL = 'https://pub-ee5fd7272cbb4ddaa33db12f5c08826b.r2.dev/music';
const RAIZ = path.join(__dirname, '..');

const leer = archivo => JSON.parse(fs.readFileSync(path.join(RAIZ, 'data', archivo), 'utf8'));
const titulo = tema => tema.title || tema;
const getR2Url = relativePath => `${R2_BASE_URL}/${relativePath.split('/').map(encodeURIComponent).join('/')}`;
const numero = nombre => 1000 + [...nombre].reduce((n, letra) => (n * 31 + letra.codePointAt(0)) % 1e9, 7);
const pelado = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(los|las|la|el) /, '');

function nombres(disco) {
    return disco.songs.map((tema, i) => {
        const antes = disco.songs.slice(0, i).filter(x => titulo(x) === titulo(tema)).length;
        return antes ? `${titulo(tema)} (${antes + 1})` : titulo(tema);
    });
}

const bandas = leer('artists.json');
const propios = leer('catalog.json');

for (const { title, artist, album, year, audio_url, cover_url } of propios) {
    const file = getR2Url(audio_url);
    const tapa = cover_url ? getR2Url(cover_url) : 'img/default.png';

    let banda = bandas.find(b => [b.name, ...(b.alias || [])].some(n => pelado(n) === pelado(artist)));
    if (!banda) {
        banda = {
            id: numero(artist),
            name: artist,
            image: tapa,
            topSongs: [],
            discography: [],
            bio: 'Parte del catálogo de Rockify.'
        };
        bandas.push(banda);
    }

    const cual = album || title;
    let disco = banda.discography.find(d => pelado(d.title) === pelado(cual) && (!year || d.year === year));
    if (!disco) {
        disco = { title: cual, year: year || '', cover: tapa, songs: [] };
        banda.discography.push(disco);
    }

    const i = nombres(disco).indexOf(title);
    if (i < 0) disco.songs.push({ title, file });
    else disco.songs[i] = { title: titulo(disco.songs[i]), file };

    if (banda.id >= 1000 && banda.topSongs.length < 3 && !banda.topSongs.includes(title)) {
        banda.topSongs.push(title);
    }
}

fs.writeFileSync(path.join(RAIZ, 'data', 'artists.json'), JSON.stringify(bandas, null, 2) + '\n', 'utf8');
console.log(`Listo: se conectaron ${propios.length} temas de R2 en data/artists.json.`);