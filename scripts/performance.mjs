#!/usr/bin/env node
// Performance registry: one list of every performance figure of the project,
// with its nature, machine, revision, command, repetitions, limits and gaps.
//
//   node scripts/performance.mjs            rewrite registry.json and the two pages
//   node scripts/performance.mjs --check    fail if they no longer match the data
//
// Figures are copied from data/measured/, params/ and the reference scenarios;
// only data/performance/context.json is written by hand. No dependency.
import { createHash } from "node:crypto";
import { existsSync, globSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const CONTEXT = "data/performance/context.json";
const REGISTRY = "data/performance/registry.json";
const read = (dir, file) => readFileSync(join(dir, file), "utf8");
const json = (dir, file) => JSON.parse(read(dir, file));
const files = (dir, pattern) => globSync(pattern, { cwd: dir }).sort();

const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** One operation: median, spread and repetitions, whichever bench wrote it. */
function timing(t) {
  const [low, high, spread] = t.ci95 ? [...t.ci95, "ci95"] : [t.min, t.max, "min-max"];
  return { unit: "ns", median: t.median, low, high, spread, repetitions: t.samples };
}

function measurement(dir, source, context) {
  const r = json(dir, source);
  const id = basename(source, ".json");
  const aggregation = r.construction !== undefined;
  const bench = aggregation ? "pqagg" : "pqbench";
  const { env } = r;
  const run = [bench, env.date, env.bench_commit.slice(0, 7) + (env.bench_commit.endsWith("-dirty") ? "-dirty" : ""), slug(env.cpu)].join("-");
  const metrics = {};
  for (const [name, t] of Object.entries(r.timings_ns)) if (t.median !== undefined) metrics[name] = timing(t);
  for (const [n, ops] of Object.entries(r.aggregation_ns ?? {})) for (const [name, t] of Object.entries(ops)) metrics[`${name}_${n}`] = timing(t);
  const low = r.settings?.low_memory ? "/low-memory" : "";
  const extra = [context.constructions[r.construction], context.records[id]].flatMap((c) => c?.limits ?? []);
  return {
    id,
    nature: "measurement",
    provenance: r.provenance,
    source,
    run,
    subject: aggregation ? r.construction : r.scheme,
    ...(aggregation ? { signatures: r.n, distinct_signers: r.distinct_signers, settings: r.settings } : { parameter_set: r.parameter_set, security_level: r.security_level }),
    library: aggregation ? { name: r.library.name, revision: r.library.commit } : { name: r.library.name, revision: r.library.version },
    metrics,
    peak_memory_bytes: aggregation ? r.peak_memory_bytes : r.peak_mem_bytes,
    comparable_group: aggregation ? `${run}/${r.construction}${low}` : run,
    limits: extra,
    machine: { cpu: env.cpu, cores: env.cores, memory_bytes: env.memory_bytes ?? null, os: env.os, arch: env.arch },
    date: env.date,
    revision: { bench_commit: env.bench_commit, rustc: env.rustc, build: env.bench_profile },
    recorded_command: r.command ?? null,
  };
}

/** What a run shares, taken out of its records. Records of one run that
 * disagree would make the comparison groups wrong: refused. */
function runsOf(records, context) {
  const runs = new Map();
  for (const { run, date, machine, revision, recorded_command, ...entry } of records) {
    const bench = run.split("-")[0];
    const about = context.benches[bench];
    const shared = { machine, revision, recorded_command };
    const known = runs.get(run);
    if (known && JSON.stringify(known.shared) !== JSON.stringify(shared)) throw new Error(`${entry.source}: machine or revision differs from the other files of ${run}`);
    if (known) known.count += 1;
    else runs.set(run, { shared, date, count: 1, bench, about });
  }
  return [...runs].map(([id, { shared, date, count, bench, about }]) => ({
    id,
    bench,
    date,
    machine: shared.machine,
    revision: shared.revision,
    directory: about.directory,
    commands: shared.recorded_command === null ? about.commands : [shared.recorded_command],
    records: count,
    limits: about.limits,
    // Computed, so that a hole in the raw files cannot be left unsaid.
    missing_fields: [...(shared.recorded_command === null ? ["command"] : []), ...(shared.machine.memory_bytes === null ? ["machine.memory_bytes"] : [])],
    gaps: about.gaps,
  }));
}

/** Tables of a params/ file: `{ "a.b": { key: value } }`. Only the flat
 * `key = "text"` and `key = integer` lines these files use for a figure. */
function tables(text) {
  const out = {};
  let table = "";
  for (const line of text.split("\n")) {
    table = /^\[+([^\]]+)\]+/.exec(line)?.[1] ?? table;
    const [, key, string, integer] = /^(\w+)\s*=\s*(?:("(?:[^"\\]|\\.)*")|([\d_]+))\s*(?:#.*)?$/.exec(line) ?? [];
    if (key) (out[table] ??= {})[key] = string ? JSON.parse(string) : Number(integer.replaceAll("_", ""));
  }
  return out;
}

