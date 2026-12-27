// Home page: the state of the protocols (FR-15 to FR-18, FR-72). The dated
// summary first, then the next steps, the networks compared, Solana in detail
// with the replay, the dated timeline, the model figures that size each change
// (folded), and the method. No number is computed here.

import { sizeBar } from "../size-bar";
import { externalLink, h } from "../dom";
import { fieldLabel, showField, traceFor } from "../fields";
import { formatBytes, formatDate, formatDecimal, formatInt, formatSince } from "../format";
import { dict, pick, tr } from "../i18n";
import {
  CHAIN_TEXT,
  chainRows,
  citing,
  elsewhere,
  furthest,
  inputs,
  LEVEL_TEXT,
  LEVELS,
  matrix,
  overdue,
  researchQuestions,
  SURFACE_TEXT,
  SURFACES,
  timeline,
  timelineChains,
  today,
} from "../home-model";
import type { QuestionStatus, ResearchQuestion } from "../home-model";
import { pointer } from "../json";
import { estimateBadge, mergeTraces, CLAIM_TEXT, NATURES, natureHelp, natureLabel, PROVENANCE_HELP, PROVENANCE_LABEL, renderBadge, renderClaim } from "../provenance";
import { performancePage } from "../measured-model";
import { percent, replayTrace, sampleBadge, variantBadge, variantLabel } from "../replay-model";
import type { Level, Measure, ProtocolState, Provenance, ReplayResult, Showcase, Step, TimelineEvent } from "../types";

// Order of the figures: from what is live today to what is still open.
const SHOWCASE_ORDER = ["tx-limits", "key-transport", "account-migration", "quorum-certificate"];

const chainName = (c: string) => CHAIN_TEXT[c] ?? c;

function actorName(e: TimelineEvent): string {
  if (e.actor === "Neuf développeurs Bitcoin, à titre individuel") {
    return tr(e.actor, "Nine Bitcoin developers acting in a personal capacity");
  }
  return e.actor ?? chainName(e.chain);
}

/** Section label: mono text after the site's square mark. */
const tag = (text: string) => h("p", { class: "tag" }, text);

/** Two-tone heading: the second part in the softer ink. */
function heading(id: string, strong: string, soft: string): HTMLElement {
  return h("h2", { id, class: "display" }, strong, " ", h("span", { class: "soft" }, soft));
}

/** Four steps, research to production, filled up to the level reached. */
function ladder(top: Level | null): HTMLElement {
  const steps = [...LEVELS].reverse();
  const reached = top === null ? -1 : steps.indexOf(top);
  return h(
    "ol",
    { class: "ladder", "aria-label": `${tr("Niveau atteint : ", "Level reached: ")}${top === null ? tr("aucun", "none") : LEVEL_TEXT[top]}` },
    ...steps.map((l, i) => h("li", { class: i <= reached ? `ladder__step ladder__step--on ladder__step--${top}` : "ladder__step", "aria-hidden": "true" }, LEVEL_TEXT[l])),
  );
}

/** One record of the survey: level and date in the margin, then the claim,
 * its status and sources, and the model figures that quantify it. */
function measureEntry(m: Measure, state: ProtocolState): HTMLElement {
  const figures = m.showcases
    .map((id) => state.showcases[id])
    .filter((s): s is Showcase => s !== undefined);
  return h(
    "article",
    { class: `measure measure--${m.gap ? "gap" : m.level}`, id: `m-${m.id}` },
    h(
      "p",
      { class: "measure__margin" },
      h("span", { class: `level level--${m.level}` }, m.gap ? tr("Lacune", "Gap") : LEVEL_TEXT[m.level]),
      m.since === undefined ? null : h("time", { datetime: m.since }, formatSince(m.since)),
    ),
    h("h4", null, title(m)),
    h("p", { class: "measure__summary" }, pick(m.summary, m.summary_en)),
    h("p", { class: "measure__meta" }, renderClaim(m.status, m.sources, m.retrieved)),
    figures.length === 0
      ? null
      : h(
          "p",
          { class: "measure__figures" },
          tr("Chiffré : ", "Quantified: "),
          ...figures.flatMap((s, i) => [i > 0 ? " · " : "", h("a", { href: `#fig-${s.id}` }, pick(s.title, s.title_en))]),
        ),
  );
}

/** The page opens on its answer: the dated summary, each sentence tied to
 * its measure. The deadlines follow in the next section. The
 * primer on signatures and a short lexicon wait behind a disclosure. */
function hero(state: ProtocolState): HTMLElement {
  const syn = state.synthesis;
  const byId = new Map(state.measures.map((m) => [m.id, m]));
  const sentences = syn.sentences.map((x) => {
    // One link per sentence, to its main measure; that record cites the rest.
    const m = byId.get(x.measures[0] ?? "");
    return h(
      "li",
      null,
      pick(x.text, x.text_en),
      " ",
      m === undefined ? null : h("a", { class: "synthesis__ref", href: `#m-${m.id}`, "aria-label": `${tr("Voir la fiche", "See the record")} : ${title(m)}` }, tr("voir la fiche", "see the record")),
    );
  });
  // A report's masthead: the Acropolis as a band under the title, then the
  // dated abstract on the page ground, where it reads at length.
  return h(
    "section",
    { id: "haut", class: "hero", "aria-labelledby": "hero-title" },
    h(
      "div",
      { class: "hero__banner" },
      h(
        "div",
        { class: "hero__copy" },
        h("p", { class: "kicker" }, h("time", { datetime: state.meta.retrieved }, surveyOf(state))),
        h("h1", { id: "hero-title", class: "display display--hero", tabindex: "-1" }, pick(syn.question, syn.question_en)),
        h(
          "p",
          { class: "hero__scope" },
          tr(
            "Un projet de recherche ouvert : un modèle de coûts, un banc de mesures sur de vrais schémas et un relevé daté des réseaux.",
            "An open research project: a cost model, a benchmark on real schemes and a dated survey of the networks.",
          ),
        ),
      ),
    ),
    h(
      "div",
      { class: "hero__abstract" },
      h("h2", { class: "abstract__title" }, tr("Résumé", "Abstract")),
      h("ul", { class: "synthesis" }, ...sentences),
      h(
        "p",
        { class: "actions" },
        h("a", { class: "button button--solid", href: "#ailleurs" }, tr("Comparer les réseaux", "Compare the networks")),
        h("a", { class: "button button--ghost", href: "#solana" }, tr("Solana en détail", "Solana in detail")),
        h("a", { class: "actions__link", href: "#suite" }, tr("Échéances", "Deadlines")),
      ),
      primer(),
    ),
  );
}

const QUESTION_TEXT: Readonly<Record<ResearchQuestion["id"], readonly [string, string]>> = {
  rq1: ["À partir de quelle taille de comité et de quel débit chaque schéma post-quantique sature-t-il le réseau, le disque ou le processeur ?", "From what committee size and throughput does each post-quantum scheme saturate the network, the disk or the CPU?"],
  rq2: ["Quelle part des transactions Solana réelles dépasserait 1 232 ou 4 096 octets avec Falcon ou ML-DSA ?", "What share of real Solana transactions would exceed 1,232 or 4,096 bytes with Falcon or ML-DSA?"],
  rq3: ["Quels coûts réels (taille agrégée, temps d'agrégation et de vérification) pour chaque famille d'agrégation ?", "What real costs (aggregate size, aggregation and verification time) for each aggregation family?"],
  rq4: ["Les valeurs des publications se reproduisent-elles sur notre banc, et sinon pourquoi ?", "Do the published values reproduce on our bench, and if not, why?"],
  rq5: ["Quel effet un certificat post-quantique a-t-il sur la latence de finalité, selon la famille de signature ?", "What does a post-quantum certificate do to finality latency, by signature family?"],
  rq6: ["Quelles mesures post-quantiques sont déjà déployées, et lesquelles restent à mettre en place, pour chaque surface exposée ?", "Which post-quantum measures are already deployed, and which remain to be put in place, for each exposed surface?"],
};

