// Node 24 resolves `node --test test/` as a directory entry point.
// Under automatic discovery the individual files already run separately.
import { readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

if (resolve(process.argv[1]) === import.meta.dirname) {
  for (const file of (await readdir(import.meta.dirname)).sort()) {
    if (file.endsWith('.test.mjs')) await import('./' + file);
  }
}
