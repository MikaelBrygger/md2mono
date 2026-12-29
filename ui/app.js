import { markdownToMonospace } from '../src/index.js';

const SETTINGS_KEY = 'md2mono_settings';

const mdInput = document.getElementById('mdInput');
const monoOutput = document.getElementById('monoOutput');
const widthInput = document.getElementById('widthInput');
const styleSelect = document.getElementById('styleSelect');
const linkSelect = document.getElementById('linkSelect');
const emphasisCheck = document.getElementById('emphasisCheck');
const bulletSelect = document.getElementById('bulletSelect');
const taskSelect = document.getElementById('taskSelect');
const rowDividersCheck = document.getElementById('rowDividersCheck');
const wrapTablesCodeCheck = document.getElementById('wrapTablesCodeCheck');
const wrapCodeCheck = document.getElementById('wrapCodeCheck');
const inlineCodeCheck = document.getElementById('inlineCodeCheck');
const elTablesCheck = document.getElementById('elTablesCheck');
const elHeadingsCheck = document.getElementById('elHeadingsCheck');
const elListsCheck = document.getElementById('elListsCheck');
const elBlockquotesCheck = document.getElementById('elBlockquotesCheck');
const elCodeBlocksCheck = document.getElementById('elCodeBlocksCheck');
const elHrCheck = document.getElementById('elHrCheck');
const optionsBtn = document.getElementById('optionsBtn');
const optionsPopover = document.getElementById('optionsPopover');
const ruler = document.getElementById('ruler');
const notice = document.getElementById('notice');
const effectiveWidthLabel = document.getElementById('effectiveWidthLabel');
const presetSelect = document.getElementById('presetSelect');
const presetButtons = document.querySelectorAll('.presets button');
const themeBtn = document.getElementById('themeBtn');
const settingsBtn = document.getElementById('settingsBtn');
const controlsPanel = document.getElementById('controlsPanel');
const tabButtons = document.querySelectorAll('.mobile-tabs button');
const panes = document.querySelectorAll('.pane');

let isUnlimited = false;
let currentEffectiveWidth = 72;
let currentFilename = 'md2mono.txt';

const ALL_ELEMENTS = {
  tables: true,
  headings: true,
  lists: true,
  blockquotes: true,
  codeBlocks: true,
  hr: true,
};

