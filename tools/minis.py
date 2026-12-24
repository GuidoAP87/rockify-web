# -*- coding: utf-8 -*-
"""Genera img/mini/: la tapa chica de cada disco para la lista de canciones del
buscador, y lomos.json, con el color del lomo de cada uno.

Hace solo las que faltan o cambiaron, y borra las de los discos que ya no están:

    python tools/minis.py

Necesita Pillow.
"""
import colorsys
import json
import os
from PIL import Image, ImageOps

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, 'img', 'mini')
LADO = 112              # se ve a 52 px; alcanza para pantallas de doble densidad


def lomo(im):
    """El color que más se nota de la tapa, llevado a un brillo que se vea sobre negro."""
    chica = im.resize((48, 48), Image.LANCZOS).quantize(8, kmeans=2).convert('RGB')
    mejor, puntos = (120, 120, 120), -1
    for cuantos, rgb in chica.getcolors():
        h, l, s = colorsys.rgb_to_hls(*(c / 255 for c in rgb))
        valor = cuantos * (.25 + s * (1 - abs(2 * l - 1)) * 3 + (.5 if l > .8 else 0))
        if valor > puntos:
            mejor, puntos = rgb, valor
    h, l, s = colorsys.rgb_to_hls(*(c / 255 for c in mejor))
    r, g, b = colorsys.hls_to_rgb(h, min(max(l, .34), .86), min(s, .82))
    return '#%02x%02x%02x' % tuple(round(c * 255) for c in (r, g, b))


def main():
    with open(os.path.join(RAIZ, 'data', 'artists.json'), encoding='utf-8') as f:
        bandas = json.load(f)
    archivo = os.path.join(SALIDA, 'lomos.json')
    antes = {}
    if os.path.exists(archivo):
        with open(archivo, encoding='utf-8') as f:
            antes = json.load(f)

    lomos, usadas, nuevas = {}, set(), 0
    for banda in bandas:
        for disco in banda['discography']:
            tapa = disco['cover']
            origen = os.path.join(RAIZ, *tapa.split('/'))
            # img/Charly/clics.jpg -> img/mini/Charly/clics.webp
            mini = os.path.join(SALIDA, *os.path.splitext(tapa)[0].split('/')[1:]) + '.webp'
            if not os.path.exists(origen):
                print('falta la tapa', tapa)
                continue
            usadas.add(os.path.normcase(mini))
            if tapa in antes and os.path.exists(mini) and os.path.getmtime(mini) >= os.path.getmtime(origen):
                lomos[tapa] = antes[tapa]
                continue
            im = ImageOps.fit(Image.open(origen).convert('RGB'), (LADO, LADO), Image.LANCZOS)
            os.makedirs(os.path.dirname(mini), exist_ok=True)
            im.save(mini, quality=74, method=6)
            lomos[tapa] = lomo(im)
            nuevas += 1

    os.makedirs(SALIDA, exist_ok=True)
    with open(archivo, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(lomos, f, ensure_ascii=False, separators=(',', ':'))

    sobran = 0
    for carpeta, _, archivos in os.walk(SALIDA):
        for a in archivos:
            ruta = os.path.join(carpeta, a)
            if a.endswith('.webp') and os.path.normcase(ruta) not in usadas:
                os.remove(ruta)
                sobran += 1
    print(f'{len(lomos)} discos: {nuevas} miniaturas nuevas, {sobran} borradas')


if __name__ == '__main__':
    main()
