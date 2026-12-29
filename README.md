# md2mono

Convert full Markdown documents—or just specific elements like tables—into clean, fixed-width monospace and ASCII text. Exact character wrapping, zero ANSI codes, zero dependencies.

**Web app:** [md2mono.com](https://md2mono.com) (offline-ready PWA)

## Features

- **Exact character wrapping** with configurable target width (`20–200` or unlimited)
- **Three rendering styles:** `unicode`, `ascii`, and `minimal`
- **GFM tables** with column alignment, cell wrapping, automatic minimum-width protection, and optional ```` ``` ```` code-block wrapping
- **Element-by-element control:** selectively convert or preserve original Markdown for tables, headings, lists, blockquotes/callouts, code blocks, and horizontal rules
- **GitHub callouts** (`[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`)
- **Task lists & nested lists** with clean hanging indents
- **Flexible links:** numbered footnotes, inline URLs, or hidden URLs
- **Built-in presets:** `default`, `slack`, `git`, `email`, `narrow`, `tables-only`
- **Zero dependencies** — works in browsers and Node.js (`>= 18`)

## CLI Usage

Run directly with `npx`:

```bash
npx md2mono README.md
npx md2mono README.md --width 72 --style ascii
npx md2mono notes.md --preset git -o notes.txt
npx md2mono report.md --preset tables-only
cat README.md | npx md2mono --preset slack
```

Or install globally:

```bash
npm install -g md2mono
md2mono --help
```

## JavaScript API

```js
import { markdownToMonospace } from 'md2mono';

const { text, effectiveWidth } = markdownToMonospace('# Hello\n\nClean **monospace**.', {
  maxWidth: 72,
  style: 'unicode',
  linkStyle: 'footnotes',
  wrapTablesInCodeBlock: false,
  elements: {
    tables: true,
    headings: true,
    lists: true,
    blockquotes: true,
    codeBlocks: true,
    hr: true,
  },
});

console.log(text);
```

## License

MIT © 2026 Mikael Brygger