/** Times and time ratios of params/: what the model starts from. */
function given(dir) {
  return files(dir, "params/*.toml").flatMap((source) =>
    Object.entries(tables(read(dir, source)))
      .filter(([table, p]) => p.value !== undefined && (p.unit === "ns" || /_ratio_/.test(table)))
      .map(([table, p]) => ({
        id: `${basename(source, ".toml")}.${table}`,
        nature: "given",
        provenance: p.provenance,
        status: p.status,
        value: p.value,
        unit: p.unit,
        ...(p.signers === undefined ? {} : { signatures: p.signers }),
        source: p.source ?? null,
        parameter_file: source,
        retrieved: p.retrieved,
      })),
  );
}

const PERFORMANCE = /^\/(bandwidth|ledger|cpu|saturation)\/|duration_s$|^\/verify_/;

/** Performance figures the model computes for its frozen scenarios. */
function estimates(dir) {
  return files(dir, "crates/pqcost-core/tests/{scenarios,migration}/*.json").map((source) => {
    const s = json(dir, source);
    const values = Object.entries(s.expect).filter(([path, v]) => PERFORMANCE.test(path) && typeof v === "number");
    return { id: basename(source, ".json"), nature: "estimate", source, values: Object.fromEntries(values) };
  });
}

export function build(dir = root) {
  const context = json(dir, CONTEXT);
  const records = files(dir, "data/measured/**/*.json").map((f) => measurement(dir, f, context));
  const figures = {
    runs: runsOf(records, context),
    measurements: records.map(({ date, machine, revision, recorded_command, ...entry }) => entry),
    given: given(dir),
    cited: context.cited.map((c) => ({ ...c, nature: "given" })),
    thresholds: context.thresholds.map((t) => ({ ...t, nature: "threshold" })),
    estimates: estimates(dir),
  };
  const digest = createHash("sha256").update(JSON.stringify(figures)).digest("hex").slice(0, 16);
  return { digest, context, registry: { format: 1, version: context.history.at(-1)?.version ?? 0, history: context.history, natures: context.natures, missing_fields: context.missing_fields, ...figures } };
}

// ---- pages -----------------------------------------------------------------

const LANGS = {
  en: { out: "docs/performance.md", up: "../", locale: "en-US", i: 0 },
  fr: { out: "docs/FR/performance.md", up: "../../", locale: "fr-FR", i: 1 },
};

