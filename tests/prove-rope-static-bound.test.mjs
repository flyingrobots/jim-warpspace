import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const workflow = readFileSync(fileURLToPath(new URL('../.github/workflows/prove.yml', import.meta.url)), 'utf8');

test('prove holds the rope ReplaceRange static bound under its budget and Echo\'s ceilings and names it in the receipt', () => {
  assert.match(workflow, /node edict\/replace-range\/tests\/rope-static-bound\.mjs "\$compiler" \| tee \.\.\/rope-static-bound\.log/u);
  assert.match(workflow, /ECHO_REPO: \$\{\{ github\.workspace \}\}\/echo/u);
  assert.match(workflow, /"jedit rope replace-range static bound within declared budget within echo ceilings"/u);
  assert.match(workflow, /ropeStaticBound: \$ropeStaticBound/u);
});
