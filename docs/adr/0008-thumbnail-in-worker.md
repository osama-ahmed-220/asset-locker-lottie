# ADR 0008: Thumbnail rendering in the parser worker

## Context

The brief mentions middle-frame thumbnail generation as a stretch goal. Two reasonable places:

- The Web Worker that already loaded the WASM parser.
- The background conversion worker (server-side, with puppeteer + lottie-web).

## Decision

Render the middle-frame thumbnail in the **parser Web Worker** using `OffscreenCanvas` + the `lottie-web` canvas renderer. The Rust crate emits the middle-frame number; JavaScript renders it.

## Consequences

- Thumbnails are generated client-side at upload time and shipped with the metadata payload. The server stores the PNG bytes in the `assets.thumbnail` bytea column and serves them via `/api/v1/assets/:id/thumbnail`.
- No render farm needed for thumbnails. The conversion worker only runs when the user actually asks for a GIF/MP4.
- Cost: the user's machine pays the CPU. For a typical asset this is sub-100ms.

## What stays in Rust vs JavaScript

- **Rust** — JSON parse, zip extraction, magic-byte check, size cap, SHA-256, structural validation, middle-frame index.
- **JavaScript** — file I/O, worker plumbing, lottie-web rendering against OffscreenCanvas, PNG encode via `convertToBlob`.

We deliberately kept rendering out of Rust. A pure-Rust Lottie renderer (e.g. compiling thorvg or skia to WASM) would have added megabytes to the WASM bundle and weeks of work. Calling out to a known-good JS renderer is the right boundary.

## Alternatives considered

- **Server-side rendering in the conversion worker** — would centralize rendering but mean we either always render at upload (wastes worker resources) or never render until the user requests it (no thumbnails in the grid).
- **Pure-Rust rendering with thorvg-wasm** — huge bundle, fragile across Lottie schema versions. Wrong tool.
