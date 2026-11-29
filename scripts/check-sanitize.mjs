/**
 * Self-check: sanitizeData strips HTML + blocks prototype pollution.
 * Run: node scripts/check-sanitize.mjs
 */
import assert from 'node:assert/strict';
import { sanitizeData, assertPayloadSize } from '../src/sanitize.js';

const polluted = JSON.parse('{"__proto__":{"polluted":true},"constructor":{"x":1},"name":"<b>Hi</b>"}');
const out = sanitizeData(polluted);
assert.equal(out.name, 'Hi');
assert.equal(Object.hasOwn(out, '__proto__'), false);
assert.equal(Object.hasOwn(out, 'constructor'), false);
assert.equal(out.polluted, undefined);
assert.equal({}.polluted, undefined);

assert.throws(() => assertPayloadSize({ pad: 'x'.repeat(101 * 1024) }), /too large/);
assertPayloadSize({ ok: true });

console.log('check-sanitize: ok');
