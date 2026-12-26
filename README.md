# Quantum Atlas

Quantum Atlas tracks the post-quantum signature transition of high-throughput blockchains. It brings together a sourced protocol survey, a single Rust/WebAssembly cost model, real-world transaction replays, and reproducible Criterion benchmarks on actual post-quantum signature implementations.

**[Open the live dashboard](https://noegng.github.io/quantum-atlas/)**

## What you can explore

- **[State of play](https://noegng.github.io/quantum-atlas/#/)** — Which networks already protect accounts on mainnet, which are still on testnets or prototypes, and which deadlines have been announced.
- **[Scenario simulator](https://noegng.github.io/quantum-atlas/#/explorateur)** — Does a transaction signed with ML-DSA-44, Falcon-512, or SLH-DSA fit inside Solana's legacy (`1,232 B`) or v1 (`4,096 B`) packet limits? What bandwidth, ledger storage, CPU verification budget, and quorum certificate size does a scenario require?
- **[Benchmark validation](https://noegng.github.io/quantum-atlas/#/validation)** — How model estimates compare against local Criterion signature benchmarks (`pqbench`) and post-quantum aggregation runs (`pqagg`) on real implementations, with every discrepancy displayed rather than hidden.

## Why the numbers can be audited

1. **Mandatory provenance.** Every displayed figure carries a clickable badge (`spec`, `paper`, `measured`, or `assumption`) and links to its primary source. Unverified values stay visibly flagged as `to verify`.
2. **No hardcoded constants.** All model parameters live in [`params/`](params/) (`schemes.toml`, `solana.toml`, `consensus.toml`, `hardware.toml`, `protocol_state.toml`) with units, provenance, source URLs, and retrieval dates.
3. **One model.** All calculations run in [`crates/pqcost-core`](crates/pqcost-core/) (pure Rust compiled to WebAssembly). The TypeScript dashboard never duplicates model math and makes zero third-party network requests at runtime.
4. **Model estimates.** The simulator labels model outputs as estimates even when the inputs were measured. The benchmark page labels the ratio of two medians from the same run as measured. The [performance registry](docs/performance.md) lists every performance figure with its machine, revision, command, repetitions, limits and gaps.
5. **Reproducible measurements.** Benchmark outputs in [`data/measured/`](data/measured/) and mainnet transaction samples in [`data/replay/`](data/replay/) record CPU, OS, Rust compiler version, library versions, and commit hashes.

## Repository layout

| Path | Role |
|---|---|
| [`params/`](params/) | Sourced TOML parameters and protocol survey data |
| [`crates/pqcost-core/`](crates/pqcost-core/) | Pure Rust cost model (no I/O, no `unsafe`, compiles to `wasm32-unknown-unknown`) |
| [`crates/pqcost-wasm/`](crates/pqcost-wasm/) | WebAssembly bindings consumed by the dashboard |
| [`crates/pqbench/`](crates/pqbench/) | Criterion benchmark suite for individual signature schemes (and BLS) |
| [`crates/pqagg/`](crates/pqagg/) | Separate benchmark workspace for post-quantum aggregation constructions (`leanVM`, `Lemur`, `Falcon + LaBRADOR`) |
| [`crates/solana-replay/`](crates/solana-replay/) | Read-only Solana mainnet block sampler and transaction size replay |
| [`web/`](web/) | Static TypeScript dashboard (bilingual FR/EN, Vite, Observable Plot) |
| [`data/`](data/) | Lightweight JSON outputs from `pqbench`, `pqagg`, and `solana-replay`, and the versioned [performance registry](docs/performance.md) |
| [`docs/`](docs/) | Written survey ([`etat-des-lieux.md`](docs/etat-des-lieux.md)), bibliography ([`sources.md`](docs/sources.md)), and decision journal ([`journal.md`](docs/journal.md)) *(currently in French)* |

## First result in a minute

With [Rust](https://rustup.rs/) alone, on any machine and without special hardware:

```sh
git clone https://github.com/noegng/quantum-atlas.git
cd quantum-atlas
cargo run --locked -p pqcost-core --example first_result
```

This computes the model's seven reference scenarios and compares them with values worked out by hand. The last line should read:

```text
96/96 values identical to the reference
```

The first run also downloads the pinned Rust toolchain if you do not have it. The figures are integers and nothing is timed, so your output should match ours exactly.

To see what your machine still needs for the dashboard, run `node scripts/doctor.mjs`. It installs nothing and prints the command for each missing piece.

## Run locally

Prerequisites: Rust via `rustup`, Node.js 24+, and the exact `wasm-bindgen-cli` version pinned in [`Cargo.toml`](Cargo.toml).

```sh
git clone https://github.com/noegng/quantum-atlas.git
cd quantum-atlas
rustup show
cargo install wasm-bindgen-cli --version "=$(sed -n 's/^wasm-bindgen = "=\(.*\)"$/\1/p' Cargo.toml)" --locked
cd web
npm ci
npm run wasm
npm run dev
```

## Run tests

From the repository root:

```sh
cargo fmt --check
cargo clippy --locked --workspace --all-targets -- -D warnings
cargo test --locked --workspace
node --test scripts/rules.test.mjs scripts/performance.test.mjs
cd web && npm run typecheck && npm test && npm run build
```

## Contributing

Contributions are welcome across research verification, benchmarking, frontend UX, accessibility, and data export — no cryptography background is required for most tasks.

See **[CONTRIBUTING.md](CONTRIBUTING.md)** for setup details, project conventions, and how to pick up a task.

## License

[MIT](LICENSE)
