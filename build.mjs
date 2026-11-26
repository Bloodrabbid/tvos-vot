// node build.mjs [--log https://host/api/log]  ->  dist/vot.js
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';

const logIndex = process.argv.indexOf('--log');
const logUrl = logIndex > 0 ? process.argv[logIndex + 1] : '';

// vot.css becomes a <style> tag added at load time
const cssAsStyle = {
  name: 'css-as-style',
  setup(b) {
    b.onLoad({ filter: /\.css$/ }, async (args) => ({
      contents: `const s=document.createElement('style');s.textContent=${JSON.stringify(await readFile(args.path, 'utf8'))};(document.head||document.documentElement).appendChild(s);`,
      loader: 'js'
    }));
  }
};

await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2017'],
  outfile: 'dist/vot.js',
  define: { __LOG_URL__: JSON.stringify(logUrl) },
  plugins: [cssAsStyle],
  legalComments: 'none',
  logLevel: 'info'
});