const PRESETS = {
  default: {
    isUnlimited: false,
    width: 72,
    style: 'unicode',
    linkStyle: 'footnotes',
    keepEmphasis: true,
    bulletStyle: 'auto',
    taskStyle: 'brackets',
    tableRowDividers: false,
    wrapTablesInCodeBlock: false,
    wrapCode: true,
    keepInlineCode: true,
    elements: { ...ALL_ELEMENTS },
  },
  slack: {
    isUnlimited: false,
    width: 60,
    style: 'unicode',
    linkStyle: 'inline',
    keepEmphasis: true,
    bulletStyle: 'auto',
    taskStyle: 'unicode',
    tableRowDividers: true,
    wrapTablesInCodeBlock: false,
    wrapCode: true,
    keepInlineCode: true,
    elements: { ...ALL_ELEMENTS },
  },
  git: {
    isUnlimited: false,
    width: 72,
    style: 'ascii',
    linkStyle: 'footnotes',
    keepEmphasis: true,
    bulletStyle: '-',
    taskStyle: 'brackets',
    tableRowDividers: false,
    wrapTablesInCodeBlock: false,
    wrapCode: true,
    keepInlineCode: true,
    elements: { ...ALL_ELEMENTS },
  },
  email: {
    isUnlimited: false,
    width: 72,
    style: 'minimal',
    linkStyle: 'footnotes',
    keepEmphasis: false,
    bulletStyle: '-',
    taskStyle: 'brackets',
    tableRowDividers: false,
    wrapTablesInCodeBlock: false,
    wrapCode: true,
    keepInlineCode: false,
    elements: { ...ALL_ELEMENTS },
  },
  narrow: {
    isUnlimited: false,
    width: 42,
    style: 'ascii',
    linkStyle: 'hide',
    keepEmphasis: false,
    bulletStyle: '-',
    taskStyle: 'brackets',
    tableRowDividers: false,
    wrapTablesInCodeBlock: false,
    wrapCode: true,
    keepInlineCode: true,
    elements: { ...ALL_ELEMENTS },
  },
  'tables-only': {
    preserveWidth: true,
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

const SAMPLE_MD = `# Markdown to Monospace

Convert full Markdown documents into **clean, plain-text monospace** with *zero ANSI codes* and consistent alignment. Everything runs locally in your browser—ready to paste into plain-text editors, emails, code comments, or infinite canvases like [Grid Poetics](https://www.gridpoetics.com).

## How to Use

1. **Paste** or type your Markdown in the left editor.
2. Pick a **Width** (e.g. \`60\`, \`72\`, \`80\`, or \`None\` for unlimited) to keep lines within a fixed column.
3. Choose a **Style** (\`Unicode\`, \`ASCII\`, or \`Minimal\`) and how **Links** are handled.
4. Click **Copy** to grab the formatted result.

### Key Capabilities

- **Exact character width** with a visual ruler and automatic word wrapping
  - Nested lists keep clean hanging indents across wrapped lines
  - Long URLs stay out of the way when **Footnotes** is enabled
- [x] Full GFM tables with column alignment and cell wrapping
- [x] Automatic minimum-width protection for wide tables
- [x] Light and dark themes with zero external dependencies

> [!TIP]
> Try switching **Width** to \`60\` or \`None\`, picking a **Preset** in **Options**, or changing **Style** to \`ASCII\` to see how the entire document adapts in real time.

## Table Layout Example

| Element | Conversion Rule | Alignment |
| :--- | :--- | ---: |
| Headings | Underlined (\`H1\`/\`H2\`) or prefixed (\`H3\`+) | Left |
| Tables | Widest columns shrink first to fit target width | Mixed |
| Emphasis | \`**bold**\` → \`*bold*\`, \`*italic*\` → \`_italic_\`, \`~~strike~~\` → \`~strike~\` | Optional |
| Links | Collected as numbered footnotes at the bottom | Configurable |

---

## Code Blocks

\`\`\`js
import { markdownToMonospace } from './src/index.js';

const { text } = markdownToMonospace('# Hello\\n\\nClean monospace.', {
  maxWidth: 72,
  style: 'unicode',
});
\`\`\`
`;

function getElementsState() {
  return {
    tables: elTablesCheck.checked,
    headings: elHeadingsCheck.checked,
    lists: elListsCheck.checked,
    blockquotes: elBlockquotesCheck.checked,
    codeBlocks: elCodeBlocksCheck.checked,
    hr: elHrCheck.checked,
  };
}

function setElementsState(el = ALL_ELEMENTS) {
  elTablesCheck.checked = el.tables !== false;
  elHeadingsCheck.checked = el.headings !== false;
  elListsCheck.checked = el.lists !== false;
  elBlockquotesCheck.checked = el.blockquotes !== false;
  elCodeBlocksCheck.checked = el.codeBlocks !== false;
  elHrCheck.checked = el.hr !== false;
}

function syncDependentControls() {
  const tablesOn = elTablesCheck.checked;
  const listsOn = elListsCheck.checked;
  const codeOn = elCodeBlocksCheck.checked;

  rowDividersCheck.disabled = !tablesOn;
  wrapTablesCodeCheck.disabled = !tablesOn;
  bulletSelect.disabled = !listsOn;
  taskSelect.disabled = !listsOn;
  wrapCodeCheck.disabled = !codeOn;
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);

    if (typeof s.isUnlimited === 'boolean') isUnlimited = s.isUnlimited;
    if (isUnlimited) {
      widthInput.value = '';
    } else if (typeof s.width === 'number' && s.width >= 20 && s.width <= 200) {
      widthInput.value = String(s.width);
    }
    if (s.style) styleSelect.value = s.style;
    if (s.linkStyle) linkSelect.value = s.linkStyle;
    if (typeof s.keepEmphasis === 'boolean') emphasisCheck.checked = s.keepEmphasis;
    if (s.bulletStyle) bulletSelect.value = s.bulletStyle;
    if (s.taskStyle) taskSelect.value = s.taskStyle;
    if (typeof s.tableRowDividers === 'boolean') rowDividersCheck.checked = s.tableRowDividers;
    if (typeof s.wrapTablesInCodeBlock === 'boolean') wrapTablesCodeCheck.checked = s.wrapTablesInCodeBlock;
    if (typeof s.wrapCode === 'boolean') wrapCodeCheck.checked = s.wrapCode;
    if (typeof s.keepInlineCode === 'boolean') inlineCodeCheck.checked = s.keepInlineCode;
    if (s.elements && typeof s.elements === 'object') {
      setElementsState(s.elements);
    }
  } catch {
    // Ignore malformed localStorage data
  }
}

