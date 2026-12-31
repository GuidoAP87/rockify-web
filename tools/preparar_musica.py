# -*- coding: utf-8 -*-
"""Prepara los temas que ya están en archivos en esta PC y arma data/catalog.json.

En lista.txt va, en cada línea, un archivo de audio o una carpeta entera (lo que tiene su propia
línea no se repite). Si el archivo no dice bien de quién es, se aclara al lado:

    C:/Musica/Mi banda
    C:/Musica/ensayo 3.wav | Mi banda - Mi tema

Si un disco entero está en un solo archivo, van la banda, el disco y dónde empieza cada tema
(y, si hace falta, dónde termina el último). Los nombres y la tapa salen de Rockify:

    C:/Musica/disco.mp3 | Mi banda - Mi disco | 0:00 4:38.2 8:48.5 12:10

Con 4:38.2-8:40 el tema termina ahí, para saltear lo que hay hasta el siguiente. Si el archivo
trae otros temas que el disco de Rockify van también los nombres. Y si el disco no está en
Rockify, además, el año al lado; su tapa es assets/music/{banda}/{disco}/cover.jpg:

    C:/Musica/disco.mp3 | Mi banda - Mi disco (1985) | 0:00 Mi tema / 4:38.2 Mi otro tema / 8:48.5

También sirve para recortar un solo tema, si el archivo trae algo más:

    C:/Musica/video.mp3 | Mi banda - Mi disco | 0:34-4:10 Mi tema

Con un guion adelante, un archivo no se usa aunque esté en una de las carpetas:

    - C:/Musica/entrevista.mp3

Por cada tema deja:

    assets/music/{banda}/{disco}/{tema}.mp3     192 kbps, en -14 LUFS y con el nombre limpio
    assets/music/{banda}/{disco}/{tema}.webp    la tapa, de 600 x 600

(si no se sabe de qué disco es, en assets/music/{banda}/) y anota en data/catalog.json todo lo
que haya en assets/music/. Con eso suenan en Rockify al abrirlo en esta PC (tools/abrir.js):

    python tools/preparar_musica.py               # hace los que faltan o cambiaron
    python tools/preparar_musica.py --revisar     # solo muestra qué haría

No baja nada de internet. Necesita ffmpeg.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import unicodedata
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
LISTA = RAIZ / 'lista.txt'
HECHOS = RAIZ / 'procesados.txt'
CATALOGO = RAIZ / 'data' / 'catalog.json'
# La carpeta de los temas está escrita una sola vez, en tools/abrir.js
MUSICA = RAIZ / re.search(r'''^const AUDIO_BASE_URL = (['"])(.+)\1''', (RAIZ / 'tools' / 'abrir.js').read_text(encoding='utf-8'), re.M)[2]

AUDIOS = {'.mp3', '.m4a', '.aac', '.flac', '.wav', '.ogg', '.opus', '.wma', '.aif', '.aiff'}
FOTOS = ('.jpg', '.jpeg', '.png', '.webp')
LUFS = -14              # el volumen al que quedan todos
PICO = -1.5              # el pico más alto, en dBTP: deja lugar para lo que agrega el mp3
GOLPES = 6               # lo más que baja el limitador, en dB
LADO = 600
LARGO = 20 * 60          # si dura más y no es un tema de Rockify, debe ser un disco entero

EJEMPLO = """\
# Los temas para preparar, uno por línea: un archivo de audio o una carpeta entera.
# Si el archivo no dice bien de quién es, se aclara al lado con | Banda - Tema
# (en una carpeta alcanza con | Banda). Lo que empieza con # no se lee.
#
#   C:\\Musica\\Mi banda
#   C:\\Musica\\ensayo 3.wav | Mi banda - Mi tema
#
# Un disco entero en un solo archivo, con dónde empieza cada tema (y dónde termina el último):
#
#   C:\\Musica\\disco.mp3 | Mi banda - Mi disco | 0:00 4:38.2 8:48.5 12:10

