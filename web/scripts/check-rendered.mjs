#!/usr/bin/env node
// Rendered-page checks, replayable (palier 1, verifier reserve 5).
// Requires `agent-browser` on PATH and a built site (`npm run build`).
// Run in CI before every publication, and locally with:
//   node scripts/check-rendered.mjs
//
// Checks:
//  1. FR-14 on the rendered explorer: for each of the 5 reference scenarios
//     (presets), every integer expected by the core's test appears on the page.
//  2. Every figure cell of the home page and every chart carries a badge.
//  3. FR-30: the explorer's values switch; FR-31: every value of the
//     validation page carries a badge, aggregation runs (RQ3) included.
//     The badge also says what a figure is: every computed one reads
//     « estimation », a measured one « mesuré », in both languages.
//  4. No page error, no console error or warning, no host other than the local server.
//  5. Site readability (docs/site-readability-prd.md): the dated summary in
//     the first phone screen, no sideways scroll at 320 px, three stable
//     header links, section addresses that survive a reload, focus on the
//     title after a page change, the next steps, the explorer's verdict on
//     the same phone screen as its setting, and a fallback when the model
//     (WASM) does not load.
//  FR-14 compares exact numbers (not substrings), the fits verdicts and the
//  worded values (limiting factor, size basis).

import { execFileSync, spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const web = join(dirname(fileURLToPath(import.meta.url)), "..");
const scenariosDir = join(web, "../crates/pqcost-core/tests/scenarios");
const PORT = 4318;
const URL_ = `http://localhost:${PORT}/`;

const ab = (...args) => execFileSync("agent-browser", args, { encoding: "utf8" }).trim();
// `agent-browser eval` prints the JSON of the returned value; our snippets
// return JSON strings, hence the two decodings.
const evalJs = (js) => JSON.parse(ab("eval", js));
const evalJson = (js) => JSON.parse(evalJs(js));
const wait = (ms) => ab("wait", String(ms));

const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failures.push(what);
};

/** Errors since the last call, and the hosts of the current page. */
const checkQuiet = (when) => {
  const errors = ab("errors");
  check(errors === "", `aucune erreur de page ${when}${errors ? ` (${errors})` : ""}`);
  const consoleErrors = ab("console").split("\n").filter((l) => /error|warn/i.test(l));
  check(consoleErrors.length === 0, `aucune erreur ni alerte console ${when}${consoleErrors.length ? ` (${consoleErrors.join(" | ")})` : ""}`);
  const hosts = evalJson(`JSON.stringify([...new Set(performance.getEntriesByType('resource').map(e => new URL(e.name).host))])`);
  check(hosts.every((h) => h === `localhost:${PORT}`), `hôtes contactés ${when} : ${hosts.join(", ")}`);
};

/** Kinds of figures on the current page: `word` opens the badge of every
 * computed figure, `measured` is the whole badge of every measured one. Two
 * computed-looking values are quoted: a certificate size at a published point
 * and the assumed Ed25519 time (first row of the first validation table). */
const checkKinds = (page, word, measured) => {
  const kinds = evalJson(`JSON.stringify((() => {
    const badges = (selector) => [...document.querySelectorAll(selector)].map(b => b.textContent);
    const rows = [...document.querySelectorAll(".chart__data tbody tr")]
      .filter(tr => ![...tr.cells].some(td => /^(point publié|published point)$/.test(td.textContent)))
      .map(tr => tr.cells[tr.cells.length - 1].textContent).filter(t => t !== "—");
    const model = [...(document.querySelector("table.validation")?.tBodies[0].rows ?? [])].slice(1)
      .flatMap(tr => [...tr.cells[1].querySelectorAll(".badge > summary")]).map(b => b.textContent);
    const computed = [...rows, ...model, ...badges(".cost-source .badge > summary, .cost-details .badge > summary, .overflow-chart .badge > summary, .metric .badge > summary, .txfit .badge > summary, .chart figcaption .badge > summary")];
    const bench = badges(".bench-line--measured .badge > summary, .rate-chart .badge > summary, table.validation td:nth-child(3) .badge--measured > summary");
    return { seen: computed.length + bench.length, wrong: [...computed.filter(t => !t.startsWith("${word} ")), ...bench.filter(t => t !== "${measured}")] };
  })())`);
  check(kinds.seen > 0 && kinds.wrong.length === 0, `${page} : nature indiquée pour ${kinds.seen} chiffres calculés ou mesurés${kinds.wrong.length ? ` (${kinds.wrong.length} sans : ${[...new Set(kinds.wrong)].slice(0, 5).join(" | ")})` : ""}`);
};

