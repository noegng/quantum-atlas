import { expect, test } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { setLang } from "./i18n";
import { NATURES, basisBadge, parameterNote, badgeModel, estimateBadge, mergeTraces, modelBadge, natureHelp, paramBadgeModel, paramsBadge } from "./provenance";
import type { Param } from "./types";

const falconSig: Param = {
  id: "schemes.falcon-512.sig_bytes",
  value: 666,
  unit: "bytes",
  provenance: "spec",
  status: "verified",
  source: "https://falcon-sign.info/",
  retrieved: "2026-11-13",
};
const fanout: Param = {
  id: "solana.propagation.fanout_factor_permille",
  value: 1000,
  unit: "permille",
  provenance: "assumption",
  status: "to_verify",
  retrieved: "2026-11-13",
  note: "facteur 1,0",
};

test("a trace shows its weakest provenance and the to_verify flag", () => {
  const m = badgeModel({ weakest: "assumption", to_verify: true, params: [falconSig, fanout] });
  expect(m.kind).toBe("assumption");
  expect(m.text).toBe("hypothèse · à vérifier");
  expect(m.sources.map((s) => s.id)).toEqual([falconSig.id, fanout.id]);
  expect(m.sources[0]?.url).toBe("https://falcon-sign.info/");
  expect(m.sources[1]?.url).toBeUndefined();
  expect(m.sources[1]?.toVerify).toBe(true);
});

test("a value without parameters is labelled as user input", () => {
  const m = badgeModel({ weakest: null, to_verify: false, params: [] });
  expect(m.kind).toBe("input");
  expect(m.text).toBe("saisie");
});

test("a verified parameter has no to_verify mark", () => {
  const m = paramBadgeModel(falconSig);
  expect(m.text).toBe("norme");
  expect(m.toVerify).toBe(false);
  expect(m.sources[0]?.value).toBe("666 o");
});

test("merging traces keeps the weakest label, any to_verify, and each parameter once", () => {
  const spec = { weakest: "spec" as const, to_verify: false, params: [falconSig] };
  const weak = { weakest: "assumption" as const, to_verify: true, params: [falconSig, fanout] };
  const m = mergeTraces([spec, weak, spec]);
  expect(m.weakest).toBe("assumption");
  expect(m.to_verify).toBe(true);
  expect(m.params.map((p) => p.id)).toEqual([falconSig.id, fanout.id]);
  expect(mergeTraces([]).weakest).toBeNull();
});

const benchRun: Param = { id: "measured.falcon-512.verify_ns", value: 26010, unit: "ns", provenance: "measured", status: "verified", source: "data/measured/2026-12-07-falcon-512.json", retrieved: "2026-12-07" };

test("a computed figure is an estimate, even from measured inputs", () => {
  const m = estimateBadge({ weakest: "measured", to_verify: false, params: [benchRun] });
  expect(m.nature).toBe("estimate");
  expect(m.text).toBe("estimation sur mesures");
  expect(m.kind).toBe("measured");
  expect(paramBadgeModel(benchRun).nature).toBe("measurement");
  expect(paramsBadge([benchRun, benchRun]).text).toBe("mesuré");
});

test("a model value is quoted only when it is its single parameter", () => {
  const one = { weakest: "assumption" as const, to_verify: true, params: [fanout] };
  expect(modelBadge(1000, one).nature).toBe("given");
  expect(modelBadge(1000, one).text).toBe("hypothèse · à vérifier");
  expect(modelBadge(2000, one).text).toBe("estimation sous hypothèse · à vérifier");
  expect(modelBadge(1000, { ...one, params: [fanout, falconSig] }).nature).toBe("estimate");
  expect(modelBadge(1000, { weakest: null, to_verify: false, params: [] }).nature).toBe("estimate");
});

test("a certificate size is quoted only at a published point", () => {
  const t = { weakest: "paper" as const, to_verify: false, params: [falconSig] };
  expect(basisBadge("published_point", t).nature).toBe("given");
  for (const b of ["interpolated", "upper_bound", "beyond_published_range", "formula"]) expect(basisBadge(b, t).nature).toBe("estimate");
});

test("each kind of figure is explained in both languages", () => {
  const french = NATURES.map(natureHelp);
  setLang("en");
  try {
    expect(estimateBadge({ weakest: "paper", to_verify: true, params: [fanout] }).text).toBe("estimate from papers · to verify");
    NATURES.forEach((n, i) => expect(natureHelp(n)).not.toBe(french[i]));
  } finally {
    setLang("fr");
  }
});

test("parameter notes have English translations and retain their French originals", () => {
  const params = new URL("../../params/", import.meta.url);
  const notes = readdirSync(params).filter((file) => file.endsWith(".toml")).flatMap((file) => {
    const source = readFileSync(new URL(file, params), "utf8");
    return [...source.matchAll(/^note = "(.+)"$/gm)].map((match) => match[1]!);
  });
  expect(notes.length).toBeGreaterThan(0);
  setLang("en");
  try {
    for (const note of notes) expect(parameterNote(note)).not.toBe(note);
    expect(parameterNote("Médiane de 5 passages (min 7 ns, max 9 ns) après un passage d'échauffement ; Apple M5."))
      .toBe("Median of 5 runs (min 7 ns, max 9 ns) after one warm-up run ; Apple M5.");
    expect(parameterNote("Médiane de 10 échantillons, IC95 [1, 2] ns ; commit du banc abc."))
      .toBe("Median of 10 samples, 95% CI [1, 2] ns ; benchmark commit abc.");
    expect(paramBadgeModel(fanout).text).toBe("assumption · to verify");
  } finally {
    setLang("fr");
  }
  for (const note of notes) expect(parameterNote(note).replaceAll("\u00a0", " ")).toBe(note);
});
