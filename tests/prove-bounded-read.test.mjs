import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const read = (name) => readFileSync(fileURLToPath(new URL(`../${name}`, import.meta.url)), 'utf8');
const lock = JSON.parse(read('warpspace.lock.json'));
const manifest = read('warpspace.toml');
const workflow = read('.github/workflows/prove.yml');

const pinned = (name) => new RegExp(`\\[repos\\.${name}\\][^\\[]*?rev = "([0-9a-f]{40})"`, 'su').exec(manifest)?.[1];

test('the lock is the manifest: its digest and the selected jedit, echo and edict commits agree', () => {
  assert.equal(lock.manifest.sha256, createHash('sha256').update(manifest).digest('hex'));
  for (const name of ['jedit', 'echo', 'edict']) {
    const entry = lock.repos.find((repo) => repo.name === name);
    assert.ok(pinned(name), `${name} is pinned to a full commit`);
    assert.equal(entry.rev, pinned(name));
    assert.equal(entry.resolved, pinned(name));
  }
});

// The selected Echo and compiler commits are those Jim's bounded read is proven
// at (jedit's `edict/replace-range/edict.toolchain-lock.json`).
test('the selection is the Echo and compiler commits Jim reads through tick_once at', () => {
  assert.equal(pinned('echo'), '1aac89b8f831047137cfc10c0c2dbba7ec8a0b18');
  assert.equal(pinned('edict'), 'fe87531df8dfc21d6301cb364401cc6189ea8c31');
});

test('prove runs Jim\'s bounded read through Echo\'s tick and names it in the receipt', () => {
  assert.match(workflow, /node --test edict\/bounded-read\/tests\/package-chain\.spec\.mjs/u);
  assert.match(workflow, /EDICT_REPO: \$\{\{ github\.workspace \}\}\/edict/u);
  assert.match(workflow, /JEDIT_BOUNDED_READ_HOST_OK/u);
  assert.match(workflow, /"jedit bounded read through echo tick_once"/u);
  assert.match(workflow, /boundedRead: \$read/u);
});

test('prove runs this repository\'s tests', () => {
  assert.match(workflow, /node --test warpspace\/tests\/\*\.test\.mjs/u);
});