const server = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { cwd: web, stdio: "ignore" });
try {
  for (let i = 0; i < 50; i++) {
    try {
      await fetch(URL_);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  // ---- home page ----
  ab("open", URL_);
  wait(1500);
  const home = evalJson(`JSON.stringify({
    cells: document.querySelectorAll('.figures td').length,
    cellsWithBadge: [...document.querySelectorAll('.figures td')].filter(td => td.querySelector('.badge')).length,
    measures: document.querySelectorAll('article.measure, #ailleurs tbody tr').length,
    measuresWithClaim: [...document.querySelectorAll('article.measure, #ailleurs tbody tr')].filter(m => m.querySelector('[class*=badge--claim]')).length,
  })`);
  check(home.cells > 0 && home.cells === home.cellsWithBadge, `accueil : ${home.cellsWithBadge}/${home.cells} cellules chiffrées avec badge`);
  check(home.measures > 0 && home.measures === home.measuresWithClaim, `accueil : ${home.measuresWithClaim}/${home.measures} mesures avec statut`);

  const costs = evalJson(`JSON.stringify([...document.querySelectorAll(".figure-block")].map(block => {
    const select = block.querySelector("select");
    const table = block.querySelector(".figures");
    const details = block.querySelector(".cost-details");
    const original = select.value;
    details.open = true;
    const fits = table.scrollWidth <= details.clientWidth + 1;
    const migration = block.id === "fig-account-migration";
    const labels = [...(migration ? table.tBodies[0].rows : table.tHead.rows[0].cells)].map(e => (migration ? e.cells[0] : e).textContent);
    const matches = [...select.options].every((option) => {
      const i = labels.indexOf(option.textContent) - (migration ? 0 : 1);
      if (i < 0) return false;
      select.value = option.value;
      select.dispatchEvent(new Event("change"));
      return [...block.querySelectorAll(".cost-rows .value")].every((value, j) => {
        const cell = table.tBodies[0].rows[migration ? i : j].cells[1 + (migration ? j : i)];
        if (option.value.endsWith("/margin_bytes") || option.value.endsWith("/fits")) {
          const track = value.closest("li").querySelector(".cost-margin");
          if (!track || track.hidden) return false;
          const fraction = el => parseFloat(el.style.transform.slice(7));
          const green = fraction(track.firstElementChild);
          const red = fraction(track.querySelector(".cost-excess"));
          const limit = parseFloat(track.style.getPropertyValue("--threshold")) / 100;
          if (!(green > 0 && green <= limit + 0.00001 && green + red <= 1)) return false;
          if (red > 0 && Math.abs(green - limit) > 0.00001) return false;
          if ((red > 0) !== value.closest("li").classList.contains("tone--bad")) return false;
        }
        if (option.value.endsWith("ledger_bytes") && value.textContent.includes("(")) return false;
        return cell.querySelector(".value").textContent === value.textContent;
      });
    });
    select.value = original;
    select.dispatchEvent(new Event("change"));
    details.open = false;
    return fits && matches;
  }))`);
  check(costs.length === 4 && costs.every(Boolean), "coûts : quatre tableaux sans débordement et indicateurs identiques aux cellules");

  // Replay of real transactions (palier 4): shown whenever data/replay/ has a
  // sample, every cell measured, and quoted in the Solana answer.
  const replay = evalJson(`JSON.stringify({
    samples: ${JSON.stringify(readdirSync(new URL("../../data/replay/", import.meta.url)).filter((f) => f.endsWith(".json")).length)},
    section: document.getElementById('reel') !== null,
    rows: document.querySelectorAll('#reel tbody tr').length,
    // Every figure of the section: the table cells, and the lines of the
    // list that carry a share (the method line has none).
    ...(() => {
      const figures = [...document.querySelectorAll('#reel tbody td'), ...[...document.querySelectorAll('.replay__facts li')].filter(e => /\\d\\s?%/.test(e.textContent))];
      return { cells: figures.length, measured: figures.filter(e => e.querySelector('.badge--measured')).length };
    })(),
    answer: document.querySelector('.answer a[href="#reel"]') !== null,
  })`);
  check(
    replay.samples === 0 ? !replay.section : replay.section && replay.rows > 0 && replay.measured === replay.cells && replay.answer,
    `rejeu : ${replay.samples} échantillon(s), ${replay.rows} variantes, ${replay.measured}/${replay.cells} cellules measured, cité dans la réponse : ${replay.answer}`,
  );

  if (replay.samples) {
    const chart = evalJson(`(() => {
      const root = document.querySelector(".overflow-chart");
      const values = () => [...root.querySelectorAll("ol strong")].map(e => e.textContent);
      const matches = column => values().length === document.querySelectorAll("#reel tbody tr").length &&
        values().every((value, i) => document.querySelectorAll("#reel tbody tr")[i].cells[column].firstChild.textContent === value);
      const v1 = matches(2);
      root.querySelector('[value="legacy"]').click();
      const legacy = matches(1);
      const warnings = [...root.querySelectorAll("ol li")].every(row => {
        const full = row.querySelector("strong").textContent === "100\\u00a0%";
        return full === (row.querySelector(".overflow-verdict").textContent === "Limite dépassée");
      });
      const note = root.querySelector(".overflow-chart__description");
      const original = note.textContent;
      const checkbox = root.querySelector('[type="checkbox"]');
      checkbox?.click();
      const filtered = checkbox ? original !== note.textContent :
        document.querySelector(".replay__facts").textContent.includes("Aucune transaction de vote");
      checkbox?.click();
      root.querySelector('[value="v1"]').click();
      return JSON.stringify({ v1, legacy, warnings, filtered, restored: matches(2) });
    })()`);
    check(chart.v1 && chart.legacy && chart.warnings && chart.filtered && chart.restored, "rejeu : les barres correspondent aux deux colonnes et le filtre dépend de la présence de votes");
  }

  // Timeline: every step carries its status; a link to a measure lands on one;
  // deadlines stay below the survey line; the chain filter hides the others.
  const tl = evalJson(`JSON.stringify({
    events: document.querySelectorAll('.timeline li.event').length,
    withClaim: [...document.querySelectorAll('.timeline li.event')].filter(e => e.querySelector('[class*=badge--claim]')).length,
    brokenLinks: [...document.querySelectorAll('.event__link')].filter(a => !document.getElementById(a.getAttribute('href').slice(1))).length,
  })`);
  check(tl.events > 0 && tl.events === tl.withClaim, `chronologie : ${tl.withClaim}/${tl.events} étapes avec statut`);
  check(tl.brokenLinks === 0, `chronologie : ${tl.brokenLinks} lien(s) « voir la mesure » sans cible`);
  // Deadlines after the survey date and steps before it: enforced by pqcost-core.
  // With a single chain there is no filter: then every step is Solana's.
  const filtered = evalJson(`(() => {
    const solana = document.querySelector('.filter[data-chain=solana]');
    solana?.click();
    const visible = [...document.querySelectorAll('.timeline li.event')].filter(li => !li.hidden);
    const r = { filter: solana !== null, visible: visible.length, others: visible.filter(li => li.dataset.chain !== 'solana').length };
    document.querySelector('.filter[data-chain=all]')?.click();
    return JSON.stringify(r);
  })()`);
  check(filtered.visible > 0 && filtered.others === 0, `chronologie : ${filtered.filter ? "filtre Solana" : "Solana seule, sans filtre"}, ${filtered.visible} étapes, ${filtered.others} d'une autre chaîne`);

  // Table of contents: one marker per section, each pointing to it.
  const toc = evalJson(`JSON.stringify({
    items: document.querySelectorAll('.toc a').length,
    sections: document.querySelectorAll('main section[id]').length,
    broken: [...document.querySelectorAll('.toc a')].filter(a => !document.getElementById(a.hash.slice(1))).length,
  })`);
  check(toc.items > 0 && toc.items === toc.sections && toc.broken === 0, `sommaire : ${toc.items} entrées pour ${toc.sections} sections, ${toc.broken} sans cible`);

  // What comes next: every deadline says who, when and what must be
  // observed, with its status; every pqcost step its status and a reference.
  const next = evalJson(`JSON.stringify({
    deadlines: document.querySelectorAll('#suite table.next tbody tr').length,
    complete: [...document.querySelectorAll('#suite table.next tbody tr')].filter(tr => tr.querySelectorAll('td').length === 5 && tr.querySelector('[class*=badge--claim]') && tr.querySelector('time') && tr.querySelectorAll('td')[3].textContent.trim() !== '—').length,
    steps: document.querySelectorAll('#suite table.steps tbody tr').length,
    stepsOk: [...document.querySelectorAll('#suite table.steps tbody tr')].filter(tr => tr.querySelector('.step') && tr.querySelector('a[href^="https://github.com/noegng/quantum-atlas/"]')).length,
    order: [...document.querySelectorAll('main > section[id]')].slice(0, 5).map(s => s.id).join(','),
  })`);
  // Research questions (PRD §5): six rows, each with a status, a method and
  // evidence that exists (an in-page anchor or one of the site's pages).
  const rq = evalJson(`JSON.stringify({
    ids: [...document.querySelectorAll('#questions li.question-row')].map(li => li.id).join(','),
    ok: [...document.querySelectorAll('#questions li.question-row')].filter(li => {
      const a = li.querySelector('.question-row__method a');
      const href = a?.getAttribute('href') ?? '';
      const target = href.startsWith('#/') ? ['#/explorateur', '#/validation'].includes(href) : document.getElementById(href.slice(1)) !== null;
      return li.querySelector('.qstatus') && li.querySelector('.question-row__answer').textContent.trim() !== '' && target;
    }).length,
    abstract: document.querySelector('.abstract__title')?.getBoundingClientRect().top,
    height: innerHeight,
  })`);
  check(rq.ids === "rq1,rq2,rq3,rq4,rq5,rq6" && rq.ok === 6, `questions de recherche : ${rq.ok}/6 avec statut, réponse et preuve atteignable (${rq.ids})`);
  check(rq.abstract > 0 && rq.abstract < rq.height, `questions de recherche : l'Acropole en bandeau, le résumé commence dans le premier écran (${Math.round(rq.abstract)} px sur ${rq.height})`);
  check(next.deadlines > 0 && next.deadlines === next.complete, `prochaines étapes : ${next.complete}/${next.deadlines} échéances complètes (acteur, date, critère, statut)`);
  check(next.steps > 0 && next.steps === next.stepsOk, `prochaines étapes : ${next.stepsOk}/${next.steps} expériences pqcost avec statut et référence`);
  const ownTexts = evalJs(`document.querySelector('#suite table.steps').innerText`);
  check(/date ouverte/.test(ownTexts) && /statut à confirmer par l'auteur|relu par l'auteur le/.test(ownTexts), "prochaines étapes : « date ouverte » et statut de relecture affichés en français");
  const cmp = evalJson(`JSON.stringify({
    rows: document.querySelectorAll('#ailleurs table.compare tbody tr').length,
    ok: [...document.querySelectorAll('#ailleurs table.compare tbody tr')].filter(tr => tr.querySelector('.ladder__step--on') && tr.querySelector('.compare__reached a[href^="#m-"]') && tr.querySelectorAll('td')[2].textContent.trim() !== '').length,
  })`);
  check(cmp.rows > 1 && cmp.rows === cmp.ok, `comparaison : ${cmp.ok}/${cmp.rows} réseaux avec niveau, mesures et prochaine étape`);
  check(next.order === "haut,questions,suite,ailleurs,solana", `accueil : ordre bilan, questions de recherche, suite, réseaux comparés, Solana (${next.order})`);

  // ---- phone: the dated summary in the first screen ----
  ab("set", "viewport", "390", "844");
  ab("open", `${URL_}?w=390`);
  wait(1500);
  const phone = evalJson(`JSON.stringify({
    date: document.querySelector('.hero .kicker time')?.getBoundingClientRect().bottom,
    first: document.querySelector('.synthesis li')?.getBoundingClientRect().bottom,
    height: innerHeight,
  })`);
  check(phone.date > 0 && phone.first > 0 && phone.first <= phone.height, `téléphone 390×844 : date (${Math.round(phone.date)} px) et conclusion (${Math.round(phone.first)} px) dans le premier écran`);
  // Explorer: choose the key transport, read the verdict on the same screen.
  ab("open", `${URL_}?w=390#/explorateur`);
  wait(1500);
  const readablePresets = evalJs(`(() => {
    const picker = document.querySelector('select[name=preset]');
    const description = document.getElementById(picker.getAttribute("aria-describedby"));
    const initial = picker.value;
    const select = value => {
      picker.value = value;
      picker.dispatchEvent(new Event("input", { bubbles: true }));
    };
    const texts = [...picker.options].filter(o => o.value).map(o => {
      select(o.value);
      return description.offsetHeight && description.scrollWidth <= description.clientWidth && description.innerText;
    });
    select(initial);
    return texts.every(Boolean) && new Set(texts).size === 5;
  })()`);
  check(readablePresets, "téléphone : les cinq exemples affichent leur description complète");
  const verdict = evalJson(`(async () => {
    const pk = document.querySelector('select[name=pk]');
    pk.value = 'registered';
    pk.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(r => setTimeout(r, 300));
    return JSON.stringify({
      setting: pk.getBoundingClientRect().top,
      verdict: document.querySelector('.txfit__verdicts')?.getBoundingClientRect().bottom,
      other: document.querySelector('.txfit__other')?.textContent ?? '',
      height: innerHeight,
    });
  })()`);
  check(verdict.setting >= 0 && verdict.verdict <= verdict.height, `téléphone : réglage de la clé (${Math.round(verdict.setting)} px) et verdict (${Math.round(verdict.verdict)} px) sur le même écran`);
  check(verdict.other.startsWith("Avec la clé portée"), `explorateur : effet du réglage affiché (${verdict.other.slice(0, 40)}…)`);
  // No sideways scroll at 320 px on any page.
  ab("set", "viewport", "320", "700");
  const wide = [];
  for (const route of ["", "#/explorateur", "#/validation"]) {
    ab("open", `${URL_}?w=320${route}`);
    wait(1200);
    const w = evalJs(`document.documentElement.scrollWidth`);
    if (w > 320) wide.push(`${route || "#/"} : ${w} px`);
  }
  check(wide.length === 0, `320 px : aucun défilement horizontal${wide.length ? ` (${wide.join(", ")})` : ""}`);
  ab("set", "viewport", "1440", "900");

  // ---- navigation: three stable links, section addresses, focus ----
  const navOk = [];
  for (const [route, current] of [["#/", "home"], ["#/explorateur", "explorer"], ["#/validation", "validation"]]) {
    ab("open", `${URL_}${route}`);
    wait(1000);
    const nav = evalJson(`JSON.stringify([...document.querySelectorAll('.site-header .nav-link')].map(a => [a.getAttribute('href'), a.dataset.route, a.getAttribute('aria-current')]))`);
    const hrefs = nav.map((n) => n[0]).join(" ");
    const marked = nav.filter((n) => n[2] === "page").map((n) => n[1]);
    if (hrefs === "#/ #/explorateur #/validation" && marked.length === 1 && marked[0] === current) navOk.push(current);
  }
  check(navOk.length === 3, `en-tête : trois liens identiques sur chaque page, page courante marquée (${navOk.join(", ")})`);
  evalJs(`document.querySelector('.nav-link[data-route=explorer]').click(); "ok"`);
  wait(1200);
  const focused = evalJs(`document.activeElement?.tagName + "|" + document.activeElement?.textContent`);
  check(focused.startsWith("H1|"), `focus sur le titre après changement de page (${focused.slice(0, 40)})`);
  ab("open", `${URL_}#ailleurs`);
  wait(1200);
  ab("reload");
  wait(1500);
  const anchored = evalJson(`JSON.stringify({ hash: location.hash, top: document.getElementById('ailleurs')?.getBoundingClientRect().top })`);
  check(anchored.hash === "#ailleurs" && Math.abs(anchored.top) < 40, `adresse de section : #ailleurs retrouvée après rechargement (haut à ${Math.round(anchored.top)} px)`);
  const tocLink = evalJson(`(async () => {
    const toc = document.querySelector('details.toc');
    toc.querySelector('summary').click();
    const a = [...toc.querySelectorAll('a')].find(x => x.hash === '#chronologie');
    a.click();
    await new Promise(r => setTimeout(r, 400));
    return JSON.stringify({ hash: location.hash, open: toc.open });
  })()`);
  check(tocLink.hash === "#chronologie" && !tocLink.open, `sommaire : le lien inscrit la section dans l'adresse et se referme (${tocLink.hash})`);
  // Back returns to the previous section address.
  ab("back");
  wait(800);
  const backHash = evalJson(`JSON.stringify({ hash: location.hash, top: Math.round(document.getElementById('ailleurs')?.getBoundingClientRect().top ?? 9999) })`);
  check(backHash.hash === "#ailleurs" && Math.abs(backHash.top) < 40, `bouton Retour : retour à #ailleurs (haut à ${backHash.top} px)`);
  // Old anchors keep working.
  ab("open", `${URL_}#m-solana-v1-tx-4096`);
  wait(1200);
  const old = evalJs(`Math.round(document.getElementById('m-solana-v1-tx-4096')?.getBoundingClientRect().top ?? -1)`);
  check(old >= 0 && old < 200, `ancienne ancre #m-… toujours valide (${old} px)`);

  // ---- model unavailable: the page leads to the written survey ----
  // This check causes errors on purpose, cleared below: read the earlier ones first.
  checkQuiet("avant l'essai sans WASM");
  ab("network", "route", "**/*.wasm", "--abort");
  ab("open", `${URL_}?wasm=off`);
  wait(1500);
  const fallback = evalJs(`[...document.querySelectorAll('main a')].map(a => a.href).join(' ')`);
  ab("network", "unroute", "**/*.wasm");
  check(fallback.includes("docs/etat-des-lieux.md"), `échec du WASM : lien vers l'état des lieux rédigé`);
  ab("errors", "--clear");
  ab("console", "--clear");

  // ---- explorer: FR-14 on the rendered page ----
  ab("open", `${URL_}#/explorateur`);
  wait(2500);
  const files = readdirSync(scenariosDir).filter((f) => f.endsWith(".json")).sort();
  // Non-numeric expectations, as the page words them.
  const WORDS = {
    disk: "disque", network: "réseau", cpu: "CPU",
    formula: "formule", upper_bound: "borne supérieure", published_point: "point publié", interpolated: "interpolé",
  };
  let expected = 0;
  let missing = 0;
  let chartsOk = 0;
  for (const f of files) {
    const id = f.replace(".json", "");
    // Wait past the chart redraw delay (120 ms) so that charts belong to this preset.
    const page = evalJson(`(async () => {
      const s = document.querySelector('select[name=preset]');
      s.value = ${JSON.stringify(id)};
      s.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(r => setTimeout(r, 600));
      const figures = [...document.querySelectorAll('.txfit, .metrics')].map(e => e.innerText).join('\\n');
      return JSON.stringify({
        // Group separators removed; other spaces kept so numbers stay apart.
        text: figures.replace(/[\\u202f\\u00a0]/g, ''),
        verdicts: [...document.querySelectorAll('.txfit__verdicts li')].map(l => l.textContent),
        charts: document.querySelectorAll('figure.chart').length,
        chartBadges: [...document.querySelectorAll('figure.chart')].filter(f => f.querySelector('figcaption .badge')).length,
      });
    })()`);
    const tokens = new Set(page.text.match(/-?\d+/g) ?? []);
    const scenario = JSON.parse(readFileSync(join(scenariosDir, f), "utf8"));
    for (const [ptr, want] of Object.entries(scenario.expect)) {
      expected += 1;
      let ok;
      if (typeof want === "number") ok = tokens.has(String(want)); // exact number, not a substring
      else if (typeof want === "boolean" && /\/tx\/(legacy|v1)\/fits$/.test(ptr)) {
        const v = page.verdicts[ptr.includes("legacy") ? 0 : 1] ?? "";
        ok = want ? v.startsWith("tient") : v.startsWith("ne tient pas");
      } else if (typeof want === "string") ok = page.text.includes(WORDS[want] ?? want);
      else ok = null;
      if (ok === null) {
        expected -= 1; // no visible wording defined for this expectation
        console.log(`     non contrôlé : ${id} ${ptr} = ${JSON.stringify(want)}`);
      } else if (!ok) {
        missing += 1;
        console.log(`     absent : ${id} ${ptr} = ${JSON.stringify(want)}`);
      }
    }
    if (page.charts === 5 && page.chartBadges === 5) chartsOk += 1;
    else console.log(`     ${id} : ${page.chartBadges}/${page.charts} graphiques avec badge`);
  }
  check(files.length === 5 && missing === 0, `FR-14 page rendue : ${expected - missing}/${expected} attendus trouvés à l'identique (${files.length} scénarios)`);
  check(chartsOk === files.length, `explorateur : 5 graphiques badgés pour ${chartsOk}/${files.length} préréglages`);

  // Check visible charts on the final preset before switching data sources.
  check(evalJs(`(() => {
    const picker = document.querySelector("select[name=chart]");
    const charts = [...document.querySelectorAll("figure.chart")];
    return picker.options.length === 5 && [...picker.options].every((option, i) => {
      picker.value = option.value;
      picker.dispatchEvent(new Event("change"));
      const visible = charts.filter(chart => chart.offsetHeight);
      return visible.length === 1 && visible[0] === charts[i];
    });
  })()`), "explorateur : seul le graphique choisi est visible");

  // ---- FR-30: values switch of the explorer ----
  ab("open", `${URL_}?valeurs=mesurees#/explorateur`);
  wait(1500);
  const meas = evalJson(`JSON.stringify({
    checked: document.querySelector('input[name=values]:checked')?.value,
    measuredBadges: document.querySelectorAll('.results .badge--measured').length,
  })`);
  check(meas.checked === "measured" && meas.measuredBadges > 0, `bascule : mode mesuré depuis l'adresse, ${meas.measuredBadges} badge(s) measured`);
  evalJs(`(() => { const r = document.querySelector('input[name=values][value=paper]'); r.checked = true; r.dispatchEvent(new Event('input', { bubbles: true })); return "ok"; })()`);
  wait(800);
  const paperMode = evalJson(`JSON.stringify({ search: location.search, measuredBadges: document.querySelectorAll('.results .badge--measured').length })`);
  check(paperMode.search === "" && paperMode.measuredBadges === 0, `bascule : retour aux publications (adresse « ${paperMode.search} », ${paperMode.measuredBadges} badge measured)`);

  const chartSwitch = evalJs(`(() => {
    const picker = document.querySelector("select[name=chart]");
    return [...picker.options].every((option, i) => {
      picker.value = option.value;
      picker.dispatchEvent(new Event("change"));
      const charts = [...document.querySelectorAll("figure.chart")];
      return charts.filter(c => !c.hidden).length === 1 && charts[i].clientHeight > 0;
    });
  })()`);
  check(chartSwitch, "simulateur : les cinq graphiques restent accessibles après la bascule");

  // ---- FR-31: validation page ----
  ab("open", `${URL_}#/validation`);
  wait(1200);
  const checkLocale = (locale, page) => {
    const leaks = evalJson(`JSON.stringify([...new Set(
      [...document.querySelectorAll("main, .toc, header, footer")].flatMap(root => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const texts = [];
        while (walker.nextNode()) {
          const t = walker.currentNode.textContent.trim();
          if (/pqcost/i.test(t) || ("${locale}" === "en"
            ? /[éèàçœêù]|Voir les données|Neuf développeurs|note in French/i.test(t)
            : /^estimate |^(assumption|spec|measured|paper|input)( ·|$)|View data|Our next experiments|Nine Bitcoin developers/.test(t))) texts.push(t.slice(0, 90));
        }
        return texts;
      })
    )])`);
    check(!leaks.length, `${locale} / ${page} : langue des textes et détails (${leaks.join(", ")})`);
    if (locale !== "fr") return;
    // A plain space there lets « ? » or « ; » start a line alone on a phone.
    const breaks = evalJson(`JSON.stringify([...document.querySelectorAll("main, .toc, header, footer")].flatMap(root => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const found = [];
      while (walker.nextNode()) found.push(...(walker.currentNode.data.match(/.{0,20}(?: [?!;:»%]|« ).{0,10}/g) ?? []));
      return found;
    }))`);
    check(!breaks.length, `fr / ${page} : espaces insécables${breaks.length ? ` (${breaks.length} oubliées : ${breaks.slice(0, 8).join(" | ")} ; passer le texte par tr(), pick() ou french() de i18n.ts)` : ""}`);
  };
  checkLocale("fr", "validation");
  checkKinds("validation", "estimation", "mesuré");
  const benchSwitch = evalJs(`(() => {
    const picker = document.querySelector("#measurement");
    const views = [...picker.options].map(option => {
      picker.value = option.value;
      picker.dispatchEvent(new Event("change"));
      return document.querySelector(".bench-rows").innerText;
    });
    const aggregation = document.querySelector("#construction");
    return views.every(Boolean) && new Set(views).size === 3 && [...aggregation.options].every(option => {
      aggregation.value = option.value;
      aggregation.dispatchEvent(new Event("change"));
      const chart = [...document.querySelectorAll(".rate-chart")].find(c => c.offsetHeight);
      if (!chart || chart.nextElementSibling.open) return false;
      const counts = chart.querySelector("select");
      const rates = option.value === "leanvm-xmss";
      const expected = rates ? 3 : 6;
      if (counts.options.length !== expected) return false;
      const results = [...counts.options].map(count => {
        counts.value = count.value;
        counts.dispatchEvent(new Event("change"));
        const rows = [...chart.querySelectorAll(".rate-row")];
        if (rows.length !== 4 || rows.some(r => r.querySelectorAll(".rate-value").length !== 2)) return "";
        if (!rates && !count.value.split("-").every(n => rows[0].innerText.replace(/\\s/g, "").includes(n + "signatures"))) return "";
        return rows[0].innerText;
      });
      if (!results.every(Boolean) || new Set(results).size !== expected) return false;
      if (rates && !chart.innerText.includes("mémoire réduite")) return false;
      chart.nextElementSibling.open = true;
      const visible = [...document.querySelectorAll("#agg-title ~ div table.validation")].filter(t => t.clientHeight);
      return visible.length === 1 && visible[0].caption.textContent === option.textContent;
    });
  })()`);
  check(benchSwitch, "mesures : trois indicateurs, 15 comparaisons et les trois tableaux détaillés");
  const val = evalJson(`JSON.stringify({
    tables: document.querySelectorAll('table.validation').length,
    rows: document.querySelectorAll('table.validation tbody tr').length,
    valueCells: [...document.querySelectorAll('table.validation tbody tr')].flatMap(tr => [...tr.querySelectorAll('td')].slice(0, -1)).length,
    valueCellsOk: [...document.querySelectorAll('table.validation tbody tr')].flatMap(tr => [...tr.querySelectorAll('td')].slice(0, -1)).filter(td => td.querySelector('.badge') || /aucune valeur publiée|pas de valeur dans le modèle|signature|clé publique/.test(td.textContent)).length,
    current: document.querySelector('.nav-link[data-route=validation]')?.getAttribute('aria-current'),
    lessons: document.querySelectorAll('.lesson').length,
    aggTables: document.querySelectorAll('#agg-title ~ div table.validation').length,
    aggRows: document.querySelectorAll('#agg-title ~ div table.validation tbody tr').length,
    aggCells: [...document.querySelectorAll('#agg-title ~ div table.validation tbody td')].length,
    aggCellsOk: [...document.querySelectorAll('#agg-title ~ div table.validation tbody td')].filter(td => td.querySelector('.badge') || /pas de valeur dans le modèle/.test(td.textContent)).length,
  })`);
  check(val.tables === 3 + val.aggTables && val.rows > 0, `validation : ${val.tables} tableaux, ${val.rows} lignes`);
  check(val.valueCells === val.valueCellsOk, `validation : ${val.valueCellsOk}/${val.valueCells} valeurs avec badge (ou sans valeur publiée)`);
  check(val.current === "page", "validation : lien de l'en-tête marqué comme page courante");
  check(val.lessons >= val.tables, `validation : ${val.lessons} phrases d'enseignement ou de limite pour ${val.tables} tableaux`);
  // RQ3 (palier 5): one table per measured aggregation construction.
  check(val.aggTables === 3 && val.aggRows > 0, `agrégation : ${val.aggTables} tableaux, ${val.aggRows} lignes`);
  check(val.aggCells === val.aggCellsOk, `agrégation : ${val.aggCellsOk}/${val.aggCells} valeurs avec badge (ou sans valeur dans le modèle)`);
  ab("open", `${URL_}#/explorateur`);
  wait(1500);

  checkLocale("fr", "explorateur");
  checkKinds("explorateur", "estimation", "mesuré");
  // ---- English version: same badges, English texts, choice kept on reload ----
  evalJs(`document.querySelector('.lang button[data-lang=en]').click(); "ok"`);
  wait(800);
  checkLocale("en", "explorateur");
  checkKinds("explorateur", "estimate", "measured");
  check(evalJs(`document.querySelector(".chart__data summary")?.textContent`) === "View data", "anglais : accès aux données du graphique");
  const enExplorer = evalJson(`JSON.stringify({
    lang: document.documentElement.lang,
    charts: document.querySelectorAll('figure.chart').length,
    chartBadges: [...document.querySelectorAll('figure.chart')].filter(f => f.querySelector('figcaption .badge')).length,
    title: document.querySelector('main h1')?.textContent,
  })`);
  check(enExplorer.lang === "en" && enExplorer.title === "Simulate a scenario", `anglais : explorateur traduit (${enExplorer.title}, lang=${enExplorer.lang})`);
  check(evalJs(`document.querySelectorAll('.toc').length`) === 0, "sommaire absent de l'explorateur");
  check(enExplorer.charts === 5 && enExplorer.chartBadges === 5, `anglais : ${enExplorer.chartBadges}/${enExplorer.charts} graphiques avec badge`);
  ab("open", URL_);
  wait(1500);
  checkLocale("en", "accueil");
  checkKinds("accueil", "estimate", "measured");
  check(evalJs(`document.querySelector("#suite-pqcost")?.textContent`) === "Our next experiments", "anglais : titre des expériences");
  const enHome = evalJson(`JSON.stringify({
    lang: document.documentElement.lang,
    pressed: document.querySelector('.lang button[aria-pressed=true]')?.dataset.lang,
    cells: document.querySelectorAll('.figures td').length,
    cellsWithBadge: [...document.querySelectorAll('.figures td')].filter(td => td.querySelector('.badge')).length,
    events: document.querySelectorAll('.timeline li.event').length,
    eventsWithClaim: [...document.querySelectorAll('.timeline li.event')].filter(e => e.querySelector('[class*=badge--claim]')).length,
    french: ['Relevé du', 'Ce qui vient ensuite', 'Prochaine étape', 'voir la fiche', 'date ouverte', 'échéance annoncée', 'Entrées d', 'Mesures concernées', 'à vérifier'].filter(w => document.querySelector('main').innerText.includes(w) || document.querySelector('.toc')?.textContent.includes(w)),
  })`);
  ab("open", `${URL_}#/validation`);
  wait(1200);
  checkLocale("en", "validation");
  checkKinds("validation", "estimate", "measured");
  const enVal = evalJs(`document.querySelector('main').innerText`);
  const frVal = ["Ce que montre", "Limite.", "Lire cette page", "sans comparaison", "aucune valeur publiée"].filter((w) => enVal.includes(w));
  check(frVal.length === 0 && enVal.includes("What this table shows"), `anglais : page de validation traduite${frVal.length ? ` (${frVal.join(", ")})` : ""}`);
  ab("open", URL_);
  wait(1500);
  check(enHome.lang === "en" && enHome.pressed === "en", `anglais : choix conservé au rechargement (lang=${enHome.lang})`);
  check(enHome.cells > 0 && enHome.cells === enHome.cellsWithBadge, `anglais : ${enHome.cellsWithBadge}/${enHome.cells} cellules chiffrées avec badge`);
  check(enHome.events > 0 && enHome.events === enHome.eventsWithClaim, `anglais : ${enHome.eventsWithClaim}/${enHome.events} étapes avec statut`);
  check(enHome.french.length === 0, `anglais : aucun texte français repéré${enHome.french.length ? ` (${enHome.french.join(", ")})` : ""}`);
  evalJs(`document.querySelector('.lang button[data-lang=fr]').click(); "ok"`);
  wait(500);
  checkLocale("fr", "accueil");
  checkKinds("accueil", "estimation", "mesuré");
  check(evalJs(`document.querySelector("#suite-pqcost")?.textContent`) === "Nos prochaines expériences", "français : titre des expériences");
  const back = evalJs(`document.documentElement.lang + "|" + document.querySelector('#hero-title').textContent`);
  check(back.startsWith("fr|Où en sont les blockchains"), `retour au français : ${back.slice(0, 40)}`);

  // ---- errors and hosts ----
  checkQuiet("sur la suite du parcours");
} finally {
  try {
    ab("close");
  } catch {}
  server.kill();
}

if (failures.length > 0) {
  console.error(`\n${failures.length} contrôle(s) en échec`);
  process.exit(1);
}
console.log("\ntous les contrôles du rendu passent");
