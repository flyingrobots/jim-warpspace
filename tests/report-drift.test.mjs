import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/report-drift.sh', import.meta.url));

function report(t, relock, check, existing = '2', diff = '0') {
  const root = mkdtempSync(path.join(tmpdir(), 'jim-report-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(path.join(root, 'gh'), `#!/bin/sh
printf '%s\\n' "$*" >> calls.txt
if [ "$2" = list ]; then printf '%s' "$EXISTING"; exit; fi
for last; do :; done
cat "$last" > body.txt
`);
  writeFileSync(path.join(root, 'git'), '#!/bin/sh\nexit "$DIFF_STATUS"\n');
  for (const name of ['gh', 'git']) chmodSync(path.join(root, name), 0o755);
  const result = spawnSync('bash', [script, relock, check, 'jedit-sha', 'echo-sha', 'edict-sha', 'https://example.test/run'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, PATH: `${root}${path.delimiter}${process.env.PATH}`, EXISTING: existing, DIFF_STATUS: diff, RUNNER_TEMP: root },
  });
  assert.equal(result.status, 0, result.stderr);
  return { calls: readFileSync(path.join(root, 'calls.txt'), 'utf8'), body: readFileSync(path.join(root, 'body.txt'), 'utf8') };
}

test('a failed relock replaces the existing issue body with the current failure', (t) => {
  const result = report(t, 'failure', 'skipped');
  assert.match(result.calls, /issue edit 2 --body-file/);
  assert.doesNotMatch(result.calls, /issue comment/);
  assert.match(result.body, /^Broken:.*relock failure/);
  assert.match(result.body, /Jedit `jedit-sha`, Echo `echo-sha`, Edict `edict-sha`/);
});

test('a recovered run replaces the failure with a current proven result', (t) => {
  const result = report(t, 'success', 'success');
  assert.match(result.calls, /issue edit 2 --body-file/);
  assert.match(result.body, /^Proven, and Jedit main is already pinned/);
});

test('a passing run with a relock patch reports that the pins still need updating', (t) => {
  assert.match(report(t, 'success', 'success', '2', '1').body, /^Proven\. Jedit main needs the relock patch/);
});

test('a failing suite is distinguished from relock failure and creates a missing issue', (t) => {
  const result = report(t, 'success', 'failure', '');
  assert.match(result.calls, /issue create --title Jim on Echo and Edict main --body-file/);
  assert.match(result.body, /^Broken: Jedit's suite fails.*check failure/);
});

for (const [relock, check] of [
  ['cancelled', 'skipped'],
  ['skipped', 'skipped'],
  ['success', 'cancelled'],
  ['success', 'skipped'],
  ['', ''],
]) {
  test(`incomplete checks (${relock || 'not-run'}, ${check || 'not-run'}) are inconclusive`, (t) => {
    const result = report(t, relock, check);
    assert.match(result.calls, /issue edit 2 --body-file/);
    assert.match(result.body, /^Inconclusive: compatibility was not established/);
    assert.match(result.body, new RegExp(`relock ${relock || 'not-run'}, check ${check || 'not-run'}`));
    assert.doesNotMatch(result.body, /^(Broken|Proven)/);
  });
}
