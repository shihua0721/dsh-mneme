import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('three local skins share the Psyche preference without external assets', async () => {
  const source = await readFile(new URL('../src/client.js', import.meta.url), 'utf8');
  for (const key of ['a', 'b', 'c']) {
    const block = source.match(new RegExp(`\\.mn\\[data-skin=${key}\\]\\s*\\{([^}]+)\\}`));
    assert.ok(block, `missing skin ${key}`);
    assert.ok(new Set(block[1].match(/--[\w-]+(?=\s*:)/g)).size >= 3, `missing palette for ${key}`);
  }
  assert.match(source, /localStorage\.getItem\(\s*['"]fia-skin['"]\s*\)/);
  assert.match(source, /localStorage\.setItem\(\s*['"]fia-skin['"]\s*,/);
  assert.match(source, /addEventListener\(\s*['"]storage['"]/);
  // SVG namespaces identify the markup, not a request for a remote asset.
  const assets = source.replace(/http:\/\/www\.w3\.org\/(?:2000\/svg|1999\/xlink)\b/g, '');
  assert.doesNotMatch(assets, /https?:\/\/|["'`(]\s*\/\/|@import\b|@font-face\b/i);
});