const QUESTION_STATUS_TEXT: Readonly<Record<QuestionStatus, string>> = dict({
  measured: ["Mesurée", "Measured"],
  modeled: ["Modélisée", "Modeled"],
  surveyed: ["Relevée", "Surveyed"],
  partial: ["Partielle", "Partial"],
  planned: ["Prévue", "Planned"],
  open: ["Ouverte", "Open"],
});

/** Answer, method and evidence of one question. Numbers come from the data. */
function questionDetail(q: ResearchQuestion, state: ProtocolState, replay: ReplayResult | null): { answer: Array<Node | string>; method: string; href: string; where: string } {
  switch (q.id) {
    case "rq1":
      return {
        answer: [tr("Le modèle donne, pour chaque schéma, le débit à partir duquel le réseau, le disque ou le processeur sature, et la ressource qui cède la première. La taille du comité n'entre pour l'instant que dans la taille du certificat de quorum, pas dans cette frontière. Les entrées marquées « hypothèse » restent à confirmer.", "For each scheme, the model gives the throughput at which the network, the disk or the CPU saturates, and which resource gives way first. Committee size so far only enters the quorum certificate size, not this frontier. Inputs marked “assumption” remain to be confirmed.")],
        method: tr("Modèle de coûts", "Cost model"),
        href: "#/explorateur",
        where: tr("Simuler un scénario", "Simulate a scenario"),
      };
    case "rq2": {
      const mldsa = replay === null ? undefined : findVariant(replay, "ml-dsa-44", "registered");
      const falcon = replay === null ? undefined : findVariant(replay, "falcon-512", "registered");
      return {
        answer:
          replay === null || mldsa === undefined
            ? [tr("Pas encore de rejeu publié.", "No replay published yet.")]
            : [
                tr(
                  `Avec ML-DSA-44 et une clé enregistrée, ${pct(mldsa.all.over_legacy_permyriad)} des ${formatInt(replay.transactions)} transactions rejouées dépasseraient 1 232 octets, et ${pct(mldsa.all.over_v1_permyriad)} aussi 4 096 octets. `,
                  `With ML-DSA-44 and a registered key, ${pct(mldsa.all.over_legacy_permyriad)} of the ${formatInt(replay.transactions)} replayed transactions would exceed 1,232 bytes, and ${pct(mldsa.all.over_v1_permyriad)} also 4,096 bytes. `,
                ),
                falcon === undefined
                  ? ""
                  : tr(
                      `Avec Falcon-512 : ${pct(falcon.all.over_legacy_permyriad)} et ${pct(falcon.all.over_v1_permyriad)}. `,
                      `With Falcon-512: ${pct(falcon.all.over_legacy_permyriad)} and ${pct(falcon.all.over_v1_permyriad)}. `,
                    ),
                renderBadge(estimateBadge(replayTrace(replay))),
              ],
        method: tr("Rejeu de transactions du réseau principal", "Replay of mainnet transactions"),
        // The replay block exists only when a replay is published.
        href: replay === null ? "#solana" : "#reel",
        where: replay === null ? tr("Solana en détail", "Solana in detail") : tr("Le rejeu", "The replay"),
      };
    }
    case "rq3": {
      const oneMachine = state.steps.find((x) => x.id === "second-machine")?.status !== "available";
      return {
        answer: [
          q.status !== "measured"
            ? tr("Pas encore mesuré.", "Not measured yet.")
            : oneMachine
              ? tr("Tailles et temps mesurés pour chaque construction du banc, sur une seule machine pour l'instant. Le modèle sert de repère quand il en a un ; sinon, la mesure est seule.", "Sizes and times measured for each construction on the bench, on a single machine so far. The model is the reference where it has one; otherwise the measurement stands alone.")
              : tr("Tailles et temps mesurés pour chaque construction du banc. Le modèle sert de repère quand il en a un ; sinon, la mesure est seule.", "Sizes and times measured for each construction on the bench. The model is the reference where it has one; otherwise the measurement stands alone."),
        ],
        method: tr("Banc d'agrégation", "Aggregation bench"),
        href: "#/validation",
        where: tr("Vérifier les mesures", "Check the measures"),
      };
    }
    case "rq4":
      return {
        answer: [
          q.status === "measured"
            ? tr("Mesuré sur plusieurs machines ; les écarts à la publication sont affichés, avec les causes identifiées.", "Measured on several machines; gaps to the publication are shown, with the causes identified.")
            : tr("Mesuré sur une seule machine ; les écarts à la publication sont affichés, avec les causes identifiées. Une seconde machine reste à faire.", "Measured on a single machine; gaps to the publication are shown, with the causes identified. A second machine remains to be done."),
        ],
        method: tr("Banc de signatures", "Signature bench"),
        href: "#/validation",
        where: tr("Vérifier les mesures", "Check the measures"),
      };
    case "rq5": {
      const listed = state.steps.some((x) => x.id === "finality-latency");
      const answer = {
        measured: tr("Résultats du simulateur disponibles.", "Simulator results available."),
        planned: tr("Pas encore traité : le simulateur de consensus est prévu.", "Not addressed yet: the consensus simulator is planned."),
      } as Partial<Record<QuestionStatus, string>>;
      return {
        answer: [answer[q.status] ?? tr("Pas encore traité, ni planifié.", "Not addressed, nor planned yet.")],
        method: tr("Simulateur de consensus", "Consensus simulator"),
        href: listed ? "#etape-finality-latency" : "#suite-pqcost",
        where: tr("Nos prochaines expériences", "Our next experiments"),
      };
    }
    case "rq6": {
      // The author's dated, reviewed sentences, not a count: a count of
      // "measures in production" would mix a preparation (a larger
      // transaction), a demonstration and a protection.
      return {
        answer: [
          h("a", { href: "#haut" }, tr("Le résumé daté", "The dated abstract")),
          tr(" en tête de page répond à cette question, phrase par phrase avec sa fiche. Le détail suit par réseau, puis surface par surface pour Solana, chaque mesure avec son niveau et ses sources.", " at the top of the page answers this question, each sentence with its record. The detail follows by network, then surface by surface for Solana, each measure with its level and sources."),
        ],
        method: tr(`Relevé daté des annonces et de leurs sources (${formatDate(state.meta.retrieved)})`, `Dated survey of announcements and their sources (${formatDate(state.meta.retrieved)})`),
        href: "#ailleurs",
        where: tr("Comparer les réseaux", "Compare the networks"),
      };
    }
  }
}

/** The research questions of PRD §5: what is asked, how far it is answered,
 * by which method, and where the evidence is. */
function questionsSection(state: ProtocolState, replay: ReplayResult | null): HTMLElement {
  const items = researchQuestions(state, replay !== null).map((q) => {
    const d = questionDetail(q, state, replay);
    const [fr, en] = QUESTION_TEXT[q.id];
    return h(
      "li",
      { id: q.id, class: `question-row question-row--${q.status}` },
      h("p", { class: "question-row__id" }, q.id.toUpperCase()),
      h("h3", { class: "question-row__ask" }, tr(fr, en)),
      h("p", { class: "question-row__status" }, h("span", { class: `qstatus qstatus--${q.status}` }, QUESTION_STATUS_TEXT[q.status])),
      h("p", { class: "question-row__answer" }, ...d.answer),
      h("p", { class: "question-row__method" }, d.method, " · ", h("a", { href: d.href }, d.where)),
    );
  });
  return h(
    "section",
    { id: "questions", class: "band", "aria-labelledby": "questions-title" },
    tag(tr("Questions de recherche", "Research questions")),
    heading("questions-title", tr("Six questions,", "Six questions,"), tr("et où en sont les réponses", "and how far the answers go")),
    h(
      "p",
      { class: "intro" },
      tr(
        "Chaque question vient du cahier des charges du projet. Le statut se lit dans les données publiées, sauf pour RQ1 qui dépend du modèle : une question n'est « mesurée » que si un rejeu ou un banc la couvre, « relevée » que si un relevé daté la couvre.",
        "Each question comes from the project's specification. The status is read off the published data, except RQ1, which depends on the model: a question is “measured” only when a replay or a bench covers it, “surveyed” only when a dated survey covers it.",
      ),
    ),
    h("ol", { class: "questions" }, ...items),
  );
}

