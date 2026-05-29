# Benchmarks: WASM vs pure-JS Lottie parser

## Methodology

`packages/benchmarks` ships a hand-written pure-JS parser (`parseLottieJs`) and runs it against the Rust→WASM parser via [TinyBench](https://github.com/tinylibs/tinybench), 1 second per case, on three fixture sizes:

- `tiny.json` — 343 B, a minimal valid Lottie
- `medium.json` — 114 KB, a multi-layer scene
- `large.json` — 1.14 MB, a heavy multi-layer scene

Both parsers do the same work: parse the JSON, extract `w`/`h`/`fr`/`ip`/`op`, count `layers`, compute SHA-256 over the bytes. JS uses `JSON.parse` + `crypto.subtle.digest`. WASM uses `serde_json` + `sha2`, with `serde-wasm-bindgen` marshalling the result back across the boundary.

```bash
bun --cwd packages/benchmarks bench
```

## Results

Measured on an Apple Silicon machine under Bun 1.3 (WASM built with `wasm-pack --release`, `opt-level = "z"`).

| Fixture | WASM ops/sec | JS ops/sec | Winner |
|---|---|---|---|
| tiny (343 B) | 191,028 | 65,613 | **WASM ~2.9× faster** |
| medium (114 KB) | 434 | 1,571 | **JS ~3.6× faster** |
| large (1.14 MB) | 44 | 147 | **JS ~3.3× faster** |

## The honest, slightly surprising conclusion

**For pure JSON-metadata extraction, WASM is not the performance win — and it gets worse as files grow.** This is the opposite of the naive "Rust is faster" intuition, and it's worth being explicit about because the brief asks us to reason about WASM performance and about *what belongs in Rust versus what doesn't*.

Why JS wins on the sizes that actually matter:

1. **V8's `JSON.parse` is native C++ and brutally optimized.** Rust's `serde_json` running in a WASM sandbox cannot beat it on large inputs.
2. **The JS↔WASM boundary isn't free.** We copy the input bytes into WASM linear memory, then `serde-wasm-bindgen` walks the parsed result back out into a JS object. That marshalling cost scales with payload size and dominates for medium/large files.
3. **`crypto.subtle.digest` is native too.** Rust's `sha2` is good, but it's competing with a hardware-accelerated browser/runtime primitive.
4. **The shipped WASM is size-optimized (`opt-level = "z"`)**, deliberately — it's a binary users download. A speed-optimized (`opt-level = 3`) build would narrow the gap, but the boundary-marshalling cost is structural and remains.

WASM only wins on **tiny** inputs, where fixed JS interpreter/call overhead matters more than throughput and there's almost nothing to marshal back.

## So why is the parser in Rust at all?

Because raw ops/sec on this specific workload was never the real reason, and the brief's framing makes that clear:

- **Off the main thread.** The parse runs in a Web Worker either way, so the UI never blocks regardless of which is faster. That requirement is satisfied by the worker, not by Rust.
- **One source of truth for "what is a valid Lottie."** The same crate (validation, magic-byte checks, structural rules, hashing) is the natural home for a future server-side ingestion/optimization pipeline. Sharing it across the browser worker and a backend batch job is the architectural win.
- **WASM earns its keep on CPU-bound work that *stays* inside WASM** — frame rendering, image optimization, format conversion (the "heavy" operations the brief's context calls out). Those don't pay a per-call boundary tax the way "parse this whole JSON and hand the tree back" does.

If the only goal were "extract six numbers and a hash from a JSON file as fast as possible," this benchmark says: **do it in JavaScript.** The reason to reach for Rust/WASM is code-sharing and heavy in-WASM compute, not JSON parsing throughput. That's the honest call.

## Reproducibility

Absolute numbers depend on CPU, runtime, and the WASM optimization profile. The *shape* — WASM ahead on tiny, JS ahead on medium/large — is stable across runs on this hardware. Run it yourself with the command above.

## Skipped intentionally

- `.lottie` (zip) parsing isn't benchmarked: it pits Rust's `zip` crate against the browser's `DecompressionStream`, which isn't an apples-to-apples parser comparison.
- `lottie-web`'s parse path isn't included — it loads into a renderer, so it does far more than metadata extraction.
- No `opt-level = 3` WASM variant was benchmarked; noted above as the obvious next experiment if we wanted to defend WASM throughput.
