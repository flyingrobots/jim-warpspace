# Jim WARPSpace

This is the proven, pinned build of Jim, a text editor whose edits are written
in the Ambyte language and executed by the Echo runtime. The editor's source is
in [flyingrobots/jedit][jedit]. This repository pins exact commits of Jedit,
Echo and the Ambyte compiler, and a CI workflow proves they work together.

It holds no editor code. It holds a manifest (`warpspace.toml`), a lock
(`warpspace.lock.json`) and the `prove` workflow (`.github/workflows/prove.yml`)
that checks the locked commits against each other.

## What's proven

Each green run of `prove` on main proves these, at the commits in the table
below:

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

The latest green runs are
[`prove` on main][green-runs]. Each run's `constellation-proof` artifact
(`proof.json`) is the receipt: it names the commits and toolchain and records
every result above. [docs/maintaining.md](docs/maintaining.md) describes each
step in full.

## Selected Constellation

| Repository | Commit | Why |
| --- | --- | --- |
| [flyingrobots/jedit][jedit] | `5c0214a0` | Jedit main with the authored ReplaceRange (flyingrobots/jedit#296) and the schedule-row and `bufferKey` fixes (flyingrobots/jedit#473) |
| [flyingrobots/echo][echo] | `6c02bc5e` | the Echo commit that Jedit commit is pinned to |
| [flyingrobots/amblicit][ambyte] (the Ambyte compiler) | `1f46a521` | the compiler commit that Jedit commit is pinned to |
| [flyingrobots/bijou][bijou] | `123f4a61` | the 7.2.0 release Jedit installs from npm |

Echo main has moved on, but Jedit main is not yet pinned to it, so this is the
latest selection `prove` can prove. `warpspace.lock.json` has the full commits,
and also pins Wesley, Graft, Warp-TTD and Continuum for local development.

## Reproduce

### In CI

Rerun the proof on the current lock (needs write access to this repository):

```sh
gh workflow run prove.yml --repo flyingrobots/jim --ref main
```

### Locally

There is no one-command local proof yet; the steps below mirror the
`prove selected constellation` job. Continuum's `warpspace` tooling, which will
automate this, is still on an unmerged branch.

You need:

- git and jq;
- Node 22.23.1 with npm (the version
  `jedit/edict/replace-range/edict.toolchain-lock.json` pins at the selected
  Jedit commit);
- rustup with the Rust 1.96.0 toolchain (the same file's pin):
  `rustup toolchain install 1.96.0 --profile minimal`. The workflow installs no
  extra targets.

Then:

1. Clone this repository as `warpspace/`, and Jedit, Echo, the compiler and
   Bijou beside it as `jedit/`, `echo/`, `amblicit/` and `bijou/`, each checked
   out at the commit `warpspace.lock.json` gives it.
2. Run each `run:` step of the `prove-lock` job in
   [`.github/workflows/prove.yml`](.github/workflows/prove.yml) in order, from
   the directory and with the environment variables the step names. Replace
   `${{ github.workspace }}` with the directory that holds the four checkouts.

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

The language is Ambyte. Its compiler lives in
[flyingrobots/amblicit][ambyte]. The compiler's earlier name, `edict`, survives
only in literal identifiers: Jedit's paths, flags and variables (such as
`jedit/edict/`, `--edict-repo` and `EDICT_REPO`), the `edict.core-cost/v2` cost
model, [`docs/jim-on-edict.md`](docs/jim-on-edict.md) and the nightly drift
report's issue title. The `constellation-proof` receipt names the compiler
commit under `amblicit`.

## More

- [docs/maintaining.md](docs/maintaining.md): the manifest and lock, every
  `prove` step, moving the constellation forward, and the nightly drift report.
- [docs/jim-on-edict.md](docs/jim-on-edict.md): what it would take to replace
  Jim's transitional Rust operation handlers with Ambyte-authored law.

## License

Apache-2.0. See [LICENSE](LICENSE).

[jedit]: https://github.com/flyingrobots/jedit
[echo]: https://github.com/flyingrobots/echo
[ambyte]: https://github.com/flyingrobots/amblicit
[bijou]: https://github.com/flyingrobots/bijou
[green-runs]: https://github.com/flyingrobots/jim/actions/workflows/prove.yml?query=branch%3Amain+is%3Asuccess
[glossary]: https://github.com/flyingrobots/continuum/blob/docs/warpspace-vocabulary-86/docs/reference/glossary.md#warpspace-composition
