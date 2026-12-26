# OpenSource Together — 5 Actionable Issue Drafts

> Local drafts only — **no remote GitHub issues have been created**.
>
> **Audit note on duplicate candidates:** Before drafting, the repository was checked for existing features:
> - *English UI translation* is **already implemented and tested** across all three pages (`web/src/i18n.ts`, `web/src/notes-en.json`, `web/scripts/check-rendered.mjs`). Replaced with **Issue #4** (auditing the remaining `to_verify` parameters in `params/*.toml` against primary sources).
> - *Basic mobile responsiveness* is **already implemented and tested** at `320 px` and `390×844` (`web/scripts/check-rendered.mjs`, `web/scripts/check-visitor.mjs`). Replaced with **Issue #5** (Linux `x86_64` `pqbench` runs + machine selector on `#/validation`, addressing the project's open `second-machine` experiment).

---

## Issue 1 — Share explorer scenarios via URL query parameters and a copy-link action

**Proposed labels:** `good first issue`, `help wanted`, `enhancement`

### Context

Today, the Scenario Simulator (`#/explorateur`) only synchronizes two URL query parameters: `?lang=en|fr` (`web/src/i18n.ts`) and `?valeurs=mesurees` (`web/src/measured-model.ts`). All scenario settings (`scheme`, `pk`, `hybrid`, `hybridPk`, `signers`, `message`, `tps`, `retention`, `validators`, `qc`, `profile`, `cores`, `link`, `disk`) live in memory only, so users cannot link directly to a custom comparison in an article, discussion, or pull request.

### Scope & key files

- `web/src/explorer-model.ts` — add pure, tested serialization/deserialization helpers (`controlsToSearchParams` / `controlsFromSearchParams`) with safe fallbacks for invalid or unknown query values.
- `web/src/pages/explorer.ts` — hydrate `Controls` from URL query parameters on load, update the URL cleanly with `history.replaceState` when settings change (without breaking `?lang=` or `?valeurs=mesurees` or `#/explorateur`), and add a localized "Copy scenario link" / "Copier le lien du scénario" button.
- `web/src/explorer-model.test.ts` — add unit tests for round-trip serialization, partial URLs, and invalid inputs.

### Acceptance criteria

- [ ] Changing any explorer control updates the shareable URL while preserving existing `lang`, `valeurs`, and `#/explorateur` hash.
- [ ] Opening the copied URL in a new tab restores the exact scenario (`Controls` and rendered verdicts/metrics).
- [ ] Malformed or unknown parameter values fall back gracefully without throwing or blocking the page.
- [ ] A localized FR/EN copy-link button uses `navigator.clipboard.writeText` with an accessible status announcement (`announce()` in `web/src/dom.ts`) and a non-failing fallback if clipboard access is denied.
- [ ] All unit tests (`npm --prefix web test`) and rendered checks (`web/scripts/check-rendered.mjs`) pass without regressions.

---

## Issue 2 — Export explorer scenarios, chart series, and validation tables to CSV with provenance

**Proposed labels:** `good first issue`, `help wanted`, `enhancement`

### Context

Researchers and engineers often want to reuse Quantum Atlas numbers in spreadsheets, notebooks, or papers. Currently, `web/src/` has no data export feature: values can only be read on screen or copied manually from folded HTML tables.

### Scope & key files

- `web/src/export.ts` *(new)* — pure CSV formatting helper (RFC 4180 escaping, UTF-8, deterministic column order, provenance metadata column preserved on every row) + client-side `Blob` download helper (no external requests).
- `web/src/pages/explorer.ts` — add an "Export scenario (CSV)" button exporting the active scenario's inputs, computed metrics, units, and provenance labels.
- `web/src/charts.ts` — add a "Download CSV" action inside each `.chart__data` disclosure next to the data table.
- `web/src/pages/validation.ts` — add a CSV export action for benchmark comparison tables (`verify_ns`, `verify_ratio`, sizes, and aggregation runs).
- `web/src/export.test.ts` *(new)* — unit tests covering escaping, commas/quotes, units, and provenance columns in both FR and EN.

### Acceptance criteria

- [ ] Every exported CSV includes explicit units and provenance (`spec` / `paper` / `measured` / `assumption` + `to_verify` flag where applicable), following the repository's provenance principle.
- [ ] Downloads happen 100% locally via `Blob` URLs (zero network requests, CSP-compliant).
- [ ] All labels and filenames work cleanly in both French and English (`tr()` in `web/src/i18n.ts`).
- [ ] No calculations are duplicated in TypeScript: exported values come directly from `pqcost-core` results or rendered table data.
- [ ] `npm --prefix web run typecheck`, `npm --prefix web test`, `node --test scripts/rules.test.mjs`, and `web/scripts/check-rendered.mjs` all pass.

---

## Issue 3 — Improve chart accessibility: SVG descriptions, keyboard-accessible tooltips, and semantic data tables

**Proposed labels:** `good first issue`, `help wanted`, `accessibility`

### Context

The Observable Plot charts in `web/src/charts.ts` currently set only `role="img"` and `aria-label={title}` on each `<svg>`, and rely on `Plot.pointer` hover tooltips that cannot be reached by keyboard users. In addition, the fallback data tables (`table.data`) do not include a `<caption>` or `scope="row"` headers, and multi-series line charts distinguish series primarily by color.

### Scope & key files

