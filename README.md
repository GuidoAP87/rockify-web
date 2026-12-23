# Rockify

Landing page dedicada al Rock Nacional Argentino: 37 artistas, 339 álbumes y
más de 3.800 canciones, con fichas de banda, discografías navegables y un
reproductor con estética de vinilo.

**En vivo:** https://guidoap87.github.io/rockify-web/

## Cómo está armado

- `index.html` — portada con la grilla de bandas
- `detalle.html` — ficha del artista y su discografía (`?id=`)
- `album.html` — tracklist de un álbum (`?artistId=&albumIndex=`)
- `script.js` — render de las tres páginas
- `styles.css` — estilos de las páginas
- `sala.js` y `sala.css` — la sala de escucha: el tocadiscos en 3D, las animaciones del vinilo y el reproductor
- `escenas.js` — los dibujos de cada lugar (pieza, sala de ensayo, terraza, living, solo la tapa)
- `img/muro/` — las tiras de tapas del fondo de la portada
- `img/sala/` — piezas del tocadiscos y la miniatura de cada lugar
- `data/artists.json` — la base de datos completa: discografías, historia, curiosidades y galería
- `index.js` — servidor Express que sirve el sitio y expone la API
- `tools/malvinas.py` — genera `img/malvinas.png`, el icono del logo (necesita Pillow)
- `tools/sala.py` — genera el vinilo, el plato y la perilla de `img/sala/` (necesita Pillow y numpy)

Los HTML piden los estilos y los scripts con `?v=fecha`. Al publicar cambios en esos
archivos conviene actualizar la fecha: así nadie ve la página nueva con los estilos
viejos que guardó el navegador.

El front lee `data/artists.json` directamente, así que el sitio funciona como
páginas estáticas (es lo que hace GitHub Pages). Si ese archivo no está
disponible, cae al servidor local en `http://localhost:3000/api/artists`.

## Correrlo local

```bash
npm install
node index.js
```

Y abrir http://localhost:3000.

## API

| Ruta                 | Devuelve                        |
| -------------------- | ------------------------------- |
| `GET /api/artists`   | Todos los artistas              |
| `GET /api/artists/:id` | Un artista por id (1 a 37)    |

## Agregar audio a una canción

En `data/artists.json` las canciones son strings. Para que una suene, se
reemplaza el string por un objeto y se deja el mp3 en `audio/`:

```json
"songs": ["Necesito", { "title": "Fuego", "file": "fuego.mp3" }]
```

## La sala de escucha

Al poner un disco se abre el lugar que eligió quien escucha: el vinilo sale de
la funda, vuela al tocadiscos y baja la púa. La elección se guarda en el
navegador (`localStorage`, clave `rockify.lugar`). Con "reducir movimiento"
activado en el sistema, el disco aparece puesto sin animaciones.

Para sumar un lugar:

1. En `escenas.js`, una función que devuelva un SVG de 1600x900 (la mesa tapa
   todo lo que esté por debajo de y=432) y su entrada en `ESCENAS`.
2. En `sala.css`, los colores del mueble y del equipo en
   `.sala[data-lugar="..."]`. Si no se definen, usa los de la pieza.
3. Una captura de la sala sin los controles, de 960x540, en
   `img/sala/lugar-<id>.webp`: es la miniatura de la portada.

## La sección de historia

Cada artista tiene `ficha` (origen, años en actividad, integrantes), `historia`
(un array de párrafos), `curiosidades` (objetos con `titulo` y `texto`) y
`galeria`. Se renderizan en `detalle.html`, arriba de la discografía, y cada
bloque se omite solo si viene vacío.

La galería usa `galeria` cuando tiene entradas. Si está vacía se arma sola con la
foto de la banda y las tapas de los discos; las tapas que falten se descartan
solas, y si no queda ninguna la sección entera no aparece. Para cargar fotos
propias alcanza con dejarlas en `img/<Banda>/` y listarlas:

```json
"galeria": [
  { "src": "img/Soda/vivo1990.jpg", "epigrafe": "Gira Animal, 1990" }
]
```
