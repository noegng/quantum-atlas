<!-- Généré par scripts/performance.mjs : ne pas modifier à la main. -->

# Registre des performances

Tous les chiffres de performance de Quantum Atlas, classés selon ce qu'ils sont : mesurés, estimés, fixés à l'avance ou repris. Les mesures viennent de : Apple M5. Ce sont des résultats sur ce matériel, pas des propriétés des schémas.

Version 1, 2026-12-26. Les mêmes données pour un programme : [`data/performance/registry.json`](../../data/performance/registry.json). English version: [docs/performance.md](../performance.md).

## Quatre sortes de chiffres

| Sorte | Ce que cela veut dire |
|---|---|
| **mesure** | lue sur un de nos bancs, avec sa machine, sa révision et ses répétitions |
| **estimation** | calculée par le modèle à partir d'autres valeurs, jamais observée |
| **seuil** | objectif écrit avant de mesurer ; une limite de protocole (1 232 ou 4 096 octets) est une norme, pas un seuil de performance |
| **valeur reprise** | recopiée telle quelle d'une norme, d'une publication ou d'une hypothèse ; son badge dit laquelle |

La sorte dit comment un chiffre a été obtenu ; sa provenance (`norme`, `publication`, `mesuré`, `hypothèse`) dit d'où viennent ses entrées. Un débit maximal calculé à partir de temps mesurés reste une estimation.

## Mesures

### pqbench, Apple M5, 2026-12-07

- **Machine** : Apple M5, 10 cœurs, mémoire non enregistrée, Darwin 27.2.0 (aarch64)
- **Révision** : commit du banc `6368f55073b42b1de0a9ed1e92a5482a9b502367`, rustc 1.99.1 (58cf8f9c3 2026-10-13), bench (cargo bench: release settings, opt-level 3)
- **Commande** (depuis `.`) : `cargo bench -p pqbench`, puis `cargo run -p pqbench --release -- --out data/measured`
- **Comparables** : toutes les lignes d'une même colonne ; les niveaux de sécurité diffèrent

| Schéma | Bibliothèque | Génération de clé | Signature | Vérification | Tas pic | Répétitions | Données |
|---|---|---|---|---|---|---|---|
| bls12-381 | blst 0.3.17 | 97,4 µs [97,3 µs – 97,5 µs] | 356 µs [355 µs – 357 µs] | 809 µs [807 µs – 810 µs] | 7,18 ko | 100 | [fichier](../../data/measured/2026-12-07-bls12-381.json) |
| ed25519 | ed25519-dalek 3.0.0 | 14,4 µs [14,4 µs – 14,5 µs] | 15,6 µs [15,5 µs – 15,7 µs] | 39 µs [38,9 µs – 39 µs] | 64 o | 100 | [fichier](../../data/measured/2026-12-07-ed25519.json) |
| falcon-1024 | fn-dsa 0.4.0 | 23,1 ms [22 ms – 24 ms] | 384 µs [382 µs – 385 µs] | 53,4 µs [53 µs – 53,9 µs] | 4,16 ko | 100 | [fichier](../../data/measured/2026-12-07-falcon-1024.json) |
| falcon-512 | fn-dsa 0.4.0 | 4,7 ms [4,62 ms – 4,74 ms] | 187 µs [186 µs – 189 µs] | 26 µs [26 µs – 26,1 µs] | 2,24 ko | 100 | [fichier](../../data/measured/2026-12-07-falcon-512.json) |
| ml-dsa-44 | ml-dsa 0.1.2 | 141 µs [140 µs – 142 µs] | 550 µs [545 µs – 555 µs] | 108 µs [107 µs – 110 µs] | 91,8 ko | 100 | [fichier](../../data/measured/2026-12-07-ml-dsa-44.json) |
| ml-dsa-65 | ml-dsa 0.1.2 | 234 µs [233 µs – 236 µs] | 954 µs [944 µs – 971 µs] | 165 µs [165 µs – 166 µs] | 154 ko | 100 | [fichier](../../data/measured/2026-12-07-ml-dsa-65.json) |
| ml-dsa-87 | ml-dsa 0.1.2 | 329 µs [328 µs – 329 µs] | 827 µs [819 µs – 833 µs] | 260 µs [260 µs – 261 µs] | 255 ko | 100 | [fichier](../../data/measured/2026-12-07-ml-dsa-87.json) |
| slh-dsa-128f | slh-dsa 0.2.0 | 1,14 ms [1,14 ms – 1,14 ms] | 26,6 ms [26,6 ms – 26,7 ms] | 1,61 ms [1,61 ms – 1,61 ms] | 30,5 ko | 100 | [fichier](../../data/measured/2026-12-07-slh-dsa-128f.json) |
| slh-dsa-128s | slh-dsa 0.2.0 | 72,9 ms [72,8 ms – 73 ms] | 556 ms [555 ms – 558 ms] | 590 µs [589 µs – 591 µs] | 12,8 ko | 10 | [fichier](../../data/measured/2026-12-07-slh-dsa-128s.json) |

