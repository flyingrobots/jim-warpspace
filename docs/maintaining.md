# Maintaining the Jim WARPSpace

This guide is for maintainers who change the lock, the `prove` workflow or the
nightly drift report. Newcomers should start with the [README](../README.md).

## Manifest, lock and proof

`warpspace.toml` is the manifest: the human-editable declaration of what this
WARPSpace selects. `warpspace.lock.json` is the lock: the exact Git commit of
each repository the manifest selected. Locking records which commits were
selected. It does not prove that the pinned repositories work together, or
that building them reproduces any result; only a green `prove` run on a lock is
evidence, and only for that lock.

The lock records eight repositories. `prove` checks out four of them: Jedit,
Echo, the Ambyte compiler (`amblicit`) and Bijou. Wesley, Graft, Warp-TTD and
Continuum are pinned for local development only.

To regenerate the lock after editing `warpspace.toml`, with a Continuum
checkout at `continuum/`:

```sh
node continuum/apps/warp/bin/warp.mjs warpspace lock warpspace.toml
```

To check that local checkouts match the lock:

```sh
node continuum/apps/warp/bin/warp.mjs warpspace verify warpspace.lock.json --root "$PWD"
```

A checkout that holds other work, for example an `echo/` checkout on a feature
branch, makes `verify` report a head mismatch. That is expected: `verify`
compares each checkout's HEAD with the lock.

## What `prove selected constellation` does

The `prove-lock` job in `.github/workflows/prove.yml` runs on every push to
main, on every pull request and on manual dispatch. In order, it:

1. Checks out the Jedit, Echo, Ambyte compiler and Bijou commits the lock
   selects.
2. Reads the Node and Rust releases from Jedit's
   `edict/replace-range/edict.toolchain-lock.json`.
3. Runs this repository's tests (`node --test warpspace/tests/*.test.mjs`).
4. Regenerates Jedit for the selected Echo and compiler with
   `jedit/scripts/deps/echo-edict-relock.mjs`, and fails unless that changes
   nothing, so Jedit's committed pins are the selection.
5. Fails unless every Bijou package Jedit installs from npm carries the version
   that package has at the selected Bijou commit.
6. Runs Jedit's full suite and Ambyte package chain (`npm run check`).
7. **Bounded read.** The package built from Jim's source is driven through
   Jim's product host and Echo's public `tick_once`, with every W9 case
   asserted against the Ambyte specification's vectors.
8. **Atom write.** Echo's fixed compare-and-set operation is submitted as a
   WAL-acknowledged Action, committed by `tick_once` and read back. Its
   receipt's commit, state roots and tick are checked against Echo's history. A
   fresh process recovers after the writer is killed after the acceptance
   record and after the tick record, and commits exactly once. This is an Echo
   fixed operation, not an Ambyte authored effect.
9. **ReplaceRange** (flyingrobots/jim-editor#436). The Ambyte-compiled package runs
   as an authored-effect Action through `tick_once`: one edit inside one leaf
   and one crossing a leaf boundary. Each receipt's commit equals Echo's history
   tip, and the text read back from the committed rope equals a byte-splice
   reference model. A fresh host recovers after a writer is aborted on a
   filesystem WAL after acceptance and after the tick, with no second apply.
10. **Static cost bound** (flyingrobots/jim-editor#465). The selected compiler builds
    the committed rope application under `edict.core-cost/v2`. The bound it
    reports must be at most `jedit.text@2.replaceRangeBudget` in the adapter and
    the Echo configuration, which must in turn be at most Echo's
    `EFFECT_STEP_CEILING_V1` and `EFFECT_ALLOCATION_CEILING_V1`. This is a
    static bound, not a runtime charge or peak RSS.
11. **Low-`U` mutation** (flyingrobots/echo#1085, option 3). This is mutation
    evidence, not conformance. Echo's patch, vendored in Jedit and checked
    against Echo's at the selected commit, is applied to a scratch copy of the
    selected Echo, never to the build above. Jim's product host must publish
    `ChargeExceedsBound` with charge `M + 8` and bound `M + 7`, equal to the
    Ambyte oracle's. A calibration run with a patch that leaves the price intact
    must fail.
12. Publishes the `constellation-proof` artifact (`proof.json`). It names all
    four commits and the toolchain, and lists each bounded-read case with its
    observation digest and charge, the low-`U` violation with the calibration's
    RED line, the atom write's report with its receipt, the ReplaceRange test
    lines with each edit's tariff/3 charge, and the rope static bound with its
    budget and ceilings.

The lock is proven only at a green run. A lock change that is not green is a
selection, not a proof.

## Moving the constellation forward

Moving to newer Echo or compiler commits is a Jedit pull request that applies
the relock, followed by a lock change here that `prove` turns green.

Jedit's build and TUI need no sibling checkouts. To move Jedit to the Echo and
Ambyte compiler commits checked out beside it, run from `jedit/`, with the Node
and Rust releases `edict/replace-range/edict.toolchain-lock.json` pins:

```sh
node scripts/deps/echo-edict-relock.mjs --echo-repo ../echo --edict-repo ../amblicit
```

It regenerates the host's Echo bindings, the ReplaceRange oracle, the vendored
lawpack and every proof lock, then runs the Ambyte package chain.

Sibling checkouts start detached at the lock's commits. Before changing one,
create a branch inside it:

```sh
git -C echo switch -c my-jim-echo-work
```

Then update `warpspace.toml` and `warpspace.lock.json` when the new baseline is
worth keeping.

## Nightly drift report

The `try-latest` job runs every night, and on a manual dispatch only when its
`drift` input is `true`. It asks whether
Jedit main still works on Echo main and Ambyte compiler main, and reports to the
open issue *Jim on Echo and Edict main*: proven, with the Jedit relock patch
attached to the run; broken, with the failing stage; or inconclusive, when the
checks did not finish. Cancelled or skipped checks are inconclusive. Each run
resolves those branches once and reports the full commits it used, so a green
run proves that tuple, not whatever the branches point to later. It never
changes the lock.

When reporting succeeds, `scripts/report-drift.sh` replaces the issue body with
that run's verdict, coordinates and run link. Manual body edits are replaced;
older comments remain. Concurrent runs can finish out of start order, so the
body reflects completion order, not run-start order.

The command tests use stubbed `gh` and `git`; they do not establish live GitHub
API conformance. Run them with:

```sh
node --test tests/report-drift.test.mjs
```

## Devcontainer

The lock declares a devcontainer runtime and `.devcontainer/devcontainer.json`
exists, but the WARPSpace is a source constellation first. The current problem
is checkout identity and cross-repository pinning, which the lock solves. A
devcontainer can later pin Node, Rust, WASM tooling and OS packages once those
become the source of drift.

## Related analysis

[`jim-on-edict.md`](jim-on-edict.md) analyses what it would take to replace
Jim's transitional Rust operation handlers with Ambyte-authored law.
