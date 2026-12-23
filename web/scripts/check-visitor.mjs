#!/usr/bin/env node
// Visitor journey: the four tasks of docs/site-test-protocole.md, done in a
// real browser. check-rendered.mjs asks "is it on the page?"; this script asks
// "can a visitor reach it and read it?". So it only uses real clicks, and only
// reads text that is on screen and not covered.
// Requires `agent-browser` on PATH and a built site (`npm run build`):
//   node scripts/check-visitor.mjs [screenshot directory]
//
// Expected answers come from params/, data/measured/ and the core's reference
// scenarios, never from this file.

import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const web = join(import.meta.dirname, "..");
const read = (path) => readFileSync(join(web, "..", path), "utf8");
const PORT = 4321;
const HOME = `http://localhost:${PORT}/`;
const shots = process.argv[2] && resolve(process.argv[2]);
if (shots) mkdirSync(shots, { recursive: true });

const env = { ...process.env, AGENT_BROWSER_SESSION: "quantum-atlas-visitor" };
const ab = (...args) => execFileSync("agent-browser", args, { encoding: "utf8", env, stdio: "pipe" }).trim();
const page = (js) => JSON.parse(ab("eval", js));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Without spaces: the page groups thousands with several kinds of spaces. */
const squash = (text) => text.replace(/\s/g, "");

function expect(ok, message) {
  if (!ok) throw new Error(message);
}

/** The first match and a point on it, provided a visitor can see it. */
async function find(selector, what) {
  let state;
  for (let i = 0; i < 15; i++) {
    state = page(`(() => {
      const e = document.querySelector(${JSON.stringify(selector)});
      if (!e) return { problem: "absent de la page" };
      e.scrollIntoView({ block: "center", behavior: "instant" });
      const r = e.getClientRects()[0];
      if (!r || r.width === 0 || r.height === 0 || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return { problem: "présent mais invisible" };
      const x = Math.max(r.left, 0) + (Math.min(r.right, innerWidth) - Math.max(r.left, 0)) / 2;
      const y = Math.max(r.top, 0) + (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / 2;
      const top = document.elementFromPoint(x, y);
      if (!top) return { problem: "hors de l'écran" };
      if (!e.contains(top)) return { problem: "recouvert par <" + top.tagName.toLowerCase() + " class=\\"" + top.className + "\\">" };
      return { text: e.innerText, x, y };
    })()`);
    if (!state.problem) return state;
    await sleep(200);
  }
  throw new Error(`${what} : ${state.problem} (${selector})`);
}

const see = async (selector, what) => (await find(selector, what)).text;

/** A real mouse click on the visible point. `agent-browser click` aims at the
 * middle of the box, which falls between the two lines of a wrapped link. */
async function click(selector, what) {
  const { x, y } = await find(selector, what);
  ab("mouse", "move", String(x), String(y));
  ab("mouse", "down");
  ab("mouse", "up");
}

/** Picks an option from the keyboard: its first letter, until it comes up. `agent-browser
 * select` sends no `input` event, which every real browser does. */
async function choose(name, value) {
  const selector = `select[name="${name}"]`;
  await see(selector, `menu « ${name} »`);
  const current = () => page(`document.querySelector(${JSON.stringify(selector)}).value`);
  const options = page(`[...document.querySelector(${JSON.stringify(selector)}).options].map((o) => ({ value: o.value, text: o.text }))`);
  const label = options.find((o) => o.value === value)?.text;
  expect(label, `menu « ${name} » : le choix ${value} n'existe plus`);
  ab("focus", selector);
  for (let i = 0; i < options.length && current() !== value; i++) {
    ab("press", label[0].toLowerCase());
    await sleep(200);
  }
  expect(current() === value, `menu « ${name} » : impossible de choisir « ${label} »`);
}

