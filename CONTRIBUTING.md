# Contributing

This repository selects component revisions and proves them together. Most
changes belong in a component repository first.

## Where a change belongs

| Change | Repository |
| --- | --- |
| The editor: UI, host, operation packages, its pins of Echo and the compiler | [flyingrobots/jim-editor](https://github.com/flyingrobots/jim-editor) |
| The Ambyte language and compiler | [ambyte-lang/ambyte](https://github.com/ambyte-lang/ambyte) |
| The Echo runtime | [flyingrobots/echo](https://github.com/flyingrobots/echo) |
| Which revisions are selected, and the `prove` workflow | this repository |

## Changing the selection

1. Edit the `rev` of the component in `warpspace.toml`. Select the editor
   commit first; the Echo and compiler revisions must be the ones that editor
   commit is pinned to, or `prove` fails.
2. Regenerate the lock with Continuum's `warpspace lock`. Don't edit
   `warpspace.lock.json` by hand: its manifest digest must match
   `warpspace.toml` byte for byte.
3. Update the README's Selected Constellation table and, once `prove` is
   green, its Verified milestone evidence.

## Checks that must pass

- `node --test tests/*.test.mjs`
- The `prove selected constellation` job of `prove` on your pull request.

## Supplying a proof for a changed selection

In the pull request, link the green `prove` run for its head commit and give
the digest of its `constellation-proof` artifact (`proof.json`). When the
change lands, the README's Verified milestone section names that WARPSpace
revision, the run and the receipt digest, and the receipt is attached to a
release so it outlives the artifact's retention.

## Vocabulary

WARPSpace terms (manifest, lock, constellation, runtime, toolchain) are
defined in Continuum's glossary,
[docs/reference/glossary.md](https://github.com/flyingrobots/continuum/blob/main/docs/reference/glossary.md)
in [flyingrobots/continuum](https://github.com/flyingrobots/continuum) (landing in flyingrobots/continuum#87).
