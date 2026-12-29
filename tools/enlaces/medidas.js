// ======================================================
//  LA FOTO DE CADA ENLACE: DÓNDE VA CADA COSA
// ======================================================
// Todo en milímetros desde el centro de la mesa, vista de arriba: x a la derecha, z hacia abajo,
// alto sobre la mesa y giro en grados, contra el reloj. Lo usan la foto de la mesa vacía
// (tools/estudio/compartir.js) y lo que se le imprime encima (componer.js): si acá se mueve algo,
// hay que volver a sacar la foto.

export const ANCHO = 1200, ALTO = 630;   // lo que piden las redes
export const OJO = 4000;                 // a qué altura está la cámara

export const DISCO = {
    px: 1.62,                            // puntos por milímetro
    funda: { x: -16, z: 0, alto: 4.6, lado: 315, giro: 1.4 },
    vinilo: { x: 175, z: 0, alto: 2.8 }, // medido desde el centro de la funda, y girado con ella
    hoja: { x: -278, z: -64, alto: 7.4, w: 146, h: 203, giro: 4 }
};

// Las tapas van de abajo hacia arriba, y la foto encima de todas
export const BANDA = {
    px: 1.27,
    fundas: [
        { x: 341, z: -84, alto: 4.6, lado: 290, giro: -6 },
        { x: -336, z: 126, alto: 4.6, lado: 290, giro: -5 },
        { x: -345, z: -128, alto: 9.4, lado: 290, giro: 7 }
    ],
    foto: { x: 0, z: 0, alto: 11.5, w: 416, h: 376, giro: 1.2, imagen: { x: 0, z: -29, w: 388, h: 291 } }
};
