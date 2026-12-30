// ======================================================
//  VARIABLES GLOBALES
// ======================================================
// El reproductor y la sala de escucha están en sala.js; acá se leen los datos y
// se arman las páginas.
let artistsData = [];

// ======================================================
//  INICIALIZACIÓN
// ======================================================
document.addEventListener('DOMContentLoaded', async () => {
    // Si tocan un botón antes de que lleguen los datos, se cumple apenas la página está lista
    let pendiente = null;
    const anotar = e => { pendiente = e.target.closest('#album-escuchar, #album-poner, #disco-al-azar, #poner-disco, #ver-discos, #compartir') || pendiente; };
    document.addEventListener('click', anotar);

    await fetchArtistsData();

    Sala.configurar({
        vecinos: disco => {
            const artist = artistsData.find(a => a.id === disco.artistId);
            return (artist ? artist.discography : []).map((d, indice) => ({ indice, titulo: d.title, anio: d.year, tapa: d.cover }));
        },
        alElegirVecino: (artistId, indice) => ponerDisco(artistId, indice)
    });

    armarPagina();
    irAlAncla(window.location.hash, 'instant');   // el navegador lo buscó antes de que existieran las tarjetas
    Rutas.prender({ armar: armarPagina, retomar: Buscador.retomar, alSalir: Buscador.anotar, alAncla: irAlAncla, suena: Sala.suena });

    document.removeEventListener('click', anotar);
    if (pendiente) pendiente.click();
    else ofrecerLoUltimo();

    // El desplazamiento suave empieza con la página ya en su lugar. Si no, al abrir index.html#artistas
    // el navegador todavía está bajando cuando llegan los datos, y los dos movimientos se suman.
    const suave = () => document.documentElement.classList.add('suave');
    if (document.readyState === 'complete') suave();
    else window.addEventListener('load', suave, { once: true });
});

// Arma lo que haya entre el menú y el reproductor: la ficha de una banda, un disco o la portada.
// Al pasar de una página a otra la vuelve a llamar rutas.js, con el contenido ya cambiado.
function armarPagina() {
    if (document.getElementById('detail-name')) renderDetailPage();
    else if (document.getElementById('album-title')) renderAlbumPage();
    else renderHomePage();
}

// Sin comportamiento se mueve como diga el CSS: suave, o de una si se pidió menos movimiento
function irAlAncla(ancla, behavior = 'auto') {
    if (ancla === '#buscar') { Buscador.enfocar(behavior); return; }
    const destino = ancla && document.getElementById(ancla.slice(1));
    if (destino) destino.scrollIntoView({ behavior });
}

// La barra lleva al buscador desde cualquier página
document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.documentElement.classList.contains('en-la-sala')) return;
    e.preventDefault();
    if (document.getElementById('buscar')) Buscador.enfocar();
    else Rutas.ir('index.html#buscar');
});

// ======================================================
//  CONEXIÓN CON EL SERVIDOR
// ======================================================
// Primero intenta el JSON estático (así anda en GitHub Pages, sin servidor).
// Si no está disponible —por ejemplo abriendo el HTML con doble clic—
// cae al servidor Express local.
// Los datos llevan la misma versión (?v=) que este archivo: así la página de un disco nuevo no
// lo busca en los datos viejos que guardó el navegador.
const FUENTES_DE_DATOS = [`data/artists.json${new URL(document.currentScript.src).search}`, 'http://localhost:3000/api/artists'];

async function fetchArtistsData() {
    const propios = Propios.leer();
    for (const url of FUENTES_DE_DATOS) {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            artistsData = await response.json();
            await propios;
            Propios.sumar(artistsData);
            return;
        } catch (error) {
            console.warn(`⚠️ No pude leer ${url}:`, error.message);
        }
    }

    console.error('❌ No pude cargar los datos de ninguna fuente.');
    artistsData = [];
}

