/*
 * Geração do PDF editável (AcroForm) com pdf-lib e disparo do download.
 */
(function (root) {
  'use strict';

  var Ficha = (root.Ficha = root.Ficha || {});
  var pdf = (Ficha.pdf = Ficha.pdf || {});
  var draw = pdf.draw;
  var compose = pdf.compose;
  var sections = pdf.sections;

  var CREATOR = {
    name: 'Iago da Silva Cândido',
    github: 'https://github.com/iagoscandido',
    linkedin: 'https://www.linkedin.com/in/iago-da-silva-candido/',
    email: 'iago.scandido3@gmail.com'
  };

  var FOOTER_SEGMENTS = [
    { text: 'Criado por ' + CREATOR.name + ' · ' },
    { text: 'github.com/iagoscandido', url: CREATOR.github },
    { text: ' · ' },
    { text: 'linkedin.com/in/iago-da-silva-candido', url: CREATOR.linkedin },
    { text: ' · SRD 5.2 (CC-BY-4.0)' }
  ];

  function loadPdfLib() {
    if (!root.PDFLib) {
      throw new Error('pdf-lib não carregado (vendor/pdf-lib.min.js).');
    }
    return root.PDFLib;
  }

  function slugify(text) {
    return String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'personagem';
  }

  function truncateToWidth(font, text, size, maxWidth) {
    var safe = draw.sanitize(text);
    if (font.widthOfTextAtSize(safe, size) <= maxWidth) return safe;
    var cut = safe;
    while (cut.length > 1 && font.widthOfTextAtSize(cut + '…', size) > maxWidth) {
      cut = cut.slice(0, -1);
    }
    return cut + '…';
  }

  function downloadBlob(blob, fileName) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  async function embedFonts(doc, PDFLib) {
    return {
      body: await doc.embedFont(PDFLib.StandardFonts.TimesRoman),
      bold: await doc.embedFont(PDFLib.StandardFonts.TimesRomanBold),
      italic: await doc.embedFont(PDFLib.StandardFonts.TimesRomanItalic),
      label: await doc.embedFont(PDFLib.StandardFonts.HelveticaBold),
      labelRegular: await doc.embedFont(PDFLib.StandardFonts.Helvetica)
    };
  }

  function createContext(doc, fonts, pages, state) {
    var PDFLib = loadPdfLib();
    var form = doc.getForm();
    var palette = draw.colors();
    var pageWidth = draw.PAGE_WIDTH;
    var pageHeight = draw.PAGE_HEIGHT;
    var margin = compose.MARGIN;
    var contentWidth = pageWidth - margin.left - margin.right;
    var headerLeft = 'Ficha de Personagem · D&D 5e (2024)';
    var headerRight = truncateToWidth(fonts.labelRegular, sections.identityLine(state), 7.5, contentWidth * 0.56);

    function font(key) {
      return fonts[key] || fonts.body;
    }

    function color(name) {
      return palette[name] || palette.ink;
    }

    function text(page, value, x, y, options) {
      var opts = options || {};
      var size = opts.size || 10;
      var usedFont = font(opts.font || 'body');
      var safe = draw.sanitize(value);
      if (!safe) return;

      var textX = x;
      if (opts.align === 'center' || opts.align === 'right') {
        var measured = usedFont.widthOfTextAtSize(safe, size);
        var boxWidth = opts.width || 0;
        textX = opts.align === 'center' ? x + (boxWidth - measured) / 2 : x + boxWidth - measured;
      }
      page.drawText(safe, {
        x: textX,
        y: y,
        size: size,
        font: usedFont,
        color: color(opts.color || 'ink')
      });
    }

    function box(page, x, y, width, height, options) {
      var opts = options || {};
      page.drawRectangle({
        x: x,
        y: y,
        width: width,
        height: height,
        color: opts.fill ? color(opts.fill) : undefined,
        borderColor: opts.border ? color(opts.border) : undefined,
        borderWidth: opts.border ? (opts.borderWidth === undefined ? 0.6 : opts.borderWidth) : 0
      });
    }

    function line(page, x1, y1, x2, y2, options) {
      var opts = options || {};
      page.drawLine({
        start: { x: x1, y: y1 },
        end: { x: x2, y: y2 },
        thickness: opts.width || 0.5,
        color: color(opts.color || 'line')
      });
    }

    function textField(page, name, value, x, y, width, height, options) {
      var opts = options || {};
      var size = opts.size || 10;
      var borderless = Boolean(opts.borderless);
      var safeValue = draw.sanitize(value);

      if (!borderless) {
        box(page, x, y, width, height, { fill: 'fieldBg', border: 'lineSoft', borderWidth: 0.6 });
      }

      var field = form.createTextField(name);
      var padding = borderless ? (opts.align === 'center' ? 0 : 3) : 3;

      // addToPage primeiro: ele grava a entrada /DA que setFontSize e setText exigem.
      field.addToPage(page, {
        x: x + padding,
        y: y,
        width: Math.max(4, width - padding * 2),
        height: height,
        font: font('body'),
        textColor: color('ink'),
        backgroundColor: color(opts.background || 'fieldBg'),
        borderWidth: 0
      });
      if (opts.multiline) field.enableMultiline();
      field.setFontSize(size);
      if (opts.align === 'center') {
        field.setAlignment(PDFLib.TextAlignment.Center);
      } else if (opts.align === 'right') {
        field.setAlignment(PDFLib.TextAlignment.Right);
      }
      field.setText(safeValue);
      return field;
    }

    function checkbox(page, name, checked, x, y, size) {
      var field = form.createCheckBox(name);
      if (checked) field.check();
      field.addToPage(page, {
        x: x,
        y: y,
        width: size,
        height: size,
        borderWidth: 0.8,
        borderColor: color('inkSoft'),
        backgroundColor: color('fieldBg')
      });
      return field;
    }

    function addPage() {
      var page = doc.addPage([pageWidth, pageHeight]);
      pages.push(page);

      text(page, headerLeft, margin.left, pageHeight - 26, { font: 'bold', size: 9.5, color: 'accentDark' });
      text(page, headerRight, margin.left, pageHeight - 25.5, {
        font: 'labelRegular',
        size: 7.5,
        color: 'inkFaint',
        align: 'right',
        width: contentWidth
      });
      line(page, margin.left, pageHeight - 32, pageWidth - margin.right, pageHeight - 32, { color: 'line', width: 0.6 });
      line(page, margin.left, pageHeight - 34, pageWidth - margin.right, pageHeight - 34, { color: 'line', width: 0.3 });
      return page;
    }

    function addLink(page, url, x, y, width, height) {
      var context = doc.context;
      var annotation = context.register(
        context.obj({
          Type: 'Annot',
          Subtype: 'Link',
          Rect: [x, y, x + width, y + height],
          Border: [0, 0, 0],
          F: 4,
          A: { Type: 'Action', S: 'URI', URI: PDFLib.PDFString.of(url) }
        })
      );
      var annots = page.node.Annots();
      if (!annots) {
        annots = context.obj([]);
        page.node.set(PDFLib.PDFName.of('Annots'), annots);
      }
      annots.push(annotation);
    }

    function drawFooters() {
      var total = pages.length;
      var footerFont = font('labelRegular');
      var footerSize = 7;

      pages.forEach(function (page, index) {
        line(page, margin.left, 28, pageWidth - margin.right, 28, { color: 'line', width: 0.5 });

        var cursorX = margin.left;
        FOOTER_SEGMENTS.forEach(function (segment) {
          var segmentWidth = footerFont.widthOfTextAtSize(segment.text, footerSize);
          if (segment.url) addLink(page, segment.url, cursorX, 15, segmentWidth, 10);
          page.drawText(segment.text, {
            x: cursorX,
            y: 17,
            size: footerSize,
            font: footerFont,
            color: color(segment.url ? 'accent' : 'inkFaint')
          });
          cursorX += segmentWidth;
        });

        text(page, 'Página ' + (index + 1) + ' de ' + total, margin.left, 17, {
          font: 'labelRegular',
          size: footerSize,
          color: 'inkFaint',
          align: 'right',
          width: contentWidth
        });
      });
    }

    return {
      addPage: addPage,
      drawFooters: drawFooters,
      font: font,
      text: text,
      box: box,
      line: line,
      textField: textField,
      checkbox: checkbox
    };
  }

  async function exportPdf(state, options) {
    var opts = options || {};
    var scope = opts.scope === 'current' ? 'current' : 'full';
    var PDFLib = loadPdfLib();

    var doc = await PDFLib.PDFDocument.create();
    var fonts = await embedFonts(doc, PDFLib);
    var pages = [];
    var context = createContext(doc, fonts, pages, state);

    var blocks;
    var fileSuffix;
    if (scope === 'current') {
      var tabKey = opts.activeTab || 'identidade';
      blocks = sections.buildTab(state, tabKey);
      fileSuffix = tabKey;
    } else {
      blocks = sections.buildFull(state);
      fileSuffix = 'completa';
    }

    compose.compose(context, blocks);
    context.drawFooters();

    doc.setTitle('Ficha de Personagem — ' + (state.identity.nome || 'Sem nome'));
    doc.setAuthor(CREATOR.name);
    doc.setCreator('Ficha de Personagem D&D 5e (2024) · ' + CREATOR.name + ' · pdf-lib');
    doc.setSubject('Ficha de personagem editável de D&D 5e (2024)');
    doc.setKeywords([CREATOR.github, CREATOR.linkedin, CREATOR.email]);

    var bytes = await doc.save();
    var fileName = 'ficha-' + slugify(state.identity.nome) + '-' + fileSuffix + '.pdf';
    downloadBlob(new Blob([bytes], { type: 'application/pdf' }), fileName);
    return fileName;
  }

  pdf.exportPdf = exportPdf;
  pdf.downloadBlob = downloadBlob;
  pdf.slugify = slugify;
  pdf.CREATOR = CREATOR;
})(typeof window !== 'undefined' ? window : globalThis);
