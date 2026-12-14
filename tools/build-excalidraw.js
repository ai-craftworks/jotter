/*
 * Rebuilds the vendored Excalidraw editor.
 *
 * Usage: npm run build:excalidraw
 *
 * The generated files in public/excalidraw-assets are committed, so people who
 * just run Jotter never need npm install or a bundler. Re-run this script only
 * when upgrading Excalidraw/React.
 */
const path = require('path');
const fs = require('fs');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'public', 'excalidraw-assets');
const pkgDir = path.join(root, 'node_modules', '@excalidraw', 'excalidraw');

fs.mkdirSync(outDir, { recursive: true });

esbuild.buildSync({
  entryPoints: [path.join(__dirname, 'excalidraw', 'entry.jsx')],
  outfile: path.join(outDir, 'editor.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['chrome100', 'firefox100', 'safari15'],
  minify: true,
  legalComments: 'none',
  define: { 'process.env.NODE_ENV': '"production"' },
  conditions: ['production'],
  banner: {
    js: [
      "window.EXCALIDRAW_ASSET_PATH='/excalidraw-assets/';",
      "(()=>{const O=window.FontFace;if(!O)return;window.FontFace=function(f,s,d){",
      "const c=String(s).replace(/url\\([\"']?https:\\/\\/esm\\.sh\\/[^)]*\\)(\\s*format\\([^)]*\\))?\\s*,?\\s*/g,'').replace(/,\\s*$/,'');",
      "return new O(f,c||s,d)};window.FontFace.prototype=O.prototype;})();",
      "(()=>{const A=window.addEventListener.bind(window);window.addEventListener=function(t,f,o){if(t==='unload')return;return A(t,f,o)};})();",
    ].join(''),
  },
  loader: { '.woff2': 'file', '.woff': 'file', '.ttf': 'file', '.png': 'file', '.svg': 'file' },
  assetNames: 'assets/[name]-[hash]',
  logLevel: 'info',
});

/* Excalidraw loads its drawing fonts from EXCALIDRAW_ASSET_PATH at runtime, so
   the raw font tree must sit beside the bundle. */
fs.cpSync(path.join(pkgDir, 'dist', 'prod', 'fonts'), path.join(outDir, 'fonts'), { recursive: true });

const license = path.join(pkgDir, 'LICENSE');
if (fs.existsSync(license)) fs.copyFileSync(license, path.join(outDir, 'LICENSE'));

const stat = (file) => Math.round(fs.statSync(file).size / 1024) + ' KB';
console.log('editor.js ' + stat(path.join(outDir, 'editor.js')));
console.log('editor.css ' + stat(path.join(outDir, 'editor.css')));
