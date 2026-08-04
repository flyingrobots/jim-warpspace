# Jim WARPspace

This directory is the local Jedit/Jim development constellation. It keeps
Jedit next to isolated sibling checkouts so work on Echo, Edict, Wesley, Bijou,
Graft, Warp-TTD, or Continuum can happen without changing the other copies under
`/Users/james/git`.

## Layout

```text
jim/
  jedit/
  echo/
  edict/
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

Echo and Edict are pinned to the producer pair that
[`hello-echo/producers.lock.json`](https://github.com/flyingrobots/hello-echo)
is proven against. That pair is witnessed **for hello-echo's Roadmap A and A.1
suites**. It is not evidence about Jim: no Jedit build, test, or Edict-authored
text mutation has been run against it. The correct status for the Jim/Edict
basis is aligned, not proven.

The `echo/` checkout is also not currently at its selected coordinate — it
holds active work on `cycle/660-causal-receipt-history`, which was deliberately
left in place. A clean checkout of the selected Echo coordinate therefore does
not exist inside this workspace, so `warpspace verify` reports a head mismatch
by design rather than by accident.

`docs/jim-on-edict.md` analyses what it would take to replace Jim's transitional
Rust operation handlers with Edict-authored law.

## Verify

```sh
node continuum/apps/warp/bin/warp.mjs warpspace verify warpspace.lock.json --root "$PWD"
```

## Jedit Integration Paths

From this directory:

```sh
export JEDIT_WESLEY_ROOT="$PWD/wesley"
export ECHO_WARP_WASM_DIR="$PWD/echo/crates/warp-wasm"
```

Jedit's default build and TUI do not require sibling checkouts, but full Wesley
contract generation and the opt-in real Echo WASM witness use these paths.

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
