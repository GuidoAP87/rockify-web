# Rockify

<img src="img/logo-grande.svg" alt="Las Islas Malvinas en el centro de un vinilo" width="150">

Landing page dedicada al Rock Nacional Argentino: 38 artistas, 526 álbumes y
7.300 canciones, con buscador, fichas de banda, discografías navegables y un
reproductor con estética de vinilo. La música suena con los videos oficiales de
YouTube.

**En vivo:** https://guidoap87.github.io/rockify-web/

## Cómo está armado

- `index.html` — portada con el buscador y la grilla de bandas
- `bandas/` — la página de cada banda y de cada disco, con su propia dirección. Las arma `tools/enlaces/armar.js`: no se tocan a mano
- `detalle.html` — el modelo de las páginas de las bandas: la ficha y la discografía
- `album.html` — el modelo de las páginas de los discos: la tapa y los temas
- `script.js` — render de las tres páginas
- `rutas.js` — pasa de una página a otra sin recargar, así la música no se corta
- `buscador.js` — la búsqueda en bandas, discos y canciones
- `styles.css` — estilos de las páginas
- `sala.js` y `sala.css` — la sala de escucha: las animaciones del vinilo en 3D y el reproductor
- `sonido.js` — la música: el video oficial de cada tema, en YouTube, y los mp3 propios; el volumen, los reintentos y las teclas multimedia
- `cola.js` — qué tema sigue: en orden, mezclados o repitiendo
- `escenas.js` — cada lugar (pieza, sala de ensayo, terraza, living, solo la tapa): lo que se le agrega a las fotos
- `vinilo.js` — los surcos y la etiqueta de cada disco, y el ruido de la púa
- `brazo.js` — el brazo del tocadiscos y su púa: un modelo en 3D que se dibuja mientras se mueve
- `img/compartir.jpg` — la imagen que sale al compartir la portada por WhatsApp o en las redes
- `img/muro/` — las tiras de tapas del fondo de la portada
- `img/sala/` — las fotos de los lugares, del tocadiscos, de las teles y de lo que va en su lugar (`adorno-*`), y la miniatura de cada lugar
- `img/mini/` — la tapa chica y el color del lomo de cada disco, para el buscador
- `data/artists.json` — la base de datos completa: discografías, historia, curiosidades y galería
- `data/audio/` — el video de cada canción, en un archivo por banda (`<id>.json`)
- `index.js` — servidor Express que sirve el sitio y expone la API
- `tools/logo.py` — dibuja el logo (`img/logo.svg` y `img/logo-grande.svg`) y los íconos de la pestaña y del celular (`img/icono*`) a partir del mapa del Instituto Geográfico Nacional (necesita Pillow y numpy)
- `tools/malvinas.py` — genera `img/malvinas.png`, el logo anterior; ya no se usa
- `tools/enlaces/` — arma `bandas/`: la página de cada banda y de cada disco, y la foto que sale al compartirla
- `tools/estudio/` — modela en 3D los lugares, el tocadiscos, las teles y lo que va en su lugar, y saca las fotos de `img/sala/`, la de `img/compartir.jpg` y las mesas de `tools/enlaces/`
- `tools/sala.py` — genera `img/sala/vinilo.webp`, el disco chico (necesita Pillow y numpy)
- `tools/minis.py` — genera `img/mini/` (necesita Pillow)
- `tools/preparar_musica.py` — deja listos los temas que ya están en archivos: nombre limpio, volumen parejo, tapa y `data/catalog.json` (necesita ffmpeg)
- `tools/abrir.js` — abre Rockify en esta PC, con esos temas puestos en sus discos. Lo mismo hace `Abrir Rockify.bat` con doble clic
- `tools/audio.js` — revisa que los videos coincidan con los discos, y lista los temas que no suenan