// ======================================================
//  LA DIRECCIÓN DE CADA BANDA Y DE CADA DISCO
// ======================================================
// Cada uno tiene su página en bandas/, para que al compartirla se vean su tapa y su nombre. Las
// arma tools/enlaces/armar.js a partir de detalle.html y album.html. Lo que se acaba de cargar y
// todavía no tiene la suya usa esas dos directamente.
const alFinal = window.location.protocol === 'file:' ? 'index.html' : '';   // abierto con doble clic
const paginaBanda = artist => artist.pagina ? `bandas/${artist.pagina}/${alFinal}` : `detalle.html?id=${artist.id}`;
const paginaDisco = (artist, i) => artist.pagina && artist.discography[i].pagina
    ? `bandas/${artist.pagina}/${artist.discography[i].pagina}/${alFinal}`
    : `album.html?artistId=${artist.id}&albumIndex=${i}`;

// Los enlaces de antes (detalle.html?id=13) siguen andando y muestran la dirección nueva, que es
// la que conviene compartir
function mostrarDireccion(pagina) {
    if (document.documentElement.dataset.banda || alFinal || !pagina.startsWith('bandas/')) return;
    history.replaceState(history.state, '', pagina);
}

// En el celular abre el menú para elegir por dónde mandarlo; en la compu copia el enlace
function prepararCompartir(titulo, pagina) {
    const boton = document.getElementById('compartir');
    if (!boton) return; // una copia vieja de la página, guardada por el navegador
    const rotulo = boton.querySelector('span'), icono = boton.querySelector('i');
    const publicada = document.querySelector('link[rel="canonical"]');
    const url = publicada ? publicada.href : new URL(pagina, document.baseURI).href, conMenu = navigator.share && window.matchMedia('(pointer: coarse)').matches;
    // Lo que solo está en la música propia no le andaría a nadie más
    if (pagina.includes('?') || (!publicada && window.location.hostname === 'localhost')) { boton.remove(); return; }
    let vuelve;
    boton.addEventListener('click', async () => {
        if (conMenu) {
            try { await navigator.share({ title: titulo, url }); } catch (e) { /* lo cerró sin elegir */ }
            return;
        }
        let copiado = true;
        try { await navigator.clipboard.writeText(url); } catch (e) { copiado = false; }
        rotulo.textContent = copiado ? 'Enlace copiado' : 'Copialo de la barra de arriba';
        icono.className = copiado ? 'fas fa-check' : 'fas fa-arrow-up';
        clearTimeout(vuelve);
        vuelve = setTimeout(() => { rotulo.textContent = 'Compartir'; icono.className = 'fas fa-share-nodes'; }, 2600);
    });
}