"""


# ---------------------------------------------------------------- los nombres

# Lo que nunca es parte del título, y lo que sobra solo si no hay nada más entre los paréntesis:
# "(Letra)" se va, "(Letra de Spinetta)" se queda
NUNCA = re.compile(r'\b(?:official|oficial|video ?clip|v[ií]deo|visuali[sz]er|full ?hd|u?hd|hq|[48]k|\d{3,4}p'
                   r'|remaster(?:ed|izad[oa])?)\b', re.I)
SOLO = re.compile(r'\b(?:audio|m[uú]sic(?:al)?|clip|lyrics?|letras?|subtitulad[oa]|full|explicit)\b', re.I)
NEXO = re.compile(r'\b(?:con|en|de|y|with|and|in|the|versi[oó]n|\d{4})\b', re.I)
PARENTESIS = re.compile(r'([(\[])([^()\[\]]*)([)\]])')
# "... Video Oficial" al final, sin paréntesis
COLA = re.compile(r'\s+(?:official(?: \w+)? (?:video|audio|visuali[sz]er)|(?:video ?clip|video|audio|visuali[sz]er) oficial'
                  r'|lyric video|full hd|hd|hq|4k)$', re.I)


def sobra(texto):
    """Si tiene palabras de más y sin ellas no queda nada. "(En)" y "(versión 1984)" no tienen ninguna."""
    queda = SOLO.sub('', NUNCA.sub('', texto))
    return queda != texto and not re.search(r'\w', NEXO.sub('', queda))


def limpiar(texto):
    """De Música Ligera (Official Video) [HD] -> De Música Ligera"""
    texto = ' '.join((texto if ' ' in texto else texto.replace('_', ' ')).split())
    texto = re.sub(r' [–—] ', ' - ', texto)
    antes = texto

    def grupo(m):
        if sobra(m[2]):
            return ''
        queda = NUNCA.sub('', m[2])                 # (En vivo, video oficial) -> (En vivo)
        return m[0] if queda == m[2] else m[1] + ' '.join(queda.split()).strip(' -/|+&.,') + m[3]

    texto = PARENTESIS.sub(grupo, texto)
    partes = re.split(r'( - | ?\| ?)', texto)       # Tema | Video oficial
    while len(partes) > 1 and (not partes[-1].strip() or sobra(partes[-1])):
        partes = partes[:-2]
    texto = COLA.sub('', ''.join(partes))
    return texto if texto == antes else ' '.join(texto.split()).strip(' -|')


def sin_numero(texto):
    """08 - Fuego, 08. Fuego, 08 Fuego y 1-08 Fuego -> Fuego. No toca "11 y 6" ni "15-5"."""
    return re.sub(r'^(?:(?:\d{1,2}-)?(?:\d{1,3}\s*[-.)]\s+|0\d\s+)|\d{1,2}-\d\d\s+)(?=\S)', '', texto)


def pelar(texto):
    return ''.join(c for c in unicodedata.normalize('NFD', texto) if not unicodedata.combining(c)).lower()


def normalizar(texto):
    return ' '.join(re.sub(r'[^a-z0-9]+', ' ', pelar(texto)).split())


def direccion(texto):
    """El nombre de la carpeta o del archivo, igual que en tools/enlaces/armar.js."""
    texto = pelar(re.sub("['’]", '', re.sub('año', 'anio', texto, flags=re.I)))
    return re.sub(r'[^a-z0-9]+', '-', texto).strip('-')[:80].strip('-') or 'tema'


def tapa_propia(banda, disco):
    """La tapa de un disco que no está en Rockify: el cover.jpg de su carpeta."""
    return (MUSICA / banda / disco / 'cover.jpg').relative_to(RAIZ).as_posix()


def leer_rockify():
    """Las bandas del sitio, con sus temas y sus discos, para escribir los nombres igual."""
    with open(RAIZ / 'data' / 'artists.json', encoding='utf-8') as f:
        datos = json.load(f)
    bandas = {}
    for banda in datos:
        temas, discos = {}, {}
        pagina = banda.get('pagina') or direccion(banda['name'])
        for disco in banda['discography']:          # lo que sumó tools/conectar_r2.js no trae página, y su tapa está en la nube
            disco.setdefault('pagina', direccion(disco['title']))
            if '://' in disco['cover']:
                disco['cover'] = tapa_propia(pagina, disco['pagina'])
        for disco in sorted(banda['discography'], key=lambda d: int(d['year'])):
            discos.setdefault(normalizar(disco['title']), disco)
            discos[normalizar(f"{disco['title']} ({disco['year']})")] = disco
            for tema in disco['songs']:
                titulo = tema['title'] if isinstance(tema, dict) else tema
                temas.setdefault(normalizar(titulo), (titulo, disco))       # el primer disco que lo trae
        ficha = {'nombre': banda['name'], 'pagina': pagina, 'temas': temas, 'discos': discos}
        for nombre in map(normalizar, (banda['name'], *banda.get('alias', ()))):    # "Los Redondos", "El Indio Solari"
            for n in (nombre, re.sub(r'^(los|las|la|el) (?=[a-z]{4})', '', nombre)):
                bandas.setdefault(n, ficha)
    return bandas


def identificar(archivo, etiquetas, aclarado, bandas):
    """La banda, el tema y su disco en Rockify, si está. Sin banda, devuelve None."""
    artista, titulo = limpiar(etiquetas.get('artist', '')), limpiar(etiquetas.get('title', ''))
    if ' - ' in aclarado:
        banda, tema = aclarado.split(' - ', 1)
    elif not aclarado and artista and titulo and (normalizar(artista) in bandas or ' - ' not in titulo):
        banda, tema = artista, titulo
    else:
        # "Intoxicados - 08 Fuego", en el título o en el nombre del archivo
        textos = [t for t in (sin_numero(titulo), sin_numero(limpiar(archivo.stem))) if t]
        banda, tema = next((t.split(' - ', 1) for t in textos if ' - ' in t), (None, textos[0]))
        if aclarado:
            tema = tema if banda and normalizar(banda) == normalizar(aclarado) else textos[0]
            banda = aclarado
        elif not banda:
            banda = artista or next((p for p in reversed(archivo.parts) if normalizar(p) in bandas), None)
    if not banda:
        return None

    banda, tema = banda.strip(), tema.strip()
    antes, _, despues = tema.partition(' - ')       # el título también puede traer la banda: "Intoxicados - Canta"
    if despues and normalizar(antes) == normalizar(banda):
        tema = despues.strip()
    conocida = bandas.get(normalizar(banda))
    if not conocida:
        return banda, sin_numero(tema), None

    # Si el tema está en Rockify se escribe como ahí. A veces el título trae el número o el disco
    temas, discos = conocida['temas'], conocida['discos']
    album = normalizar(limpiar(etiquetas.get('album', '')))
    if normalizar(tema) not in temas:
        final = re.search(r'\s*[(\[]([^()\[\]]+)[)\]]$', tema)
        if final and normalizar(final[1]) in discos:
            tema, album = tema[:final.start()], normalizar(final[1])
    for intento in (tema, sin_numero(tema), re.sub(r'^\d{1,3}\s+', '', tema)):
        if normalizar(intento) in temas:
            tema, disco = temas[normalizar(intento)]
            return conocida['nombre'], tema, discos.get(album, disco)
    return conocida['nombre'], sin_numero(tema), discos.get(album)


def segundos(tiempo):
    """1:02:03.5 -> 3723.5"""
    total = 0
    for parte in tiempo.split(':'):
        total = total * 60 + float(parte)
    return total


def reloj(s):
    return 'hasta el final' if s is None else f'a {int(s // 60)}:{s % 60:04.1f}'


def lugares(disco):
    """Los temas del disco y en qué lugar va cada uno."""
    titulos = [t['title'] if isinstance(t, dict) else t for t in disco['songs']]
    return titulos, {normalizar(t): n for n, t in reversed([*enumerate(titulos, 1)])}


def partir(aclarado, tiempos, bandas):
    """Los temas de un disco que está en un solo archivo, con dónde empieza y termina cada uno."""
    nombre, _, titulo = aclarado.partition(' - ')
    banda = bandas.get(normalizar(nombre), {'nombre': nombre, 'pagina': direccion(nombre), 'discos': {}})
    disco = banda['discos'].get(normalizar(titulo))
    solos = re.fullmatch(r'[\d:.\s-]+', tiempos)     # solo tiempos, sin nombres
    marcas = [m.strip().partition(' ') for m in (tiempos.split() if solos else tiempos.split(' / '))]
    nombres = [n.strip() for _, _, n in marcas if n]
    if nombres and not disco:                       # no está en Rockify: su tapa es el cover.jpg de su carpeta
        titulo, anio = re.fullmatch(r'(.*?)(?: \((\d{4})\))?', titulo).groups()
        disco = {'title': titulo, 'year': int(anio) if anio else None, 'pagina': direccion(titulo), 'songs': nombres,
                 'cover': tapa_propia(banda['pagina'], direccion(titulo))}
    if not disco:
        raise RuntimeError(f'"{aclarado}" no está en Rockify: hay que anotar también el nombre de cada tema')
    titulos, lugar = lugares(disco)
    # con nombres, puede traer temas de menos o de más que el de Rockify
    temas = [titulos[lugar[normalizar(n)] - 1] if normalizar(n) in lugar else n for n in nombres] or titulos
    marcas = [[segundos(t) for t in m.split('-')] for m, _, _ in marcas]
    orden = [t for m in marcas for t in m]
    if len(marcas) not in (len(temas), len(temas) + 1) or orden != sorted(set(orden)):
        raise RuntimeError(f'"{disco["title"]}" tiene {len(temas)} temas, y los tiempos tienen que ser '
                           f'{len(temas)} (o {len(temas) + 1}, con el final) y en orden')
    veces, pedidos, ultimo = Counter(), [], len(titulos)
    for n, (tema, marca, sigue) in enumerate(zip(temas, marcas, marcas[1:] + [[None]]), 1):
        veces[tema] += 1                            # dos con el mismo nombre: el segundo lleva (2), como en el sitio
        suyos = [i for i, t in enumerate(titulos, 1) if normalizar(t) == normalizar(tema)][veces[tema] - 1:]
        numero = (suyos[0] if suyos else None) if nombres else n
        if not numero:                              # el que no está en el disco va después del último
            numero = ultimo = ultimo + 1
        tema += f' ({veces[tema]})' if veces[tema] > 1 else ''
        pedidos.append({'banda': banda['nombre'], 'tema': tema, 'disco': disco, 'numero': numero,
                        'tramo': (marca[0], marca[1] if len(marca) > 1 else sigue[0]),
                        'baja': 0.5 if len(marca) > 1 else 0.01,
                        'salida': f"{banda['pagina']}/{disco['pagina']}/{direccion(tema)}"})
    return pedidos


# ---------------------------------------------------------------- ffmpeg

def correr(programa, *opciones):
    r = subprocess.run([programa, '-hide_banner', *map(str, opciones)], capture_output=True,
                       stdin=subprocess.DEVNULL, encoding='utf-8', errors='replace')
    if r.returncode:
        raise RuntimeError((r.stderr.strip().splitlines() or [f'{programa} no pudo'])[-1])
    return r


def mirar(archivo):
    """Cuánto dura, qué dicen sus etiquetas y si trae una foto adentro."""
    try:
        datos = json.loads(correr('ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', archivo).stdout)
    except RuntimeError:
        raise RuntimeError('está roto o no es un audio') from None
    audio = next((s for s in datos['streams'] if s['codec_type'] == 'audio'), None)
    if not audio:
        raise RuntimeError('no tiene audio')
    etiquetas = {k.lower(): v for t in (audio, datos['format']) for k, v in t.get('tags', {}).items()}
    return {'duracion': float(datos['format'].get('duration') or 0), 'etiquetas': etiquetas,
            'foto': any(s['codec_type'] == 'video' for s in datos['streams'])}


def medir(*opciones):
    """Pasa el tema por el medidor de ffmpeg y devuelve su volumen y su pico."""
    resumen = correr('ffmpeg', '-y', *opciones).stderr.rpartition('Summary:')[2]
    return [float(re.search(rf'\b{dato}:\s+(\S+)', resumen)[1]) for dato in ('I', 'Peak')]


def emparejar(tema, destino):
    """Lleva el tema a LUFS subiéndolo o bajándolo entero: lo que suena bajito sigue sonando bajito.

    Si al subirlo algún golpe se pasa de PICO, un limitador baja solo ese golpe, y nunca más de GOLPES:
    ahí el tema queda un poco por debajo de los demás, pero sin aplastarse.
    """
    entrada, filtro = ['-i', tema['archivo']], 'aformat=channel_layouts=stereo'
    if tema['tramo']:
        # Salta hasta un segundo antes y descarta ese segundo: el mp3 necesita arrancar un poco antes para decodificar bien
        desde, hasta = tema['tramo']
        salto = max(0, desde - 1)
        entrada = ['-ss', salto, *(['-to', hasta] if hasta else []), *entrada]
        # y entra y sale en 10 milésimas, para que no haga clic si el corte cae donde hay sonido. Si después
        # viene algo que no es del tema, baja en medio segundo
        filtro += f',atrim=start={desde - salto:.3f},asetpts=PTS-STARTPTS,afade=d=0.01'
        filtro += f",afade=t=out:st={hasta - desde - tema['baja']:.3f}:d={tema['baja']}" if hasta else ''
    entrada += ['-map', '0:a:0', '-af']
    medidor = ',ebur128=peak=true:framelog=quiet'
    antes, pico = medir(*entrada, filtro + medidor, '-f', 'null', '-')
    if antes <= -70:
        raise RuntimeError('está en silencio')
    etiquetas = {'title': tema['tema'], 'artist': tema['banda'], 'album': tema['disco'] and tema['disco']['title'],
                 'track': tema['numero'], 'date': tema['disco'] and tema['disco']['year']}
    tope = PICO + GOLPES - pico
    subir = min(LUFS - antes, tope)
    for _ in range(3):                              # el limitador le quita algo de volumen: se compensa y se repite
        final = f'{filtro},volume={subir:.2f}dB'
        if pico + subir > PICO:
            final += f',aresample=192000,alimiter=limit={10 ** (PICO / 20):.4f}:level=0:latency=1,aresample=44100'
        ahora, _ = medir(*entrada, final + medidor, '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '192k',
                         '-map_metadata', '-1', '-map_chapters', '-1',
                         *(x for k, v in etiquetas.items() if v for x in ('-metadata', f'{k}={v}')),
                         '-id3v2_version', '3', destino)
        if abs(LUFS - ahora) < 0.2 or subir == tope:
            break
        subir = min(subir + LUFS - ahora, tope)
    return antes, ahora


def buscar_tapa(archivo, trae_foto, disco):
    """La del disco en Rockify, que ya está revisada; si no, la del archivo o la de su carpeta."""
    if disco and (RAIZ / disco['cover']).is_file():
        return RAIZ / disco['cover']
    if trae_foto:
        return archivo
    nombres = {archivo.stem.lower(), 'cover', 'folder', 'front', 'tapa', 'portada'}
    return next((f for f in sorted(archivo.parent.iterdir())
                 if f.suffix.lower() in FOTOS and f.stem.lower() in nombres), None)


def hacer(tema, numero, taller):
    """Arma el mp3 y la tapa en una carpeta temporal y los muda recién cuando están enteros."""
    mp3, webp = taller / f'{numero}.mp3', taller / f'{numero}.webp'
    antes, ahora = emparejar(tema, mp3)
    destino = MUSICA / f"{tema['salida']}.mp3"
    destino.parent.mkdir(parents=True, exist_ok=True)
    nota = ''
    if tema['tapa']:
        try:
            correr('ffmpeg', '-y', '-i', tema['tapa'], '-map', '0:v:0', '-frames:v', '1', '-vf',
                   f'scale={LADO}:{LADO}:force_original_aspect_ratio=increase:flags=lanczos,crop={LADO}:{LADO}',
                   '-pix_fmt', 'yuv420p', '-c:v', 'libwebp', '-quality', '84', webp)
            shutil.move(webp, destino.with_suffix('.webp'))
        except RuntimeError:
            nota = ', la tapa no se pudo leer'
    else:
        nota = ', sin tapa'
    shutil.move(mp3, destino)
    return f'{antes:.1f} -> {ahora:.1f} LUFS{nota}'


# ---------------------------------------------------------------- la lista, lo hecho y el catálogo

def leer_lista(bandas, avisos):
    """Los archivos de lista.txt con lo que se aclaró de cada uno, y los temas de los discos enteros."""
    crudo = LISTA.read_bytes()
    try:
        texto = crudo.decode('utf-8-sig')
    except UnicodeDecodeError:
        texto = crudo.decode('cp1252', 'replace')
    archivos, enteros, fuera = {}, [], []
    for n, linea in enumerate(texto.splitlines(), 1):
        if not linea.strip() or linea.strip().startswith('#'):
            continue
        if linea.strip().startswith('- '):          # no es un tema
            fuera.append((RAIZ / linea.strip()[2:].strip(' "')).resolve())
            continue
        ruta, aclarado, tiempos = ([p.strip() for p in linea.split('|')] + ['', ''])[:3]
        donde = RAIZ / ruta.strip('"')
        if tiempos and donde.is_file():
            try:
                enteros += [{'archivo': donde.resolve(), **p} for p in partir(aclarado, tiempos, bandas)]
            except (RuntimeError, ValueError) as e:
                avisos.append(f'lista.txt, línea {n}: {e}')
            continue
        if donde.is_dir():
            encontrados = sorted(f for f in donde.rglob('*') if f.suffix.lower() in AUDIOS and MUSICA not in f.parents)
        else:
            encontrados = [donde] if donde.is_file() else []
        if not encontrados:
            avisos.append(f'lista.txt, línea {n}: no hay ningún audio en "{ruta}"')
        for f in encontrados:
            if aclarado or f.resolve() not in archivos:
                archivos[f.resolve()] = aclarado
    for archivo in [*fuera, *(tema['archivo'] for tema in enteros)]:    # el disco ya está anotado con sus temas
        archivos.pop(archivo, None)
    return archivos, enteros


def huella(tema):
    """Cambia si cambia el archivo o, en un disco entero, dónde se corta el tema."""
    datos = tema['archivo'].stat()
    return '-'.join(str(x) for x in (datos.st_size, int(datos.st_mtime), *(tema['tramo'] or ())))


def leer_hechos():
    """{salida: (huella, origen)} de lo que ya se hizo."""
    if not HECHOS.exists():
        return {}
    lineas = (l.split('\t') for l in HECHOS.read_text(encoding='utf-8').splitlines() if not l.startswith('#'))
    return {salida: (marca, origen) for marca, salida, origen in (l for l in lineas if len(l) == 3)}


def guardar_hechos(hechos):
    lineas = ['# Lo que ya hizo tools/preparar_musica.py. Para rehacer un tema, borrá su línea']
    lineas += ['\t'.join((marca, salida, origen)) for salida, (marca, origen) in sorted(hechos.items())]
    HECHOS.write_text('\n'.join(lineas) + '\n', encoding='utf-8', newline='\n')


def catalogar(temas):
    """Todo lo que hay en assets/music/, para data/catalog.json, con su ruta desde ahí. Lo demás lo dice el archivo; el año, su disco."""
    def ficha(mp3):
        datos, webp = mirar(mp3), mp3.with_suffix('.webp')
        salida = mp3.relative_to(MUSICA).with_suffix('').as_posix()
        disco = temas[salida]['disco'] if salida in temas else None
        return {
            'id': salida,
            'title': datos['etiquetas'].get('title') or mp3.stem,
            'artist': datos['etiquetas'].get('artist') or mp3.parent.name,
            'album': datos['etiquetas'].get('album'),
            'year': disco and disco['year'],
            'audio_url': mp3.relative_to(MUSICA).as_posix(),
            'cover_url': webp.relative_to(MUSICA).as_posix() if webp.exists() else None,
            'duration': round(datos['duracion']),
        }, int(re.match(r'\d*', datos['etiquetas'].get('track', ''))[0] or 999)

    with ThreadPoolExecutor(8) as grupo:
        fichas = list(grupo.map(ficha, MUSICA.rglob('*.mp3')))
    # por banda y disco, y cada disco en su orden
    fichas.sort(key=lambda f: (normalizar(f[0]['artist']), normalizar(f[0]['album'] or ''), f[1], normalizar(f[0]['title'])))
    fichas = [f for f, _ in fichas]
    CATALOGO.write_text(json.dumps(fichas, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    return fichas


def main():
    opciones = argparse.ArgumentParser(description='Prepara los temas de lista.txt y arma data/catalog.json.')
    opciones.add_argument('--revisar', action='store_true', help='solo muestra qué haría')
    revisar = opciones.parse_args().revisar
    sys.stdout.reconfigure(errors='replace')

    if not (shutil.which('ffmpeg') and shutil.which('ffprobe')):
        sys.exit('Falta ffmpeg. Se instala con este comando y después hay que abrir otra terminal:\n\n'
                 '    winget install --id Gyan.FFmpeg -e')
    if not LISTA.exists():
        LISTA.write_text(EJEMPLO, encoding='utf-8')
        sys.exit('Creé lista.txt. Anotá ahí tus archivos o carpetas y volvé a correr el script.')

    avisos, bandas, hechos = [], leer_rockify(), leer_hechos()
    temas, ya_estaban, repetidos = {}, 0, set()
    origenes, enteros = leer_lista(bandas, avisos)
    cortados = {clave: t['disco']['title'] for t in enteros for clave in (t['salida'], (t['banda'], t['tema']))}
    for archivo in [a for a in origenes if time.time() - a.stat().st_mtime < 15]:
        avisos.append(f'{archivo.name}: se está terminando de guardar. Queda para la próxima')
        del origenes[archivo]

    def probar(archivo):
        try:
            return mirar(archivo)
        except RuntimeError as e:
            return e

    with ThreadPoolExecutor(8) as grupo:
        miradas = list(grupo.map(probar, origenes))
    for (archivo, aclarado), datos in zip(origenes.items(), miradas):
        if isinstance(datos, RuntimeError):
            avisos.append(f'{archivo.name}: {datos}')
            continue
        quien = identificar(archivo, datos['etiquetas'], aclarado, bandas)
        if datos['duracion'] > LARGO and not (quien and quien[2]):
            avisos.append(f"{archivo.name}: dura {datos['duracion'] / 60:.0f} minutos. "
                          'Si es un disco entero, anotalo con dónde empieza cada tema')
            continue
        if not quien:
            avisos.append(f'{archivo.name}: no dice de qué banda es. Aclaralo en lista.txt con | Banda - Tema')
            continue
        banda, tema, disco = quien
        salida = '/'.join([direccion(banda), *([disco['pagina']] if disco else []), direccion(tema)])
        cortado = cortados.get(salida if disco else (banda, tema))
        if cortado:
            avisos.append(f'{archivo.name}: "{tema}" ya está, cortado del disco {cortado}')
            repetidos.add(str(archivo))
            continue
        otro = temas[salida]['archivo'] if salida in temas else hechos.get(salida, ('', ''))[1]
        if otro and str(otro) != str(archivo) and Path(otro).exists():
            avisos.append(f'{archivo.name}: ya hay otro "{tema}" de {banda}. '
                          f'Para tener los dos, aclarale otro nombre: | {banda} - {tema} (En vivo)')
            continue
        temas[salida] = {'archivo': archivo, 'banda': banda, 'tema': tema, 'disco': disco, 'salida': salida,
                         'numero': lugares(disco)[1].get(normalizar(tema)) if disco else None, 'tramo': None,
                         'tapa': buscar_tapa(archivo, datos['foto'], disco)}
    for tema in enteros:
        temas[tema['salida']] = {**tema, 'tapa': buscar_tapa(tema['archivo'], False, tema['disco'])}

    pendientes = []
    for salida, tema in temas.items():
        tema['huella'] = huella(tema)
        if hechos.get(salida, ('',))[0] == tema['huella'] and (MUSICA / f'{salida}.mp3').exists():
            ya_estaban += 1
        else:
            pendientes.append(tema)

    def quitar(viejas):
        for vieja in list(viejas):
            for final in ('.mp3', '.webp'):
                (MUSICA / f'{vieja}{final}').unlink(missing_ok=True)
            del hechos[vieja]

    listos = 0
    if revisar:
        listos = len(pendientes)
        for tema in pendientes:
            tramo = f", {reloj(tema['tramo'][0]).replace('a ', 'de ')} {reloj(tema['tramo'][1])}" if tema['tramo'] else ''
            print(f"{tema['banda']} - {tema['tema']}  <-  {tema['archivo'].name}{tramo}"
                  f"{'' if tema['tapa'] else '  (sin tapa)'}")
    else:
        quitar(s for s, (_, o) in hechos.items() if o in repetidos)     # la suelta que ahora está en su disco
        with tempfile.TemporaryDirectory() as taller:
            grupo = ThreadPoolExecutor(max(1, min(4, os.cpu_count() // 2)))
            tareas = {grupo.submit(hacer, tema, n, Path(taller)): tema for n, tema in enumerate(pendientes)}
            try:
                for n, tarea in enumerate(as_completed(tareas), 1):
                    tema = tareas[tarea]
                    try:
                        como = tarea.result()
                    except RuntimeError as e:
                        avisos.append(f"{tema['archivo'].name}: {e}")
                        continue
                    print(f"[{n}/{len(pendientes)}] {tema['banda']} - {tema['tema']}  ({como})", flush=True)
                    # Si antes había quedado con otro nombre, el viejo sobra
                    quitar(s for s, (_, o) in hechos.items() if o == str(tema['archivo']) and s not in temas)
                    hechos[tema['salida']] = (tema['huella'], str(tema['archivo']))
                    listos += 1
            finally:
                grupo.shutdown(cancel_futures=True)         # con Ctrl+C no sigue, y lo hecho queda anotado
                guardar_hechos(hechos)

    print(f"\n{'Para hacer' if revisar else 'Hechos ahora'}: {listos}. Ya estaban: {ya_estaban}.")
    if not revisar:
        print(f'En data/catalog.json: {len(catalogar(temas))}.')
    for aviso in avisos:
        print('  !', aviso)
    return 1 if avisos else 0


if __name__ == '__main__':
    sys.exit(main())
