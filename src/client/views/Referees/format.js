// Ayudas comunes de las páginas de árbitros (06 y 07).

// Números con coma decimal: 5.8 → «5,8». Redondeo de toda la vida (4,55 → «4,6»): toFixed redondearía
// según el número binario (4,55 se guarda como 4,5499…) y daría «4,5»
export function formatDecimal(value) {
  if (value == null) return '—';
  const rounded = Math.round((value + Number.EPSILON) * 10) / 10;
  return rounded.toFixed(1).replace('.', ',');
}

// Opciones del desplegable «Temporada»: las que tienen cifras y, si se está viendo otra (pedida en la
// dirección), también esa, para que el desplegable no diga una temporada distinta de la de los datos.
export function seasonOptions(seasons, shown, toLabel) {
  const isListed = seasons.some((season) => season.year === shown.year);
  const options = isListed ? seasons : [shown, ...seasons].sort((a, b) => b.year - a.year);
  return options.map((season) => ({ value: season.year, label: toLabel(season.label) }));
}
