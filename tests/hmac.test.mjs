import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { hmacSha256Hex } from '../src/vot/hmac-sha256.js';

const KEY = 'bt8xH3VOlb4mqf0nqAibnDOoiPlXsisf';

test('matches node crypto for empty, short and multi-block messages', () => {
  for (const len of [0, 1, 55, 56, 63, 64, 65, 200, 1000]) {
    const data = randomBytes(len);
    assert.equal(hmacSha256Hex(KEY, new Uint8Array(data)), createHmac('sha256', KEY).update(data).digest('hex'), `len ${len}`);
  }
});

test('keys longer than a block are hashed first', () => {
  const data = new TextEncoder().encode('video-translation');
  for (const len of [63, 64, 65, 100]) {
    const key = 'k'.repeat(len);
    assert.equal(hmacSha256Hex(key, data), createHmac('sha256', key).update(data).digest('hex'), `key ${len}`);
  }
});
