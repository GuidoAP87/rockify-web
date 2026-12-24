# -*- coding: utf-8 -*-
"""Dibuja el logo: las Malvinas en el centro de un vinilo. La costa se va volviendo surco.

    python tools/logo.py

Escribe en img/:
    logo.svg          el del menú: pocos surcos y gruesos, para que se lea en chico
    logo-grande.svg   con todos los surcos
    icono.svg         el de la pestaña: solo las dos islas grandes
    icono-32.png      lo mismo, para los navegadores que no usan SVG
    icono-180.png     el que queda al guardar el sitio en la pantalla del celular

Contorno: Instituto Geográfico Nacional de la República Argentina, capa «Departamento» (Islas del
Atlántico Sur), simplificado. Es de uso libre (Ley 27.275). Necesita Pillow y numpy.
"""
import os
import numpy as np
from PIL import Image, ImageDraw

IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
DISCO, PAPEL, SOL, CELESTE = '#141116', '#f6f1e7', '#ffc72c', '#75aadb'

# Milésimos de grado de latitud desde el medio de las islas (59,41° O, 51,795° S), con x hacia
# el este y y hacia el sur. De la más grande a la más chica: Soledad, Gran Malvina, San José...
CONTORNO = [
    "291,-549 313,-519 367,-492 457,-461 511,-495 621,-476 668,-416 678,-380 661,-340 622,-352 "
     "591,-339 577,-394 504,-356 551,-366 584,-308 601,-328 619,-291 596,-248 636,-229 692,-247 "
     "723,-221 718,-259 686,-266 695,-304 666,-274 643,-284 693,-365 698,-405 729,-413 865,-413 "
     "904,-430 933,-417 975,-316 1019,-291 950,-286 1018,-269 1004,-249 899,-255 876,-289 "
     "834,-300 851,-259 815,-270 774,-243 830,-225 835,-204 886,-208 1006,-178 1024,-158 "
     "1004,-133 921,-108 1007,-100 991,-121 1047,-112 988,-77 908,-60 961,-56 894,-40 841,-39 "
     "830,-23 692,-47 742,-9 805,-6 698,7 769,20 701,56 696,80 623,105 521,106 419,96 402,105 "
     "295,47 285,3 257,61 309,87 390,167 423,157 480,169 509,221 455,232 473,295 468,342 443,328 "
     "454,299 408,250 370,240 335,262 298,322 284,267 262,302 244,226 226,245 186,208 88,212 "
     "137,233 122,257 192,284 157,300 207,323 178,327 158,364 238,348 189,403 231,404 216,440 "
     "127,410 117,431 100,379 71,345 38,366 28,324 17,363 -27,333 -23,365 6,387 -32,429 20,410 "
     "14,436 42,459 16,524 61,554 29,564 -3,515 -55,508 -42,492 -69,452 -108,464 -101,417 "
     "-136,415 -133,379 -195,337 -174,303 -121,325 -98,261 -140,225 -116,190 -72,169 -127,156 "
     "-112,109 -55,143 -28,52 -3,25 16,55 43,-10 53,16 67,-32 110,-73 142,-61 155,-86 219,-105 "
     "238,-20 224,32 248,29 258,-14 255,-118 189,-180 143,-210 184,-266 230,-193 235,-238 "
     "214,-278 242,-297 197,-326 170,-324 190,-384 223,-362 249,-408 330,-412 341,-441 279,-527",
    "32,-436 106,-404 117,-380 72,-364 85,-319 41,-258 12,-188 -19,-161 -41,-180 -80,-147 "
     "-135,-42 -209,18 -263,103 -279,169 -313,171 -368,210 -374,166 -397,174 -418,147 -427,213 "
     "-544,216 -530,296 -569,357 -621,350 -654,367 -688,354 -701,321 -729,338 -669,377 -677,409 "
     "-769,464 -796,416 -777,406 -808,335 -838,315 -893,323 -817,388 -860,394 -902,330 -951,312 "
     "-981,266 -1013,278 -1010,219 -977,249 -897,247 -826,223 -873,207 -887,160 -800,170 -779,223 "
     "-781,180 -688,209 -718,189 -644,173 -611,131 -701,159 -644,82 -660,24 -642,-17 -627,-3 "
     "-596,-29 -601,44 -584,75 -550,19 -568,10 -524,-26 -491,-15 -478,-89 -519,-98 -538,-75 "
     "-561,-99 -599,-81 -597,-53 -639,-24 -705,-16 -718,5 -774,-105 -769,-127 -704,-89 -635,-98 "
     "-592,-124 -543,-114 -498,-134 -470,-103 -391,-90 -427,-124 -474,-125 -509,-186 -546,-192 "
     "-560,-219 -597,-218 -667,-263 -663,-304 -613,-290 -602,-308 -647,-357 -687,-343 -733,-355 "
     "-774,-438 -689,-421 -616,-375 -598,-351 -516,-301 -433,-290 -416,-311 -354,-321 -375,-341 "
     "-422,-344 -397,-407 -371,-414 -373,-377 -334,-404 -288,-382 -198,-375 -261,-360 -244,-336 "
     "-101,-361 -59,-401 -82,-355 -119,-347 -70,-317 -23,-337 7,-374 -40,-389 -15,-410 -27,-438",
    "-901,-32 -919,155 -984,195 -1069,77 -1023,31 -1002,-16 -973,-11 -960,21 -1002,79 -952,67 "
     "-916,17 -931,-15",
    "-530,-525 -519,-495 -463,-479 -422,-492 -393,-462 -438,-393 -487,-399 -527,-381 -541,-425 "
     "-513,-455 -481,-432 -480,-404 -445,-407 -442,-435 -483,-447 -514,-487 -540,-490 -563,-534",
    "-195,-527 -110,-526 -118,-490 -94,-485 -83,-518 -50,-519 -8,-460 -30,-448 -109,-451 "
     "-128,-488 -191,-492 -265,-531 -231,-546",
    "595,201 582,233 607,270 603,307 545,264 531,234 571,195",
    "-224,377 -179,373 -169,451 -217,458 -205,399",
    "-1132,26 -1133,84 -1169,65 -1199,29",
    "-313,-468 -322,-439 -389,-479 -342,-511",
    "-173,520 -213,556 -217,588 -252,565 -217,547 -219,523",
    "336,431 293,448 250,448 323,427",
    "-1151,-97 -1172,-55 -1167,-31 -1185,-102",
    "-192,-448 -207,-423 -223,-454 -230,-473",
    "-725,-545 -680,-489 -726,-505 -740,-525",
]
ISLAS = [np.array([[float(v) for v in p.split(',')] for p in isla.split()]) for isla in CONTORNO]


