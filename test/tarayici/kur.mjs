import { build } from 'esbuild';
import { writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { resimler } from '../../esbuild.config.mjs';
mkdirSync('test/cikti', { recursive: true });
cpSync('src/resim', 'test/cikti/resim', { recursive: true });
await build({ stdin: { contents: "import P from './src/main.ts';import * as o from 'obsidian';globalThis.O=o;globalThis.P=P;", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'iife', outfile: 'test/cikti/deneme.js', alias: { obsidian: './test/tarayici/obsidian.ts' }, plugins: [resimler] });
/* Obsidian'ın gerçek düğme kuralının özeti; bizim sıfırlamamız bunu yenmeli. */
writeFileSync('test/cikti/index.html', `<!DOCTYPE html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#1e1e1e}#yaprak,#icerik{height:100%}button:not(.clickable-icon){background-color:#363636;box-shadow:0 1px 3px #000;color:#dadada;padding:4px 12px;height:30px;border-radius:5px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;font-size:13px}input[type=text],textarea,input:not([type]){background:#222;border:1px solid #444;color:#ddd;font-size:13px;padding:4px 8px;border-radius:5px}a{color:#a882ff;text-decoration:underline}</style><link rel=stylesheet href=/styles.css><div id=yaprak><div id=icerik></div></div><script src=deneme.js></script>`);
