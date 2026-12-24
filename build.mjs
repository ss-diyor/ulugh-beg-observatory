// Bundles the page, Three.js and the fonts into one offline HTML file.
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

const OUT = 'ulugh-beg-observatory.html';
const FONTS = [
  ['Alegreya Sans', 400, 'alegreya-sans/files/alegreya-sans-latin-400-normal.woff2'],
  ['Alegreya Sans', 500, 'alegreya-sans/files/alegreya-sans-latin-500-normal.woff2'],
  ['Reem Kufi', 600, 'reem-kufi/files/reem-kufi-latin-600-normal.woff2']
];
const faces = await Promise.all(FONTS.map(async ([family, weight, file]) =>
  `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${(await readFile('node_modules/@fontsource/' + file)).toString('base64')}) format("woff2")}`));

const js = (await build({ entryPoints: ['js/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2022', charset: 'utf8', legalComments: 'eof', write: false })).outputFiles[0].text;
const css = (await build({ entryPoints: ['css/style.css'], minify: true, write: false })).outputFiles[0].text;

let html = await readFile('index.html', 'utf8');
const swap = (re, text) => { if (!re.test(html)) throw new Error('index.html no longer matches ' + re); html = html.replace(re, () => text); };
swap(/<link rel="preconnect"[^\n]*\n/, '');
swap(/<link rel="stylesheet" href="https:\/\/fonts[^\n]*\n/, '');
swap(/<script type="importmap">[^\n]*\n/, '');
swap(/<meta name="claude:search"/, '<meta name="description"');
swap(/<link rel="stylesheet" href="css\/style.css">/, `<!-- Fonts: Alegreya Sans and Reem Kufi, SIL Open Font License 1.1 -->\n<style>${faces.join('')}${css}</style>`);
swap(/<script type="module" src="js\/main.js"><\/script>/, `<script>${js.replace(/<\/script/gi, '<\\/script')}</script>`);
await writeFile(OUT, html);
console.log(OUT, (Buffer.byteLength(html) / 1024).toFixed(0) + ' KB');