/** After a click on an in-page link, its target must be what the visitor sees. */
async function arrivedAt(id, what) {
  let top;
  for (let i = 0; i < 25; i++) {
    top = page(`(() => { const r = document.getElementById(${JSON.stringify(id)})?.getClientRects()[0]; return r ? r.top : null; })()`);
    if (top !== null && top >= -1 && top < 844 / 2) return;
    await sleep(200);
  }
  throw new Error(`${what} : le lien n'amène pas à #${id} (${top === null ? "cible absente ou invisible" : `cible à ${Math.round(top)} px du haut de l'écran`})`);
}

/** Opens a provenance badge, then returns the source link the visitor sees. */
async function openSource(badge, what) {
  await click(`${badge} > summary`, `${what}, badge`);
  await see(`${badge} .badge__sources a[href]`, `${what}, source dans le badge ouvert`);
  return page(`document.querySelector(${JSON.stringify(`${badge} .badge__sources a[href]`)}).href`);
}

const protocolState = read("params/protocol_state.toml");
/** The `[[measure]]` block of params/protocol_state.toml with this id. */
function measure(id) {
  const block = protocolState.split(/^\[\[/m).find((b) => b.startsWith("measure]]") && b.includes(`\nid = "${id}"`));
  expect(block, `mesure ${id} absente de params/protocol_state.toml`);
  return { block, level: /^level = "(\w+)"/m.exec(block)[1] };
}
const LEVELS = { production: "En production", implemented: "Implémenté, non activé", proposed: "Proposé", research: "Recherche" };

const DEVICES = { téléphone: ["390", "844"], ordinateur: ["1280", "800"] };
const failures = [];
async function task(name, device, steps) {
  const label = `${name} (${device})`;
  try {
    ab("set", "viewport", ...DEVICES[device]);
    ab("open", "about:blank");
    ab("open", HOME);
    console.log(`ok   ${label} : ${await steps()}`);
  } catch (error) {
    failures.push(label);
    console.log(`FAIL ${label} : ${error.message}`);
  }
  if (shots) ab("screenshot", join(shots, `${name.slice(0, 1)}-${device === "téléphone" ? "phone" : "desktop"}.png`));
}

/** « Où en est Solana ? Citez une prochaine étape annoncée. » */
async function solana() {
  await click('.hero a[href="#solana"]', "lien « Solana en détail »");
  await arrivedAt("solana", "lien « Solana en détail »");
  const live = "#solana .answer dt:first-of-type";
  expect(/actif/i.test(await see(live, "ce qui est déjà actif")), "la réponse Solana ne commence plus par ce qui est actif");
  // The worst misreading: a preparation, or a prototype, taken for a protection.
  const ids = page(`[...document.querySelectorAll("#solana .answer dt:first-of-type + dd .answer__source > a")].map((a) => a.hash.slice(3))`);
  expect(ids.length > 0, "aucune mesure sous « déjà actif »");
  for (const id of ids) expect(measure(id).level === "production", `« ${id} » est présenté comme actif, mais son niveau est « ${measure(id).level} »`);
  await see("#solana .answer dt:nth-of-type(2)", "ce qui est implémenté sans être activé");

  page("scrollTo(0, 0) ?? 1");
  await click('.hero a[href="#suite"]', "lien « Échéances »");
  await arrivedAt("suite", "lien « Échéances »");
  const row = '#suite table.next tr[data-chain="solana"]';
  const actor = await see(`${row} td:first-child strong`, "acteur de la prochaine étape");
  const step = await see(`${row} td:nth-child(2) a`, "prochaine étape de Solana");
  const date = page(`document.querySelector(${JSON.stringify(`${row} time`)}).dateTime`);
  await see(`${row} time`, "échéance");
  const source = await openSource(`${row} details.badge`, "prochaine étape");
  const announced = protocolState.split(/^\[\[/m).find((b) => b.startsWith("event]]") && b.includes(`"${date}"`) && b.includes(source));
  expect(announced, `l'étape du ${date} et sa source ${source} ne sont pas ensemble dans params/protocol_state.toml`);
  return `${actor}, « ${step} », ${date}`;
}

/** « Trouvez un autre réseau et la source de ce qu'il a fait. » */
async function otherNetwork() {
  await click('.hero a[href="#ailleurs"]', "lien « Comparer les réseaux »");
  await arrivedAt("ailleurs", "lien « Comparer les réseaux »");
  const row = '#ailleurs table.compare tbody tr:not([data-chain="solana"])';
  const chain = await see(`${row} th`, "nom du réseau");
  const reached = `${row} .compare__reached a[href^="#m-"]`;
  await see(reached, "mesure du réseau");
  const id = page(`document.querySelector(${JSON.stringify(reached)}).hash.slice(3)`);
  const level = await see(`${row} .ladder__text`, "niveau atteint");
  expect(level === LEVELS[measure(id).level], `${chain} : niveau affiché « ${level} », params/ dit « ${measure(id).level} »`);
  await click(reached, `fiche de ${chain}`);
  await arrivedAt(`m-${id}`, `fiche de ${chain}`);
  const source = await openSource(`#m-${id} details.badge`, `fiche de ${chain}`);
  expect(measure(id).block.includes(source), `${chain} : la source affichée ${source} n'est pas celle de params/`);
  return `${chain}, ${level}, ${source}`;
}

/** « Une signature Falcon tient-elle ? Et si la clé est enregistrée une fois ? » */
async function falcon() {
  const scenario = (name) => JSON.parse(read(`crates/pqcost-core/tests/scenarios/${name}.json`)).expect;
  const carried = scenario("02-falcon-carried");
  const registered = scenario("03-falcon-registered");
  const verdict = async (key, wanted) => {
    await choose("pk", key);
    const total = wanted["/tx/total_bytes"];
    const size = await see(".txfit__size", "taille de la transaction");
    expect(squash(size).startsWith(`${total}o`), `clé ${key} : taille affichée « ${size} », attendue ${total} o`);
    const margin = wanted["/tx/legacy/margin_bytes"];
    const text = squash(await see(".txfit__verdicts li:first-child", "verdict Legacy"));
    const answer = wanted["/tx/legacy/fits"] ? "tient" : "netientpas";
    expect(text.startsWith(answer), `clé ${key} : verdict Legacy « ${text} », attendu « ${answer} »`);
    expect(text.includes(`${total + margin}o`) && text.includes(`${Math.abs(margin)}o`), `clé ${key} : limite ou écart faux dans « ${text} »`);
    return total;
  };
  await click('.nav-link[data-route="explorer"]', "lien « Simuler un scénario »");
  await choose("scheme", "falcon-512");
  const before = await verdict("carried", carried);
  expect(squash(await see(".txfit__verdicts li:nth-child(2)", "verdict v1")).startsWith(carried["/tx/v1/fits"] ? "tient" : "netientpas"), "clé portée : verdict v1 faux");
  // Why the size changes: the page gives the other key's size next to it.
  const other = await see(".txfit__other", "effet de la clé enregistrée");
  expect(/enregistrée/.test(other) && squash(other).includes(`${registered["/tx/total_bytes"]}o`), `effet de la clé enregistrée faux : « ${other} »`);
  const after = await verdict("registered", registered);
  return `${before} o clé portée, ${after} o clé enregistrée`;
}

/** « Vérifiez un temps mesuré et citez une limite de la comparaison. » */
async function measuredTime() {
  await click('.nav-link[data-route="validation"]', "lien « Vérifier les mesures »");
  await see(".bench-rows", "tableau des temps");
  const n = page(`[...document.querySelectorAll(".bench-rows > li")].findIndex((li) => li.textContent.startsWith("Falcon-512")) + 1`);
  expect(n > 0, "ligne Falcon-512 absente des temps mesurés");
  const cell = `.bench-rows > li:nth-child(${n}) .bench-line--measured`;
  const shown = await see(`${cell} strong`, "temps mesuré de Falcon-512");
  const source = await openSource(`${cell} details.badge`, "temps mesuré de Falcon-512");
  const file = basename(source);
  const { scheme, timings_ns } = JSON.parse(read(`data/measured/${file}`));
  expect(scheme === "falcon-512", `le badge de Falcon-512 mène à la mesure de ${scheme}`);
  const wanted = `${(timings_ns.verify.median / 1000).toFixed(1).replace(".", ",")}µs`;
  expect(squash(shown) === wanted, `temps affiché « ${shown} », mais ${file} donne ${wanted}`);
  page(`[...document.querySelectorAll("main p")].find((p) => p.textContent.startsWith("Limite."))?.setAttribute("data-visitor", "limit") ?? 1`);
  const limit = await see('[data-visitor="limit"]', "limite de la comparaison");
  return `${shown}, ${file}, « ${limit.slice(0, 40)}… »`;
}

const server = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { cwd: web, stdio: "ignore" });
try {
  for (let i = 0; i < 50; i++) {
    if (await fetch(HOME).then((r) => r.ok, () => false)) break;
    await sleep(200);
  }
  // The first command starts the browser, which can answer late.
  for (let i = 0; ; i++) {
    try {
      ab("open", "about:blank");
      break;
    } catch (error) {
      if (i === 2) throw error;
      await sleep(1000);
    }
  }
  await task("1. Où en est Solana", "téléphone", solana);
  await task("2. Un autre réseau et sa source", "téléphone", otherNetwork);
  for (const device of Object.keys(DEVICES)) {
    await task("3. Falcon dans une transaction", device, falcon);
    await task("4. Un temps mesuré et sa limite", device, measuredTime);
  }
} finally {
  try {
    ab("close");
  } catch {}
  server.kill();
}

if (failures.length > 0) {
  console.error(`\n${failures.length} tâche(s) de visiteur impossible(s)`);
  process.exit(1);
}
console.log("\nun visiteur peut accomplir les quatre tâches");
