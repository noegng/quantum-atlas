// Project rules that no compiler checks (table in CLAUDE.md §12).
// Each message says how to fix the cause. Run: node --test scripts/rules.test.mjs
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const root = join(import.meta.dirname, "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const files = (pattern) => globSync(pattern, { cwd: root, exclude: (p) => /node_modules|target|dist/.test(p) }).sort();
const none = (problems) => assert.deepEqual(problems, []);

/** `[name, spec]` of every third-party dependency of a Cargo manifest. */
function cargoDependencies(manifest) {
  const found = [];
  let table = "";
  for (const line of read(manifest).split("\n")) {
    const header = /^\[(.+)\]/.exec(line)?.[1];
    table = header ?? table;
    // `[dependencies.rand]`: the spec is spread over the lines of its own table.
    const own = /dependencies\.([\w-]+)$/.exec(table)?.[1];
    if (own && header) found.push([own, ""]);
    else if (own) found.at(-1)[1] += `${line}\n`;
    const entry = /^([\w-]+)(\.workspace)?\s*=\s*(.+)$/.exec(line);
    if (!/dependencies$/.test(table) || !entry) continue;
    const [, name, workspace, spec] = entry;
    if (!workspace && !/\bworkspace = true|\bpath = /.test(spec)) found.push([name, spec]);
  }
  return found.filter(([, spec]) => !/^(workspace = true|path = )/m.test(spec));
}

const cargo = files("{Cargo.toml,crates/*/Cargo.toml}").flatMap((m) => cargoDependencies(m).map(([n, s]) => [m, n, s]));
const { dependencies = {}, devDependencies = {} } = JSON.parse(read("web/package.json"));
const npm = Object.entries({ ...dependencies, ...devDependencies }).map(([n, s]) => ["web/package.json", n, s]);

test("dependencies are pinned (§4)", () => {
  assert.ok(cargo.length > 0 && npm.length > 0);
  none([
    ...cargo
      .filter(([, , s]) => !/"=\d+\.\d+\.\d+[^"]*"/.test(s) && !/\brev = "[0-9a-f]{40}"/.test(s))
      .map(([m, n]) => `${m}: pin ${n} with "=x.y.z", or a git dependency with a full rev`),
    ...npm.filter(([, , s]) => !/^\d+\.\d+\.\d+/.test(s)).map(([m, n]) => `${m}: pin ${n} to an exact version`),
  ]);
});

test("dependencies are justified in the journal (§4)", () => {
  const words = new Set(read("docs/journal.md").match(/[@\w][\w/-]*/g));
  none([...cargo, ...npm].filter(([, n]) => !words.has(n)).map(([m, n]) => `${m}: say in docs/journal.md why ${n} is needed`));
});

const sources = files("web/src/**/*.ts").filter((f) => !/\.test\.ts$|\/wasm\//.test(f));

test("only web/src/core.ts reaches the model (§2.3)", () => {
  assert.ok(sources.includes("web/src/core.ts"));
  none(
    sources
      .filter((f) => f !== "web/src/core.ts" && /(from |import\()\s*["'`][^"'`]*\/wasm\//.test(read(f)))
      .map((f) => `${f}: call the model through the Core interface of web/src/core.ts, not the WASM bindings`),
  );
});

test("the dashboard makes no request of its own (§6)", () => {
  none(
    sources
      .filter((f) => /\bfetch\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\b/.test(read(f)))
      .map((f) => `${f}: import the data at build time (see import.meta.glob) instead of requesting it`),
  );
});

test("a computed figure is labelled as an estimate", () => {
  none(
    [...files("web/src/pages/*.ts"), "web/src/charts.ts"]
      .filter((f) => /\bbadgeModel\b/.test(read(f)))
      .map((f) => `${f}: badgeModel does not say that a figure is computed; use estimateBadge, modelBadge or basisBadge (paramBadgeModel for a value read as is)`),
  );
});

test("every subagent names its model (§7)", () => {
  const agents = files(".claude/agents/*.md");
  assert.ok(agents.length > 0);
  none(
    agents
      .filter((f) => !/^model: (?!inherit\b)\S+/m.test(read(f).split("\n---")[0]))
      .map((f) => `${f}: add an explicit "model:" to the front matter, never "inherit"`),
  );
});

test("the watch routine covers every network of the site (skill veille)", () => {
  const chains = new Set([...read("params/protocol_state.toml").matchAll(/^\s*chain\s*=\s*["']([^"']+)["']/gm)].map((m) => m[1]));
  const watched = new Set([...read(".claude/skills/veille/SKILL.md").matchAll(/^\| `(.+)` \| <https:\/\//gm)].map((m) => m[1]));
  assert.ok(chains.size > 0);
  none([...chains].filter((c) => !watched.has(c)).map((c) => `.claude/skills/veille/SKILL.md: add the official pages to watch for "${c}"`));
});

test("dates after « depuis » go through formatSince", () => {
  none(
    sources
      .filter((f) => f !== "web/src/format.ts" && /["']depuis le\s*["']|`depuis le\s+\$\{/.test(read(f)))
      .map((f) => `${f}: write formatSince(date) from web/src/format.ts; « depuis le » before a month (« depuis le décembre 2026 ») is wrong`),
  );
});