const sourceLinks = (sources: ProtocolState["measures"][number]["sources"]): Array<Node | string> =>
  sources.flatMap((s, i) => {
    const label = pick(s.label, s.label_en);
    return [i > 0 ? " · " : "", s.url === undefined ? label : externalLink(s.url, label)];
  });

/** The primer for a newcomer, and the words the page uses. */
function primer(): HTMLElement {
  const terms: Array<[string, string, string, string]> = [
    ["Signature", "Signature", "preuve, vérifiable par tous, qu'une transaction ou un vote a été autorisé par le détenteur d'une clé.", "proof, checkable by anyone, that a transaction or a vote was authorized by the holder of a key."],
    ["Réseau principal (mainnet)", "Main network (mainnet)", "le réseau où circulent les vrais fonds ; une mesure n'y protège quelqu'un qu'une fois activée.", "the network where real funds move; a measure protects anyone there only once activated."],
    ["Réseau d'essai (testnet) ou prototype", "Test network (testnet) or prototype", "un réseau sans valeur réelle, pour essayer un changement avant de l'activer.", "a network without real value, to try a change before activating it."],
    ["Consensus", "Consensus", "la façon dont les validateurs s'accordent sur les blocs ; leurs votes sont eux aussi signés.", "how validators agree on blocks; their votes are signed too."],
  ];
  return h(
    "details",
    { class: "primer" },
    h("summary", null, tr("Pourquoi les signatures, et pourquoi le quantique ?", "Why signatures, and why quantum?")),
    h(
      "p",
      null,
      tr(
        "Une signature numérique permet au réseau de vérifier qu'une transaction a bien été autorisée. Un ordinateur quantique suffisamment puissant pourrait un jour permettre de falsifier certaines de ces signatures. Les réseaux préparent donc des signatures dites post-quantiques, plus volumineuses.",
        "A digital signature lets the network check that a transaction was really authorized. A powerful enough quantum computer could one day make it possible to forge some of these signatures. Networks are therefore preparing so-called post-quantum signatures, which are larger.",
      ),
    ),
    h("dl", { class: "lexicon" }, ...terms.flatMap(([fr, en, dfr, den]) => [h("dt", null, h("dfn", null, tr(fr, en))), h("dd", null, tr(dfr, den))])),
  );
}

const title = (x: { title: string; title_en: string }) => pick(x.title, x.title_en);
const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const surveyOf = (state: ProtocolState) => `${tr("Relevé du", "Survey of")} ${formatDate(state.meta.retrieved)}`;

/** When a deadline falls, at the precision of its source: "le 31 mars
 * 2027", "fin mars 2027", "fin 2028". */
function deadlineWhen(date: string): string {
  const d = formatDate(date);
  return date.length === 10 ? tr(`le ${d}`, d) : tr(`fin ${d}`, `the end of ${d}`);
}

function eventDate(e: TimelineEvent): string {
  if (e.kind === "done") return formatDate(e.date);
  return tr(`d'ici ${deadlineWhen(e.date)}`, `by ${deadlineWhen(e.date)}`);
}

function eventLine(e: TimelineEvent): HTMLElement {
  return h(
    "li",
    { class: `event event--${e.kind}`, "data-chain": e.chain },
    h("time", { datetime: e.date }, eventDate(e)),
    h(
      "div",
      null,
      h(
        "p",
        { class: "event__chain" },
        chainName(e.chain),
        e.actor === undefined ? null : ` · ${actorName(e)}`,
        e.kind === "target" ? h("span", { class: "event__kind" }, tr(" · échéance annoncée", " · announced deadline")) : null,
        overdue(e, today()) ? h("strong", { class: "overdue" }, tr(" · échéance passée, activation à vérifier", " · deadline passed, activation to be checked")) : null,
      ),
      h("p", { class: "event__title" }, title(e)),
      e.kind === "target" && e.done_when !== undefined
        ? h("p", { class: "event__done-when" }, tr("À constater : ", "To be observed: "), pick(e.done_when, e.done_when_en))
        : null,
      h(
        "p",
        { class: "event__meta" },
        renderClaim(e.status, e.sources, e.retrieved),
        e.measures[0] === undefined ? null : h("a", { href: `#m-${e.measures[0]}`, class: "event__link" }, tr("voir la mesure", "see the measure")),
      ),
    ),
  );
}

const STEP_TEXT: Readonly<Record<Step["status"], string>> = dict({
  available: ["Mesures disponibles", "Measures available"],
  planned: ["Prévu", "Planned"],
  open: ["À arbitrer", "To be decided"],
});

/** The project's own next experiments. */
function stepsTable(state: ProtocolState): HTMLElement {
  const cols = [tr("Question", "Question"), tr("Statut", "Status"), tr("Date", "Date"), tr("Où vérifier", "Where to check")] as const;
  const rows = state.steps.map((x) =>
    h(
      "tr",
      { id: `etape-${x.id}` },
      h("td", { "data-label": cols[0] }, pick(x.question, x.question_en)),
      h(
        "td",
        { "data-label": cols[1] },
        h("span", { class: `step step--${x.status}` }, STEP_TEXT[x.status]),
        h("br"),
        x.reviewed === undefined
          ? h("span", { class: "chip chip--dashed" }, tr("statut à confirmer par l'auteur", "status to be confirmed by the author"))
          : h("span", { class: "measure__meta" }, `${tr("relu par l'auteur le", "reviewed by the author on")} ${formatDate(x.reviewed)}`),
      ),
      // A published step is dated by its measurements, a planned one by its target.
      h(
        "td",
        { "data-label": cols[2] },
        x.date === undefined ? tr("date ouverte", "open date") : x.status === "available" ? `${tr("mesures du", "measured on")} ${formatDate(x.date)}` : formatDate(x.date),
      ),
      h("td", { "data-label": cols[3] }, ...sourceLinks(x.refs)),
    ),
  );
  return h(
    "div",
    { class: "table-wrap" },
    h("table", { class: "elsewhere steps" }, h("thead", null, h("tr", null, ...cols.map((t) => h("th", { scope: "col" }, t)))), h("tbody", null, ...rows)),
  );
}

/** "What comes next": the networks' commitments, then the project's own next
 * experiments, kept apart so that an announced date is never read as one of
 * the author's plans, nor the reverse. */
