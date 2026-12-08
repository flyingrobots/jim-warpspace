# Jim WARPSpace

Jim WARPSpace records the component revisions used to build and verify Jim, the
editor. It runs integration checks against the selected constellation and
records their results. Jim's application source lives in
[`flyingrobots/jim-editor`][editor].

Jim is a text editor whose edits are written in the Ambyte language and
executed by the Echo runtime. This repository holds no editor code. It holds a
manifest (`warpspace.toml`), a lock (`warpspace.lock.json`) and the `prove`
workflow (`.github/workflows/prove.yml`). The lock records which commits are
selected; it does not by itself prove anything. Only a green `prove` run on a
lock is evidence, and only for that lock.

## Verified milestone

The milestone run below checked these results, at exactly the commits in the
table that follows:

- **Atom write, with recovery.** A write goes through a real Echo tick, is read
  back, and its receipt matches the commit Echo records. A fresh process
  recovers after the writer is killed mid-write and applies the write exactly
  once. The write uses an Echo built-in operation, not Ambyte code.
- **Bounded read.** The read package built from Jim's source runs through
  Echo's tick, and every case matches the Ambyte specification's test vectors.
- **ReplaceRange edits.** A text replacement compiled from Ambyte commits
  through a real tick, both inside one leaf of the text rope and across a leaf
  boundary. Each edit has a receipt, the resulting text matches a reference
  model, and a fresh process recovers after a crash without applying the edit
  twice.
- **Static cost bound.** The compiler's worst-case cost bound for ReplaceRange
  is within its declared budget, and that budget is within Echo's step and
  allocation ceilings.
- **Low-U mutation.** A deliberately mutated copy of Echo, whose read charge
  exceeds the static bound by one, is caught: Jim's host reports
  `ChargeExceedsBound` with the same charge and bound the Ambyte oracle
  predicts. This is mutation evidence, not conformance.

| Evidence | Value |
| --- | --- |
| WARPSpace revision | [`aa184241`][ws-rev] |
| Run | [`prove` run 47506781207][milestone-run] (push to main, success) |
| Receipt | `constellation-proof` artifact `proof.json`, attached to the release as `proof-corrected.json`, SHA-256 `c8bceca096a50052cc656e9a2924a345f2e1e675b9498c159083f1337d434e3a` (artifact digest `sha256:4d8869b62a2367c1732de31f86fb62e60459a03ba0e1f6c94e2f5faa6994035d`) |

