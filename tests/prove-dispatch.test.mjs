import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const workflow = readFileSync(fileURLToPath(new URL('../.github/workflows/prove.yml', import.meta.url)), 'utf8');

// A manual run proves only the locked selection; drift reporting runs on its
// schedule or when a maintainer asks for it explicitly.
test('a manual dispatch runs the drift report only when its drift input is set', () => {
  assert.match(workflow, /workflow_dispatch:\n\s+inputs:\n\s+drift:\n(?:\s+.*\n)*?\s+type: boolean\n\s+default: false\n/u);
  assert.match(workflow, /try-latest:\n(?:.*\n)*?\s+if: github\.event_name == 'schedule' \|\| \(github\.event_name == 'workflow_dispatch' && inputs\.drift\)\n/u);
  assert.doesNotMatch(workflow, /if: github\.event_name == 'schedule' \|\| github\.event_name == 'workflow_dispatch'\n/u);
});