function nextSection(state: ProtocolState): HTMLElement {
  const now = today();
  const cols = [tr("Qui", "Who"), tr("Étape annoncée", "Announced step"), tr("Échéance", "Deadline"), tr("Ce qu'il faudra constater", "What must be observed"), tr("Source", "Source")] as const;
  const rows = timeline(state).targets.map((e) =>
    h(
      "tr",
      { "data-chain": e.chain },
      h("td", { "data-label": cols[0] }, h("strong", null, actorName(e)), h("br"), h("span", { class: "chain" }, chainName(e.chain))),
      h("td", { "data-label": cols[1] }, e.measures[0] === undefined ? title(e) : h("a", { href: `#m-${e.measures[0]}` }, title(e))),
      h(
        "td",
        { "data-label": cols[2] },
        h("time", { datetime: e.date }, capital(eventDate(e))),
        overdue(e, now) ? h("p", { class: "overdue" }, tr("Échéance passée, activation à vérifier.", "Deadline passed, activation to be checked.")) : null,
      ),
      h("td", { "data-label": cols[3] }, e.done_when === undefined ? "—" : pick(e.done_when, e.done_when_en)),
      h("td", { "data-label": cols[4] }, renderClaim(e.status, e.sources, e.retrieved), " ", ...sourceLinks(e.sources)),
    ),
  );
  return h(
    "section",
    { id: "suite", class: "band", "aria-labelledby": "suite-title" },
    tag(tr("Ce qui vient ensuite", "What comes next")),
    heading("suite-title", tr("Les prochaines étapes,", "The next steps,"), tr("et comment savoir qu'elles sont franchies", "and how to tell they are reached")),
    h("h3", { id: "suite-reseaux" }, tr("Engagements des réseaux", "Networks' commitments")),
    h(
      "p",
      { class: "intro" },
      tr(
        "Des dates que les projets se sont fixées. Elles restent des annonces tant que l'activation n'a pas été constatée sur le réseau principal ; une échéance dépassée est revue dans sa source avant de changer de statut.",
        "Dates the projects have set themselves. They remain announcements until the activation is observed on the main network; a passed deadline is checked again in its source before its status changes.",
      ),
    ),
    h(
      "div",
      { class: "table-wrap" },
      h("table", { class: "elsewhere next" }, h("thead", null, h("tr", null, ...cols.map((t) => h("th", { scope: "col" }, t)))), h("tbody", null, ...rows)),
    ),
    h("h3", { id: "suite-pqcost" }, tr("Nos prochaines expériences", "Our next experiments")),
    h(
      "p",
      { class: "intro" },
      tr(
        "Ce que ce projet de recherche mesure ou modélise ensuite. Ce sont les plans de l'auteur, pas des engagements des réseaux.",
        "What this research project measures or models next. These are the author's plans, not commitments of the networks.",
      ),
    ),
    stepsTable(state),
  );
}

/** The answer to "where does Solana stand?", read off the state: what is live
 * on mainnet (each with its sourced summary), what is built but not
 * activated, and what the replay shows. Its next deadline is in the comparison; details follow in the
 * matrix, then the replay. */
function solanaAnswer(state: ProtocolState, replay: ReplayResult | null): HTMLElement {
  const solana = state.measures.filter((m) => m.chain === "solana" && !m.gap);
  const live = solana
    .filter((m) => m.level === "production" && m.surface !== "standards")
    .sort((a, b) => (b.since ?? "").localeCompare(a.since ?? ""));
  const built = [...new Set(solana.filter((m) => m.level === "implemented").map((m) => SURFACE_TEXT[m.surface].toLowerCase()))];
  const row = (label: string, ...body: Array<Node | string | null>) => [h("dt", null, label), h("dd", null, ...body)];
  return h(
    "dl",
    { class: "answer" },
    ...row(
      tr("Déjà actif sur le mainnet", "Already live on mainnet"),
      ...(live.length === 0
        ? [tr("Rien pour l'instant.", "Nothing yet.")]
        : live.flatMap((m) => [
            h("p", null, m.lead === undefined ? pick(m.summary, m.summary_en) : pick(m.lead, m.lead_en)),
            h(
              "p",
              { class: "answer__source" },
              h("a", { href: `#m-${m.id}` }, title(m)),
              m.since === undefined ? null : ` · ${formatSince(m.since)}`,
              " · ",
              renderClaim(m.status, m.sources, m.retrieved),
            ),
          ])),
    ),
    ...(built.length === 0
      ? []
      : row(
          tr("Implémenté, pas encore activé", "Implemented, not yet activated"),
          h("p", null, tr(`Dans les clients ou le cluster prototype d'Anza : ${built.join(", ")}.`, `In the clients or Anza's prototype cluster: ${built.join(", ")}.`)),
        )),
    ...(replay === null ? [] : row(tr("Avec des signatures post-quantiques", "With post-quantum signatures"), replayAnswer(replay))),
  );
}

function solanaSection(state: ProtocolState, replay: ReplayResult | null): HTMLElement {
  const m = matrix(state.measures, "solana");
  const since = (x: Measure) => x.since ?? "";
  const register = h(
    "div",
    { class: "register" },
    ...SURFACES.map((s) => {
      const row = m[s];
      const top = furthest(row);
      // Most advanced first, then most recent: the surface reads from what protects today.
      const entries = LEVELS.flatMap((l) => [...row[l]].sort((a, b) => since(b).localeCompare(since(a))));
      // A gap is a surface left uncovered, not a measure.
      const count = entries.filter((x) => !x.gap).length;
      return h(
        "section",
        { class: "register__surface", "aria-labelledby": `surface-${s}` },
        h(
          "header",
          { class: "register__head" },
          h("h3", { id: `surface-${s}` }, SURFACE_TEXT[s]),
          ladder(top),
          h("span", { class: `reach reach--${top ?? "none"}` }, top === null ? tr("rien de relevé", "nothing recorded") : `${tr("au plus : ", "at most: ")}${LEVEL_TEXT[top].toLowerCase()}`),
          h("span", { class: "register__count" }, `${count} ${tr(count > 1 ? "mesures" : "mesure", count === 1 ? "measure" : "measures")}`),
        ),
        entries.length === 0 ? h("p", { class: "none" }, tr("Aucune mesure relevée.", "No measure recorded.")) : h("div", { class: "register__entries" }, ...entries.map((x) => measureEntry(x, state))),
      );
    }),
  );
  return h(
    "section",
    { id: "solana", class: "band", "aria-labelledby": "solana-title" },
    tag(tr("Solana, en détail · RQ6, RQ2", "Solana, in detail · RQ6, RQ2")),
    heading("solana-title", tr("Un réseau en détail : Solana,", "One network in detail: Solana,"), tr("surface par surface", "surface by surface")),
    solanaAnswer(state, replay),
    h(
      "p",
      { class: "intro" },
      tr(
        "Le registre suit les quatre parties exposées du réseau, les « surfaces » identifiées par Anza (qui développe le client principal de Solana). Pour chacune, l'échelle indique le niveau le plus avancé, de la recherche à la production ; les mesures suivent, la plus avancée puis la plus récente d'abord, chacune avec son statut et ses sources.",
        "The register follows the four exposed parts of the network, the “surfaces” identified by Anza (which develops Solana's main client). For each, the scale shows the most advanced level, from research to production; the measures follow, most advanced then most recent first, each with its status and sources.",
      ),
    ),
    register,
    replay === null ? null : replayBlock(replay),
  );
}

function timelineSection(state: ProtocolState): HTMLElement {
  const { done, targets } = timeline(state);
  const list = h(
    "ol",
    { class: "timeline" },
    ...done.map(eventLine),
    h(
      "li",
      { class: "timeline__now", "aria-label": `${tr("Date du relevé : ", "Survey date: ")}${formatDate(state.meta.retrieved)}` },
      h("span", null, surveyOf(state)),
    ),
    ...targets.map(eventLine),
  );
  const chains = timelineChains(state);
  const buttons = ["all", ...chains].map((c) =>
    h("button", { type: "button", class: "filter", "data-chain": c, "aria-pressed": c === "all" ? "true" : "false" }, c === "all" ? tr("Toutes", "All") : chainName(c)),
  );
  const filters = h("div", { class: "filters", role: "group", "aria-label": tr("Filtrer par chaîne", "Filter by chain") }, ...buttons);
  filters.addEventListener("click", (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>("button.filter");
    if (b === null) return;
    const chain = b.dataset["chain"] ?? "all";
    for (const x of buttons) x.setAttribute("aria-pressed", String(x === b));
    for (const li of list.querySelectorAll<HTMLElement>("li.event")) li.hidden = chain !== "all" && li.dataset["chain"] !== chain;
  });
  return h(
    "section",
    { id: "chronologie", class: "band band--dark", "aria-labelledby": "chronologie-title" },
    tag(tr("Chronologie", "Timeline")),
    heading("chronologie-title", tr("Des annonces aux échéances,", "From announcements to deadlines,"), tr("daté et sourcé", "dated and sourced")),
    h(
      "p",
      { class: "intro" },
      tr(
        "Au-dessus du trait : ce qui s'est produit. En dessous : les dates que les projets se sont fixées, qui restent des annonces tant qu'elles ne sont pas tenues.",
        "Above the line: what has happened. Below it: the dates the projects have set themselves, which remain announcements until they are met.",
      ),
    ),
    // One chain needs no filter.
    ...(chains.length > 1 ? [filters] : []),
    list,
  );
}

