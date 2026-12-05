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

test('the lock is the manifest: its digest and the selected jedit, echo and amblicit commits agree', () => {
  assert.equal(lock.manifest.sha256, createHash('sha256').update(manifest).digest('hex'));
  for (const name of ['jedit', 'echo', 'amblicit']) {
    const entry = lock.repos.find((repo) => repo.name === name);
    assert.ok(pinned(name), `${name} is pinned to a full commit`);
    assert.equal(entry.rev, pinned(name));
    assert.equal(entry.resolved, pinned(name));
  }
});

// The selected Echo and compiler commits are those Jim's bounded read is proven
// at (jedit's `edict/replace-range/edict.toolchain-lock.json`).
test('the selection is the Echo and compiler commits Jim reads through tick_once at', () => {
  assert.equal(pinned('echo'), 'd1701c135ee8eec577303408483317de3867d9c0');
  assert.equal(pinned('amblicit'), '1f46a521459f57058fe0083c6b7e59d019e5035d');
});

test('prove runs Jim\'s bounded read through Echo\'s tick and names it in the receipt', () => {
  assert.match(workflow, /node --test edict\/bounded-read\/tests\/package-chain\.spec\.mjs/u);
  assert.match(workflow, /EDICT_REPO: \$\{\{ github\.workspace \}\}\/amblicit$/mu);
  assert.match(workflow, /JEDIT_BOUNDED_READ_HOST_OK/u);
  assert.match(workflow, /"jedit bounded read through echo tick_once"/u);
  assert.match(workflow, /boundedRead: \$read/u);
});

// The low-U negative is a mutation run, not conformance: Jim applies Echo's
// patch to a scratch copy of the selected Echo, then the receipt names the
// violation and the calibration's RED line.
test('prove runs Jim\'s low-U mutation through the host, calibrates it, and names both in the receipt', () => {
  assert.match(workflow, /edict\/bounded-read\/low-u\/mutation\.sh \| tee \.\.\/low-u\.log/u);
  assert.match(workflow, /edict\/bounded-read\/low-u\/calibration\.sh \| tee \.\.\/low-u-calibration\.log/u);
  assert.match(workflow, /JEDIT_W9_LOW_U_MUTATION_OK/u);
  assert.match(workflow, /W9-LOW-U-RED/u);
  assert.match(workflow, /"jedit w9 low-u mutation through the host \(echo#1085 option 3\)"/u);
  assert.match(workflow, /lowUMutation: \{observed: \$lowU, calibrationRed: \$lowURed\}/u);
});

// The compiler repository is ambyte-lang/ambyte and the editor repository is
// flyingrobots/jim-editor. The lock entries keep their local names (`amblicit`,
// `jedit`) because those are checkout paths, not repository locators.
test('the manifest, lock and prove workflow name the compiler by its current repository', () => {
  const entry = lock.repos.find((repo) => repo.name === 'amblicit');
  assert.equal(entry.git, 'git@github.com:ambyte-lang/ambyte.git');
  assert.equal(entry.path, 'amblicit');
  assert.match(manifest, /^\[repos\.amblicit\]\ngit = "git@github\.com:ambyte-lang\/ambyte\.git"$/mu);
  for (const [name, text] of [['manifest', manifest], ['lock', JSON.stringify(lock)], ['workflow', workflow]]) {
    assert.doesNotMatch(text, /flyingrobots\/(edict|amblicit|jedit)\b|repos\.edict|"name":"edict"/u, `${name} still names a retired repository`);
  }
  assert.match(workflow, /for repo in jedit echo amblicit bijou; do/u);
  assert.match(workflow, /repository: ambyte-lang\/ambyte\n\s+ref: \$\{\{ steps\.lock\.outputs\.amblicit \}\}\n\s+path: amblicit/u);
  const editor = lock.repos.find((repo) => repo.name === 'jedit');
  assert.equal(editor.git, 'git@github.com:flyingrobots/jim-editor.git');
  assert.match(workflow, /repository: flyingrobots\/jim-editor\n/u);
  assert.match(workflow, /--edict-repo \.\.\/amblicit/u);
  assert.match(workflow, /coordinates: \{jedit: \$jedit, echo: \$echo, amblicit: \$amblicit, bijou: \$bijou\}/u);
});

test('prove runs this repository\'s tests', () => {
  assert.match(workflow, /node --test warpspace\/tests\/\*\.test\.mjs/u);
});
