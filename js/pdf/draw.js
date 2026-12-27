/*
 * Utilitários de desenho para o PDF: paleta, sanitização WinAnsi e quebra de linha.
 */
(function (root) {
  'use strict';

  var Ficha = (root.Ficha = root.Ficha || {});
  var pdf = (Ficha.pdf = Ficha.pdf || {});

  var PAGE_WIDTH = 595.28;
  var PAGE_HEIGHT = 841.89;

  // Caracteres extras que o WinAnsi codifica fora do Latin-1 (0x80–0x9F).
  var WIN_ANSI_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';

  var PALETTE = {
    ink: '#2a1c0f',
    inkSoft: '#5a4530',
    inkFaint: '#8a7457',
    accent: '#7c1f1a',
    accentDark: '#5c1512',
    gold: '#9a6f24',
    line: '#a98a58',
    lineSoft: '#d8c49c',
    paper: '#f5ebd2',
    paperLight: '#fbf5e4',
    paperDark: '#e7d8b4',
    headFill: '#e3d2aa',
    rowAlt: '#f7f0df',
    fieldBg: '#fffdf6',
    white: '#ffffff',
    danger: '#8f1d14',
    ok: '#2f5d34'
  };

  var colorCache = null;

  function hexToRgb(hex) {
    var value = hex.replace('#', '');
    return root.PDFLib.rgb(
      parseInt(value.slice(0, 2), 16) / 255,
      parseInt(value.slice(2, 4), 16) / 255,
      parseInt(value.slice(4, 6), 16) / 255
    );
  }

  function colors() {
    if (colorCache) return colorCache;
    colorCache = {};
    Object.keys(PALETTE).forEach(function (name) {
      colorCache[name] = hexToRgb(PALETTE[name]);
    });
    return colorCache;
  }

  // Fontes padrão do PDF só aceitam WinAnsi; remove o que quebraria a geração.
  function sanitize(text) {
    var input = String(text === null || text === undefined ? '' : text)
      .replace(/\r\n?/g, '\n')
      .replace(/\t/g, '    ');
    var output = '';
    for (var index = 0; index < input.length; index += 1) {
      var character = input.charAt(index);
      var code = input.charCodeAt(index);
      if (
        character === '\n' ||
        (code >= 0x20 && code <= 0x7e) ||
        (code >= 0xa0 && code <= 0xff) ||
        WIN_ANSI_EXTRA.indexOf(character) !== -1
      ) {
        output += character;
      }
    }
    return output;
  }

  function textWidth(font, text, size) {
    return font.widthOfTextAtSize(sanitize(text), size);
  }

  function breakLongWord(word, font, size, maxWidth) {
    var pieces = [];
    var current = '';
    for (var index = 0; index < word.length; index += 1) {
      var candidate = current + word.charAt(index);
      if (current && font.widthOfTextAtSize(candidate, size) > maxWidth) {
        pieces.push(current);
        current = word.charAt(index);
      } else {
        current = candidate;
      }
    }
    if (current) pieces.push(current);
    return pieces;
  }

  // Quebra o texto em linhas que cabem em maxWidth, respeitando parágrafos e palavras.
  function wrapText(text, font, size, maxWidth) {
    var clean = sanitize(text);
    if (!clean) return [''];

    var lines = [];
    clean.split('\n').forEach(function (paragraph) {
      var words = paragraph.split(' ').filter(function (word) {
        return word !== '';
      });
      if (words.length === 0) {
        lines.push('');
        return;
      }

      var current = '';
      words.forEach(function (word) {
        var candidate = current ? current + ' ' + word : word;
        if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
          current = candidate;
          return;
        }
        if (current) lines.push(current);
        var pieces = breakLongWord(word, font, size, maxWidth);
        current = pieces.pop() || '';
        pieces.forEach(function (piece) {
          lines.push(piece);
        });
      });
      lines.push(current);
    });
    return lines;
  }

  pdf.draw = {
    PAGE_WIDTH: PAGE_WIDTH,
    PAGE_HEIGHT: PAGE_HEIGHT,
    colors: colors,
    sanitize: sanitize,
    textWidth: textWidth,
    wrapText: wrapText
  };
})(typeof window !== 'undefined' ? window : globalThis);