// ======================================================
//  HISTORIA, CURIOSIDADES Y GALERÍA
// ======================================================
function escapar(txt) {
    const mapa = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(txt == null ? '' : txt).replace(/[&<>"']/g, c => mapa[c]);
}

// Si el artista no tiene galería propia cargada, se arma una con la foto
// de la banda y las tapas de sus discos. Las que no existan se descartan solas.
const TOPE_GALERIA = 8;

function armarGaleria(artist) {
    if (artist.galeria && artist.galeria.length) {
        return { items: artist.galeria, automatica: false };
    }

    const items = [];
    if (artist.image) items.push({ src: artist.image, epigrafe: artist.name });
    (artist.discography || []).forEach(album => {
        if (album.cover) items.push({ src: album.cover, epigrafe: `${album.title} (${album.year})` });
    });

    const unicos = items.filter((g, i, arr) => arr.findIndex(x => x.src === g.src) === i);
    return { items: unicos.slice(0, TOPE_GALERIA), automatica: true };
}

function filaFicha(icono, rotulo, valor) {
    return `<div class="ficha-dato">
                <i class="fas ${icono}"></i>
                <span class="ficha-rotulo">${escapar(rotulo)}</span>
                <span class="ficha-valor">${escapar(valor)}</span>
            </div>`;
}

function renderHistoria(artist) {
    const cont = document.getElementById('historia-seccion');
    if (!cont) return;

    const hayRelato = artist.historia && artist.historia.length;
    const hayCuriosidades = artist.curiosidades && artist.curiosidades.length;
    if (!hayRelato && !hayCuriosidades) { cont.remove(); return; }

    let html = '<h2>La historia</h2>';

    const ficha = artist.ficha;
    if (ficha) {
        let filas = '';
        if (ficha.origen)      filas += filaFicha('fa-map-marker-alt', 'Origen', ficha.origen);
        if (ficha.actividad)   filas += filaFicha('fa-calendar-alt', 'En actividad', ficha.actividad);
        if (ficha.integrantes) filas += filaFicha('fa-users', 'Integrantes', ficha.integrantes);
        if (filas) html += `<div class="ficha-datos">${filas}</div>`;
    }

    if (hayRelato) {
        html += `<div class="historia-texto">${
            artist.historia.map(p => `<p>${escapar(p)}</p>`).join('')
        }</div>`;
    }

    if (hayCuriosidades) {
        html += '<h3 class="sub-titulo">Curiosidades</h3>';
        html += `<div class="curiosidades-grid">${
            artist.curiosidades.map(c => `
                <article class="curiosidad">
                    <h4>${escapar(c.titulo)}</h4>
                    <p>${escapar(c.texto)}</p>
                </article>`).join('')
        }</div>`;
    }

    const galeria = armarGaleria(artist);
    if (galeria.items.length) {
        html += '<h3 class="sub-titulo">Galería</h3>';
        html += `<div class="galeria-grid" data-automatica="${galeria.automatica}">${
            galeria.items.map(g => `
                <figure class="galeria-item">
                    <img src="${escapar(g.src)}" alt="${escapar(g.epigrafe)}"
                         data-epigrafe="${escapar(g.epigrafe)}"
                         onerror="descartarImagen(this)">
                    <figcaption>${escapar(g.epigrafe)}</figcaption>
                </figure>`).join('')
        }</div>`;
    }

    cont.innerHTML = html;

    const grilla = cont.querySelector('.galeria-grid');
    if (grilla) grilla.addEventListener('click', e => {
        const img = e.target.closest('img');
        if (img) abrirLightbox(img.getAttribute('src'), img.dataset.epigrafe);
    });
}

// Una tapa que falta no deja un hueco: se borra sola. Y si la galería armada
// automáticamente se queda sin tapas, no vale la pena repetir la foto que ya
// está arriba, así que desaparece junto con su título.
function descartarImagen(img) {
    const figura = img.closest('.galeria-item');
    const grilla = figura && figura.parentElement;
    if (figura) figura.remove();
    if (!grilla) return;

    const minimo = grilla.dataset.automatica === 'true' ? 2 : 1;
    if (grilla.children.length < minimo) {
        const titulo = grilla.previousElementSibling;
        if (titulo && titulo.classList.contains('sub-titulo')) titulo.remove();
        grilla.remove();
    }
}

function abrirLightbox(src, epigrafe) {
    const caja = document.getElementById('lightbox');
    if (!caja) return;
    document.getElementById('lightbox-img').src = src;
    document.getElementById('lightbox-epigrafe').textContent = epigrafe || '';
    caja.classList.remove('oculto');
}

function cerrarLightbox() {
    const caja = document.getElementById('lightbox');
    if (caja) caja.classList.add('oculto');
}

document.addEventListener('click', e => {
    if (e.target.id === 'lightbox' || e.target.classList.contains('lightbox-cerrar')) cerrarLightbox();
});
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') cerrarLightbox();
});

// ======================================================
//  PONER UN DISCO
// ======================================================

// Las canciones pueden ser un texto o un objeto { title, file }
function getSongTitle(song) {
    return (typeof song === 'object' && song.title) ? song.title : song;
}

function getSongFile(song) {
    return (typeof song === 'object' && song.file) ? song.file : null;
}

const armarTemas = canciones => canciones.map(s => ({ titulo: getSongTitle(s), archivo: getSongFile(s) }));

