import { displayWidth, padText } from './width.js';
import { wrapText, hardBreakWord } from './wrap.js';
import { renderTable, getTableMinWidth } from './table.js';

const DEFAULT_HR_WIDTH = 48;

const DEFAULT_ELEMENTS = {
  tables: true,
  headings: true,
  lists: true,
  blockquotes: true,
  codeBlocks: true,
  hr: true,
};

const TASK_MARKERS = {
  brackets: { checked: '[x] ', unchecked: '[ ] ' },
  unicode: { checked: '☑ ', unchecked: '☐ ' },
  check: { checked: '✓ ', unchecked: '· ' },
};

function processInline(text, options, footnotes) {
  let out = text;

  // Images: ![alt](url)
  out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => {
    const label = `[Image: ${alt || 'image'}]`;
    if (options.linkStyle === 'footnotes') {
      footnotes.push(url);
      return `${label}[${footnotes.length}]`;
    }
    if (options.linkStyle === 'inline') return `${label} (${url})`;
    return label;
  });

  // Links: [text](url)
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    if (options.linkStyle === 'footnotes') {
      footnotes.push(url);
      return `${label}[${footnotes.length}]`;
    }
    if (options.linkStyle === 'inline') return `${label} (${url})`;
    return label;
  });

  // Inline code: `code`
  if (!options.keepInlineCode) {
    out = out.replace(/`([^`]+)`/g, '$1');
  }

  // Inline emphasis (process italic BEFORE converting bold ** -> *)
  if (options.keepEmphasis) {
    out = out.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '_$1_');
    out = out.replace(/\*\*([^*]+)\*\*/g, '*$1*');
    out = out.replace(/__([^_]+)__/g, '*$1*');
    out = out.replace(/~~([^~]+)~~/g, '~$1~');
  } else {
    out = out.replace(/\*\*([^*]+)\*\*/g, '$1');
    out = out.replace(/__([^_]+)__/g, '$1');
    out = out.replace(/\*([^*]+)\*/g, '$1');
    out = out.replace(/_([^_]+)_/g, '$1');
    out = out.replace(/~~([^~]+)~~/g, '$1');
  }

  return out;
}

function findMinDocumentWidth(blocks, style, elements) {
  let minW = 0;
  for (const block of blocks) {
    if (block.type === 'table' && elements.tables) {
      minW = Math.max(minW, getTableMinWidth(block.headers.length, style));
    } else if (block.type === 'blockquote' || block.type === 'callout') {
      minW = Math.max(minW, findMinDocumentWidth(block.blocks, style, elements) + 2);
    }
  }
  return minW;
}

function renderMarkdownTable(block) {
  const aligns = block.alignments || block.headers.map(() => 'left');
  const alignRow = aligns.map((a) => {
    if (a === 'center') return ':---:';
    if (a === 'right') return '---:';
    if (a === 'left') return ':---';
    return '---';
  });
  const lines = [
    `| ${block.headers.join(' | ')} |`,
    `| ${alignRow.join(' | ')} |`,
    ...block.rows.map((r) => `| ${r.join(' | ')} |`),
  ];
  return lines.join('\n');
}

function renderBlocks(blocks, width, options, footnotes) {
  const { style, elements: el } = options;
  const isUnlimited = !width || !Number.isFinite(width);
  const parts = [];

  blocks.forEach((block, blockIdx) => {
    let rendered = '';

    switch (block.type) {
      case 'heading': {
        if (!el.headings) {
          rendered = `${'#'.repeat(block.level)} ${block.text}`;
          break;
        }

        const clean = processInline(block.text, options, footnotes);
        const text = block.level === 1 ? clean.toUpperCase() : clean;

        if (block.level === 1 || block.level === 2) {
          const wrapped = wrapText(text, width);
          const longest = Math.max(...wrapped.map(displayWidth));
          const underlineLen = isUnlimited ? longest : Math.min(width, longest);
          const underlineChar =
            block.level === 1
              ? style === 'unicode' ? '═' : style === 'ascii' ? '=' : '─'
              : style === 'unicode' ? '─' : '-';
          rendered = [...wrapped, underlineChar.repeat(underlineLen)].join('\n');
        } else if (block.level === 3) {
          const prefix = style === 'unicode' ? '▸ ' : style === 'ascii' ? '### ' : '';
          const suffix = style === 'minimal' ? ':' : '';
          rendered = wrapText(`${prefix}${text}${suffix}`, width).join('\n');
        } else {
          const prefix = style === 'unicode' ? '· ' : style === 'ascii' ? `${'#'.repeat(block.level)} ` : '';
          rendered = wrapText(`${prefix}${text}`, width).join('\n');
        }
        break;
      }

      case 'paragraph': {
        const text = processInline(block.text, options, footnotes);
        rendered = wrapText(text, width).join('\n');
        break;
      }

      case 'hr': {
        if (!el.hr) {
          rendered = '---';
          break;
        }
        const hrWidth = isUnlimited ? DEFAULT_HR_WIDTH : width;
        if (style === 'unicode') rendered = '─'.repeat(hrWidth);
        else if (style === 'ascii') rendered = '-'.repeat(hrWidth);
        else rendered = padText('---', hrWidth, 'center').trimEnd();
        break;
      }

      case 'list': {
        const listLines = [];

        if (!el.lists) {
          for (const item of block.items) {
            const indentStr = '  '.repeat(item.indent);
            let marker;
            if (item.checked !== null) {
              marker = item.checked ? '- [x] ' : '- [ ] ';
            } else if (item.ordered) {
              marker = `${item.marker} `;
            } else {
              marker = '- ';
            }
            const prefix = indentStr + marker;
            const hanging = ' '.repeat(displayWidth(prefix));
            const wrapLimit = isUnlimited ? null : Math.max(4, width - displayWidth(prefix));
            const wrapped = wrapText(item.text, wrapLimit);
            wrapped.forEach((line, idx) => {
              listLines.push((idx === 0 ? prefix : hanging) + line);
            });
          }
          rendered = listLines.join('\n');
          break;
        }

        const bullets =
          options.bulletStyle && options.bulletStyle !== 'auto'
            ? [options.bulletStyle]
            : style === 'unicode'
              ? ['•', '◦', '▪']
              : ['-', '*', '+'];
        const taskSet = TASK_MARKERS[options.taskStyle] || TASK_MARKERS.brackets;

        for (const item of block.items) {
          const indentStr = '  '.repeat(item.indent);
          let marker;
          if (item.checked !== null) {
            marker = item.checked ? taskSet.checked : taskSet.unchecked;
          } else if (item.ordered) {
            marker = `${item.marker} `;
          } else {
            marker = `${bullets[item.indent % bullets.length]} `;
          }

          const prefix = indentStr + marker;
          const prefixWidth = displayWidth(prefix);
          const hanging = ' '.repeat(prefixWidth);
          const text = processInline(item.text, options, footnotes);
          const wrapLimit = isUnlimited ? null : Math.max(4, width - prefixWidth);
          const wrapped = wrapText(text, wrapLimit);

          wrapped.forEach((line, idx) => {
            listLines.push((idx === 0 ? prefix : hanging) + line);
          });
        }
        rendered = listLines.join('\n');
        break;
      }

      case 'blockquote': {
        const prefix = !el.blockquotes ? '> ' : style === 'unicode' ? '│ ' : '> ';
        const innerWidth = isUnlimited ? null : Math.max(4, width - 2);
        const inner = renderBlocks(block.blocks, innerWidth, options, footnotes);
        rendered = inner
          .split('\n')
          .map((l) => (l ? prefix + l : prefix.trimEnd()))
          .join('\n');
        break;
      }

      case 'callout': {
        const innerWidth = isUnlimited ? null : Math.max(4, width - 2);
        const inner = renderBlocks(block.blocks, innerWidth, options, footnotes);
        const innerLines = inner ? inner.split('\n') : [];

        if (!el.blockquotes) {
          rendered = [
            `> [!${block.kind}]`,
            ...innerLines.map((l) => (l ? `> ${l}` : '>')),
          ].join('\n');
          break;
        }

        const prefix = style === 'ascii' ? '| ' : style === 'minimal' ? '  ' : '│ ';
        const header = `${prefix}[${block.kind}]`;
        rendered = [
          header,
          ...innerLines.map((l) => (l ? prefix + l : prefix.trimEnd())),
        ].join('\n');
        break;
      }

      case 'code': {
        if (!el.codeBlocks) {
          rendered = `\`\`\`${block.lang || ''}\n${block.content}\n\`\`\``;
          break;
        }

        const rawLines = block.content.split('\n');
        if (style === 'minimal') {
          rendered = rawLines.map((l) => '  ' + l).join('\n');
          break;
        }

        const isUni = style === 'unicode';
        const h = isUni ? '─' : '-';
        const v = isUni ? '│' : '|';
        const tl = isUni ? '┌' : '+';
        const tr = isUni ? '┐' : '+';
        const bl = isUni ? '└' : '+';
        const br = isUni ? '┘' : '+';
        const headerLabel = block.lang ? `${h} ${block.lang} ` : '';
        const shouldWrap = !isUnlimited && options.wrapCode;

        let boxWidth;
        let innerWidth;
        const wrappedCode = [];

        if (!shouldWrap) {
          const maxLine = Math.max(
            displayWidth(headerLabel),
            ...rawLines.map(displayWidth)
          );
          const naturalBox = Math.max(4, maxLine) + 4;
          boxWidth = isUnlimited ? naturalBox : Math.max(width, naturalBox);
          innerWidth = boxWidth - 4;
          wrappedCode.push(...rawLines);
        } else {
          boxWidth = width;
          innerWidth = Math.max(4, width - 4);
          const contMark = isUni ? '↪' : '\\';
          for (const raw of rawLines) {
            if (displayWidth(raw) <= innerWidth) {
              wrappedCode.push(raw);
            } else {
              const parts = hardBreakWord(raw, innerWidth - 1);
              parts.forEach((p, idx) => {
                wrappedCode.push(idx < parts.length - 1 ? p + contMark : p);
              });
            }
          }
        }

        const topFill = Math.max(0, boxWidth - 2 - displayWidth(headerLabel));
        const top = `${tl}${headerLabel}${h.repeat(topFill)}${tr}`;
        const bot = `${bl}${h.repeat(boxWidth - 2)}${br}`;
        const body = wrappedCode.map((l) => `${v} ${padText(l, innerWidth, 'left')} ${v}`);

        rendered = [top, ...body, bot].join('\n');
        break;
      }

      case 'table': {
        if (!el.tables) {
          rendered = renderMarkdownTable(block);
          break;
        }

        const processedTable = {
          ...block,
          headers: block.headers.map((h) => processInline(h, options, footnotes)),
          rows: block.rows.map((r) => r.map((c) => processInline(c, options, footnotes))),
        };
        const { text } = renderTable(processedTable, width, style, {
          rowDividers: options.tableRowDividers,
        });
        rendered = options.wrapTablesInCodeBlock ? `\`\`\`\n${text}\n\`\`\`` : text;
        break;
      }
    }

    if (blockIdx > 0) {
      const sep = el.headings && block.type === 'heading' && block.level <= 2 ? '\n\n\n' : '\n\n';
      parts.push(sep + rendered);
    } else {
      parts.push(rendered);
    }
  });

  return parts.join('');
}

