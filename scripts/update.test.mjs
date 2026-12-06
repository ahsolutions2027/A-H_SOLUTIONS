import test from 'node:test';
import assert from 'node:assert/strict';

// Needs Node 22 (it runs the TypeScript file directly); on older Node the test is skipped.
const mod = await import('../apps/web/app/(admin)/admin/version.ts').catch(() => null);
// How Next.js really writes the id into a served page (taken from the live Studio page).
const page = id => `<script>self.__next_f.push([1,"0:{\\"P\\":null,\\"b\\":\\"${id}\\",\\"p\\":\\"\\",\\"c\\":[\\"\\",\\"admin\\"]}"])</script>`;

test('a new release is recognised by its release id', { skip: !mod }, () => {
  assert.equal(mod.releaseOf(page('uwSmsRCMQfLHs3UclAcj0')), 'uwSmsRCMQfLHs3UclAcj0');
  assert.notEqual(mod.releaseOf(page('aaaaaaaaaaaaaaaaaaaa1')), mod.releaseOf(page('bbbbbbbbbbbbbbbbbbbb2')));
  assert.equal(mod.releaseOf('<script src="/other.js"></script>'), null);
  assert.equal(mod.publishedRelease('uwSmsRCMQfLHs3UclAcj0\n'), 'uwSmsRCMQfLHs3UclAcj0');
  assert.equal(mod.publishedRelease('<!doctype html><title>Not found</title>'), null);
});