// El disco tal como lo pide la sala (ver sala.js)
function armarDisco(artist, albumIndex) {
    const album = artist.discography[albumIndex];
    return {
        clave: `${artist.id}-${albumIndex}`, artistId: artist.id, albumIndex,
        artista: artist.name, titulo: album.title, anio: album.year, tapa: album.cover,
        temas: armarTemas(album.songs)
    };
}

// Sin tema se pone el disco entero. origen es la imagen desde la que sale volando la tapa
function ponerDisco(artistId, albumIndex, tema = null, origen = null) {
    const artist = artistsData.find(a => a.id === artistId);
    if (artist && artist.discography[albumIndex]) Sala.poner(armarDisco(artist, albumIndex), tema, origen);
}

// Lo que se estaba escuchando en la visita anterior queda en la esquina, en pausa y donde estaba.
// Se busca por nombre, por si desde entonces cambió el orden de los discos.
function ofrecerLoUltimo() {
    const u = Sala.loUltimo(), artist = u && artistsData.find(a => a.id === u.banda);
    if (!artist) return;
    const i = artist.discography.findIndex(d => d.title === u.disco && d.year === u.anio);
    if (i < 0) return;
    const temas = artist.discography[i].songs.map(getSongTitle), tema = temas[u.i] === u.tema ? u.i : temas.indexOf(u.tema);
    if (tema >= 0) Sala.recordar(armarDisco(artist, i), tema, u);
}

const normalizar = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Busca en qué disco está una canción destacada
function buscarTema(artist, titulo) {
    const buscado = normalizar(titulo);
    for (let d = 0; d < artist.discography.length; d++) {
        const t = artist.discography[d].songs.findIndex(s => normalizar(getSongTitle(s)) === buscado);
        if (t >= 0) return { disco: d, tema: t };
    }
    return null;
}

// Pone una canción destacada en su disco. Si no figura en ninguno, arma uno con
// las más pedidas de la banda.
function ponerDestacada(artist, i, origen) {
    const lugar = buscarTema(artist, getSongTitle(artist.topSongs[i]));
    if (lugar) { ponerDisco(artist.id, lugar.disco, lugar.tema, origen); return; }
    Sala.poner({
        clave: `${artist.id}-destacadas`, artistId: artist.id, albumIndex: null,
        artista: artist.name, titulo: 'Las más pedidas', anio: '', tapa: artist.image,
        temas: armarTemas(artist.topSongs)
    }, i, origen);
}

// ======================================================
//  PORTADA
// ======================================================

// La fuente del Mundial 86 no trae letras con tilde. Se escribe la letra sin
// tilde y la rayita la dibuja el CSS; los lectores de pantalla leen el nombre real.
function conTildes(texto) {
    const dibujado = escapar(texto).split(' ').map(palabra => {
        const letras = palabra.replace(/[áéíóúÁÉÍÓÚ]/g, l => `<span class="tilde">${l.normalize('NFD')[0]}</span>`);
        return letras === palabra ? palabra : `<span class="palabra">${letras}</span>`;
    }).join(' ');
    return `<span class="solo-lector">${escapar(texto)}</span><span aria-hidden="true">${dibujado}</span>`;
}

const contar = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// Si falta una imagen, va la tapa genérica
function usarGenerica() {
    this.onerror = null;
    this.src = 'img/default.png';
}

function renderHomePage() {
    renderLugares();
    renderPropios();
    Buscador.armar(artistsData);

    document.getElementById('disco-al-azar').addEventListener('click', () => {
        if (!artistsData.length) return;
        const artist = artistsData[Math.floor(Math.random() * artistsData.length)];
        ponerDisco(artist.id, Math.floor(Math.random() * artist.discography.length));
    });
}