export function renderDocument(blocks, userOptions = {}) {
  const options = {
    maxWidth: 72,
    style: 'unicode',
    linkStyle: 'footnotes',
    keepEmphasis: true,
    keepInlineCode: true,
    bulletStyle: 'auto',
    taskStyle: 'brackets',
    tableRowDividers: false,
    wrapTablesInCodeBlock: false,
    wrapCode: true,
    ...userOptions,
    elements: {
      ...DEFAULT_ELEMENTS,
      ...(userOptions.elements || {}),
    },
  };

  const isUnlimited = !options.maxWidth || !Number.isFinite(options.maxWidth);
  const minTableWidth = findMinDocumentWidth(blocks, options.style, options.elements);
  const effectiveWidth = isUnlimited ? null : Math.max(options.maxWidth, minTableWidth);
  const footnotes = [];

  let text = renderBlocks(blocks, effectiveWidth, options, footnotes);

  if (footnotes.length > 0) {
    const hrWidth = isUnlimited ? DEFAULT_HR_WIDTH : effectiveWidth;
    const hr = options.style === 'unicode' ? '─'.repeat(hrWidth) : '-'.repeat(hrWidth);
    const fnLines = footnotes.map((url, idx) => {
      const prefix = `[${idx + 1}] `;
      const wrapLimit = isUnlimited ? null : Math.max(10, effectiveWidth - prefix.length);
      const wrapped = wrapText(url, wrapLimit);
      return wrapped.map((l, i) => (i === 0 ? prefix + l : ' '.repeat(prefix.length) + l)).join('\n');
    });
    text += `\n\n${hr}\n${fnLines.join('\n')}`;
  }

  return { text, effectiveWidth, minTableWidth };
}