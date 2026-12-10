/*
 * Jotter appearance themes.
 *
 * Loaded in <head> before the stylesheets so the saved theme is applied before
 * the first paint. Colors are plain hex values; related tokens (hover, soft
 * brand, syntax defaults, readable button ink) are derived here so every theme
 * stays complete and consistent.
 */
(() => {
  'use strict';

  const STORE = 'jot.theme';
  const MODE_STORE = 'jot.theme.';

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

  const lsGet = (key) => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const lsSet = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { /* storage unavailable */ } };

  const theme = (id, name, mode, c) => {
    const light = mode === 'light';
    const vars = {
      '--bg': c.bg,
      '--paper': c.paper,
      '--fg': c.fg,
      '--muted': c.muted,
      '--line': c.line,
      '--line-soft': c.lineSoft || mix(c.line, c.bg, 0.55),
      '--hover': c.hover || mix(c.brand, c.paper, 0.08),
      '--brand': c.brand,
      '--brand-soft': c.brandSoft || mix(c.brand, c.paper, 0.13),
      '--brand-ink': c.brandInk || (light ? mix(c.brand, '#000000', 0.86) : mix(c.brand, '#ffffff', 0.82)),
      '--cmd': c.cmd || c.brand,
      '--edit': c.edit || c.brand,
      '--danger-bg': c.dangerBg || mix(c.danger, c.paper, 0.12),
      '--code-bg': c.codeBg || (light ? mix(c.bg, c.paper, 0.45) : mix(c.bg, '#000000', 0.8)),
      '--accent': c.accent,
      '--accent-soft': c.accentSoft || mix(c.accent, c.paper, 0.15),
      '--shadow': light
        ? '0 1px 2px rgba(36,48,58,.04), 0 8px 24px rgba(36,48,58,.06)'
        : '0 1px 2px rgba(0,0,0,.22), 0 10px 28px rgba(0,0,0,.32)',
      '--tk-com': c.tkCom || c.muted,
      '--tk-str': c.tkStr || c.brand,
      '--tk-num': c.tkNum || c.accent,
      '--tk-kw': c.tkKw || c.danger,
      '--tk-fn': c.tkFn || c.cmd || c.brand,
      '--tk-key': c.tkKey || c.edit || c.brand,
      '--note': c.note || c.cmd || c.brand,
      '--tip': c.tip || c.edit || c.brand,
      '--warning': c.warning || c.accent,
      '--danger': c.danger,
      '--on-brand': ink(c.brand),
      '--on-danger': ink(c.danger),
    };
    return { id, name, mode, colors: c, vars };
  };
  const L = (id, name, c) => theme(id, name, 'light', c);
  const D = (id, name, c) => theme(id, name, 'dark', c);

  const THEMES = [
    /* ---------------------------------------------------------- light ---- */
    L('porcelain', 'Porcelain', {
      bg: '#f6f4f1', paper: '#fffdfb', fg: '#24303a', muted: '#6f7a84', line: '#ddd7cf',
      brand: '#1f7a78', accent: '#e07a3f', cmd: '#4f8df7', edit: '#35a06a', danger: '#d45a57',
      warning: '#b07a16', codeBg: '#f7f5f2',
    }),
    L('blueprint', 'Blueprint', {
      bg: '#eef4fb', paper: '#fdfeff', fg: '#213547', muted: '#61788d', line: '#cdddec',
      brand: '#1f5f9e', accent: '#c4703a', cmd: '#2f6fb5', edit: '#2f8a72', danger: '#c34f57',
      warning: '#a9751d', codeBg: '#e6eef7',
      tkStr: '#2f776f', tkNum: '#a6612f', tkKw: '#a84349', tkFn: '#3a6fa8', tkKey: '#2f7a57',
    }),
    L('sandstone', 'Sandstone', {
      bg: '#f4eee6', paper: '#fffaf3', fg: '#3a3028', muted: '#7d7064', line: '#e2d6c7',
      brand: '#ad5f39', accent: '#c98a2e', cmd: '#4d7ea8', edit: '#4d8a62', danger: '#b84c48',
      warning: '#a8721c', codeBg: '#f3ece1',
    }),
    L('olive-grove', 'Olive Grove', {
      bg: '#f1f2e8', paper: '#fbfcf5', fg: '#2f3627', muted: '#6d7660', line: '#d7dcc9',
      brand: '#5d7a3f', accent: '#b8792e', cmd: '#4f7f9e', edit: '#4f8a5c', danger: '#b8544f',
      warning: '#a97a20', codeBg: '#eef0e3',
    }),
    L('lavender-mist', 'Lavender Mist', {
      bg: '#f4f1f8', paper: '#fdfbff', fg: '#342f42', muted: '#786f89', line: '#ddd6e8',
      brand: '#7452a3', accent: '#c47aa0', cmd: '#5b8bd0', edit: '#4e8f7a', danger: '#b94d61',
      warning: '#b07a2a', codeBg: '#f1edf7',
    }),
    L('ocean-breeze', 'Ocean Breeze', {
      bg: '#eef6f7', paper: '#fbfeff', fg: '#23353d', muted: '#647d87', line: '#cfe2e6',
      brand: '#167a8a', accent: '#e08a4e', cmd: '#3f86c9', edit: '#2f9a78', danger: '#cf5b5f',
      warning: '#b07a1e', codeBg: '#e9f2f4',
    }),
    L('rose-quartz', 'Rose Quartz', {
      bg: '#fbf0f2', paper: '#fffafb', fg: '#3f2a30', muted: '#8a7079', line: '#ead4da',
      brand: '#b64f6b', accent: '#c97d4e', cmd: '#5f83bd', edit: '#4f8b6a', danger: '#c4454f',
      warning: '#aa7a28', codeBg: '#f7eaed',
    }),
    L('slate-paper', 'Slate Paper', {
      bg: '#f2f4f6', paper: '#fbfcfd', fg: '#2a323a', muted: '#69757f', line: '#d7dde3',
      brand: '#4e6b85', accent: '#b97545', cmd: '#4a7fb6', edit: '#4a8a6c', danger: '#bd5457',
      warning: '#a87a2c', codeBg: '#eef1f4', tkStr: '#2f776f', tkKw: '#a34f52', tkFn: '#4a6f9e',
    }),
    L('solarized-light', 'Solarized Light', {
      bg: '#fdf6e3', paper: '#fffbf0', fg: '#586e75', muted: '#6f8389', line: '#e6ddc8',
      brand: '#268bd2', accent: '#cb4b16', cmd: '#2aa198', edit: '#859900', danger: '#dc322f',
      warning: '#b58900', codeBg: '#f7efd9',
      tkCom: '#93a1a1', tkStr: '#2aa198', tkNum: '#cb4b16', tkKw: '#859900', tkFn: '#268bd2', tkKey: '#b58900',
    }),
    L('manuscript', 'Manuscript', {
      bg: '#f3ead7', paper: '#fbf4e3', fg: '#43372a', muted: '#85745d', line: '#dfd1b8',
      brand: '#8a5a2b', accent: '#a9742f', cmd: '#5b7fa0', edit: '#5b8652', danger: '#b04f43',
      warning: '#9b7024', codeBg: '#efe4cd',
    }),
    L('mint-tea', 'Mint Tea', {
      bg: '#eef7f1', paper: '#fbfffc', fg: '#26362e', muted: '#6c8175', line: '#d2e5d8',
      brand: '#2a7d5b', accent: '#d08a44', cmd: '#4d84b5', edit: '#2f9a64', danger: '#bd4d53',
      warning: '#a87b20', codeBg: '#e8f3ec',
    }),
    L('peach-cream', 'Peach Cream', {
      bg: '#fff2ea', paper: '#fffaf6', fg: '#402f27', muted: '#8a7264', line: '#f0d8c8',
      brand: '#c56a45', accent: '#d99b3c', cmd: '#5f83b5', edit: '#4f8b64', danger: '#c24f4f',
      warning: '#aa7a22', codeBg: '#fbecdf',
    }),
    L('nordic-frost', 'Nordic Frost', {
      bg: '#eef3f7', paper: '#fbfdff', fg: '#283743', muted: '#6b7d8b', line: '#d3e0e8',
      brand: '#3f7393', accent: '#9b7f5a', cmd: '#4b86b8', edit: '#4a8b7a', danger: '#bd555d',
      warning: '#a67c31', codeBg: '#e9eff4',
    }),
    L('cherry-blossom', 'Cherry Blossom', {
      bg: '#fff1f4', paper: '#fffbfc', fg: '#3e2b33', muted: '#8c707a', line: '#f0d6de',
      brand: '#b44d69', accent: '#cb8a52', cmd: '#6d83c0', edit: '#4f8b6e', danger: '#c04552',
      warning: '#aa7a2a', codeBg: '#fcebef',
    }),
    L('sunflower', 'Sunflower', {
      bg: '#fffbea', paper: '#fffef8', fg: '#35321c', muted: '#7d7856', line: '#ece2b8',
      brand: '#7a641a', accent: '#d9a300', cmd: '#4f7fa8', edit: '#4d8a5a', danger: '#b8544c',
      warning: '#9a7114', codeBg: '#fbf3d6',
    }),
    L('graphite', 'Graphite', {
      bg: '#f1f2f3', paper: '#fbfbfb', fg: '#232527', muted: '#686d72', line: '#d6d9dc',
      brand: '#3d4954', accent: '#8a7460', cmd: '#506e92', edit: '#4f7f68', danger: '#b04f52',
      warning: '#8f7534', codeBg: '#eceeef',
      tkStr: '#2f776f', tkNum: '#946327', tkKw: '#a34f52', tkFn: '#4f6f9e', tkKey: '#3f7d61',
    }),
    L('cornflower', 'Cornflower', {
      bg: '#eef2fb', paper: '#fbfcff', fg: '#28344a', muted: '#6a7892', line: '#d4ddee',
      brand: '#4f6fb5', accent: '#c27a5a', cmd: '#4b7fd0', edit: '#4b8a78', danger: '#c0525f',
      warning: '#a97c2e', codeBg: '#e9eef8',
    }),
    L('sage-clay', 'Sage and Clay', {
      bg: '#f1f2eb', paper: '#fbfbf6', fg: '#30352c', muted: '#71766a', line: '#d9ddce',
      brand: '#647650', accent: '#b66b4b', cmd: '#5c7f9b', edit: '#5b8a63', danger: '#b5564e',
      warning: '#a27928', codeBg: '#eceee5',
    }),
    L('vanilla-bean', 'Vanilla Bean', {
      bg: '#f8f0e5', paper: '#fffaf2', fg: '#3b2f26', muted: '#81705f', line: '#e8d8c4',
      brand: '#7a5235', accent: '#b9803d', cmd: '#597e9d', edit: '#4f8562', danger: '#b54f4a',
      warning: '#9e7022', codeBg: '#f5ecde',
    }),
    L('amethyst', 'Amethyst', {
      bg: '#f3eefa', paper: '#fdfaff', fg: '#342b45', muted: '#7b6f8f', line: '#ddcfec',
      brand: '#7550a5', accent: '#b77a9e', cmd: '#5b80c7', edit: '#4f8b7d', danger: '#bf5064',
      warning: '#a77627', codeBg: '#efe8f8',
    }),

    /* ----------------------------------------------------------- dark ---- */
    D('midnight', 'Midnight', {
      bg: '#14181c', paper: '#1b2127', fg: '#e7eaed', muted: '#9aa6b1', line: '#36414b',
      brand: '#5cc9c2', accent: '#f0a06a', cmd: '#7aa7ff', edit: '#67c48f', danger: '#ff8d89',
      warning: '#f0c86a', codeBg: '#171d22',
    }),
    D('obsidian', 'Obsidian', {
      bg: '#0f1012', paper: '#17181b', fg: '#e9eaec', muted: '#9a9ca1', line: '#303238',
      brand: '#b8bcc4', accent: '#c9a46a', cmd: '#8aa7d8', edit: '#7dbb94', danger: '#ef8a8a',
      warning: '#e2bd6c', codeBg: '#121316',
      tkStr: '#8fd0c4', tkNum: '#e0bd72', tkKw: '#ef8a8a', tkFn: '#8aa7d8', tkKey: '#82c59a',
    }),
    D('nord', 'Nord', {
      bg: '#1b222b', paper: '#232c38', fg: '#e5edf5', muted: '#9aabbd', line: '#374555',
      brand: '#88c0d0', accent: '#d08770', cmd: '#81a1c1', edit: '#a3be8c', danger: '#bf616a',
      warning: '#ebcb8b', codeBg: '#1e2630',
    }),
    D('nightshade', 'Nightshade', {
      bg: '#1a1722', paper: '#232030', fg: '#ece9f4', muted: '#a59db7', line: '#3d3750',
      brand: '#bd93f9', accent: '#ffb86c', cmd: '#8be9fd', edit: '#50fa7b', danger: '#ff79c6',
      warning: '#f1fa8c', codeBg: '#1e1a29',
    }),
    D('solarized-dark', 'Solarized Dark', {
      bg: '#002b36', paper: '#073642', fg: '#eee8d5', muted: '#93a1a1', line: '#1f4a55',
      brand: '#2aa198', accent: '#cb4b16', cmd: '#268bd2', edit: '#859900', danger: '#dc322f',
      warning: '#b58900', codeBg: '#042f3a',
      tkCom: '#7d8f8f', tkStr: '#4fc3b8', tkNum: '#e07a4a', tkKw: '#a3b85a', tkFn: '#5ba7e8', tkKey: '#d4b34a',
    }),
    D('emberwood', 'Emberwood', {
      bg: '#1d2021', paper: '#282828', fg: '#ebdbb2', muted: '#a89984', line: '#3c3836',
      brand: '#83a598', accent: '#d79921', cmd: '#83a598', edit: '#b8bb26', danger: '#fb4934',
      warning: '#fabd2f', codeBg: '#202324',
      tkCom: '#928374', tkStr: '#b8bb26', tkNum: '#d79921', tkKw: '#fb4934', tkFn: '#83a598', tkKey: '#fabd2f',
    }),
    D('forest-night', 'Forest Night', {
      bg: '#121a16', paper: '#19251f', fg: '#e2eee7', muted: '#91a79b', line: '#2c3d34',
      brand: '#6fbf8f', accent: '#d6a45e', cmd: '#7aa8d8', edit: '#86c79b', danger: '#e07a76',
      warning: '#d9b15e', codeBg: '#14201a',
    }),
    D('deep-ocean', 'Deep Ocean', {
      bg: '#0b1622', paper: '#122133', fg: '#e1ebf5', muted: '#8aa0b8', line: '#23384f',
      brand: '#4fb3c9', accent: '#e29a63', cmd: '#6ea8e6', edit: '#5fb88f', danger: '#e97f84',
      warning: '#e0bc67', codeBg: '#0e1a29',
    }),
    D('plum-wine', 'Plum Wine', {
      bg: '#1c1219', paper: '#291b24', fg: '#f0e4ec', muted: '#b09aa8', line: '#452e3d',
      brand: '#c97da8', accent: '#dba35d', cmd: '#8f9fdd', edit: '#7dbb9a', danger: '#e8838b',
      warning: '#ddba65', codeBg: '#21151d',
    }),
    D('coffee-house', 'Coffee House', {
      bg: '#1a1512', paper: '#241d19', fg: '#eee3d8', muted: '#b09c8b', line: '#3e3129',
      brand: '#c08a5e', accent: '#d6a15d', cmd: '#8fa3c4', edit: '#8dae7e', danger: '#d47c72',
      warning: '#d6ae60', codeBg: '#1e1815',
    }),
    D('neon-grid', 'Neon Grid', {
      bg: '#0d0b18', paper: '#151226', fg: '#e8e4ff', muted: '#9d95c4', line: '#2d2850',
      brand: '#ff4fd8', accent: '#4ff0ff', cmd: '#6c8cff', edit: '#4fffa3', danger: '#ff5f7e',
      warning: '#ffd166', codeBg: '#100d1f',
      tkCom: '#8b83b3', tkStr: '#4ff0ff', tkNum: '#ffd166', tkKw: '#ff5fae', tkFn: '#9b8cff', tkKey: '#4fffa3',
    }),
    D('terminal', 'Terminal', {
      bg: '#071009', paper: '#0b170e', fg: '#c8ffd4', muted: '#78a884', line: '#1d3a24',
      brand: '#48e07a', accent: '#b7e05c', cmd: '#6fd3ff', edit: '#48e07a', danger: '#ff6b6b',
      warning: '#e0c95c', codeBg: '#08120b',
      tkCom: '#5f8f6b', tkStr: '#48e07a', tkNum: '#b7e05c', tkKw: '#ff6b6b', tkFn: '#6fd3ff', tkKey: '#e0c95c',
    }),
    D('amber-void', 'Amber Void', {
      bg: '#17130c', paper: '#211b12', fg: '#f4ead4', muted: '#b3a284', line: '#3b3121',
      brand: '#e0a83f', accent: '#d9773f', cmd: '#86a6d9', edit: '#8fbf72', danger: '#e07a6b',
      warning: '#e0bb5a', codeBg: '#1a160e',
    }),
    D('slate-storm', 'Slate Storm', {
      bg: '#161b20', paper: '#1e252c', fg: '#e6ecf2', muted: '#98a6b4', line: '#313c47',
      brand: '#7fa6c9', accent: '#c58a63', cmd: '#7f9fdd', edit: '#74b995', danger: '#df8185',
      warning: '#d7b466', codeBg: '#191f25',
    }),
    D('navy-brass', 'Navy Brass', {
      bg: '#101724', paper: '#172133', fg: '#e8edf7', muted: '#95a3ba', line: '#2a3852',
      brand: '#c9a45c', accent: '#d98b5e', cmd: '#7c9fe0', edit: '#72b891', danger: '#df7a82',
      warning: '#d8b45b', codeBg: '#131b2b',
    }),
    D('cherry-noir', 'Cherry Noir', {
      bg: '#191014', paper: '#23161d', fg: '#f3e7ec', muted: '#b39aa6', line: '#422a35',
      brand: '#e06a8a', accent: '#d99a5f', cmd: '#8d9fe0', edit: '#7fbb9a', danger: '#ff6d7a',
      warning: '#d9b45f', codeBg: '#1e1318',
    }),
    D('violet-haze', 'Violet Haze', {
      bg: '#151220', paper: '#1e192d', fg: '#ece8fa', muted: '#a79cc4', line: '#352d4e',
      brand: '#a88be8', accent: '#e0a06a', cmd: '#7f9fe0', edit: '#74bb9d', danger: '#e88090',
      warning: '#d9b864', codeBg: '#181426',
    }),
    D('teal-abyss', 'Teal Abyss', {
      bg: '#0c1a1b', paper: '#122526', fg: '#e0f1ef', muted: '#8daaa8', line: '#204041',
      brand: '#43c9b8', accent: '#d9a05f', cmd: '#6da6d9', edit: '#58c48b', danger: '#e57f7b',
      warning: '#d8b460', codeBg: '#0e1e1f',
    }),
    D('rust-desert', 'Rust Desert', {
      bg: '#1b1511', paper: '#261d17', fg: '#f1e6dc', muted: '#b29e8b', line: '#433227',
      brand: '#d17f54', accent: '#d6a45a', cmd: '#8b9fc0', edit: '#8fae7c', danger: '#db7468',
      warning: '#d6aa5a', codeBg: '#201814',
    }),
    D('ice-cave', 'Ice Cave', {
      bg: '#111820', paper: '#18222c', fg: '#e5eef7', muted: '#94a6b8', line: '#293a49',
      brand: '#7fc8d9', accent: '#c9a06a', cmd: '#7da6e0', edit: '#79be9d', danger: '#e4818a',
      warning: '#d8ba6a', codeBg: '#141c25',
    }),
  ];

  const byId = new Map(THEMES.map((t) => [t.id, t]));
  const DEFAULT_LIGHT = 'porcelain';
  const DEFAULT_DARK = 'midnight';
  const systemDark = () => !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);

  let current = THEMES[0];

  function resolve(id) {
    if (id === 'light') return byId.get(DEFAULT_LIGHT);
    if (id === 'dark') return byId.get(DEFAULT_DARK);
    return byId.get(id) || null;
  }

  function apply(id, options) {
    const t = resolve(id) || resolve(DEFAULT_LIGHT);
    const root = document.documentElement;
    root.dataset.theme = t.id;
    root.dataset.mode = t.mode;
    for (const [name, value] of Object.entries(t.vars)) root.style.setProperty(name, value);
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
    try { localStorage.removeItem(STORE); } catch (e) { /* storage unavailable */ }
    const t = resolve(systemDark() ? DEFAULT_DARK : DEFAULT_LIGHT);
    apply(t.id, { save: false });
    return t;
  }

  const followingSystem = () => !lsGet(STORE);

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
  };
})();