function renderLugares() {
    const grid = document.getElementById('lugares-grid');
    if (!grid) return;

    grid.innerHTML = Object.entries(ESCENAS).map(([id, e]) => `
        <button type="button" class="lugar" role="radio" data-lugar="${id}">
            <span class="lugar-foto"><img src="${Fotos.ruta(`lugar-${id}`)}" alt="" width="960" height="540"></span>
            <strong>${e.nombre}</strong>
            <span class="lugar-detalle">${e.detalle}</span>
        </button>`).join('');

    const marcar = () => grid.querySelectorAll('.lugar').forEach(b => {
        const si = b.dataset.lugar === Sala.lugar();
        b.setAttribute('aria-checked', String(si));
        b.tabIndex = si ? 0 : -1;
    });
    grid.addEventListener('click', e => {
        const b = e.target.closest('.lugar');
        if (b) Sala.elegirLugar(b.dataset.lugar);
    });
    grid.addEventListener('keydown', e => {
        const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!paso) return;
        e.preventDefault();
        const botones = [...grid.querySelectorAll('.lugar')];
        const i = (botones.findIndex(b => b.dataset.lugar === Sala.lugar()) + paso + botones.length) % botones.length;
        Sala.elegirLugar(botones[i].dataset.lugar);
        botones[i].focus();
    });
    document.addEventListener('lugar-elegido', marcar);
    marcar();
}

// Con la carpeta propia cambian los datos: se arman de nuevo, y también la página, sin cortar lo que suena
async function alCambiarLaMusica() {
    await fetchArtistsData();
    Sala.renovar(d => {
        const artist = d.albumIndex === null ? null : artistsData.find(a => a.id === d.artistId);
        return artist && artist.discography[d.albumIndex] ? armarDisco(artist, d.albumIndex) : null;
    });
    await Rutas.rehacer();
}
Propios.cuandoCambie(() => alCambiarLaMusica().catch(e => console.warn('⚠️ La página no se pudo actualizar:', e.message)));