- `web/src/charts.ts` — add localized `<desc>` elements (or `aria-describedby` summaries) stating the chart's key range/takeaway; add distinct stroke dash patterns or markers for non-color differentiation on multi-series line charts; add `<caption>` and `scope="row"` to `dataTable()`.
- `web/src/pages/explorer.ts` & `web/src/style.css` — ensure keyboard users can inspect chart values cleanly (either via keyboard-focusable summary controls / series filter or enhanced accessible table navigation) with visible instant `:focus-visible` states.
- `web/src/charts.test.ts` *(new)* — verify generated DOM semantics (`<desc>` / `aria-describedby`, `<caption>`, `scope="col"` and `scope="row"`).

### Acceptance criteria

- [ ] Every chart `<svg>` exposes both an accessible name and a localized summary description in FR and EN.
- [ ] Multi-series line charts remain distinguishable in grayscale or with common color-vision deficiencies (distinct dash patterns or point shapes in addition to color).
- [ ] Every fallback data table inside `.chart__data` has a localized `<caption>`, `scope="col"` on column headers, and `scope="row"` on row labels.
- [ ] Full keyboard navigation (Tab / Shift+Tab / Enter / Space) reaches the chart selector, provenance badge, and data table without focus traps or invisible focus rings.
- [ ] `npm --prefix web test` and `web/scripts/check-rendered.mjs` pass in both FR and EN (zero locale leaks).

---

## Issue 4 — Verify remaining `to_verify` model parameters in `params/*.toml` against primary sources

**Proposed labels:** `good first issue`, `help wanted`, `documentation`

### Context

Quantum Atlas flags every parameter not yet confirmed against a primary specification or paper as `status = "to_verify"`. Currently, 15 model parameters remain `to_verify` across `params/schemes.toml` (3 entries: Ed25519 verify time and published verify ratios), `params/consensus.toml` (3 aggregation size entries: `chipmunk-rectified`, `aerie`, `aerie-shared-salt`), `params/solana.toml` (4 entries: propagation/storage factors and `migration.chunk_message_bytes`), and `params/hardware.toml` (5 entries: reference validator hardware profile). Auditing even a single parameter against its primary source directly improves the model's scientific reliability and requires no frontend or Rust tooling changes.

### Scope & key files

- `params/schemes.toml`
- `params/consensus.toml`
- `params/solana.toml`
- `params/hardware.toml`
- `docs/sources.md` — add or update the verified primary reference and retrieval date.
- `web/src/notes-en.json` — keep English translations in sync if any French `note = "..."` string is added or updated (enforced by `web/src/provenance.test.ts`).

### Acceptance criteria

- [ ] Pick one or more `to_verify` parameters (small, focused PRs are encouraged — even 1–3 parameters per PR).
- [ ] Quote the exact primary source (standard, RFC/draft, specification, or paper section/table), add its URL, and set `retrieved = "YYYY-MM-DD"`.
- [ ] Change `status = "to_verify"` to `status = "verified"` **only** when the value is directly confirmed in the primary source; if the primary source disagrees or omits test conditions, document the discrepancy honestly instead of forcing a match.
- [ ] Update `web/src/notes-en.json` for any new or modified `note` field.
- [ ] Run `cargo test --locked --workspace` and `npm --prefix web test` (`provenance.test.ts` checks note translations).

---

## Issue 5 — Add Linux `x86_64` `pqbench` measurements and a machine selector on the Validation page

**Proposed labels:** `help wanted`, `benchmarks`, `enhancement`

### Context

All benchmark JSON files currently in `data/measured/` were collected on a single Apple M5 (ARM) machine. As documented on `#/validation`, `curve25519-dalek` (Ed25519) and `fn-dsa` (Falcon) only enable SIMD/AVX2 vector instructions on `x86_64`, so ratios measured on ARM cannot tell the full story for production validator hardware. Running `pqbench` on a Linux `x86_64` machine is already listed as an open research step (`second-machine` in `params/protocol_state.toml`).

### Scope & key files

- `crates/pqbench/` — run the existing Criterion benchmark suite in `--release` on a Linux `x86_64` machine (recording CPU, OS, `rustc`, library versions, and commit hash automatically).
- `data/measured/` — commit the resulting lightweight JSON run files (no binaries), then run `node scripts/performance.mjs` and add the version entry it asks for.
- `web/src/measured-model.ts` & `web/src/measured-model.test.ts` — support grouping runs by machine/date instead of showing only `latestRun()`.
- `web/src/pages/validation.ts` — add a localized machine selector when more than one benchmark environment is present in `data/measured/`, keeping the current view as default when only one machine exists.

### Acceptance criteria

- [ ] `pqbench` runs cleanly in `--release` on Linux `x86_64` and outputs valid JSON records matching the existing schema in `data/measured/`.
- [ ] `web/src/measured-model.ts` can list available benchmark machines and evaluate validation gaps for any selected machine via `pqcost-core` (no math in TypeScript).
- [ ] `#/validation` lets visitors switch between recorded machines (e.g., Apple M5 ARM vs. Linux `x86_64`) and clearly displays the active machine, compiler, and commit hash.
- [ ] Every measured value still carries its clickable `measured` provenance badge pointing to the exact JSON file in `data/measured/`.
- [ ] `cargo test --locked --workspace`, `npm --prefix web test`, `web/scripts/check-rendered.mjs`, and `web/scripts/check-visitor.mjs` all pass.
