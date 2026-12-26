// The published performance registry says what the data says (CLAUDE.md §12).
// Run with: node --test scripts/performance.test.mjs
import assert from "node:assert/strict";
import { cpSync, globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, problems, root } from "./performance.mjs";

const read = (path) => readFileSync(join(root, path), "utf8");
const registry = JSON.parse(read("data/performance/registry.json"));
const raw = globSync("data/measured/**/*.json", { cwd: root }).sort();

test("the registry and its two pages match the data", () => {
  assert.deepEqual(problems(), []);
});

test("every measurement file is listed once, with its own figures", () => {
  assert.ok(raw.length > 0);
  assert.deepEqual(registry.measurements.map((m) => m.source).sort(), raw);
  for (const m of registry.measurements) {
    const r = JSON.parse(read(m.source));
    // Read here again, without the generator.
    const expected = Object.entries(r.timings_ns).filter(([, t]) => t.median !== undefined);
    for (const n of Object.keys(r.aggregation_ns ?? {})) expected.push(...Object.entries(r.aggregation_ns[n]).map(([op, t]) => [`${op}_${n}`, t]));
    assert.deepEqual(Object.keys(m.metrics).sort(), expected.map(([op]) => op).sort(), m.source);
    for (const [op, t] of expected) {
      const { median, low, high, repetitions } = m.metrics[op];
      assert.deepEqual([median, low, high, repetitions], [t.median, t.ci95?.[0] ?? t.min, t.ci95?.[1] ?? t.max, t.samples], `${m.source}: ${op}`);
    }
    assert.equal(m.peak_memory_bytes, r.peak_memory_bytes ?? r.peak_mem_bytes, m.source);
    for (const [op, t] of Object.entries(m.metrics)) assert.ok(t.repetitions > 0 && t.low <= t.median && t.median <= t.high, `${m.source}: ${op}`);
    assert.equal(m.provenance, "measured", m.source);
  }
});

test("every run gives its machine, revision and command, and says what is missing", () => {
  const ids = registry.runs.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const run of registry.runs) {
    assert.ok(run.machine.cpu && run.machine.os && run.machine.arch && run.limits.length > 0, run.id);
    assert.match(run.revision.bench_commit, /^[0-9a-f]{40}(-dirty)?$/, run.id);
    // The commands are those the bench documents, not a paraphrase.
    const usage = read(`crates/${run.bench}/src/main.rs`);
    for (const c of run.commands) assert.ok(usage.includes(c), `${run.id}: "${c}" is not in crates/${run.bench}/src/main.rs`);
    const sources = registry.measurements.filter((m) => m.run === run.id).map((m) => JSON.parse(read(m.source)));
    assert.equal(sources.length, run.records, run.id);
    assert.equal(run.missing_fields.includes("command"), sources.some((s) => s.command === undefined), `${run.id}: command`);
    assert.equal(run.missing_fields.includes("machine.memory_bytes"), sources.some((s) => s.env.memory_bytes === undefined), `${run.id}: memory`);
    for (const f of run.missing_fields) assert.ok(registry.missing_fields[f]?.fr && registry.missing_fields[f]?.en, f);
  }
});

test("figures are comparable only on one machine, at one commit, in one mode", () => {
  for (const group of Object.values(Object.groupBy(registry.measurements, (m) => m.comparable_group))) {
    const conditions = new Set(group.map((m) => {
      const { env, settings, library } = JSON.parse(read(m.source));
      return JSON.stringify([env.cpu, env.os, env.rustc, env.bench_commit, env.bench_profile, settings?.low_memory ?? null, ...(m.signatures === undefined ? [] : [m.subject, library.commit])]);
    }));
    assert.equal(conditions.size, 1, group[0].comparable_group);
  }
});

test("every time and time ratio of params/ is a quoted value, with its status", () => {
  const count = globSync("params/*.toml", { cwd: root }).reduce((n, f) => n + [...read(f).matchAll(/^unit = "ns"|^\[.*_ratio_.*\]/gm)].length, 0);
  assert.ok(count > 0);
  assert.equal(registry.given.length, count);
  for (const g of registry.given) {
    assert.ok(["spec", "paper", "assumption"].includes(g.provenance) && ["verified", "to_verify"].includes(g.status), g.id);
    assert.ok(g.source !== null || g.provenance === "assumption", `${g.id}: no source`);
  }
  for (const c of registry.cited) assert.ok(read(c.cited_in).includes(c.source), `${c.id}: ${c.cited_in} does not cite ${c.source}`);
});

test("a threshold is quoted from the document that set it", () => {
  for (const t of registry.thresholds) {
    assert.ok(read(t.set_in).includes(t.quote), `${t.id}: "${t.quote}" is not in ${t.set_in}`);
    assert.ok(t.quote.includes(`${t.comparison} ${t.value} ${t.unit}`), t.id);
  }
});

test("the documented first result is the one the example prints", () => {
  const files = globSync("crates/pqcost-core/tests/{scenarios,migration}/*.json", { cwd: root });
  const values = files.reduce((n, f) => n + Object.keys(JSON.parse(read(f)).expect).length, 0);
  for (const doc of ["README.md", "docs/FR/README.md", "CONTRIBUTING.md"]) {
    assert.ok(read(doc).includes(`${values}/${values} values identical to the reference`), `${doc}: write "${values}/${values} values identical to the reference"`);
  }
});

/** What the check says of a copy of the data in which `fault` was made. */
function after(fault) {
  const dir = mkdtempSync(join(tmpdir(), "registry-"));
  try {
    for (const p of ["data", "params", "docs", "crates/pqcost-core/tests"]) cpSync(join(root, p), join(dir, p), { recursive: true });
    fault((path, edit) => {
      const before = readFileSync(join(dir, path), "utf8");
      const text = edit(before);
      assert.notEqual(text, before, `${path}: the fault changed nothing`);
      writeFileSync(join(dir, path), text);
    }, dir);
    return problems(dir).join("\n");
  } finally {
    rmSync(dir, { recursive: true });
  }
}

const falcon = "data/measured/2026-12-07-falcon-512.json";

test("the check refuses a registry that drifts from the data", () => {
  assert.equal(after(() => {}), "");
  assert.match(after((edit) => edit(falcon, (t) => t.replace(/"median": \d+/, '"median": 1'))), /figures changed since version/);
  assert.match(after((edit, dir) => cpSync(join(dir, falcon), join(dir, "data/measured/2026-12-08-falcon-512.json"))), /figures changed since version/);
  assert.match(after((edit) => edit("params/schemes.toml", (t) => t.replace("value = 250", "value = 251"))), /figures changed since version/);
  assert.match(after((edit) => edit("docs/performance.md", (t) => t.replace("26 µs", "25 µs"))), /docs\/performance\.md: differs/);
  assert.match(after((edit) => edit("data/performance/registry.json", (t) => t.replace('"command",', ""))), /registry\.json: differs/);
  assert.throws(() => after((edit) => edit(falcon, (t) => t.replace('"cores": 10', '"cores": 8'))), /machine or revision differs/);
});

test("the version of the registry goes up by one, on dated entries", () => {
  assert.equal(registry.version, registry.history.length);
  registry.history.forEach((h, i) => {
    assert.equal(h.version, i + 1);
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(h.date) && h.fr && h.en, `version ${h.version}`);
  });
  assert.equal(build().registry.version, registry.version);
});
