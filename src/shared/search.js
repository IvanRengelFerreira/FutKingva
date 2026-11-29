// Plegado de letras para buscar sin distinguir mayúsculas ni tildes: el mismo en el servidor (SQL con translate)
// y en el cliente (resaltar lo buscado). Así «odegaard» encuentra a Ødegaard y además se resalta.
// JavaScript puro, sin dependencias, para que funcione en Node y en el navegador.

// Letra por letra (translate de PostgreSQL no puede cambiar una letra por dos, así que «æ» pasa a «a»).
// Incluye las letras nórdicas, turcas y de Europa del Este de los nombres de la BD.
export const FOLD_FROM = 'áéíóúüñàèìòùâêîôûäëïöãõçćčšžýțșăøæąęğıłřşźżśńđőűėůňťď';
export const FOLD_TO = 'aeiouunaeiouaeiouaeioaocccszytsaoaaegilrszzsndoueuntd';

const FOLD = new Map([...FOLD_FROM].map((letter, i) => [letter, FOLD_TO[i]]));

/** «Ødegaard» → «odegaard». Cada letra da una letra: las posiciones coinciden con el original (para resaltar) */
export function foldText(text = '') {
  return [...String(text).toLowerCase()]
    .map((letter) => FOLD.get(letter) ?? letter.normalize('NFD').replace(/\p{Mn}/gu, ''))
    .join('');
}
