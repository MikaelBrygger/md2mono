#!/usr/bin/env node

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { markdownToMonospace } from '../src/index.js';

const PRESETS = {
  default: {
    maxWidth: 72,
    style: 'unicode',
    linkStyle: 'footnotes',
    keepEmphasis: true,
    bulletStyle: 'auto',
    taskStyle: 'brackets',
    tableRowDividers: false,
    wrapCode: true,
    keepInlineCode: true,
  },
  slack: {
    maxWidth: 60,
    style: 'unicode',
    linkStyle: 'inline',
    keepEmphasis: true,
    bulletStyle: 'auto',
    taskStyle: 'unicode',
    tableRowDividers: true,
    wrapCode: true,
    keepInlineCode: true,
  },
  git: {
    maxWidth: 72,
    style: 'ascii',
    linkStyle: 'footnotes',
    keepEmphasis: true,
    bulletStyle: '-',
    taskStyle: 'brackets',
    tableRowDividers: false,
    wrapCode: true,
    keepInlineCode: true,
  },
  email: {
    maxWidth: 72,
    style: 'minimal',
    linkStyle: 'footnotes',
    keepEmphasis: false,
    bulletStyle: '-',
    taskStyle: 'brackets',
    tableRowDividers: false,
    wrapCode: true,
    keepInlineCode: false,
  },
  narrow: {
    maxWidth: 42,
    style: 'ascii',
    linkStyle: 'hide',
    keepEmphasis: false,
    bulletStyle: '-',
    taskStyle: 'brackets',
    tableRowDividers: false,
    wrapCode: true,
    keepInlineCode: true,
  },
  'tables-only': {
    maxWidth: 72,
    style: 'unicode',
    linkStyle: 'footnotes',
    keepEmphasis: true,
    bulletStyle: 'auto',
    taskStyle: 'brackets',
    tableRowDividers: false,
    wrapTablesInCodeBlock: true,
    wrapCode: true,
    keepInlineCode: true,
    elements: {
      tables: true,
      headings: false,
      lists: false,
      blockquotes: false,
      codeBlocks: false,
      hr: false,
    },
  },

};

function getVersion() {
  const dir = dirname(fileURLToPath(import.meta.url));
  const pkg = JSON.parse(readFileSync(join(dir, '..', 'package.json'), 'utf8'));
  return pkg.version;
}

function printHelp() {
  console.log(`md2mono v${getVersion()} — Convert Markdown into clean, fixed-width monospace text

Usage:
  md2mono [file] [options]
  cat README.md | md2mono [options]

Options:
  -w, --width <n|none>     Max line width (20-200 or "none", default: 72)
  -s, --style <type>       Box/border style: unicode, ascii, minimal
  -p, --preset <name>      Preset: default, slack, git, email, narrow, tables-only
  -l, --links <mode>       Link handling: footnotes, inline, hide
  -o, --output <file>      Write output to a file instead of stdout
  -v, --version            Show version number
  -h, --help               Show this help message

Examples:
  md2mono README.md --width 80 --style ascii
  md2mono notes.md --preset git -o notes.txt
  cat doc.md | md2mono --preset slack`);
}

function parseArgs(argv) {
  let inputFile = null;
  let outputFile = null;
  let presetName = 'default';
  const overrides = {};

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === '-h' || arg === '--help') {
      printHelp();
      process.exit(0);
    }
    if (arg === '-v' || arg === '--version') {
      console.log(getVersion());
      process.exit(0);
    }
    if (arg === '-p' || arg === '--preset') {
      const val = argv[++i];
      if (!val || !PRESETS[val]) {
        console.error(`Error: Unknown preset "${val}". Use: ${Object.keys(PRESETS).join(', ')}`);
        process.exit(1);
      }
      presetName = val;
      continue;
    }
    if (arg === '-w' || arg === '--width') {
      const val = argv[++i];
      if (!val) {
        console.error('Error: --width requires a number or "none".');
        process.exit(1);
      }
      if (val.toLowerCase() === 'none') {
        overrides.maxWidth = null;
      } else {
        const n = Number(val);
        if (!Number.isFinite(n) || n < 20 || n > 200) {
          console.error('Error: --width must be between 20 and 200, or "none".');
          process.exit(1);
        }
        overrides.maxWidth = Math.round(n);
      }
      continue;
    }
    if (arg === '-s' || arg === '--style') {
      const val = argv[++i];
      if (!['unicode', 'ascii', 'minimal'].includes(val)) {
        console.error('Error: --style must be unicode, ascii, or minimal.');
        process.exit(1);
      }
      overrides.style = val;
      continue;
    }
    if (arg === '-l' || arg === '--links') {
      const val = argv[++i];
      if (!['footnotes', 'inline', 'hide'].includes(val)) {
        console.error('Error: --links must be footnotes, inline, or hide.');
        process.exit(1);
      }
      overrides.linkStyle = val;
      continue;
    }
    if (arg === '-o' || arg === '--output') {
      outputFile = argv[++i];
      if (!outputFile) {
        console.error('Error: --output requires a file path.');
        process.exit(1);
      }
      continue;
    }
    if (arg.startsWith('-')) {
      console.error(`Error: Unknown option "${arg}". Run "md2mono --help" for usage.`);
      process.exit(1);
    }
    if (!inputFile) {
      inputFile = arg;
    }
  }

  return {
    inputFile,
    outputFile,
    options: { ...PRESETS[presetName], ...overrides },
  };
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function main() {
  const { inputFile, outputFile, options } = parseArgs(process.argv.slice(2));

  let markdown = '';
  if (inputFile) {
    try {
      markdown = readFileSync(inputFile, 'utf8');
    } catch (err) {
      console.error(`Error reading "${inputFile}": ${err.message}`);
      process.exit(1);
    }
  } else if (!process.stdin.isTTY) {
    markdown = await readStdin();
  } else {
    printHelp();
    process.exit(0);
  }

  const { text } = markdownToMonospace(markdown, options);

  if (outputFile) {
    writeFileSync(outputFile, text + '\n', 'utf8');
  } else {
    process.stdout.write(text + '\n');
  }
}

main();