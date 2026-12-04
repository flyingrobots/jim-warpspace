import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const workflow = readFileSync(fileURLToPath(new URL('../.github/workflows/prove.yml', import.meta.url)), 'utf8');

test('prove holds the rope ReplaceRange static bound under its budget and Echo\'s ceilings and names it in the receipt', () => {
  assert.match(workflow, /node edict\/replace-range\/tests\/rope-static-bound\.mjs "\$compiler" \| tee \.\.\/rope-static-bound\.log/u);
  assert.match(workflow, /ECHO_REPO: \$\{\{ github\.workspace \}\}\/echo/u);
  // Reuse the compiler the bounded read already built: a second build in
  // runtime-target ran the runner out of disk (run 47323314017).
  const step = workflow.slice(workflow.indexOf('- name: Hold the rope ReplaceRange static bound'));
  assert.match(step.slice(0, step.indexOf('run: |')), /CARGO_TARGET_DIR: \$\{\{ github\.workspace \}\}\/relock-target/u);
  assert.match(workflow, /"jedit rope replace-range static bound within declared budget within echo ceilings"/u);
  assert.match(workflow, /ropeStaticBound: \$ropeStaticBound/u);
});
