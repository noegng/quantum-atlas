# OpenSource Together — Submission Sheet (Quantum Atlas)

> Ready-to-review draft for submitting **Quantum Atlas** to OpenSource Together. Nothing has been published or submitted remotely.

## Project identity

- **Project name:** Quantum Atlas
- **Repository:** `https://github.com/noegng/quantum-atlas`
- **Live demo:** `https://noegng.github.io/quantum-atlas/`
- **License:** MIT
- **Primary languages / stack:** Rust, WebAssembly (`wasm-bindgen`), TypeScript (strict), Vite, Observable Plot, Criterion
- **Maintainer:** Noé Guenego (`@noegng`)

## Short pitch (1–2 sentences)

Quantum Atlas is an open-source research dashboard and Rust/WebAssembly cost model tracking how high-throughput blockchains transition to post-quantum signatures. Every number carries a clickable provenance badge (`spec`, `paper`, `measured`, `assumption`), separates mainnet protection from testnet announcements, and compares model estimates against reproducible local benchmarks.

## Full description

Blockchains are racing to announce post-quantum roadmaps, but public discussion often blurs prototypes, testnets, and mainnet protection — and rarely quantifies the real bandwidth, storage, packet-limit, and verification cost of replacing 64-byte Ed25519 signatures with multi-kilobyte post-quantum schemes.

Quantum Atlas addresses both gaps in one auditable, static web tool:

1. **Sourced protocol survey:** Tracks post-quantum progress across 11 blockchains and NIST, separating live mainnet protection from testnets, prototypes, and announced deadlines, with clickable primary sources and explicit `to verify` flags.
2. **Interactive Rust/WASM scenario simulator:** Evaluates transaction fit against Solana's legacy (`1,232 B`) and v1 (`4,096 B`) limits, network bandwidth, ledger storage, CPU verification capacity, and quorum certificate scaling (individual signatures vs. post-quantum aggregation).
3. **Reproducible empirical validation:** Compares model estimates against local Criterion signature benchmarks (`pqbench`), post-quantum aggregation benchmarks (`pqagg`), and a replay of real Solana mainnet transactions (`solana-replay`). Discrepancies are shown openly rather than smoothed over.

The dashboard runs 100% client-side in WebAssembly with zero third-party network requests, strict provenance rules enforced by automated tests, and full French/English UI support.

## Why contribute (and who can help)

Contributors do **not** need deep cryptography expertise to make a real impact. The codebase is small, strictly typed, well-tested (Rust workspace tests, project invariant rules, 67 dashboard unit tests, and automated browser checks), and welcomes contributions in four clear tracks:

- **TypeScript / Web UX:** Shareable scenario URLs, CSV exports with provenance metadata, and interactive data tooling.
- **Accessibility:** Keyboard-accessible charts, SVG `<desc>` summaries, non-color visual encodings, and screen-reader audits.
- **Rust / Benchmarking:** Running `pqbench` on Linux `x86_64` machines and supporting multi-machine comparisons in the validation view.
- **Technical research / Documentation:** Auditing parameters still marked `to_verify` in `params/*.toml` against primary specifications and papers.

## Starter issues prepared

Five verified, non-duplicate issue drafts are ready in [`docs/issues-opensource-together.md`](issues-opensource-together.md):

1. Share explorer scenarios via URL query parameters and a copy-link action (`good first issue`, `help wanted`, `enhancement`)
2. Export explorer scenarios, chart series, and validation tables to CSV with provenance (`good first issue`, `help wanted`, `enhancement`)
3. Improve chart accessibility: SVG descriptions, keyboard-accessible tooltips, and semantic data tables (`good first issue`, `help wanted`, `accessibility`)
4. Verify remaining `to_verify` model parameters in `params/*.toml` against primary sources (`good first issue`, `help wanted`, `documentation`)
5. Add Linux `x86_64` `pqbench` measurements and a machine selector on the Validation page (`help wanted`, `benchmarks`, `enhancement`)

## Pre-submission checklist (for Noé)

- [ ] Review and merge this branch (and any pending watch/UI branch) into `main`, then push so GitHub Pages serves the updated interface and `README.md` / `CONTRIBUTING.md`.
- [ ] Create the 5 starter issues on GitHub from [`docs/issues-opensource-together.md`](issues-opensource-together.md) with the suggested labels (`good first issue`, `help wanted`, etc.).
- [ ] Confirm GitHub repository description, topics (`post-quantum`, `rust`, `webassembly`, `blockchain`, `benchmarks`, `research`), and live website link in repository settings.
- [ ] Submit the project on OpenSource Together using this sheet.