function saveSettings() {
  try {
    const data = {
      isUnlimited,
      width: Number(widthInput.value) || 72,
      style: styleSelect.value,
      linkStyle: linkSelect.value,
      keepEmphasis: emphasisCheck.checked,
      bulletStyle: bulletSelect.value,
      taskStyle: taskSelect.value,
      tableRowDividers: rowDividersCheck.checked,
      wrapTablesInCodeBlock: wrapTablesCodeCheck.checked,
      wrapCode: wrapCodeCheck.checked,
      keepInlineCode: inlineCodeCheck.checked,
      elements: getElementsState(),
    };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function applyPreset(name) {
  const p = PRESETS[name];
  if (!p) return;
  if (!p.preserveWidth) {
    isUnlimited = p.isUnlimited;
    widthInput.value = isUnlimited ? '' : String(p.width);
  }
  styleSelect.value = p.style;
  linkSelect.value = p.linkStyle;
  emphasisCheck.checked = p.keepEmphasis;
  bulletSelect.value = p.bulletStyle;
  taskSelect.value = p.taskStyle;
  rowDividersCheck.checked = p.tableRowDividers;
  wrapTablesCodeCheck.checked = p.wrapTablesInCodeBlock;
  wrapCodeCheck.checked = p.wrapCode;
  inlineCodeCheck.checked = p.keepInlineCode;
  setElementsState(p.elements);
  update();
}

function syncPresetSelect() {
  const currentWidth = Number(widthInput.value) || 72;
  const el = getElementsState();
  const match = Object.entries(PRESETS).find(([, p]) => {
    const widthMatches =
      p.preserveWidth ||
      (p.isUnlimited === isUnlimited && (isUnlimited || p.width === currentWidth));
    const pe = p.elements || ALL_ELEMENTS;
    const elementsMatch = Object.keys(ALL_ELEMENTS).every((k) => el[k] === pe[k]);

    return (
      widthMatches &&
      elementsMatch &&
      p.style === styleSelect.value &&
      p.linkStyle === linkSelect.value &&
      p.keepEmphasis === emphasisCheck.checked &&
      p.bulletStyle === bulletSelect.value &&
      p.taskStyle === taskSelect.value &&
      p.tableRowDividers === rowDividersCheck.checked &&
      p.wrapTablesInCodeBlock === wrapTablesCodeCheck.checked &&
      p.wrapCode === wrapCodeCheck.checked &&
      p.keepInlineCode === inlineCodeCheck.checked
    );
  });
  presetSelect.value = match ? match[0] : 'custom';
}

presetSelect.addEventListener('change', () => {
  if (presetSelect.value !== 'custom') {
    applyPreset(presetSelect.value);
  }
});

function syncThemeButton() {
  const isLight = document.documentElement.dataset.theme === 'light';
  const label = isLight ? 'Switch to dark mode' : 'Switch to light mode';
  themeBtn.setAttribute('aria-label', label);
  themeBtn.setAttribute('title', label);
}

themeBtn.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('theme', next);
  syncThemeButton();
});

// Mobile settings toggle
settingsBtn.addEventListener('click', () => {
  const isOpen = controlsPanel.classList.toggle('open');
  settingsBtn.setAttribute('aria-expanded', String(isOpen));
});

// Options popover toggle & outside-click / Esc close
function setPopoverOpen(open) {
  optionsPopover.classList.toggle('hidden', !open);
  optionsBtn.setAttribute('aria-expanded', String(open));
}

optionsBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  setPopoverOpen(optionsPopover.classList.contains('hidden'));
});

document.addEventListener('click', (e) => {
  if (!optionsPopover.classList.contains('hidden') && !optionsPopover.contains(e.target)) {
    setPopoverOpen(false);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setPopoverOpen(false);
});

// Mobile tabs
tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab;
    tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.tab === target));
    panes.forEach((p) => p.classList.toggle('active', p.dataset.pane === target));
    if (target === 'output') {
      updateRulerPosition();
    }
  });
});

function updateRulerPosition() {
  if (isUnlimited || !currentEffectiveWidth) {
    ruler.classList.add('hidden');
    return;
  }
  ruler.classList.remove('hidden');
  ruler.style.left = `calc(var(--editor-pad-x) * 2 + ${currentEffectiveWidth}ch - ${monoOutput.scrollLeft}px)`;
}

