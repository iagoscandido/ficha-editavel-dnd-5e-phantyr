/*
 * Compositor de blocos: empilha blocos em páginas A4 e abre página nova quando não cabe.
 * Bloco: { height(width), draw(ctx, page, x, top, width), newPage?, gap? }
 */
import { draw } from './draw.js';

var MARGIN = { left: 30, right: 30, top: 46, bottom: 40 };
var DEFAULT_GAP = 7;

function composeBlocks(context, blocks) {
  var pageWidth = draw.PAGE_WIDTH;
  var pageHeight = draw.PAGE_HEIGHT;
  var contentWidth = pageWidth - MARGIN.left - MARGIN.right;
  var top = pageHeight - MARGIN.top;
  var bottom = MARGIN.bottom;

  var page = null;
  var cursor = top;
  var hasContent = false;

  function startPage() {
    page = context.addPage();
    cursor = top;
    hasContent = false;
  }

  blocks.forEach(function (block) {
    var blockHeight = block.height(contentWidth, context);
    var mustBreak = block.newPage && hasContent;
    var overflows = hasContent && cursor - blockHeight < bottom;

    if (!page || mustBreak || overflows) startPage();

    var gap = block.gap === undefined ? DEFAULT_GAP : block.gap;
    block.draw(context, page, MARGIN.left, cursor, contentWidth);
    cursor -= blockHeight + gap;
    hasContent = true;
  });

  if (!page) startPage();
}

export const compose = {
MARGIN: MARGIN,
compose: composeBlocks
};