Los HTML piden los estilos y los scripts con `?v=fecha`. Al publicar cambios en esos
archivos, en `data/artists.json` o en las fotos de `img/sala/`, hay que actualizar la fecha
en `index.html`, `detalle.html` y `album.html`, y después correr `node tools/enlaces/armar.js`,
que la lleva a todas las páginas: así nadie ve la página nueva con los estilos, los datos o los
cuartos viejos que guardó el navegador.

El front lee `data/artists.json` directamente, así que el sitio funciona como
páginas estáticas (es lo que hace GitHub Pages). Si ese archivo no está
disponible, cae al servidor local en `http://localhost:3000/api/artists`.

## Correrlo local

```bash
npm install
node index.js
```

Y abrir http://localhost:3000. También se puede con `node tools/abrir.js`, que no necesita instalar
nada y le suma los temas propios que haya en esa PC. Con `--como-publicado` no los suma.

## API

| Ruta                 | Devuelve                        |
| -------------------- | ------------------------------- |
| `GET /api/artists`   | Todos los artistas              |
| `GET /api/artists/:id` | Un artista por id (1 a 38)    |

## Los enlaces para compartir

WhatsApp y las redes leen la página sin ejecutar los scripts. Para que muestren la tapa y el
nombre, cada banda y cada disco tienen una página propia con esos datos ya escritos:

- `bandas/soda-stereo/`
- `bandas/soda-stereo/cancion-animal/`

Al lado de cada página está su foto, `compartir.jpg`: la tapa puesta en la mesa, con el vinilo
que asoma y el nombre escrito a mano. Todo eso lo hace una sola herramienta. Hay que correrla
después de sumar o corregir una banda o un disco, de cambiar una tapa o una foto, y de tocar
`detalle.html` o `album.html`:

```bash
node tools/enlaces/armar.js             # hace lo que falta o cambió y borra lo que sobra
node tools/enlaces/armar.js --revisar   # solo cuenta qué haría
```

Usa el Edge o el Chrome instalado y necesita internet, por las letras. Hacer todas las fotos
lleva uno o dos minutos; sumar un disco, unos segundos.

- La dirección sale del nombre y queda anotada en `data/artists.json`, en `pagina`. Una vez
  puesta no cambia, aunque se corrija el título: así siguen andando los enlaces que ya se
  mandaron. Si un disco todavía no la tiene, el sitio usa `album.html?artistId=&albumIndex=`.
- Los enlaces de antes (`detalle.html?id=13`) también andan, y muestran la dirección nueva.
- Las redes guardan cada foto por su dirección. Por eso lleva una clave (`compartir.jpg?v=...`)
  que cambia sola cuando cambia la foto.
- Las páginas de `bandas/` piden todo desde la raíz del sitio, con `<base>`. Un enlace a una
  parte de la misma página (`href="#discografia"`) iría a la portada: ahí va un botón.
- La mesa, sin la tapa, es una foto del estudio 3D. Se saca una vez con el papel en blanco y otra
  en negro; la diferencia es la luz que recibe, y con eso `componer.js` le pone encima cualquier
  tapa. Las medidas están en `medidas.js`.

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

Después de sumar un disco o cambiar una tapa hay que correr `python tools/minis.py`, además
de `node tools/enlaces/armar.js`. Si falta la tapa chica se usa la grande.

## Agregar audio a una canción

Los temas suenan con su video oficial de YouTube. El código del video (lo que va
después de `v=` en la dirección) se anota en `data/audio/<id de la banda>.json`, con
el disco y el tema escritos igual que en `data/artists.json`:

```json
{
  "Doble Vida": {
    "En la ciudad de la furia": "a1b2c3d4e5F",
    "Lo que sangra (La cúpula)": "g6h7i8j9k0L otra"
  }
}
```

- `otra`, después del código, avisa en la sala que es otra versión: la de ese disco no está.
- Si hay dos discos con el mismo nombre, se les agrega el año: `"Ratones Paranoicos (1986)"`. Si un
  tema se repite en el disco, el segundo lleva `(2)`.
