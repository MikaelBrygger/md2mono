function splitTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line) {
  const trimmed = line.trim();
  if (!trimmed.includes('-')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function parseAlignments(line) {
  return splitTableRow(line).map((cell) => {
    const left = cell.startsWith(':');
    const right = cell.endsWith(':');
    if (left && right) return 'center';
    if (right) return 'right';
    return 'left';
  });
}

function isHeading(line) {
  return /^#{1,6}\s+/.test(line);
}

function isHr(line) {
  return /^\s*(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/.test(line);
}

function isCodeFence(line) {
  return /^\s*(`{3,}|~{3,})/.test(line);
}

function isBlockquote(line) {
  return /^\s*>/.test(line);
}

const LIST_ITEM_RE = /^([ \t]*)([-*+]|\d+[.)])\s+(.*)$/;

function isListItem(line) {
  return LIST_ITEM_RE.test(line);
}

function parseListItem(line) {
  const match = line.match(LIST_ITEM_RE);
  if (!match) return null;

  const rawIndent = match[1].replace(/\t/g, '  ').length;
  const indent = Math.floor(rawIndent / 2);
  const rawMarker = match[2];
  const ordered = /^\d+[.)]$/.test(rawMarker);
  let text = match[3];
  let checked = null;

  if (!ordered) {
    const taskMatch = text.match(/^\[([ xX])\](?:\s+(.*))?$/);
    if (taskMatch) {
      checked = taskMatch[1].toLowerCase() === 'x';
      text = taskMatch[2] ?? '';
    }
  }

  return {
    indent,
    ordered,
    marker: rawMarker,
    checked,
    text,
  };
}

export function parseMarkdown(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Skip blank lines
    if (line.trim() === '') {
      i++;
      continue;
    }

    // Fenced code block
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})\s*([^\s`~]*)/);
    if (fenceMatch) {
      const fence = fenceMatch[1];
      const fenceChar = fence[0];
      const lang = fenceMatch[2] || '';
      const codeLines = [];
      i++;

      while (i < lines.length) {
        const closeRe = new RegExp(`^\\s*${fenceChar}{${fence.length},}\\s*$`);
        if (closeRe.test(lines[i])) {
          i++;
          break;
        }
        codeLines.push(lines[i]);
        i++;
      }

      blocks.push({
        type: 'code',
        lang,
        content: codeLines.join('\n'),
      });
      continue;
    }

    // Heading
    const headingMatch = line.match(/^(#{1,6})\s+(.*?)\s*#*$/);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    // Horizontal rule
    if (isHr(line)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // Blockquote & GitHub Callouts ([!NOTE], [!TIP], [!IMPORTANT], [!WARNING], [!CAUTION])
    if (isBlockquote(line)) {
      const quoteLines = [];
      while (i < lines.length && isBlockquote(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }

      const calloutMatch = quoteLines[0]?.match(
        /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/i
      );

      if (calloutMatch) {
        const kind = calloutMatch[1].toUpperCase();
        const restOfFirstLine = calloutMatch[2].trim();
        const bodyLines = restOfFirstLine
          ? [restOfFirstLine, ...quoteLines.slice(1)]
          : quoteLines.slice(1);

        blocks.push({
          type: 'callout',
          kind,
          blocks: parseMarkdown(bodyLines.join('\n')),
        });
      } else {
        blocks.push({
          type: 'blockquote',
          blocks: parseMarkdown(quoteLines.join('\n')),
        });
      }
      continue;
    }

    // GFM Table (header row + separator row)
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableRow(line);
      const alignments = parseAlignments(lines[i + 1]);
      const rows = [];
      i += 2;

      while (i < lines.length && lines[i].trim() !== '' && lines[i].includes('|')) {
        const cells = splitTableRow(lines[i]);
        while (cells.length < headers.length) cells.push('');
        rows.push(cells.slice(0, headers.length));
        i++;
      }

      blocks.push({
        type: 'table',
        headers,
        alignments,
        rows,
      });
      continue;
    }

    // List (unordered, ordered, or task list)
    if (isListItem(line)) {
      const items = [];
      while (i < lines.length) {
        if (lines[i].trim() === '') break;

        if (isListItem(lines[i])) {
          items.push(parseListItem(lines[i]));
          i++;
        } else if (
          items.length > 0 &&
          /^\s+/.test(lines[i]) &&
          !isCodeFence(lines[i]) &&
          !isBlockquote(lines[i])
        ) {
          // Indented continuation line for the previous list item
          items[items.length - 1].text += ' ' + lines[i].trim();
          i++;
        } else {
          break;
        }
      }

      blocks.push({
        type: 'list',
        items,
      });
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !isCodeFence(lines[i]) &&
      !isHeading(lines[i]) &&
      !isHr(lines[i]) &&
      !isBlockquote(lines[i]) &&
      !isListItem(lines[i]) &&
      !(lines[i].includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    if (paraLines.length > 0) {
      blocks.push({
        type: 'paragraph',
        text: paraLines.join(' '),
      });
    }
  }

  return blocks;
}