import { displayWidth, splitGraphemes, charWidth } from './width.js';

export function hardBreakWord(word, maxWidth) {
  const chunks = [];
  let current = '';
  let currentWidth = 0;

  for (const g of splitGraphemes(word)) {
    const w = charWidth(g);
    if (currentWidth + w > maxWidth && current.length > 0) {
      chunks.push(current);
      current = g;
      currentWidth = w;
    } else {
      current += g;
      currentWidth += w;
    }
  }
  if (current) chunks.push(current);
  return chunks.length ? chunks : [''];
}

export function wrapText(text, maxWidth) {
  const paragraphs = text.split('\n');

  // Unlimited width: normalize whitespace without wrapping
  if (!maxWidth || !Number.isFinite(maxWidth)) {
    return paragraphs.map((p) => p.trim().replace(/\s+/g, ' '));
  }

  const limit = Math.max(1, maxWidth);
  const allLines = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      allLines.push('');
      continue;
    }

    let line = '';
    let lineWidth = 0;

    for (const word of words) {
      const wWidth = displayWidth(word);

      if (wWidth > limit) {
        if (line) {
          allLines.push(line);
          line = '';
          lineWidth = 0;
        }
        const parts = hardBreakWord(word, limit);
        for (let i = 0; i < parts.length - 1; i++) {
          allLines.push(parts[i]);
        }
        line = parts[parts.length - 1];
        lineWidth = displayWidth(line);
        continue;
      }

      if (lineWidth === 0) {
        line = word;
        lineWidth = wWidth;
      } else if (lineWidth + 1 + wWidth <= limit) {
        line += ' ' + word;
        lineWidth += 1 + wWidth;
      } else {
        allLines.push(line);
        line = word;
        lineWidth = wWidth;
      }
    }

    if (line) allLines.push(line);
  }

  return allLines.length ? allLines : [''];
}