Médiane [intervalle de confiance à 95 %].

| Schéma | Opération et nombre de signatures | Médiane [IC 95 %] | Répétitions |
|---|---|---|---|
| bls12-381 | `aggregate_100` | 5,03 ms [5,03 ms – 5,04 ms] | 100 |
| bls12-381 | `verify_aggregate_100` | 837 µs [837 µs – 839 µs] | 100 |
| bls12-381 | `aggregate_1000` | 50,3 ms [50,3 ms – 50,4 ms] | 100 |
| bls12-381 | `verify_aggregate_1000` | 1,3 ms [1,3 ms – 1,3 ms] | 100 |

**Limites**

- Une seule machine, ARM : les bibliothèques Ed25519 et Falcon n'y utilisent pas leurs instructions vectorielles, réservées à x86_64.
- La vérification part des octets reçus : le décodage de la clé publique est compris.
- La mémoire pic ne compte que le tas ; la pile n'est pas comptée.
- slh-dsa-128s : 10 échantillons au lieu de 100 : une signature dure plus d'une demi-seconde.

**Lacunes**

- Absent des fichiers bruts : la commande (reprise ici de l'en-tête du banc).
- Absent des fichiers bruts : la mémoire vive de la machine.
- Un seul run : la variation d'un run à l'autre n'est pas connue.
- Aucun run sur x86_64.

### pqagg, Apple M5, 2026-12-07

- **Machine** : Apple M5, 10 cœurs, 25,8 Go, Darwin 27.2.0 (aarch64)
- **Révision** : commit du banc `f6d8750275ed7ff436877f61f4e086be4ae48e46`, rustc 1.99.1 (58cf8f9c3 2026-10-13), release (lto thin, codegen-units 1, target-cpu=native)
- **Commande** (depuis `crates/pqagg`) : `cargo run --release -- export`
- **Comparables** : les lignes d'un même groupe seulement

| Construction | Signatures | Agrégation | Vérification | Mémoire pic | Répétitions | Groupe comparable | Données |
|---|---|---|---|---|---|---|---|
| falcon-labrador | 8 | 1,04 s [1,04 s – 1,05 s] | 834 ms [829 ms – 840 ms] | 3,79 Go | 5 | `falcon-labrador` | [fichier](../../data/measured/aggregation/2026-12-07-falcon-labrador-8.json) |
| falcon-labrador | 32 | 3,25 s [3,23 s – 3,34 s] | 2,56 s [2,54 s – 2,62 s] | 14,1 Go | 5 | `falcon-labrador` | [fichier](../../data/measured/aggregation/2026-12-07-falcon-labrador-32.json) |
| falcon-labrador | 64 | 6,73 s [6,06 s – 6,78 s] | 6,25 s [5,8 s – 6,34 s] | 14,9 Go | 5 | `falcon-labrador` | [fichier](../../data/measured/aggregation/2026-12-07-falcon-labrador-64.json) |
| falcon-labrador | 100 | 14,5 s [12,4 s – 14,8 s] | 11,2 s [10,7 s – 11,7 s] | 15,4 Go | 5 | `falcon-labrador` | [fichier](../../data/measured/aggregation/2026-12-07-falcon-labrador-100.json) |
| leanvm-xmss (taux 1/2) | 100 | 79,6 ms [79,2 ms – 79,8 ms] | 5,39 ms [5,33 ms – 5,5 ms] | 461 Mo | 5 | `leanvm-xmss` | [fichier](../../data/measured/aggregation/2026-12-07-leanvm-xmss-rate1-100.json) |
| leanvm-xmss (taux 1/2) | 1 000 | 476 ms [475 ms – 496 ms] | 5,67 ms [5,64 ms – 5,89 ms] | 1,99 Go | 5 | `leanvm-xmss` | [fichier](../../data/measured/aggregation/2026-12-07-leanvm-xmss-rate1-1000.json) |
| leanvm-xmss (taux 1/4) | 100 | 109 ms [106 ms – 113 ms] | 4,82 ms [4,7 ms – 5,07 ms] | 535 Mo | 5 | `leanvm-xmss` | [fichier](../../data/measured/aggregation/2026-12-07-leanvm-xmss-rate2-100.json) |
| leanvm-xmss (taux 1/4) | 1 000 | 807 ms [750 ms – 812 ms] | 5,48 ms [5,34 ms – 5,52 ms] | 2,4 Go | 5 | `leanvm-xmss` | [fichier](../../data/measured/aggregation/2026-12-07-leanvm-xmss-rate2-1000.json) |
| leanvm-xmss (taux 1/2, mémoire réduite) | 10 000 | 8,77 s [8,31 s – 9,14 s] | 9,2 ms [7,19 ms – 41,6 ms] | 11,4 Go | 3 | `leanvm-xmss/low-memory` | [fichier](../../data/measured/aggregation/2026-12-07-leanvm-xmss-rate1-10000.json) |
| leanvm-xmss (taux 1/4, mémoire réduite) | 10 000 | 17,1 s [16,6 s – 18,8 s] | 7,75 ms [6,95 ms – 44,3 ms] | 15,2 Go | 3 | `leanvm-xmss/low-memory` | [fichier](../../data/measured/aggregation/2026-12-07-leanvm-xmss-rate2-10000.json) |
| lemur | 100 | 103 ms [100 ms – 105 ms] | 4,51 ms [4,38 ms – 4,65 ms] | 148 Mo | 5 | `lemur` | [fichier](../../data/measured/aggregation/2026-12-07-lemur-100.json) |
| lemur | 1 024 | 998 ms [990 ms – 1,02 s] | 13,8 ms [13,8 ms – 14,1 ms] | 1,33 Go | 5 | `lemur` | [fichier](../../data/measured/aggregation/2026-12-07-lemur-1024.json) |
| lemur | 8 192 | 3,54 s [3,53 s – 3,56 s] | 100 ms [96 ms – 107 ms] | 10,5 Go | 3 | `lemur` | [fichier](../../data/measured/aggregation/2026-12-07-lemur-8192.json) |
| lemur | 10 000 | 5,79 s [5,75 s – 5,81 s] | 122 ms [118 ms – 133 ms] | 13 Go | 3 | `lemur` | [fichier](../../data/measured/aggregation/2026-12-07-lemur-10000.json) |

Médiane [passage le plus rapide – le plus lent].

**Limites**

- Compilé pour le processeur du banc (target-cpu=native) : à ne pas comparer aux temps de pqbench, compilés autrement et à un autre commit.
- La mémoire pic est celle du processus entier, génération des signataires comprise.
- falcon-labrador : Implémentation tierce non auditée ; vérification non succincte ; clés tirées au hasard, donc run non rejouable à l'identique.
- falcon-labrador (100 signatures) : À n = 100, l'implémentation avorte parfois selon les clés ; ce run a réussi du premier coup.
- leanvm-xmss : Paramètres leanXMSS non définitifs ; clés élaguées à 16 indices de feuille.
- leanvm-xmss (10 000 signatures) : 3 passages seulement, dont un de vérification bien plus lent que les deux autres : lire l'étendue avec la médiane.
- lemur : Deux signataires distincts, recopiés jusqu'à n ; jeu de paramètres prévu pour 1 024 signataires.
- lemur (10 000 signatures) : Au-delà des 8 192 signataires que les auteurs admettent.
- lemur (8 192 signatures) : Au-delà des 1 024 signataires prévus par le jeu de paramètres, dans la limite de 8 192 admise par les auteurs.

**Lacunes**

- Absent des fichiers bruts : la commande (reprise ici de l'en-tête du banc).
- Un seul run publié, sur une seule machine.
- Le banc actuel fige une version corrigée d'aggregate-falcon-rs : pour rejouer ces mesures de Falcon + LaBRADOR, revenir au commit du banc.
- leanVM à 10 000 signatures, taux 1/4 : un essai préalable avec le banc de leanVM donnait 39 s d'agrégation, contre 17,1 s ici. L'écart n'est pas expliqué et l'essai n'a pas de fichier brut (docs/journal.md).

## Seuil fixé au préalable

| Sujet | seuil | Écrit dans | Le | Lacune |
|---|---|---|---|---|
| Recalcul du tableau de bord après un réglage | < 100 ms | [`PRD.md`](../../PRD.md) | 2026-11-10 | Pas encore de mesure enregistrée : le journal cite 0,045 ms par évaluation sous Node 24, sans fichier brut ni affichage compris. |

Aucun autre objectif de performance n'a été écrit avant de mesurer : aucun résultat de cette page n'est donc une réussite ou un échec.

## Valeurs reprises

Non mesurées par nous, et non comparables aux tableaux précédents : autre machine, ou machine que la source ne nomme pas.

| Chiffre | Valeur | Provenance | Source |
|---|---|---|---|
| `consensus.aggregation.aerie.verify` | 54 ms pour 32 768 signatures | publication | [eprint.iacr.org](https://eprint.iacr.org/2026/2501) |
| `consensus.aggregation.aerie-shared-salt.verify` | 54 ms pour 32 768 signatures | publication | [eprint.iacr.org](https://eprint.iacr.org/2026/2501) |
| `schemes.ed25519.verify_ns` | 40 µs | hypothèse · à vérifier | aucune : notre hypothèse |
| `schemes.falcon-512.verify_ratio_permille` | ×0,25 | publication · à vérifier | [jumpcrypto.com](https://jumpcrypto.com/resources/quantum-migration-paths-for-solana) |
| `schemes.ml-dsa-44.verify_ratio_permille` | ×0,8 | publication · à vérifier | [jumpcrypto.com](https://jumpcrypto.com/resources/quantum-migration-paths-for-solana) |
| `solana.migration.proof.anza-seed-proof.prove_ns` | 55 ms | publication | [www.anza.xyz](https://www.anza.xyz/blog/securing-solana-against-a-powerful-quantum-adversary) |
| `solana.migration.proof.anza-seed-proof.verify_ns` | 13 ms | publication | [github.com](https://github.com/anza-xyz/cryptography/pull/10) |
| `anza-prototype-cluster-tps` | 18 400 TPS | publication. Moyenne annoncée par Anza sur 8 validateurs et des transferts simples ; n'entre dans aucun calcul. | [www.anza.xyz](https://www.anza.xyz/blog/solanas-post-quantum-path-in-the-ai-era) |

## Estimations

Ce que le modèle calcule pour ses scénarios de référence. Toute machine redonne exactement ces entiers avec `cargo run --locked -p pqcost-core --example first_result`.

| Scénario | Champ du résultat | Valeur |
|---|---|---|
| [01-falcon-ed25519-payer](../../crates/pqcost-core/tests/migration/01-falcon-ed25519-payer.json) | `/v1/duration_s` | 346 667 |
| [01-falcon-ed25519-payer](../../crates/pqcost-core/tests/migration/01-falcon-ed25519-payer.json) | `/legacy/duration_s` | 1 316 667 |
| [01-falcon-ed25519-payer](../../crates/pqcost-core/tests/migration/01-falcon-ed25519-payer.json) | `/verify_ns_per_account` | 13 000 000 |
| [01-falcon-ed25519-payer](../../crates/pqcost-core/tests/migration/01-falcon-ed25519-payer.json) | `/verify_core_ns_total` | 13 000 000 000 000 |
| [02-ml-dsa-44-self-signed](../../crates/pqcost-core/tests/migration/02-ml-dsa-44-self-signed.json) | `/v1/duration_s` | 6 284 |
| [01-ed25519-baseline](../../crates/pqcost-core/tests/scenarios/01-ed25519-baseline.json) | `/bandwidth/auth_bytes_per_s` | 384 000 |
| [01-ed25519-baseline](../../crates/pqcost-core/tests/scenarios/01-ed25519-baseline.json) | `/bandwidth/tx_bits_per_s` | 10 320 000 |
| [01-ed25519-baseline](../../crates/pqcost-core/tests/scenarios/01-ed25519-baseline.json) | `/ledger/bytes` | 111 456 000 000 |
| [01-ed25519-baseline](../../crates/pqcost-core/tests/scenarios/01-ed25519-baseline.json) | `/cpu/core_ns_per_s` | 120 000 000 |
| [01-ed25519-baseline](../../crates/pqcost-core/tests/scenarios/01-ed25519-baseline.json) | `/saturation/network/max_tps` | 145 348 |
| [01-ed25519-baseline](../../crates/pqcost-core/tests/scenarios/01-ed25519-baseline.json) | `/saturation/disk/max_tps` | 26 916 |
| [01-ed25519-baseline](../../crates/pqcost-core/tests/scenarios/01-ed25519-baseline.json) | `/saturation/cpu/max_tps` | 75 000 |
| [01-ed25519-baseline](../../crates/pqcost-core/tests/scenarios/01-ed25519-baseline.json) | `/saturation/max_tps` | 26 916 |
| [02-falcon-carried](../../crates/pqcost-core/tests/scenarios/02-falcon-carried.json) | `/bandwidth/tx_bytes_per_s` | 10 284 000 |
| [02-falcon-carried](../../crates/pqcost-core/tests/scenarios/02-falcon-carried.json) | `/ledger/bytes` | 888 537 600 000 |
| [02-falcon-carried](../../crates/pqcost-core/tests/scenarios/02-falcon-carried.json) | `/cpu/verify_ns_per_tx` | 10 000 |
| [02-falcon-carried](../../crates/pqcost-core/tests/scenarios/02-falcon-carried.json) | `/saturation/network/max_tps` | 18 232 |
| [02-falcon-carried](../../crates/pqcost-core/tests/scenarios/02-falcon-carried.json) | `/saturation/disk/max_tps` | 3 376 |
| [02-falcon-carried](../../crates/pqcost-core/tests/scenarios/02-falcon-carried.json) | `/saturation/cpu/max_tps` | 300 000 |
| [03-falcon-registered](../../crates/pqcost-core/tests/scenarios/03-falcon-registered.json) | `/ledger/bytes` | 423 532 800 000 |
| [03-falcon-registered](../../crates/pqcost-core/tests/scenarios/03-falcon-registered.json) | `/saturation/disk/max_tps` | 7 083 |
| [04-ml-dsa-44-two-signers](../../crates/pqcost-core/tests/scenarios/04-ml-dsa-44-two-signers.json) | `/cpu/verify_ns_per_tx` | 64 000 |
| [04-ml-dsa-44-two-signers](../../crates/pqcost-core/tests/scenarios/04-ml-dsa-44-two-signers.json) | `/cpu/core_ns_per_s` | 64 000 000 |
| [04-ml-dsa-44-two-signers](../../crates/pqcost-core/tests/scenarios/04-ml-dsa-44-two-signers.json) | `/saturation/cpu/max_tps` | 46 875 |
| [04-ml-dsa-44-two-signers](../../crates/pqcost-core/tests/scenarios/04-ml-dsa-44-two-signers.json) | `/saturation/disk/max_tps` | 756 |
| [05-hybrid-aerie](../../crates/pqcost-core/tests/scenarios/05-hybrid-aerie.json) | `/cpu/verify_ns_per_tx` | 50 000 |
| [05-hybrid-aerie](../../crates/pqcost-core/tests/scenarios/05-hybrid-aerie.json) | `/saturation/cpu/max_tps` | 120 000 |

## Ajouter une mesure

1. Lancer un banc avec sa commande ci-dessus ; garder le JSON brut tel quel, dans son dossier.
2. Lancer `node scripts/performance.mjs`. Il inscrit le nouveau fichier et demande une entrée de version dans `data/performance/context.json`.
3. Y ajouter les limites utiles au lecteur, puis le relancer, ainsi que `node --test scripts/performance.test.mjs`.

## Historique

| Version | Date | Changement |
|---|---|---|
| 1 | 2026-12-26 | Première version : les runs du 2026-12-07 (9 schémas de signature, 14 mesures d'agrégation), les valeurs reprises, le seuil du tableau de bord et les scénarios de référence du modèle. |