def simplificar(isla, minimo):
    """Saca de a uno el vértice que menos cambia la forma (Visvalingam)."""
    p = [tuple(v) for v in isla]
    while len(p) > 4:
        areas = [abs((p[i][0] - p[i-1][0]) * (p[(i+1) % len(p)][1] - p[i-1][1])
                     - (p[(i+1) % len(p)][0] - p[i-1][0]) * (p[i][1] - p[i-1][1])) / 2 for i in range(len(p))]
        menor = min(range(len(p)), key=areas.__getitem__)
        if areas[menor] > minimo:
            break
        p.pop(menor)
    return np.array(p)


def islas(escala, detalle, cuantas, corrido):
    """Las islas en el lienzo de 200 x 200. detalle: el triángulo más chico que se conserva.
    corrido: cuánto se mueven para que el centro del disco caiga en el estrecho de San Carlos."""
    return [simplificar(i, detalle) * escala / 1000 + 100 + np.array(corrido) for i in ISLAS[:cuantas]]


def distancia(tierra, x, y):
    """Cuánto falta hasta la costa; adentro es negativa."""
    d, adentro = np.full(x.shape, 1e9), np.zeros(x.shape, bool)
    for isla in tierra:
        for (ax, ay), (bx, by) in zip(np.roll(isla, 1, 0), isla):
            dx, dy = bx - ax, by - ay
            t = np.clip(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1)
            d = np.minimum(d, np.hypot(x - ax - dx * t, y - ay - dy * t))
            if ay != by:
                adentro ^= ((ay > y) != (by > y)) & (x < (bx - ax) * (y - ay) / (by - ay) + ax)
    return np.where(adentro, -d, d)


