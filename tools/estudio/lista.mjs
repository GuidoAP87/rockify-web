// Las fotos que usa la sala, en el orden en que se sacan
const LUGARES = ['pieza', 'ensayo', 'terraza', 'living'];
export const FOTOS = ['brillo-tapa', 'tele-tapa', 'adorno-tapa', 'carrete-ensayo', ...LUGARES.flatMap(l => ['brillo', 'plato', 'brazo', 'fondo', 'mesa', 'tele'].map(f => `${f}-${l}`).concat(`fondo-${l}-alta`, `mesa-${l}-alta`, `tele-${l}-alta`, `adorno-${l}`, `adorno-${l}-alta`))];
