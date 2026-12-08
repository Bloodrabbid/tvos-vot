import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wrapAudioContext } from '../src/vot/cobalt-audio.js';

const mp3 = () => {
  const bytes = readFileSync(new URL('./fixtures/tone.mp3', import.meta.url));
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
};

// Cobalt's AudioBuffer: only getChannelData, no copyToChannel
function nativeWithoutCopy(overrides = {}) {
  return {
    sampleRate: 48000,
    destination: {},
    createBuffer(channels, length) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { numberOfChannels: channels, length, getChannelData: (c) => data[c] };
    },
    ...overrides
  };
}

function decode(ctx) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('neither callback was called')), 5000);
    ctx.decodeAudioData(
      mp3(),
      (buffer) => (clearTimeout(timer), resolve(buffer)),
      (error) => (clearTimeout(timer), reject(error))
    );
  });
}

test('decodes into a buffer that has no copyToChannel', async () => {
  const buffer = await decode(wrapAudioContext(nativeWithoutCopy()));
  const samples = buffer.getChannelData(0);
  assert.ok(Math.abs(samples.length / 48000 - 2) < 0.1, `length ${samples.length}`);
  assert.ok(samples.some((s) => Math.abs(s) > 0.1), 'samples are filled');
});

test('a failing createBuffer reaches the error callback instead of hanging', async () => {
  const ctx = wrapAudioContext(nativeWithoutCopy({ createBuffer() { throw new Error('no memory'); } }));
  await assert.rejects(decode(ctx), /no memory/);
});