def curva(f, paso):
    """La línea donde f vale 0, como listas de puntos (marching squares)."""
    lados = {1: 'IA', 2: 'AD', 3: 'ID', 4: 'RD', 5: 'IRAD', 6: 'RA', 7: 'IR', 8: 'RI', 9: 'RA', 10: 'RDIA',
             11: 'RD', 12: 'ID', 13: 'AD', 14: 'IA'}
    sigue = {}
    alto, ancho = f.shape
    for j in range(alto - 1):
        for i in range(ancho - 1):
            a, b, c, d = f[j, i], f[j, i+1], f[j+1, i+1], f[j+1, i]
            caso = 8 * (a > 0) + 4 * (b > 0) + 2 * (c > 0) + (d > 0)
            if caso in (0, 15):
                continue
            punto = {'R': ('h', j, i, i + a / (a - b), j) if (a > 0) != (b > 0) else None,
                     'A': ('h', j+1, i, i + d / (d - c), j + 1) if (d > 0) != (c > 0) else None,
                     'I': ('v', j, i, i, j + a / (a - d)) if (a > 0) != (d > 0) else None,
                     'D': ('v', j, i+1, i + 1, j + b / (b - c)) if (b > 0) != (c > 0) else None}
            for p, q in zip(lados[caso][::2], lados[caso][1::2]):
                p, q = punto[p], punto[q]
                sigue.setdefault(p[:3], [p[3:], []])[1].append(q[:3])
                sigue.setdefault(q[:3], [q[3:], []])[1].append(p[:3])
    lineas = []
    while sigue:
        clave = next(iter(sigue))
        linea = []
        while clave in sigue:
            punto, vecinos = sigue.pop(clave)
            linea.append((punto[0] * paso, punto[1] * paso))
            clave = next((v for v in vecinos if v in sigue), None)
        if len(linea) > 12:
            lineas.append(linea)
    return lineas


def surcos(tierra, cuantos, grueso, borde):
    """[(puntos, grosor, opacidad, orden)], repartidos parejo entre la costa y el borde del disco. Cada uno
    está siempre a la misma fracción del camino, así que nunca se cruzan: el primero copia la costa y el
    último ya es casi un círculo."""
    paso = 200 / 240
    x, y = np.meshgrid(np.arange(241) * paso, np.arange(241) * paso)
    a_la_costa, al_borde = distancia(tierra, x, y), borde - np.hypot(x - 100, y - 100)
    lista = []
    for i in range(cuantos):
        t = (i + 1) / (cuantos + 1)
        lineas = curva((1 - t) * a_la_costa - t * al_borde, paso)
        lista.append((max(lineas, key=len), grueso * (1 - .22 * t), 1 - .45 * t, i))
    return lista


def trazo(puntos, cada=1):
    num = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
    return 'M' + 'L'.join(f'{num(x)} {num(y)}' for x, y in list(puntos)[::cada]) + 'Z'


def armar(escala, detalle, cuantas, aro, corrido=(0, 0), color_aro=PAPEL, cuantos=0, grueso=0, sol=0):
    """Las piezas del dibujo, en orden: ('circulo', r, color) | ('aro', r, ancho, color) | ('linea', ...) | ('isla', ...)"""
    tierra = islas(escala, detalle, cuantas, corrido)
    piezas = [('circulo', 99, DISCO), ('aro', 98 - aro / 2, aro, color_aro)]
    if cuantos:
        piezas += [('linea', *s) for s in surcos(tierra, cuantos, grueso, 98 - aro)]
    piezas += [('isla', i) for i in tierra]
    if sol:
        piezas += [('circulo', sol * 1.55, DISCO), ('circulo', sol, SOL)]
    return piezas


