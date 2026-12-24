// Las fotos que usa la sala, en el orden en que se sacan
const LUGARES = ['pieza', 'ensayo', 'terraza', 'living'];
export const FOTOS = ['brillo-tapa', ...LUGARES.flatMap(l => ['brillo', 'plato', 'brazo', 'fondo', 'mesa'].map(f => `${f}-${l}`).concat(`fondo-${l}-alta`, `mesa-${l}-alta`))];