// Los discos que quien escucha tiene en su compu (ver propios.js). Hasta que elige la carpeta se le
// ofrece; después queda la batea con los suyos.
function renderPropios() {
    const $ = id => document.getElementById(id), seccion = $('propios'), aviso = $('propios-aviso'), batea = $('propios-discos');
    if (!seccion) return;
    const elegir = $('propios-elegir'), rotulo = elegir.querySelector('span'), todos = $('propios-todos');
    const discos = artistsData.flatMap(a => a.discography.map((d, i) => ({ a, i, cuantos: Propios.cuantos(d) }))).filter(d => d.cuantos);
    const carpeta = Propios.nombre(); // null si no eligió ninguna; también con tools/abrir.js, que ya trae los temas puestos

    if (discos.length) {
        const temas = discos.reduce((suma, d) => suma + d.cuantos, 0);
        const [sobran, enteros] = carpeta === null ? [0, 0] : [Propios.sinLugar(), Propios.enteros()];
        const mas = (sobran ? ` Hay ${contar(sobran, 'archivo que no dice', 'archivos que no dicen')} qué tema ${sobran === 1 ? 'es' : 'son'}.` : '')
            + (enteros ? ` También hay ${contar(enteros, 'disco entero', 'discos enteros')} en un solo archivo: ${enteros === 1 ? 'ese no se puede usar' : 'esos no se pueden usar'}, los temas tienen que estar separados.` : '')
            + (carpeta === null ? '' : !Propios.conLlave ? ' Al cerrar la página hay que elegirla otra vez.'
                : Propios.faltaPermiso() ? ' Si el navegador te pide permiso para abrirla, elegí «Permitir en cada visita».' : '');
        $('propios-titulo').textContent = 'Tus discos';
        $('propios-bajada').textContent = `${contar(temas, 'tema', 'temas')} de ${contar(discos.length, 'disco', 'discos')} ${temas === 1 ? 'suena' : 'suenan'} desde ${carpeta ? `tu carpeta «${carpeta}»` : 'tus archivos'}, sin video. No se subió nada: solo los escuchás vos.${mas}`;
        rotulo.textContent = 'Cambiar de carpeta';
        elegir.classList.remove('boton-sol');
        elegir.hidden = carpeta === null;
        $('propios-dejar').hidden = carpeta === null;
        const FILA = 6, dibujar = lista => { batea.innerHTML = lista.map(d => tarjetaDisco(d.a, d.i, true)).join(''); };
        dibujar(discos.slice(0, FILA));
        batea.hidden = false;
        todos.hidden = discos.length <= FILA;
        todos.textContent = `Ver los ${discos.length}`;
        todos.addEventListener('click', () => { batea.classList.remove('batea-corta'); dibujar(discos); todos.hidden = true; });
        batea.addEventListener('click', e => {
            const b = e.target.closest('[data-disco]');
            if (b) ponerDisco(Number(b.dataset.banda), Number(b.dataset.disco), null, b.querySelector('.edicion-foto'));
        });
    }

    async function cambiar(hacer) {
        const antes = rotulo.textContent;
        aviso.textContent = '';
        try {
            const hallado = await hacer((van, total) => { elegir.disabled = true; rotulo.textContent = `Leyendo tu música… ${van} de ${total}`; });
            if (hallado && !hallado.temas) aviso.textContent = 'En esa carpeta no hay música. Probá con otra.';
            else if (hallado) {
                await alCambiarLaMusica();
                if (!document.getElementById('propios')) return; // ya se fue a otra página
                document.getElementById('propios').scrollIntoView({ behavior: 'instant' });
                const cartel = document.getElementById('propios-titulo');
                cartel.tabIndex = -1;
                cartel.focus({ preventScroll: true });
                if (Propios.nombre() !== null && !document.querySelector('#propios-discos .edicion')) {
                    document.getElementById('propios-aviso').textContent = Propios.enteros() ? 'Ahí hay discos enteros en un solo archivo. Elegí la carpeta que tiene los temas separados.'
                        : 'No reconocí ningún tema de esa carpeta. Los nombres de los archivos tienen que decir la banda y la canción.';
                }
                return;
            }
        } catch (e) {
            console.warn('⚠️ No pude leer la carpeta:', e.message);
            aviso.textContent = 'No se pudo leer esa carpeta. Probá otra vez.';
        }
        elegir.disabled = false;
        rotulo.textContent = antes;
    }

    elegir.addEventListener('click', () => cambiar(Propios.elegir));
    $('propios-dejar').addEventListener('click', () => cambiar(async () => { await Propios.olvidar(); return { temas: 1 }; }));

    // También se puede arrastrar la carpeta hasta acá
    if (!Propios.conLlave) return;
    const encima = si => seccion.classList.toggle('soltar', si);
    seccion.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); encima(true); } });
    seccion.addEventListener('dragleave', e => { if (!seccion.contains(e.relatedTarget)) encima(false); });
    seccion.addEventListener('drop', async e => {
        e.preventDefault();
        encima(false);
        const [cosa] = e.dataTransfer.items, llave = cosa && cosa.kind === 'file' && await cosa.getAsFileSystemHandle();
        if (llave && llave.kind === 'directory') cambiar(avance => Propios.usar(llave, avance));
        else aviso.textContent = 'Arrastrá la carpeta entera, no los archivos.';
    });
}

// La tarjeta de una banda. nota aclara por qué salió en el buscador: «con Pity Álvarez»
function tarjetaBanda(artist, nota = '') {
    return `
        <article class="card" data-id="${artist.id}">
            <img src="${escapar(artist.image)}" alt="" loading="lazy" onerror="usarGenerica.call(this)">
            <div class="card-content">
                <h3 class="card-title"><a href="${paginaBanda(artist)}">${conTildes(artist.name)}</a></h3>
                <p class="card-discos">${contar(artist.discography.length, 'disco', 'discos')}${nota ? ` · ${escapar(nota)}` : ''}</p>
                <div class="card-mas"><ul class="song-list">${
                    (artist.topSongs || []).slice(0, 3).map((s, i) => `
                    <li><button type="button" data-destacada="${i}"><i class="fas fa-play"></i> ${escapar(getSongTitle(s))}</button></li>`).join('')
                }</ul></div>
            </div>
        </article>`;
}