- Un tema sin anotar no suena: el reproductor lo avisa y ofrece buscarlo en YouTube.
- Conviene usar solo videos del canal de la banda, de su sello o de los que terminan en "Topic",
  que son los que sube la discográfica.

Después de cambiar algo hay que correr el control, que avisa si un nombre no coincide:

```bash
node tools/audio.js            # con --faltan lista los que no suenan
```

Si hay permiso para publicar la grabación, también puede sonar un mp3 propio, que le gana al
video. Se deja en `audio/` y en `data/artists.json` se reemplaza el string por un objeto:

```json
"songs": ["Necesito", { "title": "Fuego", "file": "fuego.mp3" }]
```

### Preparar temas propios

`tools/preparar_musica.py` deja listos los temas que ya están en archivos. En `lista.txt` va
un archivo o una carpeta por línea y, si el archivo no dice bien de quién es, se aclara al lado:

```
C:\Musica\Mi banda
C:\Musica\ensayo 3.wav | Mi banda - Mi tema
```

Si un disco entero está en un solo archivo, van la banda, el disco y dónde empieza cada tema (y,
si hace falta, dónde termina el último). Los nombres, el orden y la tapa salen de Rockify:

```
C:\Musica\disco.mp3 | Mi banda - Mi disco | 0:00 4:38.2 8:48.5 12:10
```

Con `4:38.2-8:40` el tema termina ahí, para saltear lo que hay hasta el siguiente. Si el archivo
trae otros temas que el disco de Rockify van también los nombres. Y si el disco no está en
Rockify, además, el año al lado; su tapa es `assets/music/{banda}/{disco}/cover.jpg`:

```
C:\Musica\disco.mp3 | Mi banda - Mi disco (1985) | 0:00 Mi tema / 4:38.2 Mi otro tema / 8:48.5
```

También sirve para recortar un solo tema, si el archivo trae algo más, como el comienzo de un videoclip:

```
C:\Musica\video.mp3 | Mi banda - Mi disco | 0:34-4:10 Mi tema
```

```bash
python tools/preparar_musica.py --revisar   # muestra con qué nombre quedaría cada uno
python tools/preparar_musica.py             # hace los que faltan o cambiaron
```

Cada tema queda en `assets/music/{banda}/{disco}/{tema}.mp3` (si no se sabe de qué disco es, en
`assets/music/{banda}/`), a 192 kbps y en -14 LUFS, con su tapa de 600 × 600 al lado. El
volumen se sube o se baja igual en todo el tema, y un limitador frena solo los golpes que se pasan. El
archivo lleva escrito de qué banda, disco y año es. La tapa es la del disco en Rockify; si el tema
no está en el sitio, la que trae el archivo. Todo lo que hay en esa carpeta se anota en
`data/catalog.json`.

Nada de esto se sube: la lista, la música y el catálogo son de cada PC y están en `.gitignore`.

### Escucharlos en esta PC

Con doble clic en `Abrir Rockify.bat`, o con `node tools/abrir.js`, Rockify se abre en el navegador
con esos temas en su lugar: suenan desde el archivo, sin video, y los demás siguen con YouTube. La
ventana negra que aparece tiene que quedar abierta mientras se escucha.

Es el mismo sitio, servido en `http://localhost:8787/`. Lo único que cambia en el camino es
`data/artists.json`: cada tema de `data/catalog.json` sale con su archivo, y se suman los que el disco
no tenía, los discos y las bandas que no están en Rockify. El archivo no se toca y el sitio publicado
no se entera. Como se arma cada vez, después de preparar más temas alcanza con recargar la página.

La carpeta de los temas está escrita una sola vez: es `AUDIO_BASE_URL`, al principio de
`tools/abrir.js`. El catálogo guarda la ruta de cada archivo desde ahí, tal como está en el disco, y
`getAudioUrl()` arma la dirección. El servidor contesta solo a esta PC y entrega cada tema por partes
(`Range`), así se puede saltar a cualquier momento.

## La sala de escucha