function update() {
  syncDependentControls();

  const requestedWidth = isUnlimited
    ? null
    : Math.max(20, Math.min(200, Number(widthInput.value) || 72));

  const options = {
    maxWidth: requestedWidth,
    style: styleSelect.value,
    linkStyle: linkSelect.value,
    keepEmphasis: emphasisCheck.checked,
    keepInlineCode: inlineCodeCheck.checked,
    bulletStyle: bulletSelect.value,
    taskStyle: taskSelect.value,
    tableRowDividers: rowDividersCheck.checked,
    wrapTablesInCodeBlock: wrapTablesCodeCheck.checked,
    wrapCode: wrapCodeCheck.checked,
    elements: getElementsState(),
  };

  const { text, effectiveWidth } = markdownToMonospace(mdInput.value, options);
  monoOutput.value = text;
  currentEffectiveWidth = effectiveWidth;

  effectiveWidthLabel.textContent = isUnlimited ? 'No limit' : `${effectiveWidth} ch`;
  updateRulerPosition();

  if (!isUnlimited && effectiveWidth > requestedWidth) {
    notice.textContent = `Width expanded to ${effectiveWidth} ch to fit the widest table.`;
    notice.classList.remove('hidden');
  } else {
    notice.classList.add('hidden');
  }

  presetButtons.forEach((btn) => {
    const val = btn.dataset.width;
    const active = isUnlimited ? val === 'none' : Number(val) === requestedWidth;
    btn.classList.toggle('active', active);
  });

  syncPresetSelect();
  saveSettings();
}

monoOutput.addEventListener('scroll', updateRulerPosition);

widthInput.addEventListener('input', () => {
  isUnlimited = false;
  update();
});

[
  mdInput,
  styleSelect,
  linkSelect,
  emphasisCheck,
  bulletSelect,
  taskSelect,
  rowDividersCheck,
  wrapTablesCodeCheck,
  wrapCodeCheck,
  inlineCodeCheck,
  elTablesCheck,
  elHeadingsCheck,
  elListsCheck,
  elBlockquotesCheck,
  elCodeBlocksCheck,
  elHrCheck,
].forEach((el) => {
  el.addEventListener('input', update);
  el.addEventListener('change', update);
});

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.dataset.width === 'none') {
      isUnlimited = true;
      widthInput.value = '';
    } else {
      isUnlimited = false;
      widthInput.value = btn.dataset.width;
    }
    update();
  });
});

// Drag & Drop .md / .txt files
mdInput.addEventListener('dragover', (e) => {
  e.preventDefault();
  mdInput.classList.add('drag-over');
});

mdInput.addEventListener('dragleave', () => {
  mdInput.classList.remove('drag-over');
});

mdInput.addEventListener('drop', async (e) => {
  e.preventDefault();
  mdInput.classList.remove('drag-over');
  const file = e.dataTransfer?.files?.[0];
  if (!file) return;
  try {
    mdInput.value = await file.text();
    currentFilename = file.name.replace(/\.[^.]+$/, '') + '.txt';
    update();
  } catch {
    // Ignore unreadable drops
  }
});

document.getElementById('pasteBtn').addEventListener('click', async () => {
  try {
    mdInput.value = await navigator.clipboard.readText();
    update();
  } catch {
    mdInput.focus();
  }
});

document.getElementById('clearBtn').addEventListener('click', () => {
  mdInput.value = '';
  currentFilename = 'md2mono.txt';
  update();
  mdInput.focus();
});

const copyBtn = document.getElementById('copyBtn');
copyBtn.addEventListener('click', async () => {
  await navigator.clipboard.writeText(monoOutput.value);
  copyBtn.textContent = 'Copied';
  setTimeout(() => (copyBtn.textContent = 'Copy'), 1200);
});

const copyCodeBtn = document.getElementById('copyCodeBtn');
copyCodeBtn.addEventListener('click', async () => {
  const fenced = '```\n' + monoOutput.value + '\n```';
  await navigator.clipboard.writeText(fenced);
  copyCodeBtn.textContent = 'Copied';
  setTimeout(() => (copyCodeBtn.textContent = 'Copy ```'), 1200);
});

document.getElementById('downloadBtn').addEventListener('click', () => {
  const blob = new Blob([monoOutput.value], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = currentFilename;
  a.click();
  URL.revokeObjectURL(url);
});

// Initialize
syncThemeButton();
loadSettings();
mdInput.value = SAMPLE_MD;
update();

// Register Service Worker for offline / PWA support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ignore registration errors (e.g. file:// protocol)
    });
  });
}