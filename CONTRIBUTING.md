# Contributing to Quantum Atlas

Thank you for your interest in Quantum Atlas. This project is an open-source research tool modeling post-quantum signature costs on high-throughput blockchains and tracking real protocol transitions.

Most open tasks do **not** require cryptography expertise — frontend polish, accessibility, CSV/URL tooling, source verification, and cross-platform benchmark runs are among the highest-impact contributions.

## Ways to contribute

- **Verify parameters and protocol claims (`params/`):** Check entries marked `status = "to_verify"` against primary specifications, papers, or release notes, and cite the exact source URL and retrieval date.
- **Run benchmarks on another machine (`crates/pqbench/`):** Current measurements in `data/measured/` come from a single Apple M5 (ARM) machine. Reproducible runs on Linux `x86_64` (where AVX2/SIMD code paths are active) directly strengthen the validation data.
- **Improve the dashboard (`web/`):** Scenario sharing via URL, CSV export with provenance metadata, chart accessibility, and keyboard/screen-reader usability.
- **Report inaccuracies or outdated protocol claims:** If a network activates a feature on mainnet or changes a deadline, open an issue with the primary announcement or release link.

## Local development setup

### Prerequisites

- **Rust** via [rustup](https://rustup.rs/) (the pinned toolchain is configured in `rust-toolchain.toml` if present, or stable Rust with `wasm32-unknown-unknown` target)
- **Node.js 24+** and `npm`
- **`wasm-bindgen-cli`** matching the exact version pinned in [`Cargo.toml`](Cargo.toml)

### Build and run

```sh
git clone https://github.com/noegng/quantum-atlas.git
cd quantum-atlas
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version "=$(sed -n 's/^wasm-bindgen = "=\(.*\)"$/\1/p' Cargo.toml)" --locked

cd web
npm ci
npm run wasm
npm run dev
```

Open the local URL printed by Vite.

## Tests and checks

Run these checks from the repository root before opening a pull request:

```sh
# Rust formatting, lints, and tests
cargo fmt --check
cargo clippy --locked --workspace --all-targets -- -D warnings
cargo test --locked --workspace

# Project invariant rules
node --test scripts/rules.test.mjs

# WASM build and smoke tests
cd web && npm run wasm
cd .. && node --test crates/pqcost-wasm/tests/smoke.mjs

# Dashboard typecheck, unit tests, and production build
cd web
npm run typecheck
npm test
npm run build
```

If you have `agent-browser` installed, you can also run the full browser and visitor-journey checks:

```sh
cd web
node scripts/check-rendered.mjs
node scripts/check-visitor.mjs /tmp/quantum-atlas-shots
```

## Project conventions

These rules are enforced by tests and CI to keep the scientific claims trustworthy:

1. **No hardcoded model numbers.** Parameters belong in `params/*.toml` with value, unit, provenance (`spec`, `paper`, `measured`, `assumption`), source URL or reference, retrieval date, and `verified` / `to_verify` status.
2. **One calculation engine.** `crates/pqcost-core` owns all cost calculations. It has no I/O, no threads, no `std::time`, and no `unsafe` code, and uses integer arithmetic for byte sizes. The web UI calls it exclusively through `web/src/core.ts` — never duplicate model calculations in TypeScript.
3. **Zero runtime third-party requests.** The dashboard is a static bundle with a strict Content Security Policy in `web/index.html`. Do not add external CDNs, analytics, or runtime `fetch()` calls.
4. **Bilingual UI (FR / EN).** Every visible UI string in `web/src/` must provide both French and English via `tr()` or `pick()` from `web/src/i18n.ts`. `tr()` automatically adds French non-breaking spaces before punctuation.
5. **Pinned dependencies.** Pin exact versions (`=x.y.z` in `Cargo.toml`, exact semver without `^`/`~` in `web/package.json`) and explain why any new dependency is needed in `docs/journal.md`.
6. **Honest measurements.** Never adjust a benchmark result to match a paper or the model. Discrepancies are displayed and explained.
7. **Distinguish announcements from production.** Never mark a proposal, vote, testnet, or prototype as mainnet protection.

## Language and commits

- **Code, identifiers, commit messages, and pull requests:** English (imperative commit subjects, e.g., `Add CSV export for explorer scenarios`).
- **Research documents (`docs/`):** Currently written in French; English pull requests and issue reports are always welcome.

## Opening a pull request

1. Fork the repository and branch from `main` (do not branch from `ecole`).
2. Keep pull requests focused on one clear change.
3. Include before/after screenshots for UI changes (desktop and mobile).
4. Verify all automated checks pass locally.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