// Un disco con el vinilo que se asoma. En el buscador lleva también el nombre de la banda.
function tarjetaDisco(artist, i, conBanda = false) {
    const album = artist.discography[i];
    const pagina = paginaDisco(artist, i);
    return `
        <article class="edicion">
            <button type="button" class="edicion-tapa" data-banda="${artist.id}" data-disco="${i}" aria-label="Poner ${escapar(album.title)}">
                <span class="edicion-vinilo"><img src="${escapar(album.cover)}" alt="" loading="lazy"></span>
                <img class="edicion-foto" src="${escapar(album.cover)}" alt="" loading="lazy" onerror="usarGenerica.call(this)">
                <span class="edicion-play"><i class="fas fa-play"></i></span>
            </button>
            <h3><a href="${pagina}">${escapar(album.title)}</a></h3>
            ${conBanda ? `<p class="edicion-banda"><a href="${paginaBanda(artist)}">${escapar(artist.name)}</a></p>` : ''}
            <p>${album.year ? `${album.year} · ` : ''}<a href="${pagina}">Ver ${album.songs.length === 1 ? 'el tema' : `los ${album.songs.length} temas`}</a></p>
        </article>`;
}

// ======================================================
//  FICHA DE LA BANDA
// ======================================================

// El enlace no corresponde a nada, o no cargaron los datos
function mostrarNoEncontrado(titulo) {
    document.querySelectorAll('body > header, body > section, body > main, .album-page-container').forEach(x => x.remove());
    document.querySelector('.navbar').insertAdjacentHTML('afterend', `
        <main class="container">
            <h2>${titulo}</h2>
            <p class="bajada">Puede que el enlace esté mal escrito o que no hayan cargado los datos.</p>
            <a class="boton boton-sol" href="index.html#artistas">Ver todas las bandas</a>
        </main>`);
}

function renderDetailPage() {
    const { banda } = document.documentElement.dataset;
    const artistId = parseInt(new URLSearchParams(window.location.search).get('id'));
    const artist = artistsData.find(a => banda ? a.pagina === banda : a.id === artistId);
    if (!artist) { mostrarNoEncontrado('No encontramos esa banda'); return; }

    mostrarDireccion(paginaBanda(artist));
    prepararCompartir(artist.name, paginaBanda(artist));
    document.title = `ROCKIFY | ${artist.name}`;
    document.getElementById('detail-name').innerHTML = conTildes(artist.name);
    document.getElementById('detail-bio').textContent = artist.bio;
    const foto = document.getElementById('detail-img');
    foto.onerror = usarGenerica;
    foto.src = artist.image;
    foto.alt = artist.name;
    document.getElementById('detail-fondo').style.backgroundImage = `url("${artist.image}")`;
    const verDiscos = document.getElementById('ver-discos');
    verDiscos.textContent = `Ver ${artist.discography.length === 1 ? 'el disco' : `los ${artist.discography.length} discos`}`;
    verDiscos.addEventListener('click', () => document.getElementById('discografia').scrollIntoView());

    renderHistoria(artist);
    renderBatea(artist);
    Sonido.deLaBanda(artist.id); // así ya están cuando ponga un disco

    // Arranca por el disco donde está la canción más conocida
    document.getElementById('poner-disco').addEventListener('click', () => {
        const conocida = artist.topSongs && artist.topSongs.length && buscarTema(artist, getSongTitle(artist.topSongs[0]));
        ponerDisco(artist.id, conocida ? conocida.disco : 0);
    });
}

function renderBatea(artist) {
    const batea = document.getElementById('discography-list');
    batea.innerHTML = artist.discography.map((_, i) => tarjetaDisco(artist, i)).join('');

    batea.addEventListener('click', e => {
        const boton = e.target.closest('[data-disco]');
        if (boton) ponerDisco(artist.id, Number(boton.dataset.disco), null, boton.querySelector('.edicion-foto'));
    });
}

// ======================================================
//  PÁGINA DEL DISCO
// ======================================================

