# Rockify

Landing page dedicada al Rock Nacional Argentino: 38 artistas, 526 álbumes y
más de 7.200 canciones, con buscador, fichas de banda, discografías navegables y
un reproductor con estética de vinilo.

**En vivo:** https://guidoap87.github.io/rockify-web/

## Cómo está armado

- `index.html` — portada con el buscador y la grilla de bandas
- `detalle.html` — ficha del artista y su discografía (`?id=`)
- `album.html` — tracklist de un álbum (`?artistId=&albumIndex=`)
- `script.js` — render de las tres páginas
- `buscador.js` — la búsqueda en bandas, discos y canciones
- `styles.css` — estilos de las páginas
- `sala.js` y `sala.css` — la sala de escucha: las animaciones del vinilo en 3D y el reproductor
- `escenas.js` — cada lugar (pieza, sala de ensayo, terraza, living, solo la tapa): lo que se le agrega a las fotos
- `vinilo.js` — los surcos y la etiqueta de cada disco, y el ruido de la púa
- `img/muro/` — las tiras de tapas del fondo de la portada
- `img/sala/` — las fotos de los lugares y del tocadiscos, y la miniatura de cada uno
- `img/mini/` — la tapa chica y el color del lomo de cada disco, para el buscador
- `data/artists.json` — la base de datos completa: discografías, historia, curiosidades y galería
- `index.js` — servidor Express que sirve el sitio y expone la API
- `tools/malvinas.py` — genera `img/malvinas.png`, el icono del logo (necesita Pillow)
- `tools/estudio/` — modela en 3D los lugares y el tocadiscos, y saca las fotos de `img/sala/`
- `tools/sala.py` — genera `img/sala/vinilo.webp`, el disco chico (necesita Pillow y numpy)
- `tools/minis.py` — genera `img/mini/` (necesita Pillow)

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
| `GET /api/artists/:id` | Un artista por id (1 a 38)    |

## El buscador

Busca a medida que se escribe, sin que importen las tildes, los signos ni el orden de
las palabras. Entiende también otras formas de escribir lo mismo ("té para 3", "sr
cobranza", "jijiji"), los integrantes y el origen de cada banda, y prueba con la
palabra más parecida si algo está mal escrito. Lo que se busca queda en la dirección:
`index.html?q=soda&ver=canciones`.

Si a una banda se la conoce por otro nombre, se lista en `alias`, al lado de `name`:

```json
"name": "Patricio Rey y sus Redonditos de Ricota",
"alias": ["Los Redondos", "Los Redonditos"],
```

Después de sumar un disco o cambiar una tapa hay que correr `python tools/minis.py`.
Si falta la tapa chica se usa la grande.

## Agregar audio a una canción

En `data/artists.json` las canciones son strings. Para que una suene, se
reemplaza el string por un objeto y se deja el mp3 en `audio/`:

```json
"songs": ["Necesito", { "title": "Fuego", "file": "fuego.mp3" }]
```

## La sala de escucha

Al poner un disco se abre el lugar que eligió quien escucha: el vinilo sale de
la funda, vuela al tocadiscos y baja la púa. Si el tema elegido está del otro
lado, el disco se da vuelta. El lugar y el ruido de la púa se guardan en el
navegador (`localStorage`, claves `rockify.lugar` y `rockify.pua`). Con "reducir
movimiento" activado en el sistema, el disco aparece puesto sin animaciones.

El cuarto y la mesa son fotos de modelos en 3D. Lo que cambia con cada disco (las
tapas en la pared, el nombre en el neón o en el trapo, la lista de temas, la hora)
se dibuja encima en el navegador, y la funda, el vinilo y el brazo son CSS en 3D
visto con la misma cámara de las fotos.

Para volver a sacar las fotos después de tocar un modelo:

```bash
node tools/estudio/revelar.js                  # todas: unos seis minutos
node tools/estudio/revelar.js mesa-pieza       # solo esa
node tools/estudio/revelar.js --prueba mesa-pieza   # chica y rápida, en la carpeta temporal
```

Usa el Edge o el Chrome instalado, con placa de video. No hace falta para correr el sitio.

Para sumar un lugar:

1. En `tools/estudio/`, el cuarto en `cuartos.js`, y la mesa y sus luces en `mesa.js`.
   Se suma a `lista.mjs` y se sacan las fotos.
2. En `escenas.js`, su entrada en `ESCENAS`: `pintar` para lo que lleva de la banda y
   `vivo` para lo que se mueve.
3. En `sala.css`, la luz sobre la funda y la sombra del brazo en `.sala[data-lugar="..."]`.
4. Una captura de la sala sin los controles, de 960x540, en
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
