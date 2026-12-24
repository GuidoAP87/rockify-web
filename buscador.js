// ======================================================
//  EL BUSCADOR
// ======================================================
// Busca entre las bandas, los discos y todas las canciones a medida que se escribe.
// No le importan las tildes, los signos ni el orden de las palabras: «soda ligera»
// encuentra «De música ligera», y «té para 3» es lo mismo que «té para tres».
//
// Lo que se está buscando queda en la dirección (?q=&ver=&de=), así se puede compartir
// y volver atrás desde un disco. Las tarjetas y ponerDisco() están en script.js.

const Buscador = (() => {
    const TANDA = { bandas: 60, discos: 24, canciones: 60 }; // cuántos se dibujan por vez
    const MARGEN = 900;                                      // a cuántos píxeles del final se pide la siguiente
    const VISTAS = ['todo', 'bandas', 'discos', 'canciones'];
    const NOMBRES = { bandas: ['banda', 'bandas'], discos: ['disco', 'discos'], canciones: ['canción', 'canciones'] };

    const n = {};                                  // nodos de la página
    let datos = [];
    let totales = {};
    let indice = null;                             // se arma la primera vez que hace falta
    let estado = { q: '', ver: 'todo', de: '' };   // de: la letra o la década elegida
    let hallado = null;                            // el último resultado
    let tanda = null;                              // la lista larga que se está mostrando
    let relojUrl = 0, relojVoz = 0;

    const miles = x => x.toLocaleString('es-AR');
    const cuantas = (x, tipo) => `${miles(x)} ${NOMBRES[tipo][x === 1 ? 0 : 1]}`;

    // ------------------------------------------------------
    //  El índice
    // ------------------------------------------------------
    // Lo que se escribe de más de una manera: si un título tiene una, se lo encuentra también por las otras
    const IGUALES = [
        ...Object.entries({
            cero: 0, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14,
            quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veinticinco: 25, treinta: 30, cuarenta: 40, cien: 100, mil: 1000
        }).map(([letras, numero]) => [letras, String(numero)]),
        ['sr', 'senor'], ['dr', 'doctor'], ['mr', 'mister'], ['av', 'avenida'], ['n°', 'numero'], ['x', 'por'], ['vs', 'versus'],
        ['&', 'and', 'y'], ['porque', 'por que'], ['rocanrol', 'rock and roll', 'rock n roll', 'rocknroll']
    ];
    const OTRAS = new Map(IGUALES.flatMap(formas => formas.map(f => [f, formas.join(' ')])));
    const FRASES = [...OTRAS.keys()].filter(f => f.includes(' '));

    const sinTildes = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const soloPalabras = t => t.replace(/[^a-z0-9]+/g, ' ').trim();
    // rock'n → rockn, C.S.M. → csm, semen-up → semenup
    const pegar = t => t.replace(/['’´`]/g, '').replace(/\b(?:[a-z]\.){2,}[a-z]?\b/g, s => s.replace(/\./g, '')).replace(/(\w)-(?=\w)/g, '$1');
    const limpiar = t => soloPalabras(pegar(sinTildes(t)));

    // b es el título sin signos y a es lo mismo con las siglas y los guiones pegados.
    // palabras junta todo lo que sirve para encontrarlo; después del = va el título entero sin espacios.
    function fichar(texto) {
        const base = sinTildes(String(texto));
        const a = soloPalabras(pegar(base)), b = soloPalabras(base);
        const junto = b.replace(/ /g, '');
        const formas = ` ${base.replace(/[^a-z0-9&°]+/g, ' ')} `;
        const extra = [...formas.split(' '), ...FRASES.filter(f => formas.includes(` ${f} `))].map(f => OTRAS.get(f)).filter(Boolean).join(' ');
        return { a, b, junto, palabras: ` ${a} ${b === a ? '' : `${b} `}${extra} =${junto} ` };
    }

    // De dónde es y quiénes tocan, sacado de la ficha: «Cristian «Pity» Álvarez y una formación rotativa».
    // La nota es lo que se lee en el resultado, para que se entienda por qué salió esa banda.
    function pistas(artist) {
        const { origen = '', integrantes: texto = '' } = artist.ficha || {};
        const solista = /^Solista/.test(texto);
        const gente = texto.replace(/^Solista\.?\s*/, '').replace(/Antes:\s*/g, ', ')
            .split(/,|\.\s+| y (?=[\p{Lu}«])/u)
            .map(p => (p.trim().match(/^«?\p{Lu}[\p{L}'.]*»?(?:\s+(?:(?:de|del|la|los)\s+)*«?\p{Lu}[\p{L}'.]*»?)*/u) || [''])[0])
            .filter(nombre => nombre && nombre !== 'Formación')
            .map(nombre => [solista ? 'antes en' : 'con', nombre]);
        return [...gente, ...(origen ? [['de', origen]] : [])].map(([como, que]) => ({ nota: `${como} ${que}`, que, ficha: fichar(que) }));
    }

    function armarIndice() {
        if (indice) return indice;
        const bandas = [], discos = [], canciones = [];
        datos.forEach(artist => {
            const nombres = [artist.name, ...(artist.alias || [])].map(fichar);
            const banda = { artist, nombres, pistas: pistas(artist), deBanda: nombres.map(f => f.palabras).join('') };
            bandas.push(banda);
            const conocidas = new Set((artist.topSongs || []).map(s => soloPalabras(sinTildes(getSongTitle(s)))));
            artist.discography.forEach((album, i) => {
                const ficha = fichar(album.title);
                const enVivo = /en vivo|en directo|unplugged|live session|sinf[oó]nico/i.test(album.title);
                const disco = { artist, i, album, ficha, enVivo, deBanda: banda.deBanda, deDisco: `${ficha.palabras}${album.year} ` };
                discos.push(disco);
                album.songs.forEach((song, t) => {
                    const titulo = getSongTitle(song), f = fichar(titulo);
                    canciones.push({ disco, t, titulo, ficha: f, archivo: getSongFile(song), conocida: conocidas.has(f.b) });
                });
            });
        });
        indice = { bandas, discos, canciones };
        return indice;
    }

    // ------------------------------------------------------
    //  Buscar
    // ------------------------------------------------------
    // Alcanza con que una palabra empiece igual, así aparece mientras se escribe. Los números de una
    // cifra y las palabras cortas del medio («la» en «la luz») tienen que estar enteros.
    const partir = (q, estricto) => q.split(' ').map((t, i, todas) => ({ t, entera: /^\d$/.test(t) || (estricto && t.length < 3 && i < todas.length - 1) }));
    const tiene = (palabras, { t, entera }) => palabras.includes(entera ? ` ${t} ` : ` ${t}`) || (t.length > 4 && palabras.includes(`=${t}`));

    // Qué tan bien coincide un título: exacto, por el principio, la frase adentro o las palabras sueltas
    function puntaje(ficha, q, tokens) {
        if (ficha.a === q || ficha.b === q || ficha.junto === q.replace(/ /g, '')) return 1000;
        if (`${ficha.a} `.startsWith(`${q} `) || `${ficha.b} `.startsWith(`${q} `)) return 900;
        if (ficha.a.startsWith(q) || ficha.b.startsWith(q)) return 850;
        if (` ${ficha.a}`.includes(` ${q}`) || ` ${ficha.b}`.includes(` ${q}`)) return 700;
        return tokens.every(t => tiene(ficha.palabras, t)) ? 500 : 0;
    }

    // El título completo más la banda, en cualquier orden: «en vela la vela puerca»
    function tituloYBanda(ficha, disco, q) {
        const resto = [ficha.a, ficha.b].map(t => (!t ? '' : q.startsWith(`${t} `) ? q.slice(t.length + 1) : q.endsWith(` ${t}`) ? q.slice(0, -t.length - 1) : '')).find(Boolean);
        return !!resto && resto.split(' ').every(t => disco.deBanda.includes(` ${t}`));
    }

    // Lo mismo, pero cuando se escribe también la banda: «signos soda stereo», «soda ligera».
    // Se mira qué queda sacando el nombre de la banda.
    function puntajeCon(ficha, disco, q, tokens, soloDelDisco) {
        const entero = puntaje(ficha, q, tokens);
        if (entero >= 700) return entero;
        if (tituloYBanda(ficha, disco, q)) return 720;
        if (entero) return entero;
        const resto = tokens.filter(t => !tiene(disco.deBanda, t));
        if (!resto.length) return 100;
        const delResto = puntaje(ficha, resto.map(x => x.t).join(' '), resto);
        if (delResto) return 250 + delResto * .3;
        return resto.every(t => tiene(disco.deDisco, t)) ? soloDelDisco : 220;
    }

    function puntajeBanda(banda, q, tokens) {
        let mejor = 0;
        banda.nombres.forEach((f, i) => {
            if (!tokens.every(t => tiene(f.palabras, t))) return;
            const p = f.b === q ? 1100 : `${f.b} `.startsWith(`${q} `) ? 1050 : ` ${f.b} `.includes(` ${q} `) ? 950 : f.b.startsWith(q) ? 880 : 860;
            mejor = Math.max(mejor, p - (i ? 20 : 0));
        });
        return mejor;
    }

    function encontrar(q, estricto = true) {
        const tokens = partir(q, estricto);
        const { bandas, discos, canciones } = armarIndice();
        const orden = (x, y) => y.puntos - x.puntos;
        const pegado = q.replace(/ /g, '');   // «crónica teve» es «Crónica te ve»
        const r = { q, tokens, bandas: [], discos: [], canciones: [] };

        bandas.forEach(banda => {
            const puntos = puntajeBanda(banda, q, tokens);
            if (puntos) { r.bandas.push({ banda, puntos, nota: '' }); return; }
            const pista = q.length > 2 && banda.pistas.find(x => tokens.every(t => tiene(x.ficha.palabras, t)));
            if (pista) r.bandas.push({ banda, puntos: 300, nota: pista.nota });
        });
        discos.forEach(disco => {
            if (disco.ficha.junto !== pegado && !tokens.every(t => tiene(disco.deDisco, t) || tiene(disco.deBanda, t))) return;
            r.discos.push({ disco, puntos: puntajeCon(disco.ficha, disco, q, tokens, 200) - (disco.enVivo ? 15 : 0) });
        });
        canciones.forEach(cancion => {
            const { ficha, disco } = cancion;
            if (ficha.junto !== pegado && !tokens.every(t => tiene(ficha.palabras, t) || tiene(disco.deBanda, t) || tiene(disco.deDisco, t))) return;
            r.canciones.push({ cancion, puntos: puntajeCon(ficha, disco, q, tokens, 120) + (cancion.conocida ? 20 : 0) - (disco.enVivo ? 15 : 0) });
        });
        [r.bandas, r.discos, r.canciones].forEach(lista => lista.sort(orden));
        return r;
    }

    // Solo signos: «?» es un disco de Bersuit
    function conSignos(signos) {
        const { discos, canciones } = armarIndice();
        const elegir = (lista, titulo, clave) => lista.filter(x => titulo(x).includes(signos))
            .map(x => ({ [clave]: x, puntos: titulo(x) === signos ? 1000 : 500 })).sort((x, y) => y.puntos - x.puntos);
        return { q: '', tokens: [], bandas: [], discos: elegir(discos, d => d.album.title, 'disco'), canciones: elegir(canciones, c => c.titulo, 'cancion') };
    }

    const hayAlgo = r => r.bandas.length + r.discos.length + r.canciones.length > 0;

    // Si no aparece nada: primero prueba con la palabra más parecida y después con la
    // mayor cantidad de palabras que coincidan.
    function buscar(texto) {
        const q = limpiar(texto);
        if (!q) return conSignos(texto.trim());
        let r = encontrar(q);
        if (!hayAlgo(r)) r = encontrar(q, false);
        if (hayAlgo(r)) return r;

        const corregida = r.tokens.map(({ t }) => corregir(t));
        if (corregida.some((c, i) => c.plano !== r.tokens[i].t)) {
            const otra = encontrar(corregida.map(c => c.plano).join(' '));
            if (hayAlgo(otra)) return { ...otra, aviso: `No hay nada con «${texto.trim()}». Esto es lo que encontramos con «${corregida.map(c => c.dibujo).join(' ')}».` };
        }
        if (r.tokens.length > 2) {
            const minimo = Math.ceil(r.tokens.length * .6);
            const cercanas = armarIndice().canciones.map(cancion => {
                const todo = cancion.ficha.palabras + cancion.disco.deBanda + cancion.disco.deDisco;
                return { cancion, puntos: r.tokens.filter(x => x.t.length > 2 && tiene(todo, x)).length * 100 + r.tokens.filter(t => tiene(cancion.ficha.palabras, t)).length * 10 - (cancion.disco.enVivo ? 1 : 0) };
            }).filter(c => c.puntos >= minimo * 100).sort((x, y) => y.puntos - x.puntos);
            if (cercanas.length) return { ...r, canciones: cercanas.slice(0, 40), aviso: 'No hay nada con todas esas palabras. Esto es lo más parecido.' };
        }
        return r;
    }

    let vocabulario = null; // cada palabra del catálogo y cómo se escribe

    function corregir(token) {
        if (!vocabulario) {
            vocabulario = new Map();
            const { bandas, discos, canciones } = armarIndice();
            const sumar = (texto, peso) => (texto.match(/[\p{L}\p{N}]+/gu) || []).forEach(p => {
                const plano = sinTildes(p), v = vocabulario.get(plano);
                if (v) v.veces += peso; else vocabulario.set(plano, { dibujo: p.toLowerCase(), veces: peso });
            });
            bandas.forEach(b => [b.artist.name, ...(b.artist.alias || [])].forEach(x => sumar(x, 40)));
            bandas.forEach(b => b.pistas.forEach(x => sumar(x.que, 10)));
            discos.forEach(d => sumar(d.album.title, 5));
            canciones.forEach(c => sumar(c.titulo, 1));
        }
        const igual = { plano: token, dibujo: (vocabulario.get(token) || { dibujo: token }).dibujo };
        if (token.length < 4) return igual;
        const tope = token.length < 8 ? 1 : 2;
        let mejor = null;
        for (const [plano, v] of vocabulario) {
            if (plano.startsWith(token)) return igual; // está bien escrita: el problema es otra
            if (Math.abs(plano.length - token.length) > tope) continue;
            const lejos = distancia(token, plano, tope);
            if (lejos <= tope && (!mejor || lejos < mejor.lejos || (lejos === mejor.lejos && v.veces > mejor.veces))) mejor = { plano, dibujo: v.dibujo, lejos, veces: v.veces };
        }
        return mejor || igual;
    }

    // Cuántas letras hay que cambiar, sumar, sacar o dar vuelta para ir de una palabra a la otra
    function distancia(a, b, tope) {
        let anterior = null, fila = Array.from({ length: b.length + 1 }, (_, j) => j);
        for (let i = 1; i <= a.length; i++) {
            const nueva = [i];
            for (let j = 1; j <= b.length; j++) {
                nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
                if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) nueva[j] = Math.min(nueva[j], anterior[j - 2] + 1);
            }
            if (Math.min(...nueva) > tope) return tope + 1;
            anterior = fila;
            fila = nueva;
        }
        return fila[b.length];
    }

    // ------------------------------------------------------
    //  Dibujar
    // ------------------------------------------------------

    // Marca en el título el pedazo de cada palabra que coincide
    function resaltar(texto, tokens) {
        if (!tokens || !tokens.length) return escapar(texto);
        let html = '', desde = 0;
        for (const m of texto.matchAll(/[\p{L}\p{N}]+/gu)) {
            const plano = sinTildes(m[0]);
            const otras = (OTRAS.get(plano) || '').split(' ');
            const largo = Math.max(0, ...tokens.map(({ t, entera }) => plano === t || otras.includes(t) ? plano.length : !entera && plano.startsWith(t) ? t.length : 0));
            if (!largo) continue;
            html += `${escapar(texto.slice(desde, m.index))}<mark>${escapar(m[0].slice(0, largo))}</mark>`;
            desde = m.index + largo;
        }
        return html + escapar(texto.slice(desde));
    }

    const mini = tapa => `img/mini/${tapa.replace(/^img\//, '').replace(/\.\w+$/, '.webp')}`;

    function filaCancion({ cancion }, tokens) {
        const { disco, t, titulo, archivo } = cancion, { artist, i, album } = disco;
        const pagina = `album.html?artistId=${artist.id}&albumIndex=${i}`;
        return `
        <li class="tema">
            <span class="tema-tapa"><img src="${escapar(mini(album.cover))}" data-tapa="${escapar(album.cover)}" alt="" width="52" height="52" loading="lazy" onerror="this.onerror = usarGenerica; this.src = this.dataset.tapa"></span>
            <button type="button" class="tema-titulo" data-tema="${artist.id}-${i}-${t}">${resaltar(titulo, tokens)}</button>
            <span class="tema-datos"><a href="detalle.html?id=${artist.id}">${resaltar(artist.name, tokens)}</a><span class="tema-punto"> · </span><a href="${pagina}">${resaltar(album.title, tokens)}</a><span class="tema-anio"><span class="tema-punto"> · </span>${album.year || ''}</span></span>
            ${archivo ? '<i class="fas fa-music" title="Con audio"></i>' : '<i class="fas fa-play"></i>'}
            <a class="tema-ir" href="${pagina}" aria-label="Ver el disco ${escapar(album.title)}"><i class="fas fa-chevron-right"></i></a>
        </li>`;
    }

    // La banda en chico, para cuando comparte la pantalla con discos y canciones
    function filaBanda({ banda: { artist }, nota }) {
        return `
        <article class="banda">
            <img src="${escapar(artist.image)}" alt="" loading="lazy" onerror="usarGenerica.call(this)">
            <div>
                <h4><a href="detalle.html?id=${artist.id}">${conTildes(artist.name)}</a></h4>
                <p>${cuantas(artist.discography.length, 'discos')}${nota ? ` · ${escapar(nota)}` : ''}</p>
            </div>
        </article>`;
    }

    const DIBUJO = {
        bandas: { abre: '<div class="grid-layout">', cierra: '</div>', uno: x => tarjetaBanda(x.banda.artist, x.nota) },
        discos: { abre: '<div class="batea">', cierra: '</div>', uno: x => tarjetaDisco(x.disco.artist, x.disco.i, true) },
        canciones: { abre: '<ol class="temas">', cierra: '</ol>', uno: x => filaCancion(x, hallado && hallado.tokens) }
    };

    // Las listas largas se dibujan de a tandas, a medida que se baja
    function abrirTanda(tipo, items) {
        const { abre, cierra } = DIBUJO[tipo];
        n.lista.innerHTML = abre + cierra;
        tanda = { tipo, items, van: 0, nodo: n.lista.firstElementChild };
        seguirTanda();
    }

    function seguirTanda() {
        if (!tanda) return;
        const { tipo, items, van, nodo } = tanda;
        nodo.insertAdjacentHTML('beforeend', items.slice(van, van + TANDA[tipo]).map(DIBUJO[tipo].uno).join(''));
        tanda.van = van + TANDA[tipo];
        if (tanda.van >= items.length) tanda = null;
        n.fin.hidden = !tanda;
        // En una pantalla muy alta una tanda puede no alcanzar para llenarla
        if (tanda) requestAnimationFrame(() => { if (n.fin.getBoundingClientRect().top < innerHeight + MARGEN) seguirTanda(); });
    }

    const grupo = (tipo, titulo, verTodo, html) => `
        <section class="grupo grupo-${tipo}">
            <div class="grupo-cabeza"><h3 class="sub-titulo">${titulo}</h3>${verTodo}</div>
            ${html}
        </section>`;

    // Con texto y sin elegir solapa: lo mejor de cada cosa, y primero lo que más se parece
    function dibujarMezcla(r) {
        const TOPE = { bandas: 6, discos: 6, canciones: 8 };
        const partes = [
            { tipo: 'bandas', titulo: 'Bandas', ventaja: 3, html: items => `<div class="bandas-fila">${items.map(filaBanda).join('')}</div>` },
            { tipo: 'discos', titulo: 'Discos', ventaja: 2, html: items => `<div class="batea batea-corta">${items.map(DIBUJO.discos.uno).join('')}</div>` },
            { tipo: 'canciones', titulo: 'Canciones', ventaja: 0, html: items => `<ol class="temas">${items.map(DIBUJO.canciones.uno).join('')}</ol>` }
        ].filter(p => r[p.tipo].length).sort((x, y) => (r[y.tipo][0].puntos + y.ventaja) - (r[x.tipo][0].puntos + x.ventaja));

        n.lista.innerHTML = partes.map(({ tipo, titulo, html }) => {
            const total = r[tipo].length;
            const mas = total > TOPE[tipo] ? `<button type="button" class="grupo-ver" data-ver="${tipo}">Ver ${tipo === 'discos' ? 'los' : 'las'} ${cuantas(total, tipo)}</button>` : '';
            return grupo(tipo, titulo, mas, html(r[tipo].slice(0, TOPE[tipo])));
        }).join('');
    }

    // Sin texto: todas las bandas, los discos por década o las canciones por letra
    const listas = {};

    function todos(tipo) {
        if (listas[tipo]) return listas[tipo];
        if (tipo === 'bandas') listas.bandas = datos.map(artist => ({ banda: { artist }, nota: '' }));
        if (tipo === 'discos') {
            listas.discos = armarIndice().discos.map(disco => ({ disco, de: String(Math.floor(disco.album.year / 10) * 10) }))
                .sort((x, y) => x.disco.album.year - y.disco.album.year);
        }
        if (tipo === 'canciones') {
            const conLetra = /^[a-z]/; // las que empiezan con un número van primero, todas en #
            listas.canciones = armarIndice().canciones.map(cancion => ({ cancion, titulo: cancion.ficha.b, de: conLetra.test(cancion.ficha.b) ? cancion.ficha.b[0].toUpperCase() : '#' }))
                .sort((x, y) => (y.de === '#') - (x.de === '#') || (x.titulo < y.titulo ? -1 : x.titulo > y.titulo ? 1 : 0));
        }
        return listas[tipo];
    }

    const ROTULOS = {
        discos: ['Todos', d => `Los ${d < 2000 ? d.slice(2) : d}`, 'Década'],
        canciones: ['Todas', l => l, 'Letra con la que empieza']
    };

    function dibujarFiltros(tipo) {
        const rotulo = ROTULOS[tipo];
        n.filtros.hidden = !rotulo || !!hallado;
        if (n.filtros.hidden) return;
        if (n.filtros.dataset.tipo !== tipo) {
            const valores = [...new Set(todos(tipo).map(x => x.de))].sort();
            n.filtros.dataset.tipo = tipo;
            n.filtros.setAttribute('aria-label', rotulo[2]);
            n.filtros.innerHTML = [['', rotulo[0]], ...valores.map(v => [v, rotulo[1](v)])].map(([valor, texto]) =>
                `<button type="button" class="filtro" data-de="${valor}">${texto}</button>`).join('');
        }
        [...n.filtros.children].forEach(b => {
            const elegido = b.dataset.de === estado.de;
            b.setAttribute('aria-pressed', String(elegido));
            if (elegido) n.filtros.scrollLeft = b.offsetLeft - n.filtros.clientWidth / 2;
        });
    }

    function pintar() {
        const texto = estado.q.trim();
        hallado = texto ? buscar(texto) : null;
        tanda = null;
        n.fin.hidden = true;

        n.solapas.querySelectorAll('[data-ver]').forEach(b => {
            const tipo = b.dataset.ver;
            b.setAttribute('aria-pressed', String(tipo === estado.ver));
            if (tipo === 'todo') return;
            const total = hallado ? hallado[tipo].length : totales[tipo];
            b.querySelector('span').textContent = miles(total);
            b.classList.toggle('vacia', !total);
        });
        n.buscador.classList.toggle('activo', !!texto || estado.ver !== 'todo');
        n.borrar.hidden = !estado.q;
        n.tecla.hidden = !!estado.q;
        n.aviso.textContent = (hallado && hallado.aviso) || '';
        n.aviso.hidden = !n.aviso.textContent;

        const tipo = estado.ver === 'todo' ? 'bandas' : estado.ver;
        dibujarFiltros(estado.ver);
        n.pie.hidden = !!hallado || estado.ver !== 'todo';
        if (!n.pie.hidden) n.pie.innerHTML = `<button type="button" class="boton" data-ver="discos">Ver los ${cuantas(totales.discos, 'discos')}</button><button type="button" class="boton" data-ver="canciones">Ver las ${cuantas(totales.canciones, 'canciones')}</button>`;

        if (!hallado) abrirTanda(tipo, todos(tipo).filter(x => !estado.de || x.de === estado.de));
        else if (!hayAlgo(hallado)) sinNada(`No encontramos «${texto}».`, 'Probá con menos palabras, o con el nombre de la banda.', '<button type="button" class="boton" data-borrar>Borrar la búsqueda</button>');
        else if (estado.ver === 'todo') dibujarMezcla(hallado);
        else if (!hallado[tipo].length) sinNada(`Ninguna ${NOMBRES[tipo][0]} con «${texto}».`.replace('Ninguna disco', 'Ningún disco'), 'Pero sí hay otras cosas.', '<button type="button" class="boton" data-ver="todo">Ver todo lo que encontramos</button>');
        else abrirTanda(tipo, hallado[tipo]);

        pintarLomos();
        anotarUrl();
        contarEnVoz();
    }

    function sinNada(titulo, detalle, boton) {
        n.lista.innerHTML = `<div class="sin-nada"><h3 class="sub-titulo">${escapar(titulo)}</h3><p>${detalle}</p>${boton}</div>`;
    }

    // Lo que se ve en las solapas, para los lectores de pantalla
    function contarEnVoz() {
        clearTimeout(relojVoz);
        relojVoz = setTimeout(() => {
            n.voz.textContent = !hallado ? '' : hayAlgo(hallado)
                ? `${n.aviso.textContent} ${['bandas', 'discos', 'canciones'].map(t => cuantas(hallado[t].length, t)).join(', ')}.`.trim()
                : 'Sin resultados.';
        }, 600);
    }

    // ------------------------------------------------------
    //  Los lomos: todos los discos parados en la batea. Los que coinciden se asoman.
    // ------------------------------------------------------
    const ANCHA = window.matchMedia('(min-width: 1001px)');

    async function armarLomos() {
        if (!ANCHA.matches || n.lomos.firstChild) return;
        try {
            const colores = await (await fetch('img/mini/lomos.json')).json();
            n.lomos.innerHTML = datos.map(artist => artist.discography.map((album, i) =>
                `<i data-lomo="${artist.id}-${i}" style="--c: ${colores[album.cover] || '#75aadb'}; --y: ${(artist.id * 7 + i * 13) % 9 * 3 - 12}%"></i>`).join('')).join('<b></b>');
            pintarLomos();
        } catch (error) {
            console.warn('⚠️ No pude armar la batea:', error.message);
        }
    }

    function pintarLomos() {
        if (!n.lomos.firstChild) return;
        const elegidos = new Set();
        const sumar = disco => elegidos.add(`${disco.artist.id}-${disco.i}`);
        const { ver, de } = estado;
        if (hallado) {
            if (ver === 'todo' || ver === 'bandas') hallado.bandas.forEach(({ banda }) => banda.artist.discography.forEach((_, i) => sumar({ artist: banda.artist, i })));
            if (ver === 'todo' || ver === 'discos') hallado.discos.forEach(({ disco }) => sumar(disco));
            if (ver === 'todo' || ver === 'canciones') hallado.canciones.forEach(({ cancion }) => sumar(cancion.disco));
        } else if (de) {
            todos(ver).forEach(x => { if (x.de === de) sumar(x.disco || x.cancion.disco); });
        }
        n.lomos.classList.toggle('eligiendo', !!hallado || !!de);
        n.lomos.querySelectorAll('i').forEach(l => l.classList.toggle('sale', elegidos.has(l.dataset.lomo)));
    }

    // ------------------------------------------------------
    //  Moverse
    // ------------------------------------------------------
    function cambiar(nuevo) {
        if (nuevo.ver && nuevo.ver !== estado.ver) nuevo.de = '';
        if (nuevo.q) nuevo.de = '';
        estado = { ...estado, ...nuevo };
        if (n.campo.value !== estado.q) n.campo.value = estado.q;
        pintar();
        if (window.scrollY > lugarDelBuscador()) subir(); // si no, quedaría a mitad de una lista que ya no es la misma
    }

    // Deja el buscador arriba de todo, con los resultados justo abajo
    const lugarDelBuscador = () => n.ancla.getBoundingClientRect().top + window.scrollY - n.barra.offsetHeight - 12;

    function subir(behavior = 'instant') {
        window.scrollTo({ top: lugarDelBuscador(), behavior });
    }

    function enfocar(behavior) {
        subir(behavior);
        n.campo.focus({ preventScroll: true });
        n.campo.select();
    }

    function anotarUrl() {
        clearTimeout(relojUrl);
        relojUrl = setTimeout(anotarUrlYa, 350);
    }

    function anotarUrlYa() {
        clearTimeout(relojUrl);
        if (history.state && history.state.sala) return; // la sala está abierta y tiene su propia entrada
        const p = new URLSearchParams();
        if (estado.q.trim()) p.set('q', estado.q.trim());
        if (estado.ver !== 'todo') p.set('ver', estado.ver);
        if (estado.de) p.set('de', estado.de);
        const cola = p.toString();
        if (cola === location.search.slice(1)) return;
        try { history.replaceState(history.state, '', `${location.pathname}${cola ? `?${cola}` : ''}`); } catch (e) { /* abierto como archivo */ }
    }

    function leerUrl() {
        const p = new URLSearchParams(location.search);
        const ver = VISTAS.includes(p.get('ver')) ? p.get('ver') : 'todo';
        const q = p.get('q') || '', de = p.get('de') || '';
        estado = { q, ver, de: !q && ROTULOS[ver] && todos(ver).some(x => x.de === de) ? de : '' };
        n.campo.value = q;
        return !!q || ver !== 'todo';
    }

    const RESULTADO = '.tema-titulo, .banda a, .card-title a, .edicion-tapa';

    // Las flechas recorren los resultados sin soltar el teclado
    function conFlechas(e) {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const items = [...n.resultados.querySelectorAll(RESULTADO)];
        const i = items.indexOf(document.activeElement);
        if (document.activeElement !== n.campo && i < 0) return;
        e.preventDefault();
        if (e.key === 'ArrowUp' && i <= 0) n.campo.focus({ preventScroll: true });
        else irA(items[e.key === 'ArrowDown' ? i + 1 : i - 1]);
    }

    // Enfoca un resultado, sin que quede escondido abajo del buscador ni de la barra del reproductor
    function irA(destino) {
        if (!destino) return;
        destino.focus({ preventScroll: true });
        const caja = (destino.closest('.tema, .banda, .card, .edicion') || destino).getBoundingClientRect();
        const techo = n.buscador.getBoundingClientRect().bottom + 16, piso = innerHeight - 110;
        if (caja.top < techo) window.scrollBy({ top: caja.top - techo, behavior: 'instant' });
        else if (caja.bottom > piso) window.scrollBy({ top: Math.min(caja.bottom - piso, caja.top - techo), behavior: 'instant' });
    }

    function conectar() {
        n.campo.addEventListener('input', () => cambiar({ q: n.campo.value }));
        n.campo.addEventListener('keydown', e => {
            if (e.key === 'Escape') {
                e.preventDefault();
                if (n.campo.value) cambiar({ q: '' }); else n.campo.blur();
            } else if (e.key === 'Enter') {
                // En el celular cierra el teclado; con teclado de verdad pasa a los resultados
                e.preventDefault();
                if (window.matchMedia('(hover: hover)').matches) irA(n.resultados.querySelector(RESULTADO)); else n.campo.blur();
            }
        });
        n.campo.addEventListener('focus', () => { if (window.matchMedia('(max-width: 820px)').matches) subir(); });
        n.borrar.addEventListener('click', () => { cambiar({ q: '' }); n.campo.focus({ preventScroll: true }); });
        n.solapas.addEventListener('click', e => {
            const b = e.target.closest('[data-ver]');
            if (b) cambiar({ ver: b.dataset.ver });
        });

        n.resultados.addEventListener('click', e => {
            const b = e.target.closest('[data-tema], [data-disco], [data-destacada], [data-ver], [data-de], [data-borrar]');
            if (!b) return;
            const { tema, disco, destacada, ver, de } = b.dataset;
            if (tema || disco || destacada) anotarUrlYa(); // antes de que se abra la sala
            if (tema) {
                const [banda, album, t] = tema.split('-').map(Number);
                ponerDisco(banda, album, t, b.closest('.tema').querySelector('img'));
            } else if (disco) ponerDisco(Number(b.dataset.banda), Number(disco), 0, b.querySelector('.edicion-foto'));
            else if (destacada) {
                const card = b.closest('.card');
                ponerDestacada(datos.find(a => a.id === Number(card.dataset.id)), Number(destacada), card.querySelector('img'));
            } else if (ver) {
                cambiar({ ver });
                n.solapas.querySelector('[aria-pressed="true"]').focus({ preventScroll: true }); // el botón que se tocó ya no está
            } else if (de !== undefined) cambiar({ de });
            else { cambiar({ q: '' }); n.campo.focus({ preventScroll: true }); }
        });

        document.querySelector('.artistas').addEventListener('keydown', conFlechas);
        document.addEventListener('keydown', e => {
            if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
            if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.querySelector('dialog[open]')) return;
            e.preventDefault();
            enfocar();
        });
        document.querySelectorAll('a[href="#buscar"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); enfocar('auto'); }));

        new IntersectionObserver(entradas => { if (entradas.some(x => x.isIntersecting)) seguirTanda(); }, { rootMargin: `${MARGEN}px 0px` }).observe(n.fin);

        const medir = () => document.documentElement.style.setProperty('--barra', `${n.barra.offsetHeight}px`);
        window.addEventListener('resize', medir);
        medir();
    }

    function armar(artistas) {
        datos = artistas;
        const albumes = datos.flatMap(a => a.discography);
        totales = { bandas: datos.length, discos: albumes.length, canciones: albumes.reduce((suma, d) => suma + d.songs.length, 0) };
        const $ = id => document.getElementById(id);
        Object.assign(n, {
            barra: document.querySelector('.navbar'), ancla: $('buscador-ancla'), buscador: $('buscador'), solapas: $('buscador-solapas'), lomos: $('buscador-lomos'),
            campo: $('buscar'), borrar: $('buscador-borrar'), tecla: $('buscador-tecla'), voz: $('buscador-voz'), resultados: $('resultados'),
            filtros: $('resultados-filtros'), aviso: $('resultados-aviso'), lista: $('resultados-lista'), fin: $('resultados-fin'), pie: $('resultados-pie')
        });
        if (!datos.length) {
            n.buscador.hidden = true;
            n.lista.innerHTML = '<p class="sin-datos">No pudimos cargar las bandas. Probá recargando la página.</p>';
            return;
        }
        // Lo que se haya escrito antes de que llegaran los datos vale
        const escrito = n.campo.value;
        const vieneBuscando = leerUrl();
        if (escrito) { estado.q = escrito; n.campo.value = escrito; }
        conectar();
        pintar();
        if (location.hash === '#buscar') enfocar();
        else if (vieneBuscando && !location.hash) subir();
        // Lo que no se ve al entrar se prepara cuando el navegador está libre
        (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => { armarIndice(); armarLomos(); });
        ANCHA.addEventListener('change', armarLomos);
    }

    return { armar };
})();