function renderAlbumPage() {
    const { banda, disco: propio } = document.documentElement.dataset;
    const params = new URLSearchParams(window.location.search);
    const artistId = parseInt(params.get('artistId'));
    const artist = artistsData.find(a => banda ? a.pagina === banda : a.id === artistId);
    const albumIndex = banda && artist ? artist.discography.findIndex(d => d.pagina === propio) : parseInt(params.get('albumIndex'));
    if (!artist || !artist.discography[albumIndex]) { mostrarNoEncontrado('No encontramos ese disco'); return; }

    const album = artist.discography[albumIndex];
    const ficha = paginaBanda(artist);
    const tapa = document.getElementById('album-cover-img');

    mostrarDireccion(paginaDisco(artist, albumIndex));
    prepararCompartir(`${album.title}, de ${artist.name}`, paginaDisco(artist, albumIndex));
    document.title = `ROCKIFY | ${album.title}, de ${artist.name}`;
    document.getElementById('album-title').textContent = album.title;
    document.getElementById('review-artist').textContent = artist.name;
    document.getElementById('review-artist').href = ficha;
    document.getElementById('review-year').textContent = album.year ? `, editado en ${album.year}` : '';
    document.getElementById('album-tracks-count').textContent = contar(album.songs.length, 'tema', 'temas');
    const descripcion = document.querySelector('.album-description'), propios = Propios.cuantos(album);
    if (propios) descripcion.append(propios === album.songs.length ? ' Suena desde tu carpeta.' : ` ${propios} ${propios === 1 ? 'suena' : 'suenan'} desde tu carpeta.`);
    descripcion.hidden = false;   // recién ahora está completo
    tapa.onerror = usarGenerica;
    tapa.src = album.cover;
    tapa.alt = `Tapa de ${album.title}`;
    const vinilo = document.getElementById('vinyl-disc');
    Promise.all([Fotos.cargar(album.cover), Fotos.letras()]).then(([img]) => Vinilo.dibujar(vinilo, armarDisco(artist, albumIndex), 'A', img));
    document.getElementById('album-bg').style.backgroundImage = `url("${album.cover}")`;

    const volver = document.getElementById('album-volver');
    volver.href = ficha;
    volver.querySelector('span').textContent = artist.name;

    const lista = document.getElementById('full-tracklist');
    lista.innerHTML = album.songs.map((song, i) => `
        <li><button type="button" data-tema="${i}">
            <span>${escapar(getSongTitle(song))}</span><i class="fas fa-play"></i>
        </button></li>`).join('');

    // Quedan marcados los pocos temas que no se pueden escuchar
    const disco = armarDisco(artist, albumIndex);
    Sonido.deLaBanda(artist.id).then(() => lista.querySelectorAll('[data-tema]').forEach((b, i) => {
        if (Sonido.buscar(disco, i) === null) b.insertAdjacentHTML('beforeend', '<small class="sin-audio">sin audio</small>');
    }));

    lista.addEventListener('click', e => {
        const fila = e.target.closest('[data-tema]');
        if (fila) ponerDisco(artist.id, albumIndex, Number(fila.dataset.tema), tapa);
    });
    ['album-escuchar', 'album-poner'].forEach(id =>
        document.getElementById(id).addEventListener('click', () => ponerDisco(artist.id, albumIndex, null, tapa)));

    renderOtrosDiscos(artist, albumIndex);
}

// Los discos que siguen en la discografía (al llegar al último, vuelve al primero)
function renderOtrosDiscos(artist, albumIndex) {
    const total = artist.discography.length;
    if (total < 2) return;

    const grid = document.getElementById('otros-discos-grid');
    for (let i = 1; i <= Math.min(4, total - 1); i++) {
        const index = (albumIndex + i) % total;
        const album = artist.discography[index];

        const link = document.createElement('a');
        link.href = paginaDisco(artist, index);
        link.title = album.year ? `${album.title} (${album.year})` : album.title;

        const img = document.createElement('img');
        img.src = album.cover;
        img.alt = album.title;

        link.appendChild(img);
        grid.appendChild(link);
    }

    const todos = document.getElementById('otros-discos-todos');
    todos.href = paginaBanda(artist);
    todos.textContent = `Ver los ${total}`;
    document.getElementById('otros-discos').hidden = false;
}
