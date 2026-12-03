import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const workflow = readFileSync(fileURLToPath(new URL('../.github/workflows/prove.yml', import.meta.url)), 'utf8');

test('prove runs Jim\'s atom write and its WAL recovery through Echo\'s tick and names it in the receipt', () => {
  assert.match(workflow, /npm run echo:atom-write:prove/u);
  assert.match(workflow, /--bin jim-atom-write -- write "\$wal" before after \| tee \.\.\/atom-write\.log/u);
  assert.match(workflow, /"jedit atom write through echo tick_once with wal recovery"/u);
  assert.match(workflow, /atomWrite: \$atomWrite/u);
  assert.match(workflow, /\.outcome == "committed" and \.receipt\.commitId == \.tipCommit/u);
});
