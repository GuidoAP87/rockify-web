// ======================================================
//  LA MÚSICA PROPIA
// ======================================================
// Quien tiene los discos en su compu puede elegir la carpeta: Rockify reconoce cada tema por lo
// que dice el archivo y lo toca desde ahí, en lugar del video. No se sube nada: los archivos los
// lee este navegador, y nadie más los escucha.
//
// Queda guardada la llave de la carpeta y la lista de sus temas, así en la próxima visita ya
// están. Eso lo permiten Chrome y Edge; en los demás navegadores hay que elegirla cada vez.
//
// Los temas entran en los datos del sitio como los que tienen un mp3 en audio/ (ver sonido.js),
// pero con { title, file: 'propio:banda/disco/tema.mp3' }. Con tools/abrir.js ya vienen puestos.

const Propios = (() => {
    const MARCA = 'propio:';
    const GUARDADA = 'rockify.propios';   // avisa que hay algo guardado, sin tener que abrir la base
    const AUDIO = /\.(mp3|m4a|aac|flac|ogg|oga|opus|wav)$/i;
    const FOTO = /\.(jpe?g|png|webp)$/i;
    const conLlave = 'showDirectoryPicker' in window;
    const PERMISO = { mode: 'read' };

    let guardado = null;        // { carpeta, nombre, temas: [{ ruta, banda, disco, tema, anio, n }], tapas: { disco: imagen } }
    let sueltos = null;         // ruta → archivo, si el navegador no da la llave de la carpeta
    let falta = false;          // el navegador todavía no preguntó si puede abrirla
    let preguntando = false;
    let cerrada = false;        // no le dieron permiso: por ahora, lo que tenga video suena con el video
    let alCambiar = () => {};   // la página vuelve a armarse: hay temas nuevos, o alguno ya no está
    const faltan = new Set();   // los que ya no están en su lugar
    const abiertos = new Map(); // tema → su dirección, o la promesa mientras se abre
    const tapas = new Map();    // disco que no está en Rockify → la dirección de su tapa
    let sinLugar = 0;           // archivos que no dicen qué tema son
    let enteros = 0;            // los que tienen un disco entero

    // --------------------------------------------------
    //  Lo que queda guardado en este navegador
    // --------------------------------------------------
    const pedir = p => new Promise((listo, mal) => { p.onsuccess = () => listo(p.result); p.onerror = () => mal(p.error); });

    async function base(modo, hacer) {
        const abrirla = indexedDB.open('rockify', 1);
        abrirla.onupgradeneeded = () => abrirla.result.createObjectStore('propios');
        const db = await pedir(abrirla);
        try { return await pedir(hacer(db.transaction('propios', modo).objectStore('propios'))); } finally { db.close(); }
    }

    async function leer() {
        try {
            if (guardado || !localStorage.getItem(GUARDADA)) return;
            guardado = await base('readonly', t => t.get('carpeta')) || null;
            if (!guardado) return;
            falta = await guardado.carpeta.queryPermission(PERMISO) !== 'granted';
            if (!falta) repasar();
        } catch (e) { /* sin permiso para guardar */ }
    }

    // Puede que desde la última visita haya discos nuevos en la carpeta
    async function repasar() {
        if (!guardado) return; // la dejó de usar mientras el navegador preguntaba
        const { carpeta, nombre, temas } = guardado, hallados = await recorrer(carpeta).catch(() => []);
        const rutas = hallados.map(([ruta]) => ruta).filter(ruta => AUDIO.test(ruta)), antes = new Set(temas.map(t => t.ruta));
        if (!rutas.length || guardado?.carpeta !== carpeta || (rutas.length === antes.size && rutas.every(r => antes.has(r)))) return;
        await revisar(hallados, carpeta, nombre, () => {});
        alCambiar();
    }

    async function guardar() {
        try {
            await base('readwrite', t => t.put(guardado, 'carpeta'));
            localStorage.setItem(GUARDADA, '1');
        } catch (e) {
            console.warn('⚠️ La carpeta no quedó guardada para la próxima visita:', e.message);
        }
    }

    async function olvidar() {
        guardado = sueltos = null;
        vaciar();
        try {
            localStorage.removeItem(GUARDADA);
            await base('readwrite', t => t.delete('carpeta'));
        } catch (e) { /* no había nada guardado */ }
    }

    function vaciar() {
        falta = cerrada = false;
        [faltan, abiertos, tapas].forEach(x => x.clear());
    }

    // --------------------------------------------------
    //  Qué dice cada archivo
    // --------------------------------------------------
    const CAMPOS = {
        TIT2: 'tema', TPE1: 'banda', TPE2: 'deQuien', TALB: 'disco', TRCK: 'n', TYER: 'anio', TDRC: 'anio',
        TT2: 'tema', TP1: 'banda', TP2: 'deQuien', TAL: 'disco', TRK: 'n', TYE: 'anio'
    };
    const entero = (b, i, bits) => [0, 1, 2, 3].reduce((suma, k) => suma * 2 ** bits + b[i + k], 0);

    function texto(b) {
        const letras = b[0] === 1 ? (b[1] === 0xfe ? 'utf-16be' : 'utf-16le') : { 0: 'windows-1252', 2: 'utf-16be' }[b[0]] || 'utf-8';
        return new TextDecoder(letras).decode(b.subarray(1)).split('\0')[0].replace(/[<>"`]/g, '').trim().slice(0, 200);
    }

    // Los mp3 llevan adelante una serie de datos: cuatro letras, el largo y el contenido (ID3).
    // Se lee de a pedazos, porque en el medio puede venir una foto enorme.
    async function etiquetas(archivo) {
        const pedazo = async (desde, largo) => new Uint8Array(await archivo.slice(desde, desde + largo).arrayBuffer());
        const inicio = await pedazo(0, 10);
        if (String.fromCharCode(...inicio.subarray(0, 3)) !== 'ID3') return {};
        const version = inicio[3], fin = 10 + entero(inicio, 6, 7), vieja = version < 3, cabeza = vieja ? 6 : 10, datos = {};
        let desde = 10, b = await pedazo(desde, 16384), p = 10;
        if (inicio[5] & 64 && !vieja) p += version === 3 ? 4 + entero(b, 0, 8) : entero(b, 0, 7);
        while (p + cabeza < fin) {
            if (p - desde + cabeza > b.length) b = await pedazo(desde = p, 16384);
            let i = p - desde;
            const nombre = String.fromCharCode(...b.subarray(i, i + (vieja ? 3 : 4)));
            if (!/^[A-Z0-9]{3,4}$/.test(nombre)) break; // de acá en más es relleno
            const largo = vieja ? b[i + 3] * 65536 + b[i + 4] * 256 + b[i + 5] : entero(b, i + 4, version > 3 ? 7 : 8);
            const campo = CAMPOS[nombre];
            if (campo && !datos[campo] && largo > 1 && largo < 8192) {
                if (i + cabeza + largo > b.length) { b = await pedazo(desde = p, 16384); i = 0; }
                datos[campo] = texto(b.subarray(i + cabeza, i + cabeza + largo));
            }
            if (nombre === 'CHAP') datos.capitulos = (datos.capitulos || 0) + 1;
            if (/^A?PIC$/.test(nombre) && !datos.foto) datos.foto = [p + cabeza, p + cabeza + largo];
            p += cabeza + largo;
        }
        ['n', 'anio'].forEach(k => { if (datos[k]) datos[k] = parseInt(datos[k]) || undefined; });
        return datos;
    }

    // --------------------------------------------------
    //  Elegir la carpeta
    // --------------------------------------------------
    async function recorrer(carpeta, ruta = '', hallados = []) {
        for await (const [nombre, x] of carpeta.entries()) {
            if (nombre.startsWith('.') || nombre === 'node_modules') continue;
            if (x.kind === 'directory') await recorrer(x, `${ruta}${nombre}/`, hallados);
            else if (AUDIO.test(nombre) || FOTO.test(nombre)) hallados.push([ruta + nombre, x]);
        }
        return hallados;
    }

    // Los navegadores que no dan la llave de una carpeta entregan sus archivos, hasta que se cierra la página
    const pedirArchivos = () => new Promise(listo => {
        const campo = document.createElement('input');
        Object.assign(campo, { type: 'file', multiple: true, webkitdirectory: true });
        campo.onchange = () => listo([...campo.files]);
        campo.oncancel = () => listo([]);
        campo.click();
    });

    // Hay que llamarla dentro del clic. Devuelve null si se arrepintió
    async function elegir(alAvanzar) {
        if (conLlave) {
            let carpeta;
            try { carpeta = await window.showDirectoryPicker({ id: 'rockify', startIn: 'music' }); } catch (e) {
                if (e.name === 'AbortError') return null;
                throw e;
            }
            return usar(carpeta, alAvanzar);
        }
        const archivos = await pedirArchivos();
        if (!archivos.length) return null;
        const con = archivos.map(f => [(f.webkitRelativePath || f.name).split('/').slice(f.webkitRelativePath ? 1 : 0).join('/'), f]);
        return revisar(con.filter(([ruta]) => AUDIO.test(ruta) || FOTO.test(ruta)), null, (archivos[0].webkitRelativePath || '').split('/')[0], alAvanzar);
    }

    const usar = async (carpeta, alAvanzar) => revisar(await recorrer(carpeta), carpeta, carpeta.name, alAvanzar);

    // hallados: [[ruta, archivo]], donde el archivo puede ser él mismo o su llave
    async function revisar(hallados, carpeta, nombre, alAvanzar) {
        const audios = hallados.filter(([ruta]) => AUDIO.test(ruta)), temas = [], fila = [...audios];
        const sacar = async x => (x.getFile ? x.getFile() : x);
        const leerVarios = async () => {
            while (fila.length) {
                const [ruta, x] = fila.pop();
                let datos = {}, pesa = 0;
                if (/\.mp3$/i.test(ruta)) try {
                    const f = await sacar(x);
                    pesa = f.size;
                    datos = await etiquetas(f);
                } catch (e) { /* no se puede leer: vale el nombre */ }
                temas.push({ ...datos, ruta, entero: esEntero(ruta, datos, pesa) });
                if (temas.length % 25 === 0) alAvanzar(temas.length, audios.length);
            }
        };
        alAvanzar(0, audios.length);
        await Promise.all(Array.from({ length: 12 }, leerVarios));
        if (!temas.length) return { temas: 0 };
        const donde = t => t.ruta.slice(0, t.ruta.lastIndexOf('/') + 1), orden = new Intl.Collator('es', { numeric: true });
        temas.sort((a, b) => orden.compare(donde(a), donde(b)) || (a.n || 999) - (b.n || 999) || orden.compare(a.ruta, b.ruta));

        vaciar();
        guardado = { carpeta, nombre, temas, tapas: {} };
        sueltos = carpeta ? null : new Map(audios);
        await guardarTapas(hallados.filter(([ruta]) => FOTO.test(ruta)), new Map(audios), sacar);
        if (carpeta) await guardar();
        return { temas: temas.length };
    }

    // La foto que trae el mp3 adentro. Antes dice qué es, y empieza donde empiezan todos los jpg o los png
    async function fotoDe(archivo, [desde, hasta]) {
        const b = new Uint8Array(await archivo.slice(desde, hasta).arrayBuffer());
        return new Blob([b.subarray(b.findIndex((x, i) => (x === 255 && b[i + 1] === 216) || (x === 137 && b[i + 1] === 80)))]);
    }

    // La tapa de cada disco que Rockify no tiene: la que tenga nombre de tapa, la única que haya o la del archivo
    async function guardarTapas(fotos, audios, sacar) {
        const porCarpeta = new Map();
        fotos.forEach(([ruta, x]) => {
            const [, donde, nombre] = /^(.*\/)?(.*)$/.exec(ruta);
            porCarpeta.set(donde || '', [...(porCarpeta.get(donde || '') || []), [nombre, x]]);
        });
        for (const t of nuevos()) {
            const [, donde, nombre] = /^(.*\/)?(.*)\.\w+$/.exec(t.ruta), hay = porCarpeta.get(donde || '') || [];
            const foto = hay.find(([n]) => /^(cover|folder|front|tapa|portada)\./i.test(n)) || hay.find(([n]) => n.replace(/\.\w+$/, '') === nombre) || (hay.length === 1 && hay[0]);
            if (!foto && !t.foto) continue;
            try {
                const img = await createImageBitmap(foto ? await sacar(foto[1]) : await fotoDe(await sacar(audios.get(t.ruta)), t.foto)), escala = Math.min(1, 600 / Math.min(img.width, img.height));
                const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * escala), height: Math.round(img.height * escala) });
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                guardado.tapas[claveDisco(t)] = await new Promise(listo => c.toBlob(listo, 'image/webp', .86));
            } catch (e) { /* no se puede leer: queda la tapa genérica */ }
        }
    }

    // --------------------------------------------------
    //  Dónde va cada tema
    // --------------------------------------------------
    // "Soda Stereo", "SODA STEREO" y "soda-stereo" son lo mismo. A los títulos de los archivos se les
    // saca lo que no es del tema: (Remastered 2007), [Official Video]
    const SOBRA = /\s*[([][^)\]]*\b(?:remaster\w*|official|oficial|video|videoclip|lyrics?|letra|audio|hd|hq|bonus|full album|completo)\b[^)\]]*[)\]]|\s+-\s+(?:\d{4} )?remaster\w*(?: \d{4})?$/gi;
    const EN_VIVO = /\b(?:en vivo|en directo|live|unplugged|ac[uú]stico|sinf[oó]nico)\b/i;
    const plano = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' y ').replace(/[^a-z0-9]+/g, ' ').trim();
    const deBanda = t => plano(t).replace(/^(?:los|las|la|el|the) /, '');
    // Un disco entero en un solo archivo. Lo dice el nombre, o pesa como tal y trae anotado dónde empieza
    // cada tema; eso solo no alcanza, porque a los temas que se cortan de ahí les suele quedar la anotación
    const ENTERO = /\b(?:full (?:album|lp|ep)|complete album|(?:album|disco|cd) (?:completo|entero))\b/;
    const esEntero = (ruta, { tema, capitulos }, pesa) => (capitulos > 2 && pesa > 25e6) || ENTERO.test(plano(`${tema || ''} ${ruta.split('/').pop()}`));
    const claveDisco = t => `${deBanda(t.deQuien || t.banda)}/${plano(t.disco || t.tema)}`;
    const titulo = x => (typeof x === 'object' ? x.title : x);

    // Los lugares de una lista de discos o de temas que tienen ese título. El índice se arma una sola
    // vez, y de nuevo si la lista creció: con miles de archivos, comparar de a uno tardaría segundos.
    const indices = new WeakMap(), claves = t => [plano(t), plano(t.replace(SOBRA, ''))];
    function lugares(lista, buscado) {
        let indice = indices.get(lista);
        if (!indice || indice.largo !== lista.length) {
            indice = { largo: lista.length, m: new Map() };
            lista.forEach((x, i) => new Set(claves(titulo(x))).forEach(c => indice.m.set(c, [...(indice.m.get(c) || []), i])));
            indices.set(lista, indice);
        }
        const [entera, limpia] = claves(buscado);
        return indice.m.get(entera) || indice.m.get(limpia) || [];
    }

    // Qué número de tema es. El segundo de los que se repiten en un disco lleva (2)
    function temaEn(disco, tema) {
        const [i] = lugares(disco.songs, tema), [, base, vez] = /^(.*) \((\d)\)$/.exec(tema) || [];
        return i ?? (vez && lugares(disco.songs, base)[vez - 1]) ?? -1;
    }

    // Cuando el archivo no dice nada queda su nombre y el de la carpeta, que se escriben de varias maneras
    function porElNombre(ruta) {
        const partes = `${guardado.nombre || ''}/${ruta}`.replace(/\.\w+$/, '').split('/'), [abuela, madre, archivo] = [undefined, undefined, ...partes].slice(-3);
        const nombres = [archivo, archivo.replace(/^\d{1,3}[\s._)-]+/, '')], corte = x => /^(.+?)\s+-\s+(.+)$/.exec(x || '');
        return nombres.flatMap(tema => {
            const [, banda, resto] = corte(tema) || [], [, deLaMadre, disco] = corte(madre) || [];
            return [[abuela, madre, tema], [deLaMadre, disco, tema], [banda, madre, resto], [banda, '', resto], [madre, '', tema]];
        }).filter(([banda, , tema]) => banda && tema);
    }

    // [banda, disco, número de tema] en los datos del sitio. La banda puede no tener ese disco (queda
    // sin nada) y el disco puede no tener ese tema (-1). null si la banda no está.
    function ubicar(porNombre, banda, disco, tema, anio) {
        const artist = porNombre.get(deBanda(banda));
        if (!artist) return null;
        const discos = artist.discography, vivo = EN_VIVO.test(tema);
        const iguales = disco ? lugares(discos, disco).map(i => discos[i])
            // Suelto, sin decir de qué disco es: va en el primero que lo tenga
            : discos.filter(d => EN_VIVO.test(d.title) === vivo && temaEn(d, tema) >= 0).sort((a, b) => a.year - b.year);
        const d = iguales.find(x => x.year === anio) || iguales[0];
        return [artist, d, d ? temaEn(d, tema) : -1];
    }

    // Un número para las bandas que no están en Rockify, siempre el mismo
    const numero = nombre => 1000 + [...nombre].reduce((n, letra) => (n * 31 + letra.codePointAt(0)) % 1e9, 7);
    const nombres = bandas => new Map(bandas.flatMap(a => [a.name, ...(a.alias || [])].map(n => [deBanda(n), a])));

    let delSitio = [];          // las bandas como vienen, para saber qué falta
    const buscarLugar = (porNombre, t) => {
        const dicen = t.tema ? [t.deQuien, t.banda, (t.banda || '').split(/\s+(?:feat|ft)\b|[;/]/i)[0]].filter(Boolean).map(b => [b, t.disco, t.tema]) : [];
        const [, banda, resto] = /^(.+?)\s+-\s+(.+)$/.exec(t.tema || '') || []; // "Sumo - Mejor no hablar de ciertas cosas"
        if (banda) dicen.unshift([banda, t.disco, resto], [banda, '', resto]);
        for (const x of dicen) { const donde = ubicar(porNombre, ...x, t.anio); if (donde && (donde[2] >= 0 || x[2] === t.tema)) return donde; }
        for (const x of porElNombre(t.ruta)) { const donde = ubicar(porNombre, ...x); if (donde && donde[2] >= 0) return donde; }
        return null;
    };

    // Uno por cada disco que Rockify no tiene
    function nuevos() {
        const porNombre = nombres(delSitio), vistos = new Map();
        guardado.temas.forEach(t => {
            if (t.entero || !t.tema || !t.banda) return;
            const donde = buscarLugar(porNombre, t);
            if (!(donde && donde[1]) && !vistos.has(claveDisco(t))) vistos.set(claveDisco(t), t);
        });
        return vistos.values();
    }

    // Completa los datos del sitio: cada tema con su archivo, y al final lo que el sitio no tiene
    function sumar(bandas) {
        delSitio = bandas.map(a => ({ ...a, discography: a.discography.map(d => ({ ...d, songs: [...d.songs] })) }));
        if (!guardado) return;
        const porNombre = nombres(bandas);
        sinLugar = enteros = 0;
        guardado.temas.forEach(t => {
            if (t.entero) { enteros++; return; }
            let [artist, disco, i] = buscarLugar(porNombre, t) || [];
            const file = MARCA + t.ruta;
            if (disco && i >= 0) {
                if (!(disco.songs[i].file || '').startsWith(MARCA)) disco.songs[i] = { title: titulo(disco.songs[i]), file };
                return;
            }
            if (!t.tema || !t.banda) { sinLugar++; return; }
            if (!disco) {
                const clave = claveDisco(t), foto = guardado.tapas[clave];
                if (foto && !tapas.has(clave)) tapas.set(clave, URL.createObjectURL(foto));
                const cover = tapas.get(clave) || 'img/default.png', nombre = t.deQuien || t.banda;
                if (!artist) {
                    artist = { id: numero(nombre), name: nombre, bio: 'Está en tu música. Su historia todavía no llegó a Rockify.', image: cover, topSongs: [], discography: [] };
                    bandas.push(artist);
                    porNombre.set(deBanda(nombre), artist);
                }
                artist.discography.push(disco = { title: t.disco || t.tema, year: t.anio || '', cover, songs: [] });
            }
            disco.songs.push({ title: t.tema, file });
            if (artist.id >= 1000 && artist.topSongs.length < 3) artist.topSongs.push(t.tema);
        });
    }

    // --------------------------------------------------
    //  Abrir un tema
    // --------------------------------------------------
    const es = archivo => Boolean(archivo && archivo.startsWith(MARCA));

    async function sacar(ruta) {
        const carpeta = guardado && guardado.carpeta;
        if (!carpeta) throw new Error('no está en la carpeta');
        if (await carpeta.queryPermission(PERMISO) !== 'granted') {
            // Solo deja preguntar justo después de un clic. Si el tema llegó solo no contesta nada: eso
            // no es un no, y en el próximo clic se le pregunta otra vez
            preguntando = true;
            const dice = await carpeta.requestPermission(PERMISO).catch(() => null);
            preguntando = false;
            cerrada = dice !== null && dice !== 'granted';
            if (dice !== 'granted') throw new Error('sin permiso');
            falta = false;
            faltan.clear();
            repasar();
        }
        const partes = ruta.split('/'), nombre = partes.pop();
        let donde = carpeta;
        for (const p of partes) donde = await donde.getDirectoryHandle(p);
        return (await donde.getFileHandle(nombre)).getFile();
    }

    // La dirección para el reproductor. Es una promesa la primera vez que se abre cada tema, y ahí el
    // navegador puede preguntar si da permiso: por eso conviene llamarla dentro del clic.
    function abrir(archivo) {
        if (!es(archivo)) return archivo;
        if (!abiertos.has(archivo)) {
            const ruta = archivo.slice(MARCA.length), anotar = f => {
                const url = URL.createObjectURL(f);
                abiertos.set(archivo, url);
                return url;
            };
            if (sueltos && sueltos.has(ruta)) return anotar(sueltos.get(ruta));
            abiertos.set(archivo, sacar(ruta).then(anotar).catch(e => {
                abiertos.delete(archivo);
                if (!cerrada) faltan.add(archivo);
                throw e;
            }));
        }
        return abiertos.get(archivo);
    }

    return {
        conLlave, leer, sumar, elegir, usar, olvidar, es, abrir,
        // Se puede contar con él: hay permiso, o todavía no se preguntó
        anda: archivo => !es(archivo) || !(cerrada || faltan.has(archivo)),
        // Cambió en el disco, no se puede tocar, o quiere probar otra vez
        soltar(archivo) { abiertos.delete(archivo); },
        descartar(archivo) { faltan.add(archivo); },
        preguntando: () => preguntando,
        reintentar() { cerrada = false; faltan.clear(); },
        nombre: () => (guardado ? guardado.nombre : null),
        faltaPermiso: () => falta,
        sinLugar: () => sinLugar,
        enteros: () => enteros,
        // Los que pone tools/abrir.js son los que están afuera de audio/
        cuantos: disco => disco.songs.filter(s => es(s.file) || /^\.\.\//.test(s.file)).length,
        cuandoCambie(hacer) { alCambiar = hacer; }
    };
})();
