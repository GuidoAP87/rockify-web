# -*- coding: utf-8 -*-
"""Genera img/sala/vinilo.webp: el disco chico de las fichas y de la barra de abajo.

El vinilo grande lo dibuja vinilo.js y las fotos de la sala salen de tools/estudio.
Necesita Pillow y numpy.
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


def guardar(nombre, rgb, alfa, lado):
    rgba = np.dstack([np.clip(rgb, 0, 255), np.clip(alfa, 0, 1) * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA').resize((lado, lado), Image.LANCZOS)
    ruta = os.path.join(SALIDA, nombre)
    im.save(ruta, quality=86, method=6)
    print(nombre, im.size, os.path.getsize(ruta), 'bytes')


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


if __name__ == '__main__':
    vinilo()