function costComparison(sc: Showcase): HTMLElement {
  // A margin repeats the "fits" view, which already draws the limit and the
  // bytes over or under it; margins stay in the full table.
  const paths = sc.highlight.filter(path => !path.endsWith("/margin_bytes"));
  const selector = h("select", { id: `cost-${sc.id}` },
    ...paths.map(path => h("option", { value: path }, fieldLabel(path, sc.variants[0]?.result))));
  if (sc.id === "tx-limits") selector.value = "/tx/legacy/fits";
  if (sc.highlight.includes("/v1/duration_s")) selector.value = "/v1/duration_s";
  const source = h("div", { class: "cost-source" });
  const hint = h("p", { class: "cost-hint" });
  const metric = h("p", { class: "cost-current" });
  const rows = sc.variants.map(v => {
    const bar = sizeBar();
    const value = h("strong", { class: "value" });
    const explanation = h("small", null);
    const row = h("li", null, h("span", null, pick(v.label, v.label_en)), bar.track,
      h("div", { class: "cost-result" }, value, explanation));
    return { row, value, bar, explanation };
  });
  const update = () => {
    const path = selector.value;
    metric.textContent = fieldLabel(path, sc.variants[0]?.result);
    const values = sc.variants.map(v => pointer(v.result, path));
    const traces = sc.variants.flatMap(v => traceFor(v.result, path) ?? []);
    source.replaceChildren(renderBadge(estimateBadge(mergeTraces(traces))));
    // Compare total transaction lengths on one scale, including the packet
    // limit even when every transaction fits. Keep signed values in the labels.
    const packet = path.match(/^(.+)\/fits$/)?.[1];
    const limit = packet ? Number(pointer(sc.variants[0]!.result, `${packet}/limit_bytes`)) : 0;
    const sizes = sc.variants.map(v => {
      const n = pointer(v.result, packet ? "/tx/total_bytes" : path);
      return typeof n === "number" || typeof n === "bigint" ? Number(n) : null;
    });
    const maximum = Math.max(limit, ...sizes.map(n => n ?? 0));
    const scale = packet ? maximum * 1.04 : maximum;
    hint.textContent = packet
      ? tr(`Le trait marque la limite de ${formatBytes(limit)}. La partie verte tient dans le paquet. Le rouge montre les octets en trop.`,
           `The line marks the ${formatBytes(limit)} limit. Green fits in the packet. Red shows the excess bytes.`)
      : maximum > 0 ? tr("La barre la plus longue correspond à la valeur maximale affichée.", "The longest bar represents the largest value shown.") : "";
    hint.hidden = !hint.textContent;
    rows.forEach(({ row, value, bar, explanation }, i) => {
      const shown = showField(path, values[i], "compact");
      const size = sizes[i];
      row.className = `tone--${shown.tone}`;
      value.textContent = shown.text;
      bar.update(size ?? null, scale, packet ? limit : undefined);
      explanation.textContent = "";
      if (!packet || size == null) return;
      const n = limit - size;
      const amount = formatBytes(Math.abs(n));
      explanation.textContent = n < 0
        ? tr(`Dépassement de ${amount}`, `${amount} over the limit`)
        : n > 0 ? tr(`${amount} disponibles`, `${amount} remaining`) : tr("Limite atteinte", "Exactly at the limit");
    });
  };
  selector.addEventListener("change", update);
  update();
  return h("div", { class: "cost-chart" },
    h("div", { class: "cost-controls" },
      h("label", { for: selector.id }, tr("Comparer", "Compare")), selector, source),
    h("div", { "aria-live": "polite", "aria-atomic": "true" },
      metric, h("ul", { class: "cost-rows" }, ...rows.map(r => r.row)), hint));
}

function costTable(sc: Showcase): HTMLElement {
  const transpose = sc.kind === "migration";
  const label = (v: Showcase["variants"][number]) => pick(v.label, v.label_en);
  const fields = sc.highlight.map(p => fieldLabel(p, sc.variants[0]?.result));
  const variants = sc.variants.map(label);
  const columns = transpose ? variants : fields;
  const rows = transpose ? fields : variants;
  const corner = transpose ? tr("Indicateur", "Metric") : tr("Variante", "Variant");
  const head = h("tr", null, h("th", { scope: "col" }, corner),
    ...columns.map(text => h("th", { scope: "col" }, text)));
  const body = rows.map((text, i) => h("tr", null, h("th", { scope: "row" }, text),
    ...columns.map((column, j) => {
      const v = sc.variants[transpose ? j : i]!;
      const path = sc.highlight[transpose ? i : j]!;
      const shown = showField(path, pointer(v.result, path), "compact");
      const trace = traceFor(v.result, path);
      return h("td", { "data-label": column, class: `tone--${shown.tone}` },
        h("span", { class: "value" }, shown.text),
        trace === undefined ? null : renderBadge(estimateBadge(trace)));
    })));
  return h("details", { class: "cost-details" },
    h("summary", null, tr("Tableau complet et sources", "Full table and sources")),
    h("table", { class: "figures", "aria-label": title(sc) }, h("thead", null, head), h("tbody", null, ...body)));
}

function showcaseBlock(sc: Showcase, state: ProtocolState): HTMLElement {
  const ins = inputs(sc);
  const measures = citing(state, sc.id);
  // Folded: the question is the summary, the figures open on demand.
  return h(
    "details",
    { class: "figure-block", id: `fig-${sc.id}` },
    h("summary", null, h("span", { class: "question" }, pick(sc.question, sc.question_en)), h("span", { class: "figure-block__title" }, title(sc))),
    ins.length === 0 ? null : h("p", { class: "inputs" }, tr("Entrées d'illustration (saisies, ce ne sont pas des paramètres) : ", "Illustrative inputs (entered, not parameters): "), ins.join(" · "), "."),
    costComparison(sc),
    costTable(sc),
    h(
      "p",
      { class: "measure__figures" },
      tr("Mesures concernées : ", "Measures concerned: "),
      ...measures.flatMap((m, i) => [i > 0 ? " · " : "", h("a", { href: `#m-${m.id}` }, `${chainName(m.chain)} — ${title(m)}`)]),
    ),
  );
}

function figuresSection(state: ProtocolState): HTMLElement {
  const ids = [...SHOWCASE_ORDER, ...Object.keys(state.showcases).filter((id) => !SHOWCASE_ORDER.includes(id))];
  const shown = ids.map((id) => state.showcases[id]).filter((s): s is Showcase => s !== undefined);
  return h(
    "section",
    { id: "chiffres", class: "band", "aria-labelledby": "chiffres-title" },
    tag(tr("Chiffré par le modèle · RQ1", "Quantified by the model · RQ1")),
    heading("chiffres-title", tr("Ce que chaque évolution change,", "What each change costs,"), tr("en octets et en transactions", "in bytes and transactions")),
    h(
      "p",
      { class: "intro" },
      tr(
        "Ouvrez une question, puis choisissez un indicateur pour comparer les variantes. Le badge résume les sources du calcul ; pour un scénario libre, utilisez le simulateur.",
        "Open a question, then pick a metric to compare variants. The badge summarizes the sources for the comparison; for a scenario of your own, use the simulator.",
      ),
    ),
    ...shown.map((s) => showcaseBlock(s, state)),
  );
}

