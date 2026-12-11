/*
 * Jotter appearance: theme catalog, custom colors/fonts, persistence.
 *
 * Loaded in <head> before the stylesheets so the saved theme is applied before
 * the first paint. Each theme lists a small set of base colors; related tokens
 * (hover, soft accents, syntax ink, headings, selection) are derived here so a
 * theme is always complete. Users can override individual colors per theme and
 * pick fonts for text, headings, code and the interface.
 */
(() => {
  'use strict';

  const STORE = 'jot.theme';
  const MODE_STORE = 'jot.theme.';
  const CUSTOM_STORE = 'jot.custom';
  const LEGACY_FONT = 'jot.font';

  const rgb = (value) => {
    let h = String(value || '#000').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, weight) => {
    const A = rgb(a), B = rgb(b);
    return hex(A[0] * weight + B[0] * (1 - weight), A[1] * weight + B[1] * (1 - weight), A[2] * weight + B[2] * (1 - weight));
  };
  const channel = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const lum = (value) => {
    const [r, g, b] = rgb(value);
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  };
  const contrast = (a, b) => {
    const x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  const ink = (bg) => (contrast(bg, '#ffffff') >= contrast(bg, '#10161a') ? '#ffffff' : '#10161a');
  const isLightColor = (c) => lum(c) > 0.4;
  /* Nudge a color until it reads against a background; keeps palettes legible
     even when a theme's signature color is a little too light or too dark. */
  const ensure = (color, bg, target) => {
    let c = color;
    const toward = isLightColor(bg) ? '#000000' : '#ffffff';
    for (let i = 0; i < 14 && contrast(c, bg) < target; i++) c = mix(c, toward, 0.88);
    return c;
  };

  const lsGet = (key) => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const lsSet = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { /* storage unavailable */ } };
  const lsDel = (key) => { try { localStorage.removeItem(key); } catch (e) { /* storage unavailable */ } };

  /* ------------------------------------------------------------- fonts ---- */
  const FONTS = [
    { id: 'system-sans', label: 'System Sans', kind: 'sans', stack: '"Aptos", "Segoe UI Variable", "Segoe UI", "Trebuchet MS", sans-serif' },
    { id: 'inter', label: 'Inter / Helvetica', kind: 'sans', stack: 'Inter, "Helvetica Neue", Helvetica, Arial, sans-serif' },
    { id: 'humanist', label: 'Humanist', kind: 'sans', stack: 'Optima, Candara, "Segoe UI", sans-serif' },
    { id: 'rounded', label: 'Rounded', kind: 'sans', stack: '"SF Pro Rounded", Nunito, "Varela Round", "Segoe UI", sans-serif' },
    { id: 'geometric', label: 'Geometric', kind: 'sans', stack: 'Futura, "Century Gothic", "Avenir Next", "Segoe UI", sans-serif' },
    { id: 'serif', label: 'Serif', kind: 'serif', stack: '"Iowan Old Style", Charter, "Palatino Linotype", Georgia, serif' },
    { id: 'book', label: 'Book', kind: 'serif', stack: 'Baskerville, "Palatino Linotype", "Book Antiqua", Georgia, serif' },
    { id: 'slab', label: 'Slab', kind: 'serif', stack: '"Roboto Slab", Rockwell, "Courier New", serif' },
    { id: 'mono', label: 'System Mono', kind: 'mono', stack: 'ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, "Liberation Mono", monospace' },
    { id: 'cascadia', label: 'Cascadia Code', kind: 'mono', stack: '"Cascadia Code", "Cascadia Mono", Consolas, "Courier New", monospace' },
    { id: 'fira', label: 'Fira Code', kind: 'mono', stack: '"Fira Code", "JetBrains Mono", Consolas, monospace' },
    { id: 'iosevka', label: 'Iosevka', kind: 'mono', stack: 'Iosevka, "JetBrains Mono", Consolas, monospace' },
    { id: 'typewriter', label: 'Typewriter', kind: 'mono', stack: '"Courier New", Courier, monospace' },
  ];
  const fontById = new Map(FONTS.map((f) => [f.id, f]));
  const cleanFamily = (name) => String(name || '').replace(/["';]/g, '').trim();
  const fontStack = (id, fallback = 'sans-serif') => {
    if (!id) return null;
    if (id.startsWith('sys:')) {
      const family = cleanFamily(id.slice(4));
      return family ? '"' + family + '", ' + fallback : null;
    }
    return (fontById.get(id) || null)?.stack || null;
  };

  /* --------------------------------------------------- system fonts ----- */
  const INSTALLED_STORE = 'jot.fonts.installed';
  const storedFonts = () => {
    try {
      const list = JSON.parse(lsGet(INSTALLED_STORE) || '[]');
      return Array.isArray(list) ? list.filter((f) => typeof f === 'string' && f.trim()) : [];
    } catch (e) {
      return [];
    }
  };
  let installedFonts = storedFonts();

  async function scanFonts() {
    if (typeof window.queryLocalFonts !== 'function') return { status: 'unsupported', families: installedFonts };
    try {
      const list = await window.queryLocalFonts();
      const families = [...new Set((list || []).map((f) => f && f.family).filter(Boolean))]
        .map((f) => String(f).trim()).filter(Boolean).sort((a, b) => a.localeCompare(b));
      if (families.length) {
        installedFonts = families;
        lsSet(INSTALLED_STORE, JSON.stringify(families));
      }
      return { status: 'ok', families: installedFonts };
    } catch (e) {
      return { status: (e && e.name === 'NotAllowedError') ? 'denied' : 'error', families: installedFonts, message: e && e.message };
    }
  }

  const FONT_SLOTS = [
    { key: 'text', label: 'Text', hint: 'Body copy, lists, captions', var: '--doc-font', fallback: 'sans-serif' },
    { key: 'heading', label: 'Headings', hint: 'H1 to H6 and the outline', var: '--head-font', fallback: 'sans-serif' },
    { key: 'code', label: 'Code', hint: 'Code blocks, inline code, editors', var: '--mono', fallback: 'monospace' },
    { key: 'ui', label: 'Interface', hint: 'Menus, toolbar and chrome', var: '--sans', fallback: 'sans-serif' },
  ];

  const SIZES = [
    { key: 'text', label: 'Text size', unit: 'px', min: 12, max: 24, step: 1, def: 16, var: '--doc-size' },
    { key: 'heading', label: 'Heading scale', unit: '%', min: 70, max: 160, step: 5, def: 100, var: '--heading-scale' },
    { key: 'code', label: 'Code size', unit: 'px', min: 10, max: 22, step: 1, def: 13, var: '--code-size' },
  ];

  /* ------------------------------------------------------------ colors ---- */
  const COLORS = [
    { key: 'bg', label: 'Page background', var: '--bg', group: 'Surfaces' },
    { key: 'paper', label: 'Document background', var: '--paper', group: 'Surfaces' },
    { key: 'line', label: 'Borders', var: '--line', group: 'Surfaces' },
    { key: 'codeBg', label: 'Code block background', var: '--code-bg', group: 'Surfaces' },
    { key: 'codeInlineBg', label: 'Inline code background', var: '--code-inline-bg', group: 'Surfaces' },
    { key: 'theadBg', label: 'Table header background', var: '--thead-bg', group: 'Surfaces' },
    { key: 'fg', label: 'Body text', var: '--fg', group: 'Text' },
    { key: 'muted', label: 'Muted text', var: '--muted', group: 'Text' },
    { key: 'strong', label: 'Bold text', var: '--strong', group: 'Text' },
    { key: 'link', label: 'Links', var: '--link', group: 'Text' },
    { key: 'quote', label: 'Blockquotes', var: '--quote', group: 'Text' },
    { key: 'h1', label: 'Heading 1', var: '--h1', group: 'Headings' },
    { key: 'h2', label: 'Heading 2', var: '--h2', group: 'Headings' },
    { key: 'h3', label: 'Heading 3', var: '--h3', group: 'Headings' },
    { key: 'h4', label: 'Heading 4', var: '--h4', group: 'Headings' },
    { key: 'h5', label: 'Heading 5', var: '--h5', group: 'Headings' },
    { key: 'h6', label: 'Heading 6', var: '--h6', group: 'Headings' },
    { key: 'brand', label: 'UI accent', var: '--brand', group: 'Accents' },
    { key: 'accent', label: 'Secondary accent', var: '--accent', group: 'Accents' },
    { key: 'markBg', label: 'Highlight', var: '--mark-bg', group: 'Accents' },
    { key: 'selBg', label: 'Text selection', var: '--sel-bg', group: 'Accents' },
  ];

  const theme = (id, name, mode, c) => {
    const light = mode === 'light';
    const fg = ensure(c.fg, c.paper, 7);
    const muted = ensure(c.muted, c.paper, 4.5);
    const brand = ensure(c.brand, c.paper, 4.5);
    const accent = ensure(c.accent, c.paper, 3.6);
    const danger = ensure(c.danger, c.paper, 4.5);
    const warning = ensure(c.warning || c.accent, c.paper, 4.5);
    const cmd = ensure(c.cmd || brand, c.paper, 3.2);
    const edit = ensure(c.edit || brand, c.paper, 3.2);
    const codeBg = c.codeBg || (light ? mix(c.bg, c.paper, 0.45) : mix(c.bg, '#000000', 0.8));
    const markBg = c.markBg || mix(accent, c.paper, light ? 0.3 : 0.34);
    const selBg = c.selBg || mix(brand, c.paper, light ? 0.24 : 0.32);
    const note = ensure(c.note || cmd, c.paper, 4.5);
    const tip = ensure(c.tip || edit, c.paper, 4.5);
    const vars = {
      '--bg': c.bg,
      '--paper': c.paper,
      '--fg': fg,
      '--muted': muted,
      '--line': c.line,
      '--line-soft': c.lineSoft || mix(c.line, c.bg, 0.55),
      '--hover': c.hover || mix(brand, c.paper, light ? 0.06 : 0.12),
      '--brand': brand,
      '--brand-soft': c.brandSoft || mix(brand, c.paper, light ? 0.12 : 0.2),
      '--brand-ink': c.brandInk || ensure(light ? mix(brand, '#000000', 0.86) : mix(brand, '#ffffff', 0.82), c.paper, 4.5),
      '--cmd': cmd,
      '--edit': edit,
      '--danger-bg': c.dangerBg || mix(danger, c.paper, light ? 0.12 : 0.16),
      '--code-bg': codeBg,
      '--code-inline-bg': c.codeInlineBg || codeBg,
      '--thead-bg': c.theadBg || codeBg,
      '--h1': c.h1 || fg,
      '--h2': c.h2 || fg,
      '--h3': c.h3 || fg,
      '--h4': c.h4 || fg,
      '--h5': c.h5 || fg,
      '--h6': c.h6 || fg,
      '--strong': c.strong || fg,
      '--link': c.link || brand,
      '--quote': c.quote || muted,
      '--mark-bg': markBg,
      '--mark-fg': ensure(fg, markBg, 4.5),
      '--sel-bg': selBg,
      '--accent': accent,
      '--accent-soft': c.accentSoft || mix(accent, c.paper, light ? 0.16 : 0.18),
      '--shadow': light
        ? '0 1px 2px rgba(36,48,58,.04), 0 8px 24px rgba(36,48,58,.06)'
        : '0 1px 2px rgba(0,0,0,.22), 0 10px 28px rgba(0,0,0,.32)',
      '--tk-com': ensure(c.tkCom || muted, codeBg, 4),
      '--tk-str': ensure(c.tkStr || brand, codeBg, 4.5),
      '--tk-num': ensure(c.tkNum || accent, codeBg, 4.5),
      '--tk-kw': ensure(c.tkKw || danger, codeBg, 4.5),
      '--tk-fn': ensure(c.tkFn || cmd, codeBg, 4.5),
      '--tk-key': ensure(c.tkKey || edit, codeBg, 4.5),
      '--note': note,
      '--tip': tip,
      '--warning': warning,
      '--danger': danger,
      '--on-brand': ink(brand),
      '--on-danger': ink(danger),
    };
    return { id, name, mode, colors: Object.assign({}, c, { fg, muted, brand, accent, danger, warning, codeBg }), vars };
  };
  const L = (id, name, c) => theme(id, name, 'light', c);
  const D = (id, name, c) => theme(id, name, 'dark', c);

  const THEMES = [
    /* ---------------------------------------------------------- light ---- */
    L('porcelain', 'Porcelain', {
      bg: '#f5f3ef', paper: '#fffefb', fg: '#232b32', muted: '#667079', line: '#ded8d0',
      brand: '#1a716f', accent: '#d9763c', danger: '#c4473f', warning: '#9c6c12',
    }),
    L('one-light', 'One Light', {
      bg: '#f4f5f7', paper: '#fbfbfc', fg: '#383a42', muted: '#696c77', line: '#d8d9df',
      brand: '#4078f2', accent: '#c18401', danger: '#e45649', warning: '#c18401', codeBg: '#f0f1f3',
      tkCom: '#9aa0ab', tkStr: '#3f8f3c', tkNum: '#b76b00', tkKw: '#a626a4', tkFn: '#4078f2', tkKey: '#b76b00',
    }),
    L('github-light', 'GitHub Light', {
      bg: '#f6f8fa', paper: '#ffffff', fg: '#1f2328', muted: '#656d76', line: '#d0d7de',
      brand: '#0969da', accent: '#bf3989', danger: '#cf222e', warning: '#9a6700', codeBg: '#f6f8fa',
      tkCom: '#6e7781', tkStr: '#0a3069', tkNum: '#0550ae', tkKw: '#cf222e', tkFn: '#8250df', tkKey: '#953800',
    }),
    L('solarized-light', 'Solarized Light', {
      bg: '#fdf6e3', paper: '#fffbf0', fg: '#4b5d64', muted: '#657b83', line: '#e6ddc8',
      brand: '#1f6fa8', accent: '#b3500f', danger: '#c53030', warning: '#9c7a00', codeBg: '#f7efd9',
      tkCom: '#93a1a1', tkStr: '#2f7d74', tkNum: '#b3500f', tkKw: '#7c8f00', tkFn: '#1f6fa8', tkKey: '#9c7a00',
    }),
    L('catppuccin-latte', 'Catppuccin Latte', {
      bg: '#eef1f5', paper: '#fbfbfd', fg: '#4c4f69', muted: '#6c6f85', line: '#d3d6e3',
      brand: '#8839ef', accent: '#c2500a', danger: '#d20f39', warning: '#a06a10', codeBg: '#eef0f5',
      tkCom: '#8c8fa1', tkStr: '#3f7d4e', tkNum: '#c2500a', tkKw: '#8839ef', tkFn: '#1e66f5', tkKey: '#9c5a00',
    }),
    L('rose-pine-dawn', 'Rosé Pine Dawn', {
      bg: '#faf4ed', paper: '#fffaf3', fg: '#575279', muted: '#7a7692', line: '#e4dcd4',
      brand: '#7d6698', accent: '#b4637a', danger: '#b4495e', warning: '#a06a10', codeBg: '#f6efe8',
    }),
    L('gruvbox-light', 'Gruvbox Light', {
      bg: '#f2e5bc', paper: '#fbf1c7', fg: '#3c3836', muted: '#665c54', line: '#d5c4a1',
      brand: '#076678', accent: '#b57614', danger: '#9d0006', warning: '#94631a', codeBg: '#f3e8c8',
      tkCom: '#928374', tkStr: '#79740e', tkNum: '#8f3f71', tkKw: '#9d0006', tkFn: '#076678', tkKey: '#b57614',
    }),
    L('snow-storm', 'Snow Storm', {
      bg: '#eceff4', paper: '#f8fafc', fg: '#2e3440', muted: '#4c566a', line: '#d8dee9',
      brand: '#5e81ac', accent: '#b04a55', danger: '#a03a45', warning: '#a06a10', codeBg: '#e9edf3',
      tkCom: '#7b879c', tkStr: '#4e7a63', tkNum: '#a06a10', tkKw: '#a03a45', tkFn: '#5e81ac', tkKey: '#6f7d2f',
    }),
    L('everforest-light', 'Everforest Light', {
      bg: '#f3ead3', paper: '#fdf6e3', fg: '#5c6a72', muted: '#75837b', line: '#e5ddc9',
      brand: '#6f8100', accent: '#b35c00', danger: '#b1413e', warning: '#98700f', codeBg: '#f5eeda',
      tkCom: '#8a957f', tkStr: '#6f8100', tkNum: '#b35c00', tkKw: '#b1413e', tkFn: '#2f7f8f', tkKey: '#98700f',
    }),
    L('tokyo-night-day', 'Tokyo Night Day', {
      bg: '#e1e2e7', paper: '#f4f5f8', fg: '#343b58', muted: '#5f6789', line: '#c9ccd9',
      brand: '#2568d8', accent: '#9854a8', danger: '#d81b57', warning: '#9a6a00', codeBg: '#e8e9ef',
      tkCom: '#7b85a8', tkStr: '#2f7d74', tkNum: '#9a6a00', tkKw: '#9854a8', tkFn: '#2568d8', tkKey: '#8f5e00',
    }),
    L('ayu-light', 'Ayu Light', {
      bg: '#f5f6f7', paper: '#fdfdfe', fg: '#4a5560', muted: '#6f7a85', line: '#e2e6ea',
      brand: '#1f7fc4', accent: '#c96a1f', danger: '#c44a4a', warning: '#a06a00', codeBg: '#f2f4f6',
    }),
    L('papercolor-light', 'PaperColor Light', {
      bg: '#eeeeee', paper: '#f7f7f7', fg: '#444444', muted: '#6b6b6b', line: '#d6d6d6',
      brand: '#00738f', accent: '#c05500', danger: '#af0000', warning: '#8a6000', codeBg: '#e9e9e9',
    }),
    L('manuscript', 'Manuscript', {
      bg: '#f4ecdd', paper: '#fdf7eb', fg: '#3d3327', muted: '#7a6a55', line: '#e3d5bd',
      brand: '#8a5a2b', accent: '#9a6a24', danger: '#a8443c', warning: '#8a6410', codeBg: '#f2e8d5',
    }),
    L('sandstone', 'Sandstone', {
      bg: '#f4eee6', paper: '#fffaf3', fg: '#3a3028', muted: '#7d7064', line: '#e2d6c7',
      brand: '#a2572f', accent: '#a8721c', danger: '#b0443f', warning: '#94660f', codeBg: '#f3ece1',
    }),
    L('blueprint', 'Blueprint', {
      bg: '#eaf1fa', paper: '#fbfdff', fg: '#1f3347', muted: '#5c7389', line: '#cbdcee',
      brand: '#1f5f9e', accent: '#b56a35', danger: '#bb4450', warning: '#94660f', codeBg: '#e9f0f9',
    }),
    L('lavender', 'Lavender', {
      bg: '#f2eef8', paper: '#fcfaff', fg: '#322d42', muted: '#736a86', line: '#ddd4ea',
      brand: '#6d4c9e', accent: '#a25680', danger: '#b04458', warning: '#906712', codeBg: '#f0ebf8',
    }),
    L('ocean-breeze', 'Ocean Breeze', {
      bg: '#ecf5f7', paper: '#fbfeff', fg: '#20343c', muted: '#5f7883', line: '#cde1e5',
      brand: '#146f7e', accent: '#c9773c', danger: '#bf4c51', warning: '#96690f', codeBg: '#e9f2f4',
    }),
    L('mint-tea', 'Mint Tea', {
      bg: '#edf7f1', paper: '#fbfffc', fg: '#24352c', muted: '#647b6e', line: '#d0e4d6',
      brand: '#2a7d5b', accent: '#b8752d', danger: '#b0434b', warning: '#94660f', codeBg: '#e8f3ec',
    }),
    L('cherry-blossom', 'Cherry Blossom', {
      bg: '#fff0f4', paper: '#fffbfc', fg: '#3b2830', muted: '#82636f', line: '#efd3dc',
      brand: '#a83a58', accent: '#b87340', danger: '#b43a4b', warning: '#99690f', codeBg: '#fcebef',
    }),
    L('sunflower', 'Sunflower', {
      bg: '#fffbe6', paper: '#fffef7', fg: '#332f18', muted: '#6f6a45', line: '#ebdfae',
      brand: '#6f5a10', accent: '#a87c00', danger: '#a8443c', warning: '#8a6400', codeBg: '#fbf3d6',
    }),
    L('bluloco-light', 'Bluloco Light', {
      bg: '#f1f5fa', paper: '#ffffff', fg: '#2f343b', muted: '#667085', line: '#d7e0eb',
      brand: '#1a6fd4', accent: '#c2571f', danger: '#cf222e', warning: '#9a6700', codeBg: '#edf2f9',
      tkCom: '#7b8794', tkStr: '#2f7d4f', tkNum: '#b3500f', tkKw: '#a626a4', tkFn: '#1a6fd4', tkKey: '#a06900',
    }),
    L('solo-leveling-light', 'Solo Leveling Light', {
      bg: '#e7f3fb', paper: '#fbfdff', fg: '#0f2333', muted: '#4f6b80', line: '#cce1f0',
      brand: '#0b7fbf', accent: '#6446d8', danger: '#c7304c', warning: '#8f6400', codeBg: '#f0f8fd',
      tkCom: '#5f7a8e', tkStr: '#147a55', tkNum: '#8f6400', tkKw: '#7a35c7', tkFn: '#0b7fbf', tkKey: '#9a5a00',
    }),

    /* ----------------------------------------------------------- dark ---- */
    D('midnight', 'Midnight', {
      bg: '#12161b', paper: '#1a2027', fg: '#e6eaee', muted: '#98a4af', line: '#313c46',
      brand: '#5cc9c2', accent: '#f0a06a', danger: '#ff8d89', warning: '#f0c86a', codeBg: '#151a20',
    }),
    D('one-dark-pro', 'One Dark Pro', {
      bg: '#282c34', paper: '#21252b', fg: '#abb2bf', muted: '#8b919c', line: '#3b4048',
      brand: '#61afef', accent: '#d19a66', danger: '#e06c75', warning: '#e5c07b', codeBg: '#22262c',
      tkCom: '#7f848e', tkStr: '#98c379', tkNum: '#d19a66', tkKw: '#c678dd', tkFn: '#61afef', tkKey: '#e5c07b',
    }),
    D('tokyo-night', 'Tokyo Night', {
      bg: '#1a1b26', paper: '#16161e', fg: '#c0caf5', muted: '#7f87b3', line: '#2a2e42',
      brand: '#7aa2f7', accent: '#ff9e64', danger: '#f7768e', warning: '#e0af68', codeBg: '#1b1c27',
      tkCom: '#7f87b3', tkStr: '#9ece6a', tkNum: '#ff9e64', tkKw: '#bb9af7', tkFn: '#7aa2f7', tkKey: '#e0af68',
    }),
    D('monokai', 'Monokai', {
      bg: '#272822', paper: '#1f201b', fg: '#f8f8f2', muted: '#9a978c', line: '#3e3d32',
      brand: '#66d9ef', accent: '#fd971f', danger: '#f92672', warning: '#e6db74', codeBg: '#22231e',
      tkCom: '#9a978c', tkStr: '#e6db74', tkNum: '#ae81ff', tkKw: '#f92672', tkFn: '#a6e22e', tkKey: '#66d9ef',
    }),
    D('dracula', 'Dracula', {
      bg: '#282a36', paper: '#21222c', fg: '#f8f8f2', muted: '#8b93b8', line: '#3a3d4d',
      brand: '#bd93f9', accent: '#ffb86c', danger: '#ff6e6e', warning: '#f1fa8c', codeBg: '#23242e',
      tkCom: '#8b93b8', tkStr: '#f1fa8c', tkNum: '#bd93f9', tkKw: '#ff79c6', tkFn: '#50fa7b', tkKey: '#8be9fd',
    }),
    D('nord', 'Nord', {
      bg: '#2e3440', paper: '#272c36', fg: '#eceff4', muted: '#9aa6bb', line: '#3b4252',
      brand: '#88c0d0', accent: '#d08770', danger: '#d0727a', warning: '#ebcb8b', codeBg: '#2b313b',
      tkCom: '#9aa6bb', tkStr: '#a3be8c', tkNum: '#b48ead', tkKw: '#81a1c1', tkFn: '#88c0d0', tkKey: '#ebcb8b',
    }),
    D('gruvbox-dark', 'Gruvbox Dark', {
      bg: '#282828', paper: '#1d2021', fg: '#ebdbb2', muted: '#a89984', line: '#3c3836',
      brand: '#83a598', accent: '#d79921', danger: '#fb6f5e', warning: '#fabd2f', codeBg: '#212324',
      tkCom: '#a89984', tkStr: '#b8bb26', tkNum: '#d3869b', tkKw: '#fb4934', tkFn: '#8ec07c', tkKey: '#fabd2f',
    }),
    D('catppuccin-mocha', 'Catppuccin Mocha', {
      bg: '#1e1e2e', paper: '#181825', fg: '#cdd6f4', muted: '#a6adc8', line: '#313244',
      brand: '#cba6f7', accent: '#fab387', danger: '#f38ba8', warning: '#f9e2af', codeBg: '#1b1b29',
      tkCom: '#9399b2', tkStr: '#a6e3a1', tkNum: '#fab387', tkKw: '#cba6f7', tkFn: '#89b4fa', tkKey: '#f9e2af',
    }),
    D('solarized-dark', 'Solarized Dark', {
      bg: '#002b36', paper: '#073642', fg: '#eee8d5', muted: '#93a1a1', line: '#1f4a55',
      brand: '#2aa198', accent: '#e05a1f', danger: '#ef5b4a', warning: '#c9a227', codeBg: '#042f3a',
      tkCom: '#93a1a1', tkStr: '#4fc3b8', tkNum: '#e07a4a', tkKw: '#a3b85a', tkFn: '#5ba7e8', tkKey: '#d4b34a',
    }),
    D('rose-pine', 'Rosé Pine', {
      bg: '#191724', paper: '#1f1d2e', fg: '#e0def4', muted: '#948fb1', line: '#26233a',
      brand: '#c4a7e7', accent: '#f6c177', danger: '#eb6f92', warning: '#f6c177', codeBg: '#1c1a29',
      tkCom: '#948fb1', tkStr: '#9ccfd8', tkNum: '#f6c177', tkKw: '#c4a7e7', tkFn: '#ebbcba', tkKey: '#31748f',
    }),
    D('kanagawa', 'Kanagawa', {
      bg: '#1f1f28', paper: '#16161d', fg: '#dcd7ba', muted: '#9a9790', line: '#2a2a37',
      brand: '#7e9cd8', accent: '#ffa066', danger: '#e46876', warning: '#e6c384', codeBg: '#1c1c24',
      tkCom: '#9a9790', tkStr: '#98bb6c', tkNum: '#ffa066', tkKw: '#957fb8', tkFn: '#7e9cd8', tkKey: '#e6c384',
    }),
    D('everforest-dark', 'Everforest Dark', {
      bg: '#2d353b', paper: '#232a2e', fg: '#d3c6aa', muted: '#9da9a0', line: '#3d484d',
      brand: '#a7c080', accent: '#dbbc7f', danger: '#e67e80', warning: '#dbbc7f', codeBg: '#2a3236',
      tkCom: '#9da9a0', tkStr: '#a7c080', tkNum: '#dbbc7f', tkKw: '#e67e80', tkFn: '#7fbbb3', tkKey: '#dbbc7f',
    }),
    D('night-owl', 'Night Owl', {
      bg: '#011627', paper: '#01111d', fg: '#d6deeb', muted: '#8fa3b8', line: '#1d3b53',
      brand: '#82aaff', accent: '#ecc48d', danger: '#ef5350', warning: '#ecc48d', codeBg: '#06182a',
      tkCom: '#8fa3b8', tkStr: '#ecc48d', tkNum: '#f78c6c', tkKw: '#c792ea', tkFn: '#82aaff', tkKey: '#addb67',
    }),
    D('material-palenight', 'Material Palenight', {
      bg: '#292d3e', paper: '#202331', fg: '#a6accd', muted: '#8c92ae', line: '#353a52',
      brand: '#c792ea', accent: '#ffcb6b', danger: '#f07178', warning: '#ffcb6b', codeBg: '#252838',
      tkCom: '#8c92ae', tkStr: '#c3e88d', tkNum: '#f78c6c', tkKw: '#c792ea', tkFn: '#82aaff', tkKey: '#ffcb6b',
    }),
    D('ayu-dark', 'Ayu Dark', {
      bg: '#0b0e14', paper: '#0f141c', fg: '#b3b1ad', muted: '#7f838c', line: '#1e2530',
      brand: '#59c2ff', accent: '#ffb454', danger: '#f28779', warning: '#ffb454', codeBg: '#0d1117',
      tkCom: '#7f838c', tkStr: '#aad94c', tkNum: '#d2a6ff', tkKw: '#ff8f40', tkFn: '#59c2ff', tkKey: '#ffb454',
    }),
    D('github-dark', 'GitHub Dark', {
      bg: '#0d1117', paper: '#161b22', fg: '#c9d1d9', muted: '#8b949e', line: '#30363d',
      brand: '#58a6ff', accent: '#d29922', danger: '#f85149', warning: '#d29922', codeBg: '#10151b',
      tkCom: '#8b949e', tkStr: '#a5d6ff', tkNum: '#79c0ff', tkKw: '#ff7b72', tkFn: '#d2a8ff', tkKey: '#ffa657',
    }),
    D('synthwave', 'Synthwave', {
      bg: '#241b2f', paper: '#1c1526', fg: '#e8dff5', muted: '#a599c4', line: '#34254a',
      brand: '#ff7edb', accent: '#fede5d', danger: '#fe4450', warning: '#fede5d', codeBg: '#201828',
      tkCom: '#a599c4', tkStr: '#fede5d', tkNum: '#f97e72', tkKw: '#ff7edb', tkFn: '#72f1b8', tkKey: '#fede5d',
    }),
    D('shades-of-purple', 'Shades of Purple', {
      bg: '#1e1e3f', paper: '#181834', fg: '#e6e1ff', muted: '#a49dd0', line: '#2f2f5c',
      brand: '#a599e9', accent: '#fad000', danger: '#ff628c', warning: '#fad000', codeBg: '#1b1b38',
      tkCom: '#a49dd0', tkStr: '#a5ff90', tkNum: '#ff9d00', tkKw: '#ff628c', tkFn: '#fb94ff', tkKey: '#fad000',
    }),
    D('coffee-house', 'Coffee House', {
      bg: '#191410', paper: '#211a15', fg: '#ece1d4', muted: '#a9988a', line: '#3a2e26',
      brand: '#d4a373', accent: '#e0a458', danger: '#e07a6b', warning: '#e0a458', codeBg: '#1c1612',
    }),
    D('obsidian', 'Obsidian', {
      bg: '#0b0c0e', paper: '#121417', fg: '#e8eaed', muted: '#9aa0a6', line: '#2a2e33',
      brand: '#8ab4f8', accent: '#e8b661', danger: '#f28b82', warning: '#e8b661', codeBg: '#0e1013',
    }),
    D('bluloco-dark', 'Bluloco Dark', {
      bg: '#1e2128', paper: '#252a33', fg: '#d6dde8', muted: '#8b96a8', line: '#39414d',
      brand: '#3b9eff', accent: '#ff936a', danger: '#f05252', warning: '#f9c440', codeBg: '#1b1f26',
      tkCom: '#7d8798', tkStr: '#3fc56b', tkNum: '#f9c440', tkKw: '#d272e8', tkFn: '#3b9eff', tkKey: '#f9c440',
    }),
    D('solo-leveling-dark', 'Solo Leveling Dark', {
      bg: '#04070d', paper: '#081120', fg: '#d9f3ff', muted: '#6f8ea8', line: '#17344c',
      brand: '#25b9ff', accent: '#8b5cff', danger: '#ff4d6d', warning: '#ffcf5c', codeBg: '#060d17',
      tkCom: '#5f7d96', tkStr: '#4fe3c1', tkNum: '#ffcf5c', tkKw: '#c58cff', tkFn: '#25b9ff', tkKey: '#ffcf5c',
    }),
  ];

  /* ids from the previous catalog that no longer exist */
  const ALIASES = {
    'olive-grove': 'everforest-light',
    'lavender-mist': 'lavender',
    'rose-quartz': 'rose-pine-dawn',
    'slate-paper': 'github-light',
    'peach-cream': 'catppuccin-latte',
    'nordic-frost': 'snow-storm',
    graphite: 'one-light',
    cornflower: 'tokyo-night-day',
    'sage-clay': 'everforest-light',
    'vanilla-bean': 'manuscript',
    amethyst: 'lavender',
    nightshade: 'dracula',
    emberwood: 'gruvbox-dark',
    'forest-night': 'everforest-dark',
    'deep-ocean': 'night-owl',
    'plum-wine': 'rose-pine',
    'neon-grid': 'synthwave',
    terminal: 'monokai',
    'amber-void': 'gruvbox-dark',
    'slate-storm': 'one-dark-pro',
    'navy-brass': 'nord',
    'cherry-noir': 'dracula',
    'violet-haze': 'shades-of-purple',
    'teal-abyss': 'kanagawa',
    'rust-desert': 'coffee-house',
    'ice-cave': 'github-dark',
  };

  const byId = new Map(THEMES.map((t) => [t.id, t]));
  const DEFAULT_LIGHT = 'porcelain';
  const DEFAULT_DARK = 'midnight';
  const systemDark = () => !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const loadCustom = () => {
    try {
      const raw = lsGet(CUSTOM_STORE);
      const o = raw ? JSON.parse(raw) : {};
      const colors = o.colors && typeof o.colors === 'object' ? o.colors : {};
      const fonts = o.fonts && typeof o.fonts === 'object' ? o.fonts : {};
      const sizes = o.sizes && typeof o.sizes === 'object' ? o.sizes : {};
      /* Migrate the single "headings" override from the first release. */
      let migrated = false;
      for (const bag of Object.values(colors)) {
        if (!bag || typeof bag !== 'object' || !bag['--heading']) continue;
        for (let i = 1; i <= 6; i++) if (!bag['--h' + i]) bag['--h' + i] = bag['--heading'];
        delete bag['--heading'];
        migrated = true;
      }
      if (migrated) lsSet(CUSTOM_STORE, JSON.stringify({ colors, fonts, sizes }));
      return { colors, fonts, sizes };
    } catch (e) {
      return { colors: {}, fonts: {}, sizes: {} };
    }
  };
  const custom = loadCustom();
  const saveCustom = () => lsSet(CUSTOM_STORE, JSON.stringify(custom));
  /* old single "document font" preference */
  if (!custom.fonts.text) {
    const legacy = lsGet(LEGACY_FONT);
    if (legacy === 'serif') custom.fonts.text = 'serif';
    else if (legacy === 'sans') custom.fonts.text = 'system-sans';
    if (custom.fonts.text) saveCustom();
  }
  lsDel(LEGACY_FONT);

  let current = THEMES[0];

  function resolve(id) {
    if (id === 'light') return byId.get(DEFAULT_LIGHT);
    if (id === 'dark') return byId.get(DEFAULT_DARK);
    return byId.get(id) || byId.get(ALIASES[id]) || null;
  }
  const effectiveCustom = (themeId) => custom.colors[themeId] || {};

  function apply(id, options) {
    const t = resolve(id) || resolve(DEFAULT_LIGHT);
    const root = document.documentElement;
    root.dataset.theme = t.id;
    root.dataset.mode = t.mode;
    for (const [name, value] of Object.entries(t.vars)) root.style.setProperty(name, value);

    const overrides = effectiveCustom(t.id);
    for (const [name, value] of Object.entries(overrides)) {
      if (name.startsWith('--')) root.style.setProperty(name, value);
    }
    if (overrides['--brand']) {
      root.style.setProperty('--on-brand', ink(overrides['--brand']));
      root.style.setProperty('--brand-soft', mix(overrides['--brand'], overrides['--paper'] || t.vars['--paper'], t.mode === 'light' ? 0.12 : 0.2));
    }
    if (overrides['--danger']) root.style.setProperty('--on-danger', ink(overrides['--danger']));

    for (const slot of FONT_SLOTS) {
      const stack = fontStack(custom.fonts[slot.key], slot.fallback);
      if (stack) root.style.setProperty(slot.var, stack);
      else root.style.removeProperty(slot.var);
    }
    for (const size of SIZES) {
      const value = Number(custom.sizes[size.key]);
      if (Number.isFinite(value) && value > 0) {
        root.style.setProperty(size.var, size.unit === '%' ? String(value / 100) : value + 'px');
      } else {
        root.style.removeProperty(size.var);
      }
    }
    root.dataset.font = custom.fonts.text === 'serif' || custom.fonts.text === 'book' || custom.fonts.text === 'slab' ? 'serif' : 'sans';
    root.style.colorScheme = t.mode;
    current = t;
    if (!options || options.save !== false) {
      lsSet(STORE, t.id);
      lsSet(MODE_STORE + t.mode, t.id);
    }
    return t;
  }

  function toggleTarget() {
    const mode = current.mode === 'light' ? 'dark' : 'light';
    const saved = resolve(lsGet(MODE_STORE + mode));
    if (saved && saved.mode === mode) return saved.id;
    return mode === 'dark' ? DEFAULT_DARK : DEFAULT_LIGHT;
  }

  function useSystem() {
    lsDel(STORE);
    const t = resolve(systemDark() ? DEFAULT_DARK : DEFAULT_LIGHT);
    apply(t.id, { save: false });
    return t;
  }

  const followingSystem = () => !lsGet(STORE);

  /* --------------------------------------------------- custom settings ---- */
  function setColors(patch) {
    const bag = custom.colors[current.id] || {};
    for (const [key, value] of Object.entries(patch)) {
      if (!value) delete bag[key];
      else bag[key] = value;
    }
    if (Object.keys(bag).length) custom.colors[current.id] = bag;
    else delete custom.colors[current.id];
    saveCustom();
    apply(current.id, { save: false });
    return custom.colors[current.id] || {};
  }

  function setFonts(patch) {
    for (const [key, value] of Object.entries(patch)) {
      if (!value) delete custom.fonts[key];
      else custom.fonts[key] = value;
    }
    saveCustom();
    apply(current.id, { save: false });
    return custom.fonts;
  }

  function setSizes(patch) {
    for (const [key, value] of Object.entries(patch)) {
      const field = SIZES.find((s) => s.key === key);
      const n = value === null || value === '' ? NaN : Number(value);
      if (!field || !Number.isFinite(n)) delete custom.sizes[key];
      else custom.sizes[key] = Math.max(field.min, Math.min(field.max, Math.round(n)));
    }
    saveCustom();
    apply(current.id, { save: false });
    return custom.sizes;
  }

  function resetColors() {
    delete custom.colors[current.id];
    saveCustom();
    apply(current.id, { save: false });
  }

  function resetFonts() {
    custom.fonts = {};
    custom.sizes = {};
    saveCustom();
    apply(current.id, { save: false });
  }

  const saved = resolve(lsGet(STORE));
  const initial = saved || resolve(systemDark() ? DEFAULT_DARK : DEFAULT_LIGHT);
  apply(initial.id, { save: false });

  window.JotThemes = {
    list: THEMES,
    get: (id) => resolve(id),
    current: () => current,
    currentId: () => current.id,
    apply,
    toggleTarget,
    useSystem,
    followingSystem,
    contrast,
    /* customization */
    colors: COLORS,
    fonts: FONTS,
    fontSlots: FONT_SLOTS,
    fontStack,
    scanFonts,
    installedFonts: () => installedFonts.slice(),
    customColor: (key) => {
      const css = (COLORS.find((c) => c.key === key) || {}).var;
      return css ? effectiveCustom(current.id)[css] || null : null;
    },
    hasCustomColors: () => Object.keys(effectiveCustom(current.id)).length > 0,
    setColors: (patch) => {
      const named = {};
      for (const [key, value] of Object.entries(patch)) {
        const field = COLORS.find((c) => c.key === key);
        if (field) named[field.var] = value;
      }
      return setColors(named);
    },
    setFonts,
    sizes: SIZES,
    setSizes,
    customSize: (key) => (custom.sizes[key] == null ? null : custom.sizes[key]),
    resetColors,
    resetFonts,
    customFont: (key) => custom.fonts[key] || '',
  };
})();
