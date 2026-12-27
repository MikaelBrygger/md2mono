const segmenter = new Intl.Segmenter('fi', { granularity: 'grapheme' });

// Tunnistaa emojit ja leveät East Asian / CJK / Fullwidth -merkit
const WIDE_REGEX = /[\p{Extended_Pictographic}\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE10-\uFE19\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6]/u;

export function splitGraphemes(str) {
  return Array.from(segmenter.segment(str), (s) => s.segment);
}

export function charWidth(grapheme) {
  if (!grapheme) return 0;
  // Yhdistävät merkit ja nollalevyiset merkit
  if (/^[\u0300-\u036F\u200B-\u200D\uFEFF]$/.test(grapheme)) return 0;
  return WIDE_REGEX.test(grapheme) ? 2 : 1;
}

export function displayWidth(str) {
  let width = 0;
  for (const g of splitGraphemes(str)) {
    width += charWidth(g);
  }
  return width;
}

export function padText(str, targetWidth, align = 'left') {
  const current = displayWidth(str);
  const diff = Math.max(0, targetWidth - current);
  if (diff === 0) return str;

  if (align === 'right') {
    return ' '.repeat(diff) + str;
  }
  if (align === 'center') {
    const left = Math.floor(diff / 2);
    const right = diff - left;
    return ' '.repeat(left) + str + ' '.repeat(right);
  }
  return str + ' '.repeat(diff);
}