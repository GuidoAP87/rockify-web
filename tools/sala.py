# -*- coding: utf-8 -*-
"""Genera img/sala/: el vinilo, su brillo, el plato y la perilla del tocadiscos.

Son dibujos que en CSS piden degradados conicos. La placa de video tarda en
prepararlos y la primera vez congelaban la sala mas de un segundo; como
imagenes no frenan nada. Necesita Pillow y numpy.
"""
import os
import numpy as np
from PIL import Image

SALIDA = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'img', 'sala')
S = 3                    # supersampling


def grilla(lado):
    """Distancia al centro (0 a 1 en el borde) y angulo en grados, desde arriba y en sentido horario."""
    n = lado * S
    eje = (np.arange(n) + .5) / n * 2 - 1
    x, y = np.meshgrid(eje, eje)
    return np.hypot(x, y), np.degrees(np.arctan2(x, -y)) % 360


def hexa(c):
    return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)


def guardar(nombre, rgb, alfa, lado):
    rgba = np.dstack([np.clip(rgb, 0, 255), np.clip(alfa, 0, 1) * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA').resize((lado, lado), Image.LANCZOS)
    ruta = os.path.join(SALIDA, nombre)
    im.save(ruta, quality=86, method=6)
    print(nombre, im.size, os.path.getsize(ruta), 'bytes')


def reflejo(angulo, desde, fuerte, suave):
    """Los dos destellos opuestos de un vinilo bajo una lampara."""
    a = (angulo - desde) % 360 / 360
    return np.interp(a, [0, .04, .09, .15, .46, .54, .60, 1], [0, 0, fuerte, 0, 0, suave, 0, 0])


def vinilo(lado=480):
    r, a = grilla(lado)
    surco = np.random.default_rng(1986).uniform(.0, 1, 90)[np.clip((r * 90).astype(int), 0, 89)]
    luz = 20 + 24 * surco
    for corte in (.46, .56, .655, .75, .845, .925):      # la separacion entre temas
        luz = np.where(np.abs(r - corte) < .006, 4, luz)
    luz = np.where((r > .965) | (r < .385), 9, luz)       # borde y zona de la etiqueta
    # Asoma por la derecha de la tapa: los destellos van a los costados, y son
    # iguales para que se vean tambien cuando da media vuelta
    a2 = np.abs((a - 90 + 90) % 180 - 90)
    brillo = .5 * np.clip(1 - a2 / 38, 0, 1) ** 1.6
    rgb = np.dstack([luz * k for k in (1, .96, 1.12)])
    rgb = rgb + (255 - rgb) * brillo[..., None]
    guardar('vinilo.webp', rgb, r <= .995, lado)


def brillo(lado=440):
    r, a = grilla(lado)
    zona = np.interp(r, [55 / 148, 57 / 148, .985, 1], [0, 1, 1, 0])
    guardar('brillo.webp', np.full(r.shape + (3,), 255.), reflejo(a, 18, .24, .16) * zona, lado)


def plato(lado=624):
    r, a = grilla(lado)
    punto = (a % 4) < 1.6                                 # las marcas del estroboscopio
    rgb = np.where(punto[..., None], hexa('#f3f0e8'), hexa('#77736b'))
    rgb = np.where(((r > 142 / 156) & (r < 144.5 / 156))[..., None], hexa('#6d6a64'), rgb)
    guardar('plato.webp', rgb, r <= .998, lado)


def perilla(lado=102):
    r, a = grilla(lado)
    b = (a - 40) % 360 / 360
    tonos = [hexa(c) for c in ('#8d8a86', '#f4f2ee', '#8d8a86', '#e2dfd9', '#8d8a86')]
    rgb = np.dstack([np.interp(b, [0, .25, .5, .75, 1], [t[k] for t in tonos]) for k in range(3)])
    guardar('perilla.webp', rgb, r <= .99, lado)


if __name__ == '__main__':
    os.makedirs(SALIDA, exist_ok=True)
    vinilo(); brillo(); plato(); perilla()