function page(registry, lang) {
  const { up, locale, i } = LANGS[lang];
  const tr = (en, fr) => [en, fr][i];
  const num = (v, digits = 3) => v.toLocaleString(locale, { maximumSignificantDigits: digits }).replaceAll("\u202f", "\u00a0");
  const int = (v) => v.toLocaleString(locale).replaceAll("\u202f", "\u00a0");
  const ns = (v) => (v < 1e3 ? `${num(v)} ns` : v < 1e6 ? `${num(v / 1e3)} µs` : v < 1e9 ? `${num(v / 1e6)} ms` : `${num(v / 1e9)} s`);
  const bytes = (v) => (v < 1e3 ? `${int(v)} ${tr("B", "o")}` : v < 1e6 ? `${num(v / 1e3)} ${tr("kB", "ko")}` : v < 1e9 ? `${num(v / 1e6)} ${tr("MB", "Mo")}` : `${num(v / 1e9)} ${tr("GB", "Go")}`);
  const link = (path, text = `\`${path}\``) => `[${text}](${up}${path})`;
  const cell = (t) => (t === undefined ? "–" : `${ns(t.median)} [${ns(t.low)} – ${ns(t.high)}]`);
  const table = (head, rows) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
  const list = (items) => items.map((x) => `- ${x}`).join("\n");
  const label = (n) => registry.natures[n][lang].label;
  const reps = (m) => [...new Set(Object.values(m.metrics).map((t) => t.repetitions))].join(" / ");
  const provenance = (p) => ({ spec: tr("spec", "norme"), paper: tr("paper", "publication"), measured: tr("measured", "mesuré"), assumption: tr("assumption", "hypothèse") })[p];
  const status = (s) => (s === "to_verify" ? tr(" · to verify", " · à vérifier") : "");
  const value = (v, unit) => ({ ns: () => ns(v), permille: () => `×${num(v / 1000)}`, tps: () => `${int(v)} TPS`, ms: () => `${int(v)} ms` })[unit]();

  const runSection = (run) => {
    const ms = registry.measurements.filter((m) => m.run === run.id);
    const { machine: k, revision: v } = run;
    const agg = run.bench === "pqagg";
    // One line per limit; a limit of every row of a construction names it once.
    const notes = new Map();
    for (const m of ms) {
      for (const l of m.limits) {
        const whole = ms.filter((o) => o.subject === m.subject).every((o) => o.limits.some((x) => x[lang] === l[lang]));
        const who = whole || !agg ? m.subject : `${m.subject} (${int(m.signatures)} signatures)`;
        notes.set(l[lang], (notes.get(l[lang]) ?? new Set()).add(who));
      }
    }
    const rows = ms
      .toSorted((a, b) => a.comparable_group.localeCompare(b.comparable_group) || (a.settings?.log_inv_rate ?? 0) - (b.settings?.log_inv_rate ?? 0) || (a.signatures ?? 0) - (b.signatures ?? 0))
      .map((m) => {
        const file = link(m.source, tr("file", "fichier"));
        const mem = bytes(m.peak_memory_bytes);
        if (!agg) return [m.subject, `${m.library.name} ${m.library.revision}`, cell(m.metrics.keygen), cell(m.metrics.sign), cell(m.metrics.verify), mem, reps(m), file];
        const setting = [m.settings.log_inv_rate && tr(`rate 1/${2 ** m.settings.log_inv_rate}`, `taux 1/${2 ** m.settings.log_inv_rate}`), m.settings.low_memory && tr("low memory", "mémoire réduite")].filter(Boolean).join(", ");
        return [m.subject + (setting && ` (${setting})`), int(m.signatures), cell(m.metrics.aggregate), cell(m.metrics.verify), mem, reps(m), `\`${m.comparable_group.slice(run.id.length + 1)}\``, file];
      });
    const extra = agg ? [] : ms.flatMap((m) => Object.entries(m.metrics).filter(([k2]) => /_\d+$/.test(k2)).map(([k2, t]) => [m.subject, `\`${k2}\``, cell(t), t.repetitions]));
    return [
      `### ${run.bench}, ${k.cpu}, ${run.date}`,
      list([
        `**${tr("Machine", "Machine")}** : ${k.cpu}, ${k.cores} ${tr("cores", "cœurs")}, ${k.memory_bytes === null ? tr("memory not recorded", "mémoire non enregistrée") : bytes(k.memory_bytes)}, ${k.os} (${k.arch})`,
        `**${tr("Revision", "Révision")}** : ${tr("bench commit", "commit du banc")} \`${v.bench_commit}\`, ${v.rustc}, ${v.build}`,
        `**${tr("Command", "Commande")}** (${tr("from", "depuis")} \`${run.directory}\`) : ${run.commands.map((c) => `\`${c}\``).join(tr(", then ", ", puis "))}`,
        `**${tr("Comparable", "Comparables")}** : ${agg ? tr("rows of the same group only", "les lignes d'un même groupe seulement") : tr("all rows of a same column; the security levels differ", "toutes les lignes d'une même colonne ; les niveaux de sécurité diffèrent")}`,
      ]),
      table(
        agg
          ? [tr("Construction", "Construction"), tr("Signatures", "Signatures"), tr("Aggregation", "Agrégation"), tr("Verification", "Vérification"), tr("Peak memory", "Mémoire pic"), tr("Repetitions", "Répétitions"), tr("Comparable group", "Groupe comparable"), tr("Raw data", "Données")]
          : [tr("Scheme", "Schéma"), tr("Library", "Bibliothèque"), tr("Key generation", "Génération de clé"), tr("Signature", "Signature"), tr("Verification", "Vérification"), tr("Peak heap", "Tas pic"), tr("Repetitions", "Répétitions"), tr("Raw data", "Données")],
        rows,
      ),
      agg ? tr("Median [fastest – slowest run].", "Médiane [passage le plus rapide – le plus lent].") : tr("Median [95% confidence interval].", "Médiane [intervalle de confiance à 95 %]."),
      ...(extra.length === 0 ? [] : [table([tr("Scheme", "Schéma"), tr("Operation and number of signatures", "Opération et nombre de signatures"), tr("Median [95% CI]", "Médiane [IC 95 %]"), tr("Repetitions", "Répétitions")], extra)]),
      `**${tr("Limits", "Limites")}**`,
      list([...run.limits.map((l) => l[lang]), ...[...notes].map(([text, who]) => `${[...who].join(", ")} : ${text}`)]),
      `**${tr("Gaps", "Lacunes")}**`,
      list([...run.missing_fields.map((f) => `${tr("Absent from the raw files: ", "Absent des fichiers bruts : ")}${registry.missing_fields[f][lang]}.`), ...run.gaps.map((g) => g[lang])]),
    ].join("\n\n");
  };

  const last = registry.history.at(-1);
  const machines = [...new Set(registry.runs.map((r) => r.machine.cpu))].join(", ");
  const out = [
    `<!-- ${tr("Generated by scripts/performance.mjs: do not edit by hand.", "Généré par scripts/performance.mjs : ne pas modifier à la main.")} -->`,
    `# ${tr("Performance registry", "Registre des performances")}`,
    tr(
      `Every performance figure of Quantum Atlas, sorted by what it is: measured, estimated, set in advance or quoted. The measurements come from: ${machines}. Read them as results on that hardware, not as properties of the schemes.`,
      `Tous les chiffres de performance de Quantum Atlas, classés selon ce qu'ils sont : mesurés, estimés, fixés à l'avance ou repris. Les mesures viennent de : ${machines}. Ce sont des résultats sur ce matériel, pas des propriétés des schémas.`,
    ),
    tr(
      `Version ${last.version}, ${last.date}. The same data for programs: ${link(REGISTRY)}. Version française : [docs/FR/performance.md](FR/performance.md).`,
      `Version ${last.version}, ${last.date}. Les mêmes données pour un programme : ${link(REGISTRY)}. English version: [docs/performance.md](../performance.md).`,
    ),
    `## ${tr("Four kinds of figures", "Quatre sortes de chiffres")}`,
    table([tr("Kind", "Sorte"), tr("What it means", "Ce que cela veut dire")], Object.values(registry.natures).map((n) => [`**${n[lang].label}**`, n[lang].help])),
    tr(
      "The kind says how a figure was obtained; its provenance (`spec`, `paper`, `measured`, `assumption`) says where its inputs come from. A maximum throughput computed from measured times is still an estimate.",
      "La sorte dit comment un chiffre a été obtenu ; sa provenance (`norme`, `publication`, `mesuré`, `hypothèse`) dit d'où viennent ses entrées. Un débit maximal calculé à partir de temps mesurés reste une estimation.",
    ),
    `## ${tr("Measurements", "Mesures")}`,
    ...registry.runs.map(runSection),
    `## ${tr("Threshold set in advance", "Seuil fixé au préalable")}`,
    table(
      [tr("Subject", "Sujet"), label("threshold"), tr("Written in", "Écrit dans"), tr("On", "Le"), tr("Gap", "Lacune")],
      registry.thresholds.map((t) => [t.subject[lang], `${t.comparison} ${value(t.value, t.unit)}`, link(t.set_in), t.set_on, t.gap[lang]]),
    ),
    tr("No other performance target was written before measuring, so no result here is a pass or a failure.", "Aucun autre objectif de performance n'a été écrit avant de mesurer : aucun résultat de cette page n'est donc une réussite ou un échec."),
    `## ${tr("Quoted values", "Valeurs reprises")}`,
    tr("Not measured by us, and not comparable with the tables above: another machine, or a machine the source does not name.", "Non mesurées par nous, et non comparables aux tableaux précédents : autre machine, ou machine que la source ne nomme pas."),
    table(
      [tr("Figure", "Chiffre"), tr("Value", "Valeur"), "Provenance", "Source"],
      [
        ...registry.given.map((g) => [`\`${g.id}\``, value(g.value, g.unit) + (g.signatures === undefined ? "" : tr(` for ${int(g.signatures)} signatures`, ` pour ${int(g.signatures)} signatures`)), provenance(g.provenance) + status(g.status), g.source === null ? tr("none: our assumption", "aucune : notre hypothèse") : `[${new URL(g.source).host}](${g.source})`]),
        ...registry.cited.map((c) => [`\`${c.id}\``, value(c.value, c.unit), `${provenance(c.provenance)}${status(c.status)}. ${c.note[lang]}`, `[${new URL(c.source).host}](${c.source})`]),
      ],
    ),
    `## ${tr("Estimates", "Estimations")}`,
    tr(
      "What the model computes for its reference scenarios. Any machine gives back these exact integers with `cargo run --locked -p pqcost-core --example first_result`.",
      "Ce que le modèle calcule pour ses scénarios de référence. Toute machine redonne exactement ces entiers avec `cargo run --locked -p pqcost-core --example first_result`.",
    ),
    table(
      [tr("Scenario", "Scénario"), tr("Field of the result", "Champ du résultat"), tr("Value", "Valeur")],
      registry.estimates.flatMap((e) => Object.entries(e.values).map(([path, v]) => [link(e.source, e.id), `\`${path}\``, int(v)])),
    ),
    `## ${tr("Add a measurement", "Ajouter une mesure")}`,
    tr(
      "1. Run a bench with its command above; keep the raw JSON untouched, in its folder.\n2. Run `node scripts/performance.mjs`. It lists the new file and asks for a version entry in `data/performance/context.json`.\n3. Add there the limits a reader needs, then run it again and `node --test scripts/performance.test.mjs`.",
      "1. Lancer un banc avec sa commande ci-dessus ; garder le JSON brut tel quel, dans son dossier.\n2. Lancer `node scripts/performance.mjs`. Il inscrit le nouveau fichier et demande une entrée de version dans `data/performance/context.json`.\n3. Y ajouter les limites utiles au lecteur, puis le relancer, ainsi que `node --test scripts/performance.test.mjs`.",
    ),
    `## ${tr("History", "Historique")}`,
    table(["Version", "Date", tr("Change", "Changement")], registry.history.map((h) => [h.version, h.date, h[lang]])),
  ].join("\n\n");
  // French colons, semicolons… never start a line alone.
  return `${lang === "fr" ? out.replace(/ (?=[?!;:»%] ?)/g, "\u00a0") : out.replaceAll("** : ", ":** ").replace(/([\w)]) : /g, "$1: ")}\n`;
}

/** `[path, text]` of every generated file. */
export function outputs(registry) {
  return [[REGISTRY, `${JSON.stringify(registry, null, 2)}\n`], ...Object.entries(LANGS).map(([lang, { out }]) => [out, page(registry, lang)])];
}

/** Why the published registry cannot be trusted; empty when it can. */
export function problems(dir = root) {
  const { registry, digest } = build(dir);
  const last = registry.history.at(-1);
  if (last?.digest !== digest) {
    return [`${CONTEXT}: the figures changed since version ${last?.version ?? 0}. Add to "history": { "version": ${(last?.version ?? 0) + 1}, "date": "YYYY-MM-DD", "digest": "${digest}", "en": "…", "fr": "…" }, then run node scripts/performance.mjs`];
  }
  return outputs(registry)
    .filter(([file, text]) => !existsSync(join(dir, file)) || read(dir, file) !== text)
    .map(([file]) => `${file}: differs from the data. Do not edit it by hand: run node scripts/performance.mjs`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv.includes("--check")) {
    const { registry, digest } = build();
    if (registry.history.at(-1)?.digest === digest) for (const [file, text] of outputs(registry)) writeFileSync(join(root, file), text);
  }
  const found = problems();
  for (const p of found) console.error(p);
  if (found.length > 0) process.exit(1);
  const { registry } = build();
  console.log(`performance registry, version ${registry.version}: ${registry.measurements.length} measurement files, ${registry.given.length + registry.cited.length} quoted values, ${registry.thresholds.length} threshold, ${registry.estimates.length} estimated scenarios`);
}
