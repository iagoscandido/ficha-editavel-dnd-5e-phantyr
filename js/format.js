/*
 * Formatações simples compartilhadas (libras e ordinal de círculo).
 */

function formatPounds(value) {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(value) + ' lb';
}

function ordinal(circle) {
  return circle + 'º';
}

export {
  formatPounds,
  ordinal
};
