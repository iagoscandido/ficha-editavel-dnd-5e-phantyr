/*
 * Montadores de HTML de células e opções dos formulários da UI.
 */
import { escapeHtml } from './dom.js';

function optionList(items, placeholder) {
  var html = placeholder ? '<option value="">' + escapeHtml(placeholder) + '</option>' : '';
  items.forEach(function (item) {
    html += '<option value="' + escapeHtml(item.value) + '">' + escapeHtml(item.label) + '</option>';
  });
  return html;
}

function fieldCell(label, control) {
  return '<div class="field"><span class="field-label">' + escapeHtml(label) + '</span>' + control + '</div>';
}

function removeButton(list, index, label) {
  return '<button type="button" class="btn btn--small btn--ghost row-remove" data-remove-list="' + list + '" data-index="' + index + '" aria-label="Remover ' + escapeHtml(label) + '">✕</button>';
}

function textCell(list, index, field, value, label, extraClass, extraAttrs) {
  return (
    '<input class="input input--small' + (extraClass ? ' ' + extraClass : '') + '" type="text"' +
    ' data-list="' + list + '" data-index="' + index + '" data-field="' + field + '"' +
    ' value="' + escapeHtml(value) + '" aria-label="' + escapeHtml(label) + '"' + (extraAttrs ? ' ' + extraAttrs : '') + ' autocomplete="off">'
  );
}

function numberCell(list, index, field, value, label, options) {
  var min = options && options.min !== undefined ? ' min="' + options.min + '"' : '';
  var step = options && options.step ? ' step="' + options.step + '"' : '';
  return (
    '<input class="input input--small input--number' + (options && options.plain ? ' input--plain' : '') + '" type="number"' + min + step +
    ' data-list="' + list + '" data-index="' + index + '" data-field="' + field + '" data-number' +
    ' value="' + escapeHtml(value) + '" aria-label="' + escapeHtml(label) + '">'
  );
}

export {
  optionList,
  fieldCell,
  removeButton,
  textCell,
  numberCell
};