def svg(piezas, olas=False):
    """olas: al cargar la página, los surcos salen una vez de la costa hacia afuera."""
    o = []
    for tipo, *p in piezas:
        if tipo == 'circulo':
            o.append(f'<circle cx="100" cy="100" r="{p[0]:g}" fill="{p[1]}"/>')
        elif tipo == 'aro':
            o.append(f'<circle cx="100" cy="100" r="{p[0]:g}" fill="none" stroke="{p[2]}" stroke-width="{p[1]:g}"/>')
        elif tipo == 'linea':
            clase = f' class="o" style="animation-delay:{p[3] * .16 + .1:.2f}s"' if olas else ''
            o.append(f'<path{clase} fill="none" stroke="{CELESTE}" stroke-width="{p[1]:.2g}" stroke-opacity="{p[2]:.2g}" '
                     f'stroke-linejoin="round" d="{trazo(p[0], 2)}"/>')
    tierra = ''.join(trazo(p[0]) for tipo, *p in piezas if tipo == 'isla')
    corte = len(o) - sum(1 for tipo, *_ in piezas[2:] if tipo == 'circulo')
    o.insert(corte, f'<path fill="{PAPEL}" d="{tierra}"/>')
    estilo = ('<style>.o{transform-origin:50% 50%}@media (prefers-reduced-motion:no-preference){.o{animation:ola .9s cubic-bezier'
              '(.2,.7,.3,1) both}}@keyframes ola{0%{opacity:0;transform:scale(.82)}}</style>') if olas else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">{estilo}{"".join(o)}</svg>\n'


def png(piezas, lado, fondo=None, margen=0):
    s = 8
    n = lado * s
    im = Image.new('RGBA', (n, n), fondo or (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    k = (n - 2 * margen * n) / 200
    e = lambda v: margen * n + v * k
    for tipo, *p in piezas:
        if tipo == 'circulo':
            d.ellipse([e(100 - p[0]), e(100 - p[0]), e(100 + p[0]), e(100 + p[0])], fill=p[1])
        elif tipo == 'aro':
            r = p[0] + p[1] / 2
            d.ellipse([e(100 - r), e(100 - r), e(100 + r), e(100 + r)], outline=p[2], width=round(p[1] * k))
        elif tipo == 'linea':
            mezcla = tuple(round(int(CELESTE[i:i+2], 16) * p[2] + int(DISCO[i:i+2], 16) * (1 - p[2])) for i in (1, 3, 5))
            puntos = [(e(x), e(y)) for x, y in p[0]]
            d.line(puntos + puntos[:2], fill=mezcla, width=round(p[1] * k), joint='curve')
        else:
            d.polygon([(e(x), e(y)) for x, y in p[0]], fill=PAPEL)
    return im.resize((lado, lado), Image.LANCZOS)


if __name__ == '__main__':
    menu = armar(escala=72, detalle=2000, cuantas=2, corrido=(1.5, 3.8), aro=9, cuantos=2, grueso=4.4, sol=6)
    grande = armar(escala=54, detalle=800, cuantas=12, corrido=(2, 3.6), aro=8.5, cuantos=7, grueso=2.7, sol=4.6)
    icono = armar(escala=74, detalle=3600, cuantas=2, corrido=(-1, -1), aro=15, color_aro=CELESTE)
    for nombre, dibujo in (('logo.svg', svg(menu, olas=True)), ('logo-grande.svg', svg(grande)), ('icono.svg', svg(icono))):
        with open(os.path.join(IMG, nombre), 'w', encoding='utf8', newline='\n') as f:
            f.write(dibujo)
        print(nombre, len(dibujo) // 1024, 'KB')
    png(icono, 32).save(os.path.join(IMG, 'icono-32.png'), optimize=True)
    png(menu, 180, fondo=DISCO, margen=.06).convert('RGB').save(os.path.join(IMG, 'icono-180.png'), optimize=True)