function elsewhereIntro(state: ProtocolState): string {
  const pending = elsewhere(state).filter((m) => m.status === "to_verify");
  if (pending.length === 0) return tr("Toutes les affirmations ont été relues dans leur source primaire.", "Every claim has been read in its primary source.");
  const plural = pending.length > 1 ? "s" : "";
  const list = pending.map((m) => `${chainName(m.chain)}, ${title(m)}`);
  return tr(
    `Relu dans les annonces et notes de version des projets, sauf ${pending.length} mesure${plural} encore « à vérifier » : ${list.join(tr(" ; ", " ; "))}.`,
    `Read in the projects' announcements and release notes, except ${pending.length} measure${plural} still “to verify”: ${list.join("; ")}.`,
  );
}

/** "One network, one row": the level reached on a four-step ladder, what
 * it is reached for, and the next announced step. */
function comparison(state: ProtocolState): HTMLElement {
  const cols = [tr("Réseau", "Network"), tr("Niveau atteint", "Level reached"), tr("Atteint pour", "Reached for"), tr("Prochaine étape annoncée", "Next announced step")] as const;
  const rows = chainRows(state).map((r) => {
    return h(
      "tr",
      { "data-chain": r.chain },
      h("th", { scope: "row" }, chainName(r.chain)),
      h("td", { "data-label": cols[1] }, ladder(r.top), h("span", { class: "ladder__text" }, LEVEL_TEXT[r.top])),
      // The measures themselves, not just their surface: a larger transaction
      // in production prepares for new signatures, it protects nothing.
      h(
        "td",
        { "data-label": cols[2] },
        h(
          "ul",
          { class: "compare__reached" },
          ...r.reached.map((m) => h("li", null, h("a", { href: `#m-${m.id}` }, title(m)), " ", h("span", { class: "chain" }, SURFACE_TEXT[m.surface].toLowerCase()), " ", renderClaim(m.status, m.sources, m.retrieved))),
        ),
      ),
      h("td", { "data-label": cols[3] }, ...(r.next === undefined ? [h("span", { class: "none" }, tr("aucune échéance annoncée", "no deadline announced"))] : nextCell(r.next))),
    );
  });
  return h(
    "div",
    { class: "table-wrap" },
    h("table", { class: "compare" }, h("thead", null, h("tr", null, ...cols.map((t) => h("th", { scope: "col" }, t)))), h("tbody", null, ...rows)),
  );
}

function nextCell(e: TimelineEvent): Array<Node | string> {
  return [
    h("strong", null, capital(eventDate(e))),
    tr(" : ", ": "),
    title(e),
    ...(overdue(e, today()) ? [h("span", { class: "overdue" }, tr(" (échéance passée, activation à vérifier)", " (deadline passed, activation to be checked)"))] : []),
    " ",
    renderClaim(e.status, e.sources, e.retrieved),
  ];
}

function elsewhereSection(state: ProtocolState): HTMLElement | null {
  if (elsewhere(state).length === 0) return null;
  // Each row starts with what it concerns and how far it went, then the
  // measure itself; the status stays visible in the compact layout.
  const cols = [tr("Acteur", "Actor"), tr("Usage concerné", "What it concerns"), tr("Niveau atteint", "Level reached"), tr("Mesure", "Measure"), tr("Depuis", "Since"), tr("Statut", "Status")] as const;
  const rows = elsewhere(state).map((m) =>
    h(
      "tr",
      { id: `m-${m.id}` },
      h("td", { "data-label": cols[0] }, h("span", { class: "chain" }, chainName(m.chain))),
      h("td", { "data-label": cols[1] }, SURFACE_TEXT[m.surface]),
      h("td", { "data-label": cols[2] }, h("span", { class: `level level--${m.level}` }, LEVEL_TEXT[m.level])),
      h("td", { "data-label": cols[3] }, h("strong", null, title(m)), h("br"), h("span", { class: "measure__summary" }, pick(m.summary, m.summary_en))),
      h("td", { "data-label": cols[4] }, m.since === undefined ? "—" : formatDate(m.since)),
      h("td", { "data-label": cols[5] }, renderClaim(m.status, m.sources, m.retrieved)),
    ),
  );
  return h(
    "section",
    { id: "ailleurs", class: "band", "aria-labelledby": "ailleurs-title" },
    tag(tr("Normes et autres chaînes · RQ6", "Standards and other chains · RQ6")),
    heading("ailleurs-title", tr("Comparer les réseaux,", "Compare the networks,"), tr("et ce qu'en disent les normes", "and what the standards say")),
    h(
      "p",
      { class: "intro" },
      tr(
        "Une ligne par réseau, quatre paliers : recherche (l'équipe annonce y travailler), proposé (un texte public), implémenté (dans un prototype ou sur un réseau d'essai), en production (sur le réseau principal). Un réseau est « en production » dès qu'une mesure l'est, même pour un seul usage : la colonne suivante dit lequel. Comptes protégés ne veut pas dire consensus protégé.",
        "One row per network, four steps: research (the team says it works on it), proposed (a public text), implemented (in a prototype or on a test network), in production (on the main network). A network is “in production” as soon as one measure is, even for a single use: the next column says which. Protected accounts do not mean protected consensus.",
      ),
    ),
    comparison(state),
    // Folded: the rows above link into it, and opening an anchor unfolds it.
    h(
      "details",
      { id: "ailleurs-detail", class: "detail-fold" },
      h("summary", null, tr("Le détail, mesure par mesure", "The detail, measure by measure")),
      h("p", { class: "intro" }, elsewhereIntro(state)),
      h(
        "div",
        { class: "table-wrap" },
        h(
          "table",
          { class: "elsewhere" },
          h("thead", null, h("tr", null, ...cols.map((t) => h("th", { scope: "col" }, t)))),
          h("tbody", null, ...rows),
        ),
      ),
    ),
  );
}

const REPO_ROOT = "https://github.com/noegng/quantum-atlas";
const REPO_BLOB = `${REPO_ROOT}/blob/main/`;
const REPO_TREE = `${REPO_ROOT}/tree/main/`;

