# Jim WARPspace

This directory is the local Jedit/Jim development constellation. It keeps
Jedit next to isolated sibling checkouts so work on Echo, the Ambyte compiler, Wesley, Bijou,
Graft, Warp-TTD, or Continuum can happen without changing the other copies under
`/Users/james/git`.

## Layout

```text
jim/
  jedit/
  echo/
  amblicit/
  wesley/
  continuum/
  warp-ttd/
  bijou/
  graft/
  docs/
  warpspace.toml
  warpspace.lock.json
```

`warpspace.toml` is the human-editable intent file. `warpspace.lock.json`
records the exact Git coordinates selected for this workspace. Locking proves
coordinate identity and reproducibility. It does not prove that the pinned
repositories work together.

## Selected Constellation

| Repository | Commit | Why |
| --- | --- | --- |
| [flyingrobots/jedit](https://github.com/flyingrobots/jedit) | `1d4654ff` | Jedit main with the authored ReplaceRange (flyingrobots/jedit#296), the schedule-row and `bufferKey` fixes (flyingrobots/jedit#473) and the relock to Echo main (flyingrobots/jedit#475) |
| [flyingrobots/echo](https://github.com/flyingrobots/echo) | `d1701c13` | the Echo commit that Jedit commit is pinned to: Echo main with the batched promotion (flyingrobots/echo#1327, #1331, #1332), the runtime allocation check (flyingrobots/echo#1325) and the cross-check refresh (flyingrobots/echo#1355) |
| [flyingrobots/amblicit](https://github.com/flyingrobots/amblicit) (the Ambyte compiler) | `1f46a521` | the compiler commit that Jedit commit is pinned to |
| [flyingrobots/bijou](https://github.com/flyingrobots/bijou) | `123f4a61` | the 7.2.0 release Jedit installs from npm |

This is the latest selection `prove` can prove: Jedit main is pinned to Echo
main, and Jedit pins this compiler commit, the one Echo's provider-host check uses. The compiler repository was earlier named
`edict`; the name survives only as literal identifiers: Jedit's paths, flags
and variables (such as `jedit/edict/`, `--edict-repo` and `EDICT_REPO`), the
`edict.core-cost/v2` cost model, `docs/jim-on-edict.md`, and the nightly drift
report. The `constellation-proof` receipt names the compiler commit under
`amblicit`.

Echo and the Ambyte compiler are selected at the commits Jedit is pinned to, and the `prove` workflow (`.github/workflows/prove.yml`) proves the selection on every change to this repository. It checks out the selected Jedit, Echo, and Ambyte compiler commits, regenerates Jedit for that Echo and compiler with `jedit/scripts/deps/echo-edict-relock.mjs`, and fails unless that changes nothing, so Jedit's committed pins are the selection. Jedit installs Bijou from npm, so the workflow also checks out the selected Bijou commit and fails unless every Bijou package Jedit installs carries the version that package has at that commit. It then runs Jedit's full suite and Ambyte package chain, then Jim's bounded read: the package built from Jim's source is driven through Jim's product host and Echo's public `tick_once`, with every W9 case asserted against the Ambyte specification's vectors. It then runs Jim's atom write: Echo's fixed compare-and-set operation submitted as a WAL-acknowledged Action, committed by `tick_once`, read back, its receipt's commit, state roots and tick checked against Echo's history, and recovered by a fresh process after the writer is killed after the acceptance record and after the tick record, committing exactly once (an Echo fixed operation, not an Ambyte authored effect). It then runs Jim's ReplaceRange (flyingrobots/jedit#436): the Ambyte-compiled package as an authored-effect Action through `tick_once`, one edit inside one leaf and one crossing a leaf boundary, each receipt's commit equal to Echo's history tip, the text read back from the committed rope equal to a byte-splice reference model, and recovery by a fresh host after a writer is aborted on a filesystem WAL after acceptance and after the tick, with no second apply. It then holds the rope ReplaceRange's whole-program static bound under its declared budget (flyingrobots/jedit#465): the selected compiler builds the committed rope application under `edict.core-cost/v2`, and the bound it reports must be at most the `jedit.text@2.replaceRangeBudget` in the adapter and the Echo configuration, which must in turn be at most Echo's `EFFECT_STEP_CEILING_V1` and `EFFECT_ALLOCATION_CEILING_V1`. This is a static bound, not a runtime charge or peak RSS. It then runs Jim's W9 low-`U` mutation (flyingrobots/echo#1085, option 3), which is mutation evidence and not conformance: Echo's patch, vendored in Jedit and checked against Echo's at the selected commit, is applied to a scratch copy of the selected Echo, never to the build above, and Jim's product host must publish `ChargeExceedsBound` with charge `M + 8` and bound `M + 7`, equal to the Ambyte oracle's; a calibration run with a patch that leaves the price intact must fail. It publishes a `constellation-proof` receipt naming all four commits and listing each bounded-read case with its observation digest and charge, the low-`U` violation with the calibration's RED line, the atom write's report with its receipt, the ReplaceRange test lines with each edit's tariff/3 charge, and the rope static bound with its budget and ceilings. The lock is proven for Jim only at a green run; a lock change that is not green is a selection, not a proof.

Every night `try-latest` asks the same question of Jedit main on Echo main and Ambyte compiler main, and reports to the open issue *Jim on Echo and Edict main*: proven with the Jedit relock patch attached to the run, broken with the failing stage, or inconclusive when the checks did not finish. Each run resolves those branches once and reports the available full commits; a green run proves that tuple, not whatever the branches point to later. It never changes the lock. Moving the constellation forward is a Jedit pull request that applies the relock, followed by a lock change here that `prove` turns green.

When reporting succeeds, `scripts/report-drift.sh` replaces the issue body with
that run's verdict, available coordinates and run link. Concurrent runs may
finish out of start order; this is reporting completion order, not a monotonic
run-start guarantee. Cancelled or skipped checks are inconclusive. Manual body
edits are replaced, while older comments remain. Command tests use stubbed `gh`
and `git`; they do not establish live GitHub API conformance. Run them with
`node --test tests/report-drift.test.mjs`.

The `echo/` checkout is also not currently at its selected coordinate — it
holds active work on `cycle/660-causal-receipt-history`, which was deliberately
left in place. A clean checkout of the selected Echo coordinate therefore does
not exist inside this workspace, so `warpspace verify` reports a head mismatch
by design rather than by accident.

`docs/jim-on-edict.md` analyses what it would take to replace Jim's transitional
Rust operation handlers with Ambyte-authored law.

## Reproduce

The proof is the `prove` workflow's `prove selected constellation` job on any
change to this repository; its `constellation-proof` artifact is the receipt.
To rerun it on the current lock:

```sh
gh workflow run prove.yml --repo flyingrobots/jim --ref main
```

To reproduce it locally, check out the four selected commits as siblings
(`jedit/`, `echo/`, `amblicit/`, `bijou/`) and run the job's steps in order from
`.github/workflows/prove.yml`, with the Node and Rust releases that
`jedit/edict/replace-range/edict.toolchain-lock.json` pins.

To regenerate the lock after editing `warpspace.toml`, from this directory:

```sh
node continuum/apps/warp/bin/warp.mjs warpspace lock warpspace.toml
```

## Verify

```sh
node continuum/apps/warp/bin/warp.mjs warpspace verify warpspace.lock.json --root "$PWD"
```

## Moving Jedit to Other Echo and Ambyte Compiler Commits

Jedit's build and TUI need no sibling checkouts. To move Jedit to the Echo and
Ambyte compiler commits checked out here, run from `jedit/`, with the Node and Rust
releases `edict/replace-range/edict.toolchain-lock.json` pins:

```sh
node scripts/deps/echo-edict-relock.mjs --echo-repo ../echo --edict-repo ../amblicit
```

It regenerates the host's Echo bindings, the ReplaceRange oracle, the vendored
lawpack, and every proof lock, then runs the Ambyte package chain.

## Working Branches

The sibling checkouts start detached at the lock SHAs. Before making changes in
one of them, create a normal branch inside that repo:

```sh
git -C echo switch -c my-jim-echo-work
```

Then update `warpspace.toml` and `warpspace.lock.json` when the new baseline is
worth preserving.

## Devcontainer Posture

This is intentionally a source constellation first, not a devcontainer. The
current pain is checkout identity and cross-repo pinning, which the warpspace
solves directly. A devcontainer can sit on top later to pin Node, Rust/Cargo,
WASM tooling, and any OS packages once those become the source of drift.
