# Jim WARPspace

This directory is the local Jedit/Jim development constellation. It keeps
Jedit next to isolated sibling checkouts so work on Echo, Wesley, Bijou, Graft,
Warp-TTD, or Continuum can happen without changing the other copies under
`/Users/james/git`.

## Layout

```text
jim/
  jedit/
  echo/
  wesley/
  continuum/
  warp-ttd/
  bijou/
  graft/
  warpspace.toml
  warpspace.lock.json
```

`warpspace.toml` is the human-editable intent file. `warpspace.lock.json` pins
the exact Git coordinates that were verified for this workspace.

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