/** Method: how to read the badges, inspect sources, and contribute. */
function methodSection(): HTMLElement {
  const items = (Object.keys(PROVENANCE_HELP) as Provenance[]).map((p) =>
    h("li", null, h("span", { class: `chip badge--${p}` }, PROVENANCE_LABEL[p]), h("span", null, PROVENANCE_HELP[p])),
  );
  const refs: Array<[string, string, string, string]> = [
    [`${REPO_TREE}params`, "params/", "Paramètres sourcés (TOML, unités, dates)", "Sourced parameters (TOML, units, dates)"],
    [`${REPO_TREE}crates`, "crates/", "Modèle unique en Rust compilé en WebAssembly", "Single Rust model compiled to WebAssembly"],
    [`${REPO_TREE}data/measured`, "data/measured/", "Sorties JSON reproductibles du banc de mesure", "Reproducible JSON benchmark outputs"],
    [performancePage(), tr("docs/FR/performance.md", "docs/performance.md"), "Registre des performances : machines, commandes, répétitions, limites et lacunes", "Performance registry: machines, commands, repetitions, limits and gaps"],
    [`${REPO_BLOB}docs/sources.md`, "docs/sources.md", "Bibliographie complète et liens primaires", "Full bibliography and primary links"],
  ];
  return h(
    "section",
    { id: "methode", class: "band", "aria-labelledby": "methode-title" },
    tag(tr("Méthode et contribution", "Method and contributing")),
    heading("methode-title", tr("Lire les badges,", "Reading the badges,"), tr("vérifier les sources et contribuer", "checking sources and contributing")),
    h(
      "ul",
      { class: "legend" },
      ...items,
      h("li", null, h("span", { class: "chip badge--input" }, PROVENANCE_LABEL.input), h("span", null, tr("valeur saisie, sans paramètre", "input value, no parameter"))),
      h("li", null, h("span", { class: "chip chip--dashed" }, `· ${CLAIM_TEXT.to_verify}`), h("span", null, tr("au moins un paramètre n'a pas encore été confirmé dans sa source primaire", "at least one parameter is not yet confirmed in its primary source"))),
      h(
        "li",
        null,
        h(
          "span",
          { class: "legend__pair" },
          h("span", { class: "chip badge--claim-read" }, CLAIM_TEXT.read),
          " ",
          h("span", { class: "chip chip--dashed badge--claim-to_verify" }, CLAIM_TEXT.to_verify),
        ),
        h("span", null, tr("affirmation relue dans la source primaire, ou connue par une source secondaire", "claim read in the primary source, or known from a secondary source")),
      ),
    ),
    h("p", { class: "intro" }, tr("Un badge qui commence par « estimation » signale un chiffre calculé. Sans ce mot, le chiffre est mesuré ou repris tel quel. Les quatre sortes de chiffres :", "A badge that starts with “estimate” marks a computed figure. Without that word, the figure is measured or quoted as is. The four kinds of figures:")),
    h("ul", { class: "legend" }, ...NATURES.map((n) => h("li", null, h("span", { class: "chip chip--nature" }, natureLabel(n)), h("span", null, natureHelp(n))))),
    h(
      "p",
      { class: "intro" },
      tr(
        "Un chiffre affiché porte la provenance la plus faible des paramètres dont il dépend. Aucun chiffre n'est écrit dans l'interface : tout vient du modèle, sans requête réseau externe.",
        "A displayed figure carries the weakest provenance of the parameters it depends on. No figure is written in the interface: everything comes from the model, with no external network requests.",
      ),
    ),
    h(
      "ul",
      { class: "method-sources" },
      ...refs.map(([url, code, fr, en]) =>
        h("li", null, externalLink(url, code), h("span", null, tr(fr, en))),
      ),
    ),
    h(
      "div",
      { class: "contribute-card" },
      h("h3", null, tr("Contribuer à Quantum Atlas", "Contribute to Quantum Atlas")),
      h(
        "p",
        null,
        tr(
          "Projet de recherche open source sous licence MIT (Rust, WebAssembly, TypeScript). Chaque chiffre et chaque mesure peuvent être audités et reproduits localement.",
          "Open-source research project under the MIT license (Rust, WebAssembly, TypeScript). Every figure and benchmark can be audited and reproduced locally.",
        ),
      ),
      h(
        "ul",
        { class: "contribute-list" },
        h("li", null, tr("Vérifier un paramètre marqué « à vérifier » contre sa source primaire.", "Verify a parameter marked “to verify” against its primary source.")),
        h("li", null, tr("Lancer le banc de mesure sur une autre architecture CPU (ex. Linux x86_64).", "Run the benchmark suite on another CPU architecture (e.g. Linux x86_64).")),
        h("li", null, tr("Améliorer l'accessibilité des graphiques, les exports ou le partage de scénarios.", "Improve chart accessibility, data exports or scenario sharing.")),
      ),
      h(
        "p",
        { class: "contribute-actions" },
        externalLink(`${REPO_BLOB}CONTRIBUTING.md`, tr("Guide de contribution", "Contributing guide")),
        externalLink(REPO_ROOT, tr("Dépôt GitHub", "GitHub repository")),
        externalLink(`${REPO_BLOB}docs/journal.md`, tr("Journal des décisions", "Decision journal")),
      ),
    ),
  );
}

const pct = (permyriad: number) => `${formatDecimal(percent(permyriad), 1)}${tr(" %", "%")}`;

function findVariant(r: ReplayResult, scheme: string, pk: "carried" | "registered") {
  return r.variants.find((v) => v.signature.length === 1 && v.signature[0]?.scheme === scheme && v.signature[0]?.pk === pk);
}

/** One sentence for the Solana answer, read off the replay. */
function replayAnswer(r: ReplayResult): Node {
  const falcon = findVariant(r, "falcon-512", "registered");
  const mldsa = findVariant(r, "ml-dsa-44", "registered");
  const n = formatInt(r.transactions);
  return h(
    "p",
    null,
    falcon === undefined || mldsa === undefined
      ? tr(`Rejeu de ${n} transactions réelles : voir le détail.`, `Replay of ${n} real transactions: see the detail.`)
      : tr(
          `Sur ${n} transactions réelles du réseau principal, avec ML-DSA-44 et une clé enregistrée, ${pct(mldsa.all.over_legacy_permyriad)} dépasseraient les 1 232 octets du format legacy, et ${pct(mldsa.all.over_v1_permyriad)} dépasseraient aussi les 4 096 octets du format v1. Avec Falcon-512 : ${pct(falcon.all.over_legacy_permyriad)} et ${pct(falcon.all.over_v1_permyriad)}. `,
          `Out of ${n} real mainnet transactions, with ML-DSA-44 and a registered key, ${pct(mldsa.all.over_legacy_permyriad)} would exceed the 1,232 bytes of the legacy format, and ${pct(mldsa.all.over_v1_permyriad)} would also exceed the 4,096 bytes of the v1 format. With Falcon-512: ${pct(falcon.all.over_legacy_permyriad)} and ${pct(falcon.all.over_v1_permyriad)}. `,
        ),
    h("a", { href: "#reel" }, tr("Le détail du rejeu", "The replay in detail")),
    " ",
    renderBadge(estimateBadge(replayTrace(r))),
  );
}

/** Signature counts: the common ones one by one, the long tail (each under
 * 1 % of the sample) as a single range. */
function signatureShares(r: ReplayResult): string {
  const common = r.by_signatures.filter((v) => v.permyriad >= 100);
  const tail = r.by_signatures.filter((v) => v.permyriad < 100);
  const parts = common.map((v) => `${v.value} ${tr("pour", "for")} ${pct(v.permyriad)}`);
  const first = tail[0];
  const last = tail[tail.length - 1];
  if (first !== undefined && last !== undefined) {
    // Sum of the core's rounded shares: display only, within 0.1 point.
    const rest = tail.reduce((n, v) => n + v.permyriad, 0);
    const range = first === last ? `${first.value}` : tr(`de ${first.value} à ${last.value}`, `${first.value} to ${last.value}`);
    parts.push(`${range} ${tr("pour", "for")} ${pct(rest)}`);
  }
  return parts.join(", ");
}

/** Compare the same limit across all variants. Counts and rounded shares
 * both come from the core, including for the non-vote subset. */
