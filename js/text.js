/*
 * Utilitários de texto compartilhados (catálogos de magias, armas, itens e classes).
 * Funções puras: não tocam no DOM nem no estado.
 */

// Prepara um texto para comparação: remove acentos, deixa em minúsculas e apara as pontas.
export function normalize(text) {
  return String(text === null || text === undefined ? '' : text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
