import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// The `jim.constellation-proof/v1` receipt is a contract: its field names keep
// their meaning for every receipt already published under v1. A new field name
// needs a new schema identifier (jim-warpspace#51, codex ruling on #17).
const workflow = readFileSync(fileURLToPath(new URL('../.github/workflows/prove.yml', import.meta.url)), 'utf8');

// Run the receipt filter from the `Write receipt` step with stand-in inputs.
function receipt() {
  const filter = /'(\{schema: "jim\.constellation-proof\/v1"[^']*)'/u.exec(workflow)?.[1];
  assert.ok(filter, 'prove.yml has no v1 receipt filter');
  const args = [
    '--argjson', 'read', '[]', '--arg', 'lowU', 'l', '--arg', 'lowURed', 'r',
    '--argjson', 'atomWrite', '{}', '--argjson', 'replaceRange', '[]', '--argjson', 'ropeStaticBound', '{}',
    '--arg', 'jedit', 'J', '--arg', 'echo', 'E', '--arg', 'amblicit', 'A', '--arg', 'bijou', 'B',
    '--arg', 'node', 'n', '--arg', 'rust', 'u', '--arg', 'run', 'R', '--arg', 'warpspace', 'W',
  ];
  const result = spawnSync('jq', ['-n', ...args, filter], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('the v1 receipt keeps its field names', () => {
  const proof = receipt();
  assert.equal(proof.schema, 'jim.constellation-proof/v1');
  assert.deepEqual(Object.keys(proof).sort(), [
    'atomWrite', 'boundedRead', 'coordinates', 'lowUMutation', 'proved', 'replaceRange',
    'ropeStaticBound', 'run', 'schema', 'toolchain', 'warpspace',
  ]);
  assert.deepEqual(Object.keys(proof.coordinates).sort(), ['bijou', 'echo', 'edict', 'jedit']);
  assert.deepEqual(Object.keys(proof.toolchain).sort(), ['node', 'rust']);
  assert.deepEqual(Object.keys(proof.lowUMutation).sort(), ['calibrationRed', 'observed']);
});

test('coordinates.edict carries the selected compiler commit', () => {
  assert.equal(receipt().coordinates.edict, 'A');
});
