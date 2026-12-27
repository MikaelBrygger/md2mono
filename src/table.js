import { displayWidth, padText } from './width.js';
import { wrapText } from './wrap.js';

const MIN_COL_WIDTH = 3;

const BORDERS = {
  unicode: {
    top: ['┌', '─', '┬', '┐'],
    mid: ['├', '─', '┼', '┤'],
    bot: ['└', '─', '┴', '┘'],
    row: ['│', '│', '│'],
  },
  ascii: {
    top: ['+', '-', '+', '+'],
    mid: ['+', '-', '+', '+'],
    bot: ['+', '-', '+', '+'],
    row: ['|', '|', '|'],
  },
};

export function getTableMinWidth(colCount, style = 'unicode') {
  if (style === 'minimal') {
    return Math.max(1, colCount * MIN_COL_WIDTH + (colCount - 1) * 2);
  }
  return colCount * (MIN_COL_WIDTH + 3) + 1;
}

export function renderTable(tableNode, maxWidth, style = 'unicode', options = {}) {
  const { rowDividers = false } = options;
  const { headers, alignments, rows } = tableNode;
  const colCount = headers.length;
  const allRows = [headers, ...rows];

  const naturalWidths = Array(colCount).fill(MIN_COL_WIDTH);
  for (const row of allRows) {
    for (let c = 0; c < colCount; c++) {
      const cell = row[c] ?? '';
      naturalWidths[c] = Math.max(naturalWidths[c], displayWidth(cell));
    }
  }

  const minWidth = getTableMinWidth(colCount, style);
  const colWidths = [...naturalWidths];

  if (maxWidth && Number.isFinite(maxWidth)) {
    const overhead = style === 'minimal' ? (colCount - 1) * 2 : colCount * 3 + 1;
    const effectiveMax = Math.max(maxWidth, minWidth);
    const availableForContent = effectiveMax - overhead;

    let totalContent = colWidths.reduce((a, b) => a + b, 0);
    while (totalContent > availableForContent) {
      let widestIdx = -1;
      let widestVal = MIN_COL_WIDTH;

      for (let i = 0; i < colCount; i++) {
        if (colWidths[i] > widestVal) {
          widestVal = colWidths[i];
          widestIdx = i;
        }
      }
      if (widestIdx === -1) break;
      colWidths[widestIdx] -= 1;
      totalContent -= 1;
    }
  }

  const formatRow = (row) => {
    const wrappedCells = colWidths.map((w, i) => wrapText(row[i] ?? '', w));
    const maxLines = Math.max(...wrappedCells.map((c) => c.length));
    const outputLines = [];

    for (let lineIdx = 0; lineIdx < maxLines; lineIdx++) {
      const padded = colWidths.map((w, c) =>
        padText(wrappedCells[c][lineIdx] ?? '', w, alignments[c] || 'left')
      );

      if (style === 'minimal') {
        outputLines.push(padded.join('  ').trimEnd());
      } else {
        const [left, sep, right] = BORDERS[style].row;
        outputLines.push(`${left} ${padded.join(` ${sep} `)} ${right}`);
      }
    }
    return outputLines;
  };

  const lines = [];

  if (style === 'minimal') {
    lines.push(...formatRow(headers));
    lines.push(colWidths.map((w) => '-'.repeat(w)).join('  '));
    rows.forEach((row, idx) => {
      lines.push(...formatRow(row));
      if (rowDividers && idx < rows.length - 1) {
        lines.push('');
      }
    });
  } else {
    const b = BORDERS[style];
    const makeBorder = ([l, h, j, r]) =>
      l + colWidths.map((w) => h.repeat(w + 2)).join(j) + r;

    lines.push(makeBorder(b.top));
    lines.push(...formatRow(headers));
    lines.push(makeBorder(b.mid));
    rows.forEach((row, idx) => {
      lines.push(...formatRow(row));
      if (rowDividers && idx < rows.length - 1) {
        lines.push(makeBorder(b.mid));
      }
    });
    lines.push(makeBorder(b.bot));
  }

  return {
    text: lines.join('\n'),
    minWidth,
  };
}