Al poner un disco se abre el lugar que eligió quien escucha: el vinilo sale de
la funda, vuela al tocadiscos y baja la púa. Si el tema elegido está del otro
lado, el disco se da vuelta. El lugar y el ruido de la púa se guardan en el
navegador (`localStorage`, claves `rockify.lugar` y `rockify.pua`). Con "reducir
movimiento" activado en el sistema, el disco aparece puesto sin animaciones.

El cuarto, la mesa, la tele y lo que va en su lugar son fotos de modelos en 3D. Lo que cambia
con cada disco (las tapas en la pared, el nombre en el neón o en el trapo, los temas, la hora)
se dibuja encima en el navegador, y la funda y el vinilo son CSS en 3D visto con la misma cámara
de las fotos.

El brazo del tocadiscos tiene volumen de verdad: `brazo.js` lo dibuja con la placa de video
(WebGL), con la luz de cada lugar, su sombra y su reflejo en el disco. Solo trabaja cuando se
mueve. Si el aparato no puede, queda la foto del brazo (`img/sala/brazo-*`), como antes.

## El reproductor

Vive afuera de las páginas. Al tocar un enlace del sitio, `rutas.js` pide esa página, cambia lo que
hay entre el menú y los scripts, y la música sigue. Cada dirección es igual una página de verdad: se
puede recargar, compartir o abrir en otra pestaña. Lo que se agregue a una página tiene que ir ahí,
entre el menú y los scripts, y armarse desde `armarPagina`, en `script.js`, que se llama en cada
cambio. La portada se arma una sola vez y se guarda al salir.

- **Anterior** vuelve a empezar el tema si ya pasaron más de tres segundos; si no, va al de atrás.
- **Aleatorio** mezcla los temas del disco y no repite ninguno hasta que sonaron todos.
- **Repetir** tiene tres estados: no, el disco, y el tema.
- **De un tema al que sigue** en el mismo lado la púa ni se levanta: queda cerca de medio segundo de
  silencio, lo que tarda YouTube en cambiar de video. También afuera de la sala, donde no hay nada
  para ver, el cambio es en el acto. Entre dos mp3 propios no queda ninguno: mientras suena uno se
  carga el otro, y arranca justo cuando termina. Así los temas pegados suenan como en el disco.
- **Si algo falla**: a los 0,7 segundos aparece la rueda. Si es la conexión, el tema se pide de nuevo
  desde donde iba, o cuando vuelve internet. Un video que no se puede ver se saltea, hasta tres
  seguidos; si lo eligieron a mano, la tele explica qué pasó.
- **Las teclas multimedia** y el sistema muestran el tema, la banda y la tapa.
- **En otra pestaña**: si empieza a sonar ahí, acá se pausa.

Quedan guardados en el navegador el volumen, el silencio, los modos y lo último que se escuchó
(`rockify.volumen`, `rockify.mudo`, `rockify.aleatorio`, `rockify.repetir` y `rockify.ultimo`): en la
próxima visita está en la esquina, en pausa y donde iba. En lo que se maneja con el dedo no hay barra
de volumen, para eso están los botones del aparato.

Teclas en la sala: espacio pausa, izquierda y derecha cambian de tema, arriba y abajo mueven el
volumen, y M silencia.

Con YouTube no se puede emparejar el volumen de los temas, mezclar el final de uno con el principio
del otro ni seguir con la pantalla del celular bloqueada: el sonido no pasa por la página, no puede
haber dos videos sonando a la vez y el video se tiene que ver.

## Adentro de la sala

Adentro de la sala no hay paneles. El video se ve en el vidrio de una tele chica, y los
temas están escritos a mano en una hoja chica pegada en la pared. Se eligen ahí mismo; para
leerlos todos o ver los otros discos, la hoja se despega y viene adelante. Entran diez: si el
disco tiene más, se ve el pedazo donde está el que suena, y la hoja da vuelta sola. Donde no se
llegaría a leer (en los celulares, por ejemplo) hay una nota al lado de los controles.
`calcular`, en `sala.js`, decide dónde va cada cosa según el tamaño de la ventana.

