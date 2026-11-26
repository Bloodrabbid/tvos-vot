// Live check against Yandex through the VOT worker, the way the Apple TV module calls it.
// node tests/e2e-translate.mjs [videoId]
import { build } from 'esbuild';
import { webcrypto } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const out = await build({
  stdin: { contents: "export { translateVideo } from './src/vot/client';", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'error'
});
// Like Cobalt: random values exist, WebCrypto does not
Object.defineProperty(globalThis, 'crypto', { value: { getRandomValues: (a) => webcrypto.getRandomValues(a) }, configurable: true });
globalThis.window = globalThis;
// Minimal XMLHttpRequest on top of fetch: only what client.ts uses
globalThis.XMLHttpRequest = class {
  open(method, url) { this.method = method; this.url = url; this.headers = {}; }
  setRequestHeader(n, v) { this.headers[n] = v; }
  abort() {}
  send(body) {
    fetch(this.url, { method: this.method, headers: this.headers, body })
      .then(async (r) => { this.status = r.status; this.response = await r.arrayBuffer(); this.onload && this.onload(); })
      .catch(() => this.onerror && this.onerror());
  }
};
writeFileSync('/tmp/tvos-vot-client.mjs', out.outputFiles[0].text);
const { translateVideo } = await import('/tmp/tvos-vot-client.mjs');
const result = await translateVideo(process.argv[2] || 'jNQXAC9IVRw', 'en', 'ru', 19, new AbortController().signal,
  (left, msg) => console.log('waiting', left, msg));
console.log(JSON.stringify(result).slice(0, 300));
