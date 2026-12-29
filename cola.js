// ======================================================
//  LA COLA: QUÉ TEMA SIGUE
// ======================================================
// La lista es el disco que está puesto. Suena en orden o mezclada, y se puede repetir el disco
// entero o un solo tema. Acá se decide cuál va; de ponerlo se ocupa sala.js.

const Cola = (() => {
    const MODOS = ['no', 'disco', 'tema'];

    function leer(clave) {
        try { return localStorage.getItem(clave); } catch (e) { return null; /* sin permiso para guardar */ }
    }
    function guardar(clave, valor) {
        try { localStorage.setItem(clave, valor); } catch (e) { /* idem */ }
    }

    let aleatorio = leer('rockify.aleatorio') === 'si';
    let repetir = MODOS.find(m => m === leer('rockify.repetir')) || 'no';
    let temas = [];     // los que se pueden escuchar
    let orden = [];     // como van a sonar
    let va = 0;         // el lugar que ocupa ahí el que suena

    // Fisher-Yates, sobre una copia: todos los órdenes son igual de probables
    function mezclar(lista) {
        const m = [...lista];
        for (let i = m.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [m[i], m[j]] = [m[j], m[i]];
        }
        return m;
    }

    // Ordena a partir del que suena, que puede ser uno sin audio si lo eligieron a mano
    function desde(tema) {
        orden = aleatorio ? [tema, ...mezclar(temas.filter(t => t !== tema))] : [...new Set([...temas, tema])].sort((a, b) => a - b);
        va = orden.indexOf(tema);
        return tema;
    }

    // Ya sonaron todos: otra vuelta con otro orden, sin que el último suene dos veces seguidas
    function otraVuelta() {
        const m = mezclar(temas);
        if (m.length > 1 && m[0] === orden[va]) m.push(m.shift());
        orden.push(...m);
    }

    const mover = lugar => { va = lugar; return aleatorio ? orden[va] : desde(orden[va]); };

    return {
        // Un disco nuevo: los temas que se pueden escuchar y el elegido. Sin elegido empieza por el
        // primero, o por cualquiera si están mezclados. Devuelve por cuál empieza.
        armar(lista, tema = null) {
            temas = lista;
            return desde(tema !== null ? tema : aleatorio ? mezclar(temas)[0] : temas[0]);
        },

        // El que sigue, o null si se terminó. Con el botón, después del último vuelve a empezar
        siguiente(aMano = false) {
            if (!aMano && repetir === 'tema') return orden[va];
            if (va + 1 < orden.length) return mover(va + 1);
            if (!aMano && repetir === 'no') return null;
            if (!aleatorio) return mover(0);
            otraVuelta();
            return mover(va + 1);
        },

        // null si no hay ninguno antes
        anterior() {
            if (va > 0) return mover(va - 1);
            return repetir === 'disco' && !aleatorio ? mover(orden.length - 1) : null;
        },

        // Lo eligieron a mano: va ahora, y los que ya sonaron no se repiten por eso
        elegir(tema) {
            if (!aleatorio) { desde(tema); return; }
            if (tema === orden[va]) return;
            const pendiente = orden.indexOf(tema, va + 1);
            if (pendiente > 0) orden.splice(pendiente, 1);
            orden.splice(++va, 0, tema);
        },

        // El que viene con el botón, si ya se sabe
        proximo: () => orden[va + 1],

        aleatorio: () => aleatorio,
        repetir: () => repetir,
        cambiarAleatorio() {
            aleatorio = !aleatorio;
            guardar('rockify.aleatorio', aleatorio ? 'si' : 'no');
            if (orden.length) desde(orden[va]);
        },
        cambiarRepetir() {
            repetir = MODOS[(MODOS.indexOf(repetir) + 1) % MODOS.length];
            guardar('rockify.repetir', repetir);
        }
    };
})();