Al salir queda solo el reproductor, en una ventanita en la esquina (clase `mini`). El video
no cambia de lugar en el HTML, porque al moverlo se recarga y se corta la música.

[Las reglas de YouTube](https://developers.google.com/youtube/terms/developer-policies) no dejan
usar solo el audio de un video ni hacerlo sonar escondido: mientras suena se tiene que ver
entero, sin nada encima y de 200 x 200 píxeles como mínimo. Por eso la tele no se achica más
que eso y nada le pasa por delante cuando está prendida.
El aviso del pie de cada página, con los términos de YouTube y la política de privacidad de
Google, también es una de esas reglas.

Si el tema tiene su propio archivo no hay video, así que tampoco hay tele (clase `sin-tele`): en
ese hueco, y solo ahí, van cosas del cuarto. En la pieza, un radiograbador con el casete del
disco; en la sala de ensayo, un grabador de cinta con el tema anotado; en la terraza, una
portátil, un farol y medialunas; en el living, un teléfono, flores y una lámpara de lava; en
«Solo la tapa», dos parlantes. Lo demás no cambia de lugar ni de foto. Con un tema de video la
tele vuelve antes de que empiece a sonar: lo decide `elegirMueble`, en `sala.js`.

Para volver a sacar las fotos después de tocar un modelo:

```bash
node tools/estudio/revelar.js                  # todas: unos veinte minutos
node tools/estudio/revelar.js mesa-pieza       # solo esa
node tools/estudio/revelar.js adorno-pieza     # lo que va en el lugar de la tele, en la pieza
node tools/estudio/revelar.js compartir        # la imagen de la portada, en img/compartir.jpg
node tools/estudio/revelar.js mesa-disco-blanco mesa-disco-negro mesa-banda-blanco mesa-banda-negro
                                               # las mesas de los enlaces, en tools/enlaces
node tools/estudio/revelar.js --prueba mesa-pieza   # chica y rápida, en la carpeta temporal
```

Usa el Edge o el Chrome instalado, con placa de video. No hace falta para correr el sitio.

Lo que va en el lugar de la tele está en `tools/estudio/adornos.js`. Encima de esas fotos se
mueven los parlantes, las luces, las cintas, las agujas, la llama y la lava: si una cosa cambia de
lugar, `revelar.js` escribe dónde quedó cada parte, y esos números van en `MARCAS`, en
`escenas.js`.

WhatsApp y las redes guardan la imagen de la portada. Si algún día se cambia, conviene
publicarla con otro nombre y corregir `og:image` en los tres HTML: así no aparece la vieja.

Para sumar un lugar:

1. En `tools/estudio/`, el cuarto y su hoja en blanco en `cuartos.js`, los detalles argentinos
   que van al lado en `argentina.js`, la mesa y sus luces en `mesa.js`, la tele en `teles.js` y lo
   que va en su lugar en `adornos.js`. Se suma a `lista.mjs` y se sacan las fotos.
2. En `escenas.js`, su entrada en `ESCENAS`: `pintar` para lo que lleva de la banda, `vivo`
   para lo que se mueve y `hoja` para la letra de los temas.
3. En `sala.css`, la luz sobre la funda, la sombra del brazo y el papel de la hoja grande en
   `.sala[data-lugar="..."]`. En `brazo.js`, la luz y lo que se refleja en el brazo, en `CUARTOS`.
4. Una captura de la sala sin los controles, de 960x540, en
   `img/sala/lugar-<id>.webp`: es la miniatura de la portada.

## La sección de historia

Cada artista tiene `ficha` (origen, años en actividad, integrantes), `historia`
(un array de párrafos), `curiosidades` (objetos con `titulo` y `texto`) y
`galeria`. Se renderizan en la página de la banda, arriba de la discografía, y cada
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