function replayChart(r: ReplayResult): HTMLElement {
  const v1 = h("input", { type: "radio", name: "replay-limit", value: "v1", checked: "" });
  const legacy = h("input", { type: "radio", name: "replay-limit", value: "legacy" });
  const hasVotes = r.by_category.some(c => c.value === "vote" && c.transactions > 0);
  const exclude = h("input", { type: "checkbox" });
  const controls = h("div", { class: "overflow-chart__controls" },
    h("div", { class: "overflow-chart__limits", role: "group", "aria-label": tr("Limite de taille", "Size limit") },
      h("label", null, v1, h("span", null, tr("v1 · 4 096 o", "v1 · 4,096 B"))),
      h("label", null, legacy, h("span", null, tr("Legacy / v0 · 1 232 o", "Legacy / v0 · 1,232 B")))),
    hasVotes && h("label", { class: "overflow-chart__votes" }, exclude, tr("Exclure les votes", "Exclude votes")));
  const description = h("p", { class: "overflow-chart__description" });
  const rows = r.variants.map((variant) => {
    const fill = h("span", { class: "overflow-chart__fill" });
    const verdict = h("span", { class: "overflow-verdict" });
    const share = h("strong", null);
    const count = h("small", null);
    const row = h("li", null,
      h("span", { class: "overflow-chart__label" }, variantLabel(variant.signature)),
      h("div", { class: "overflow-chart__track" }, fill, verdict),
      share, count);
    return { row, variant, fill, verdict, share, count };
  });
  const update = () => {
    const subset = exclude.checked ? "without_votes" : "all";
    const total = formatInt(r.variants[0]?.[subset].transactions ?? 0);
    description.textContent = v1.checked
      ? tr(`Sur ${total} transactions, quelle part dépasserait même la limite du format v1 ?`,
           `Of ${total} transactions, what share would exceed even the v1 limit?`)
      : tr(`Sur ${total} transactions, quelle part serait trop grande pour les formats legacy et v0 ?`,
           `Of ${total} transactions, what share would be too large for legacy and v0?`);
    for (const { variant, fill, verdict, share, count } of rows) {
      const sample = variant[subset];
      const exceeded = v1.checked ? sample.over_v1 : sample.over_legacy;
      const rate = v1.checked ? sample.over_v1_permyriad : sample.over_legacy_permyriad;
      fill.style.transform = `scaleX(${sample.transactions ? exceeded / sample.transactions : 0})`;
      // Rounding can display 100% even when a few transactions still fit.
      const allOver = sample.transactions > 0 && exceeded === sample.transactions;
      verdict.textContent = allOver
        ? tr("Limite dépassée", "All exceed the limit")
        : "";
      share.textContent = !sample.transactions ? "—" : !allOver && rate >= 9995 ? `< ${pct(10000)}` : pct(rate);
      count.textContent = tr(`${formatInt(exceeded)} tx`, `${formatInt(exceeded)} txs`);
    }
  };
  controls.addEventListener("change", update);
  update();
  return h("figure", { class: "overflow-chart" },
    h("figcaption", null, tr("Transactions trop grandes", "Oversized transactions"), " ", renderBadge(estimateBadge(replayTrace(r)))),
    controls,
    h("div", { "aria-live": "polite", "aria-atomic": "true" },
      description, h("ol", null, ...rows.map(({ row }) => row))),
    h("p", { class: "overflow-chart__note" },
      tr("Plus la barre est longue, plus il y a de transactions trop grandes. À 100 %, aucune ne tient dans le format choisi. Une clé enregistrée est stockée une fois sur le compte. Une clé portée est ajoutée à chaque transaction.",
         "Longer bars mean more oversized transactions. At 100%, none fit the selected format. A registered key is stored once on the account. A carried key travels with every transaction.")));
}

/** RQ2: real transactions replayed with post-quantum signatures, inside the
 * Solana section. */
function replayBlock(r: ReplayResult): HTMLElement {
  const badge = () => renderBadge(sampleBadge(r));
  const cols = [
    tr("Signature de chaque signataire", "Signature of each signer"),
    tr("Au-delà de 1 232 o", "Above 1,232 B"),
    tr("Au-delà de 4 096 o", "Above 4,096 B"),
    tr("Taille médiane", "Median size"),
    tr("99e centile", "99th percentile"),
  ] as const;
  const rows = r.variants.map((v) => {
    const variant = () => renderBadge(variantBadge(r, v.signature));
    return h(
      "tr",
      null,
      h("th", { scope: "row" }, variantLabel(v.signature)),
      h("td", { "data-label": cols[1] }, pct(v.all.over_legacy_permyriad), " ", variant()),
      h("td", { "data-label": cols[2] }, pct(v.all.over_v1_permyriad), " ", variant()),
      h("td", { "data-label": cols[3] }, formatBytes(v.quantiles_bytes[50] ?? 0), " ", variant()),
      h("td", { "data-label": cols[4] }, formatBytes(v.quantiles_bytes[99] ?? 0), " ", variant()),
    );
  });
  const m = r.meta;
  const VERSION_TEXT: Record<string, string> = { legacy: "legacy", v0: "v0", v1: "v1" };
  const votes = r.by_category.find((c) => c.value === "vote");
  const transfers = r.by_category.find((c) => c.value === "transfer")?.permyriad ?? 0;
  return h(
    "div",
    { id: "reel", class: "replay-block" },
    h("h3", null, tr("Avec les transactions d'aujourd'hui, combien ne tiendraient plus ?", "With today's transactions, how many would no longer fit?")),
    h(
      "p",
      { class: "intro" },
      tr(
        `Nous avons repris ${formatInt(r.transactions)} transactions réelles du réseau Solana et simulé le remplacement des signatures Ed25519. Comparez les cinq scénarios à taille de message inchangée.`,
        `We replayed ${formatInt(r.transactions)} real Solana transactions, simulating a switch from Ed25519 signatures. Compare five scenarios with the message size held constant.`,
      ),
    ),
    replayChart(r),
    h("p", { class: "replay-caveat" },
      tr("Au-delà de 1 232 octets, seul le format v1 reste possible, jusqu’à 4 096 octets. Les dépassements de cette seconde limite sont des minimums. Passer de v0 à v1 peut encore augmenter la taille, car les adresses doivent être écrites en entier.",
         "Above 1,232 bytes, only v1 can fit the transaction, up to 4,096 bytes. The share exceeding this second limit is a lower bound. Moving from v0 to v1 can add bytes because addresses must be written out in full.")),
    h("details", { class: "replay-details" },
      h("summary", null, tr("Tableau complet et méthode", "Full table and method"), votes?.transactions ? tr(" · votes inclus", " · votes included") : null),
      h("p", null, tr(
        `Échantillon de ${formatInt(m.blocks_read)} blocs de l’epoch ${m.epoch} du réseau principal, relevés le ${formatDate(m.collected)}. La médiane partage les transactions en deux groupes de taille égale. Le 99e centile indique la taille que 99 % des transactions ne dépassent pas.`,
        `Sample of ${formatInt(m.blocks_read)} mainnet blocks from epoch ${m.epoch}, collected on ${formatDate(m.collected)}. The median is the middle transaction size. The 99th percentile is the size at or below which 99% of transactions fall.`)),
      h(
        "div",
        { class: "table-wrap" },
        h(
          "table",
          { class: "figures replay" },
          h("thead", null, h("tr", null, ...cols.map((t) => h("th", { scope: "col" }, t)))),
          h("tbody", null, ...rows),
        ),
      ),
      h(
        "ul",
        { class: "replay__facts" },
        h("li", null, tr("Formats observés : ", "Formats seen: "), r.by_version.map((v) => `${VERSION_TEXT[v.value] ?? v.value} ${pct(v.permyriad)}`).join(", "), ". ", badge()),
        h("li", null, tr("Signatures par transaction : ", "Signatures per transaction: "), signatureShares(r), ". ", badge()),
        h(
          "li",
          null,
          votes === undefined
            ? tr("Aucune transaction de vote dans l'échantillon.", "No vote transaction in the sample.")
            : tr(`Transactions de vote : ${pct(votes.permyriad)}.`, `Vote transactions: ${pct(votes.permyriad)}.`),
          tr(` Transferts simples : ${pct(transfers)}. `, ` Simple transfers: ${pct(transfers)}. `),
          badge(),
        ),
        h(
          "li",
          null,
          tr(
            `Méthode : ${formatInt(m.blocks_requested)} slots répartis régulièrement sur l'epoch ; un slot sans bloc est remplacé par l'un des suivants`,
            `Method: ${formatInt(m.blocks_requested)} slots evenly spread over the epoch; a slot without a block is replaced by one of the next ones`,
          ),
          tr(`. RPC public en lecture seule (${m.rpc}), collecteur au commit ${m.collector_commit.slice(0, 7)}.`, `. Read-only public RPC (${m.rpc}), collector at commit ${m.collector_commit.slice(0, 7)}.`),
        ),
      ),
    ),
  );
}

export function renderHome(app: HTMLElement, state: ProtocolState, replay: ReplayResult | null = null): void {
  const others = elsewhereSection(state);
  // The answer first, then what comes next, the networks compared and Solana
  // in detail (with the replay); the figures stay folded.
  app.replaceChildren(
    hero(state),
    questionsSection(state, replay),
    nextSection(state),
    ...(others === null ? [] : [others]),
    solanaSection(state, replay),
    timelineSection(state),
    figuresSection(state),
    methodSection(),
  );
}