The receipt names the commits and toolchain and records every result above.
Actions artifacts expire (this one on 2027-03-05), so the same receipt and its
digest are attached to the [milestone release][release] as a durable copy.
The release also keeps the first run's `proof.json` (SHA-256 `f436f39a…`)
unchanged, but that receipt lacks `coordinates.edict` and does not conform to
`jim.constellation-proof/v1` (flyingrobots/jim-warpspace#51).
[docs/maintaining.md](docs/maintaining.md) describes each step in full.

## Promotion gate

Before `prove` builds anything, it runs Echo's component promotion status
(`scripts/component-promotion-status.sh`) on the selected Echo commit through
`scripts/require-promoted-echo.sh`. Only `current` passes. A `pending` commit,
an error, and a commit that predates the status script are all refused, and the
refusal names the open promotion pull request or failure issue when one exists
(echo#1336). Select the promotion merge commit, not a source commit after it.

## Selected Constellation

| Repository | Commit | Why |
| --- | --- | --- |
| [flyingrobots/jim-editor][editor] | `1d4654ff` | Jim's editor main with the authored ReplaceRange (flyingrobots/jim-editor#296), the schedule-row and `bufferKey` fixes (flyingrobots/jim-editor#473) and the relock to Echo main (flyingrobots/jim-editor#475) |
| [flyingrobots/echo][echo] | `d1701c13` | the Echo commit that editor commit is pinned to: Echo main with the batched promotion (flyingrobots/echo#1327, #1331, #1332), the runtime allocation check (flyingrobots/echo#1325) and the cross-check refresh (flyingrobots/echo#1355) |
| [ambyte-lang/ambyte][ambyte] (the Ambyte compiler) | `1f46a521` | the compiler commit that editor commit is pinned to |
| [flyingrobots/bijou][bijou] | `123f4a61` | the 7.2.0 release Jedit installs from npm |

These are the commits run 47506781207 checked. If `warpspace.lock.json` on main
selects different commits, this table and the evidence above are updated in the
same change that records a new green run. The lock has the full commits, and
also pins Wesley, Graft, Warp-TTD and Continuum for local development.

## Reproduce

### Maintainers: rerun in CI

Rerunning `prove` needs write access to this repository, so this is for
maintainers only:

```sh
gh workflow run prove.yml --repo flyingrobots/jim-warpspace --ref main
```

A manual run checks only the locked selection. The nightly drift report
(`try-latest`) runs on its schedule, or on a manual run with the `drift` input
set to `true`.

### Anyone: in a fork

Fork this repository and enable Actions on the fork. Every checkout in `prove`
uses public HTTPS, so a fork needs no secrets. Push any commit to the fork's
`main`, or run the workflow from the fork's Actions tab, and compare the fork's
`constellation-proof` receipt with the milestone receipt above (the release's
`proof-corrected.json`). The `run` and
`warpspace` fields name your fork's run and commit, so they differ, and so
does the wall-clock time in the ReplaceRange `test result:` line; `schema`,
`coordinates`, `toolchain` and the other recorded results should match.

### Anyone: locally

There is no one-command local proof yet (flyingrobots/jim-warpspace#21); the
steps below mirror the `prove selected constellation` job.

Verified from an empty directory on 2026-12-05 at WARPSpace `531f277`, on
macOS arm64 with fresh rustup, Cargo and npm homes
(flyingrobots/jim-warpspace#50): every step passed in about 21 minutes and
used about 8 GiB of disk. A second pass of the steps before `Write receipt`,
in the same directory with its build outputs kept, no rustup default and
`RUSTUP_TOOLCHAIN=1.96.0` exported, also passed.

You need:

- bash, git and jq. Actions runs each `run:` step as `bash -e`, so run every
  step in bash with `set -e`, and add `set -o pipefail` only where the step
  sets it: without `-e`, a failing command in the middle of a step, such as a
  missing test name in the ReplaceRange step's check loop, does not stop the
  run;
- Node 22.23.1 with npm (the version
  `jedit/edict/replace-range/edict.toolchain-lock.json` pins at the selected
  editor commit);
- rustup with the Rust 1.96.0 toolchain (the same file's pin). Jedit has no
  `rust-toolchain.toml`, so its bare `cargo` commands use whatever toolchain
  rustup resolves; with no default set, current rustup installs and uses the
  latest stable with only a warning. Install the pin and select it for the whole session,
  without changing your global default:

  ```sh
  rustup toolchain install 1.96.0 --profile minimal
  export RUSTUP_TOOLCHAIN=1.96.0
  ```

  On Actions, those bare `cargo` commands use the runner's default stable
  toolchain, and the receipt's `toolchain.rust` records the pin, not every
  compiler used. The workflow installs no extra targets.

Then, from an empty directory, clone everything over public HTTPS at the
locked commits. To reproduce a particular receipt, check out that receipt's
`warpspace` commit in `warpspace` after the first clone and before the loop,
because `main` can select newer commits. The workflow reads each repository's
`.resolved` field; in this lock it equals `.rev`:

```sh
git clone https://github.com/flyingrobots/jim-warpspace.git warpspace
for entry in jedit:flyingrobots/jim-editor echo:flyingrobots/echo amblicit:ambyte-lang/ambyte bijou:flyingrobots/bijou; do
  name=${entry%%:*} repo=${entry#*:}
  rev=$(jq -r --arg n "$name" '.repos[] | select(.name == $n) | .resolved' warpspace/warpspace.lock.json)
  git clone "https://github.com/$repo.git" "$name"
  git -C "$name" checkout --detach "$rev"
done
```

Run each `run:` step of the `prove-lock` job in
[`.github/workflows/prove.yml`](.github/workflows/prove.yml) in order. A step
with `working-directory:` runs in that directory; a step without one runs in
the directory that holds the checkouts. Set the environment variables a step
names for that step only, and keep `CARGO_TARGET_DIR` unset otherwise: the
atom write and ReplaceRange steps reuse the build `npm run check` left in
Jedit's own `target` directory. The steps are written for Actions, so
substitute as you go:

- replace `${{ github.workspace }}` with the directory that holds the
  checkouts;
- skip the `uses:` steps: the clone loop above replaces the checkouts, and
  `setup-node` is the Node release you installed;
- the `Read selected coordinates` and `Read pinned toolchain` steps write to
  `$GITHUB_OUTPUT`. Set `GITHUB_OUTPUT` to a scratch file before them, and
  replace each later `${{ steps.lock.outputs.NAME }}` or
  `${{ steps.toolchain.outputs.NAME }}` with the `NAME=` value that file holds;
- skip the `Free the earlier build outputs` step. It only reclaims runner disk,
  and the mutation step does not need it when you have the space;
- the `Write receipt` step reads `GITHUB_SERVER_URL`, `GITHUB_REPOSITORY`,
  `GITHUB_RUN_ID` and `GITHUB_SHA` for the receipt's `run` and `warpspace`
  fields, and appends to `GITHUB_STEP_SUMMARY`. Set `GITHUB_SHA` to the
  WARPSpace commit you cloned, set `GITHUB_STEP_SUMMARY` to a scratch file, and
  expect `run` to name no real run.

Compare your `proof.json` with the milestone receipt, `proof-corrected.json`,
as for a fork. A local run of WARPSpace `531f2771` (flyingrobots/jim-warpspace#50)
matched the release's first receipt, `proof.json`, in every field except
`warpspace`, `run` and the wall-clock time in the ReplaceRange `test result:`
line. That commit predates the `coordinates.edict` fix, so its receipt carries
the same `amblicit` key as `proof.json`.

The job's timeout on a GitHub-hosted runner is 90 minutes, and its Rust build
output is large enough that the workflow frees it before the mutation step.

## Vocabulary

This README uses the WARPSpace terms from Continuum's glossary
([docs/reference/glossary.md, *WARPSpace composition*][glossary]; pending in
flyingrobots/continuum#87):

- **WARPSpace**: a declared composition of components, each pinned to an exact
  revision, verified as a whole. This repository is one.
- **Manifest**: what the WARPSpace selects (`warpspace.toml`).
- **Lock**: exactly what the manifest selected (`warpspace.lock.json`).
- **Constellation**: the set of commits one lock selects. It is *proven* when
  the WARPSpace's verification, here `prove`, passes on it.
- **Runtime**: the implementation the WARPSpace selects to run the application.
  Jim selects Echo.
- **Toolchain**: the tools that turn application source into operation
  packages. For Ambyte, that is the Ambyte compiler.

## Naming

The product is Jim. The language is Ambyte, and its compiler lives in
[ambyte-lang/ambyte][ambyte]. Jim's editor lives in
[flyingrobots/jim-editor][editor]. Earlier repository names (`flyingrobots/jim`,
`flyingrobots/jedit`, `flyingrobots/amblicit`, `flyingrobots/edict`) redirect
and appear in older receipts, which are left as they ran. The compiler's
earlier name, `edict`, survives in literal identifiers: the editor's paths,
flags and variables (such as
`jedit/edict/`, `--edict-repo` and `EDICT_REPO`), the `edict.core-cost/v2` cost
model, [`docs/jim-on-edict.md`](docs/jim-on-edict.md) and the nightly drift
report's issue title, and the `coordinates.edict` field of
`jim.constellation-proof/v1` receipts, which holds the Ambyte compiler commit.
The first receipt in release `constellation-proof-2026-12-05`, `proof.json`,
named that field `amblicit` by mistake; read it as `edict` (see the release
notes). `proof-corrected.json` uses `edict`.

## More

- [docs/maintaining.md](docs/maintaining.md): the manifest and lock, every
  `prove` step, moving the constellation forward, and the nightly drift report.
- [docs/jim-on-edict.md](docs/jim-on-edict.md): what it would take to replace
  Jim's transitional Rust operation handlers with Ambyte-authored law.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Apache-2.0, covering this repository's own material. See [LICENSE](LICENSE).
Referencing the component repositories does not relicense them.

[editor]: https://github.com/flyingrobots/jim-editor
[echo]: https://github.com/flyingrobots/echo
[ambyte]: https://github.com/ambyte-lang/ambyte
[bijou]: https://github.com/flyingrobots/bijou
[ws-rev]: https://github.com/flyingrobots/jim-warpspace/commit/aa184241189c70f30768acc3d23d055e3ca2bc90
[milestone-run]: https://github.com/flyingrobots/jim-warpspace/actions/runs/47506781207
[release]: https://github.com/flyingrobots/jim-warpspace/releases/tag/constellation-proof-2026-12-05
[glossary]: https://github.com/flyingrobots/continuum/blob/docs/warpspace-vocabulary-86/docs/reference/glossary.md#warpspace-composition
