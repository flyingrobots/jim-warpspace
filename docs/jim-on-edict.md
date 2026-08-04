# What a Jim-on-Edict slice would take

Status: analysis, 2026-08-04. Not a commitment, not a design packet.

## The question

`jedit/docs/jedit-echo-end-to-end.md` states the intent plainly:

> `native/jedit-echo-host/src/contract.rs` supplies transitional Rust operation
> handlers for those generated rules. This is not the final authoring model.
> Edict will replace those handlers and the current invocation glue.

That replacement was never started. Meanwhile `hello-echo` proved the exact seam
it needs. This document states what is actually standing, what is missing, and
what the first slice would be.

## Where Jim actually is

Jim's entire Echo-mutating surface is four operations, declared as GraphQL SDL in
`jedit/contracts/jedit/echo-text.graphql@c70e12d7`:

| Operation | Kind |
| --- | --- |
| `createBufferWorldline` | mutation |
| `replaceRangeAsTick` | mutation |
| `declareCheckpoint` | mutation |
| `textWindow` | query |

Wesley generates the codecs, operation ids, registry, and the bounded
text-window observer plan from that schema. What Wesley does **not** generate is
the law. That is hand-written Rust in
`jedit/native/jedit-echo-host/src/contract.rs@c70e12d7` — 266 lines, an
executor/footprint/plan triple per mutation plus the observer:

- `create_buffer_executor` (#L80), `create_buffer_footprint` (#L89), `create_plan` (#L99)
- `replace_range_executor` (#L111), `replace_range_footprint` (#L120), `replace_plan` (#L130)
- `declare_checkpoint_executor` (#L144), `declare_checkpoint_footprint` (#L153), `declare_checkpoint_plan` (#L163)
- `observe_text_window` (#L198)

That is the whole thing to be replaced. It is a small target — which is the good
news.

## What the proven path looks like

`hello-echo@f435b5e` proves Edict source can originate application semantics and
execute on Echo with no native callback and no handwritten package. An Edict
application is a package, a pinned capability closure, and typed intents
(`hello-echo/src/hello_echo.edict@f435b5e`):

```text
package examples.hello_echo@1;

use lawpack causal.cell@1 digest "sha256:42d96b95…" as cell;

intent createGreeting(input: CreateGreetingInput) returns GreetingCreated
  profile cell.createIfAbsent
  basis input.basis
  budget <= cell.smallCreateBudget
{
  let receipt: CellCreateReceipt = cell.createIfAbsent(input)
    else { alreadyExists(existing) => cell.AlreadyExists };
  return { key: receipt.key, message: input.value };
}
```

The build (`hello-echo/tests/build.sh@f435b5e`) feeds exact source plus the
vendored lawpack closure plus Echo's checked provider package (a lowerer and a
structurally separate verifier, both wasm components) to `edict-cli`, and emits
`executable-operation-package.cbor` and `verification-report.cbor`. Echo then
hosts it generically: scheduler-owned Actions, atomic Ticks, WAL, receipts,
restart recovery, replay.

Notice the shape of the law. `basis`, `budget`, `profile`, and typed obstruction
handling (`else { … }`) are *declarations*, not code. Jim's
`replace_range_footprint` and `replace_plan` are the hand-written equivalents of
exactly those declarations.

## The gap

**Good news, larger than expected.** Two things I assumed would block this do not:

1. **Edict models read-side operations.** `edict/fixtures/lang/effects/read-greeting.edict@df80f92a`
   declares `intent readGreeting(…) profile echo.readOnly` using
   `echo.ref<T>(id).read() else …`. Jim's `textWindow` observer is expressible in
   principle, not just its mutations.
2. **Edict consumes GraphQL shape files.** The same fixture opens with
   `use shape "schemas/greeting.graphql" as shape;`. Jim's existing
   `echo-text.graphql` types need not be thrown away — Edict can take the shapes
   and supply the law. The migration is *authoring-language replacement for the
   law only*, not a schema rewrite.

**The actual blocker: there is no rope capability.** Edict ships exactly three
capability lawpacks (`edict/fixtures/lawpack/@df80f92a`):

| Lawpack | Capability |
| --- | --- |
| `causal.cell@1` | create-if-absent over a cell |
| `workspace-snapshot` | bounded external workspace observation |
| `workspace-patch` | basis-bound external patch application |

None of them can express a path-copy rope mutation over Echo's worldline graph.
Jim's `replaceRangeAsTick` is not a cell create; it is a structural graph
rewrite with a footprint. Something like `causal.rope@1` — exporting range
replacement, checkpoint declaration, and bounded window reading — does not
exist and is the long pole.

Lawpacks are generator-owned artifacts in Edict, not hand-written: built by
`cargo xtask lawpack-goldens --write`, and the generator validates each one by
constructing an Edict source witness, compiling it to Core, and requiring
successful Target IR lowering before emitting bytes
(`edict/fixtures/lawpack/causal-cell/README.md@df80f92a`).

## The slice, in order

1. **Decide where rope law lives.** Is `causal.rope@1` a portable Edict
   capability (like `causal.cell@1`), or a Jim-owned application capability? The
   answer determines whether this work lands in Edict or in jedit. *This is a
   James call and it blocks everything below.*
2. **Author the lawpack.** Manifest, exports, direct declarative Echo adapter,
   and generic Echo operation-lowering configuration — mirroring the causal-cell
   fixture layout. The existing Rust footprints in `contract.rs` are the
   specification for what the adapter must declare.
3. **Port one operation, not four.** `declareCheckpoint` is the smallest — it
   writes a declaration node and touches no rope structure. Prove the whole
   corridor on it before attempting `replaceRangeAsTick`.
4. **Stand up a Jim build boundary** modelled on `hello-echo/tests/build.sh`,
   with a `producers.lock.json` pinning Edict and Echo. The warpspace now pins
   the same pair, so these agree by construction.
5. **Run both authorities side by side.** The generated Wesley package and the
   Edict package should produce identical graph effects for the same request
   before either is removed. hello-echo's own lesson (`graft#228` comment) is
   that removing the old path first deletes the tests that would catch the new
   one being wrong.
6. **Then `replaceRangeAsTick`,** then `createBufferWorldline`, then the
   `textWindow` observer, then retire `contract.rs`.

## Open questions I could not answer from the source

- **Is `echo.readOnly` / `ref.read()` proven end to end?** It appears only in a
  language fixture whose digests are all-zero placeholders. hello-echo's proven
  coverage is cell-create plus external observe/patch. Read-side lowering and
  execution may be expressible but unproven.
- **Can a lawpack adapter express path-copy?** The causal-cell adapter is 719
  bytes of declarative CBOR. Whether the declarative adapter form is expressive
  enough for rope structural sharing, or whether it would need extension, is not
  something I could determine without reading the adapter schema.
- **Does this compete with Roadmap B?** Graft is the named consumer for Echo
  hosting (`graft#232`). A rope capability is not on that path. Doing Jim first
  would either delay Graft or need to be justified as sharpening the capability
  model before Graft's harder version of the same problem.

## What I did not verify

I did not build anything, run `edict-cli`, or execute a test. This is a reading
of source at the pinned commits. Every claim above is anchored to a file; the
three open questions are the ones where reading was not sufficient.
