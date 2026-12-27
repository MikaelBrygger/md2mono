import { parseMarkdown } from './parser.js';
import { renderDocument } from './renderer.js';

export function markdownToMonospace(markdown, options = {}) {
  const ast = parseMarkdown(markdown || '');
  return renderDocument(ast, options);
}