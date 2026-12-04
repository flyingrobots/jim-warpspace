import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const workflow = readFileSync(fileURLToPath(new URL('../.github/workflows/prove.yml', import.meta.url)), 'utf8');

test('prove runs Jim\'s ReplaceRange edits and their WAL recovery through Echo\'s tick and names them in the receipt', () => {
  assert.match(workflow, /--test replace_range_tick -- --nocapture --test-threads=1 \| tee \.\.\/replace-range\.log/u);
  assert.match(workflow, /\^test result: ok\. 10 passed; 0 failed; 1 ignored/u);
  for (const name of [
    'one_leaf_edit_commits_through_tick_once', 'boundary_edit_commits_through_tick_once',
    'one_leaf_edit_text_is_the_reference_model', 'boundary_edit_text_is_the_reference_model',
    'recovery_one_leaf_edit_after_acceptance_applies_exactly_once',
    'recovery_one_leaf_edit_after_tick_applies_exactly_once',
    'recovery_boundary_edit_after_acceptance_applies_exactly_once',
    'recovery_boundary_edit_after_tick_applies_exactly_once',
  ]) assert.ok(workflow.includes(name), name);
  assert.match(workflow, /"jedit replace-range one-leaf and boundary edits through echo tick_once with wal recovery"/u);
  assert.match(workflow, /replaceRange: \$replaceRange/u);
});
