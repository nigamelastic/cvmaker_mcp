/**
 * Self-check: sanitizeData + import path symlink guard.
 * Run: node scripts/check-sanitize.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sanitizeData, assertPayloadSize } from '../src/sanitize.js';
import { assertSafeProfilePath } from '../src/tools/json_profile.js';

const polluted = JSON.parse('{"__proto__":{"polluted":true},"constructor":{"x":1},"name":"<b>Hi</b>"}');
const out = sanitizeData(polluted);
assert.equal(out.name, 'Hi');
assert.equal(Object.hasOwn(out, '__proto__'), false);
assert.equal(Object.hasOwn(out, 'constructor'), false);
assert.equal(out.polluted, undefined);
assert.equal({}.polluted, undefined);

assert.throws(() => assertPayloadSize({ pad: 'x'.repeat(101 * 1024) }), /too large/);
assertPayloadSize({ ok: true });

// Symlink escape: link under tmp pointing outside home/tmp must fail
const tmp = fs.realpathSync(os.tmpdir());
const link = path.join(tmp, `cvmaker-symlink-check-${process.pid}.cv.json`);
const outside = '/etc/hosts';
try {
    fs.symlinkSync(outside, link);
    assert.throws(() => assertSafeProfilePath(link), /home or temp|must end with/);
} finally {
    try { fs.unlinkSync(link); } catch {}
}

console.log('check-sanitize: ok');
