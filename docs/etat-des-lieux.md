# État des lieux — sécurité post-quantique des blockchains à haut débit

> Relevé du 2026-11-14 ; relu en fin de palier 1 le 2026-11-15 (FR-73) ; **mis à jour le 2026-12-07** avec les annonces de fin novembre et début décembre, relues dans leurs sources primaires (§0), **puis le 2026-12-08** (§0 bis, à partir d'un tableau de 21shares du 6 décembre, source secondaire, recoupé dans les sources primaires quand elles sont accessibles), **et le 2026-12-09** (§0 ter, chiffrage de la menace), **puis le 2026-12-24** (§0 quater, veille sur tous les réseaux suivis), **et le 2026-12-28** (§0 quinquies). Ce document recense ce qui est **déjà en place**, ce qui est **implémenté mais non activé**, ce qui est **proposé** et ce qui reste **à l'état de recherche**. Il complète le modèle de coûts : Quantum Atlas chiffre les options, ce document dit où en est leur déploiement.
>
> **Version structurée** : `params/protocol_state.toml`, lue et validée par `pqcost-core`, alimente la page d'accueil du dashboard. Toute modification de ce document doit y être reportée (et inversement), avec le même statut.
>
> Règle de provenance, comme pour `params/` : chaque affirmation renvoie à une source et porte un statut. **lu** = passage relu dans la source primaire à la date du relevé ; **à vérifier** = connu par une source secondaire ou de mémoire, à confirmer avant toute citation.

## 0. Ce qui a changé depuis le 14 novembre (relevé du 2026-12-07)

| Date | Acteur | Fait | Source | Statut |
|---|---|---|---|---|
| 2026-12-03 | Solana (Anza, Solana Foundation) | **Feuille de route datée.** Phase 1, « securing assets » : « ships by March 31, 2027 » ; phase 2, sécuriser la vivacité, en remplaçant la cryptographie du consensus : « on Solana mainnet by end of year 2027 ». Le billet présente Quantumglow comme « the proposed post-quantum upgrade to the Alpenglow consensus protocol » sans le rattacher explicitement à la phase 2 (ce rattachement est notre lecture). Nouveau programme natif de **registre de clés PQ** (engagement d'une racine de Merkle de 32 o, dépôt remboursable d'environ 0,0014 SOL), sans échéance propre dans le billet. Nouvelle hausse de la limite de taille des transactions prévue avec le déploiement du 31 mars. | [Anza, Sam Kim](https://www.anza.xyz/blog/solanas-post-quantum-path-in-the-ai-era) ; billet de la Solana Foundation « Solana is Going Post-Quantum » non lu (HTTP 429) | lu (Anza) |
| 2026-12-01 | Solana (Anza) | **Cluster prototype post-quantique** : Falcon-512 pour les transactions, la propagation des blocs et le gossip ; Ax (à base de hachage, calqué sur XMSS) pour les votes ; ML-KEM authentifié par Falcon pour les connexions. Six heures à environ 18 400 TPS de moyenne (TL;DR et section « Numbers » ; la section « Prototype » écrit « about 18,500 »), plus de 26 M de transactions, 8 validateurs, transferts simples ; Anza met en garde contre toute projection vers le mainnet. ML-DSA « viable », en expérimentation, hors du prototype. | [Anza](https://www.anza.xyz/blog/solanas-post-quantum-path-in-the-ai-era) | lu |
| 2026-11-23 et 24 | Ethereum Foundation | « PQAI #0 » : les validateurs signeront avec des clés à base de hachage ; décembre 2028 proposé par Justin Drake à Devcon (Mumbai, date de la conférence non relue), **2029 reste l'échéance interne**, revue annoncée « in January » (année non précisée ; les priorités de septembre fixent l'échéance « non-negotiable at least until January 2027 »). « PQAI #1 » : Keccak-256 comme hachage unique ; agrégation dans leanVM. | [PQAI #0](https://blog.ethereum.org/2026/11/23/pqai-0), [PQAI #1](https://blog.ethereum.org/2026/11/24/pqai-1) | lu |
| 2026-10-15 | Ethereum | **EIP-8450** (brouillon) : registre de clés de consensus post-quantiques ; chaque validateur enregistre une clé leanXMSS (clé publique 32 o, signature 2404 o), dormante jusqu'à une fourche ultérieure. | [EIP-8450](https://eips.ethereum.org/EIPS/eip-8450) | lu |
| 2026-11-24 / 2026-12-06 | Sui | ML-DSA-65 activé sur testnet par le protocole 143 (testnet-v1.85.1, publiée le 24 novembre) ; testnet-v1.85.3 annonce le protocole 145 qui l'active sur le mainnet, **activation non constatée** au relevé. Objectif affiché : mainnet au T1 2027. | [notes de version](https://github.com/MystenLabs/sui/releases), [Sui](https://www.sui.io/blog/making-sui-quantum-ready) | lu |
| 2026-07 | NEAR | nearcore 2.13.0 : « Stabilized the FIPS 204 ML-DSA-65 post-quantum signature scheme » ; vote du protocole à partir du 20 juillet (date d'activation effective non relevée). | [nearcore 2.13.0](https://github.com/near/nearcore/releases/tag/2.13.0), [NEAR](https://near.org/blog/near-quantum-safe-roadmap) | lu |
| 2025-11 / 2026-08 | Algorand | Comptes Falcon par LogicSig sur le mainnet (novembre 2025), puis comptes natifs Falcon-1024 avec v5.0.0 (août 2026). | [Algorand](https://algorand.co/blog/how-algorand-uses-post-quantum-signatures) | lu |
| déc. 2026 | CertiK (tracker) | 12 projets sur 53 suivis avec signatures PQ sur le mainnet (la presse en rapporte 11). Non repris dans `protocol_state.toml` : agrégateur, pas une annonce de projet. | [CertiK](https://www.certik.com/post-quantum) | lu |

Le chiffre de 18 400 TPS est cité ici comme une affirmation d'Anza, pas comme un paramètre : il ne vient pas de notre banc et ne sert à aucun calcul du modèle.

## 0 bis. Ajouts du 2026-12-08

Point de départ : le tableau « Major blockchains make quantum safety a priority for 2027 » de 21shares (2026-12-06), une source secondaire. Chaque ligne est recoupée ci-dessous dans une source primaire quand nous avons pu la lire ; sinon elle reste « à vérifier ». Ce tableau affirme que « seul NEAR » est en production : nos relevés comptent aussi Algorand et Liquid (§4), et pour Solana des mesures préparatoires (§2.2). L'écart vient de la définition : nous classons chaque mesure, pas chaque réseau.

| Date | Acteur | Fait | Source | Statut |
|---|---|---|---|---|
| 2026-12-02 | Ethereum Foundation | Vise la sécurité post-quantique d'Ethereum **avant fin 2027**, « without compromising security, liveness, or decentralization » ; pq.ethereum.org précise : « a goal, not a confirmed fork date ». Plus tôt que l'échéance interne de décembre 2029. | [pq.ethereum.org](https://pq.ethereum.org/), [EF sur X](https://x.com/ethereumfndn/status/2128199550837948711) | lu (via pq.ethereum.org) |
| 2026-12-06 | Ethereum Foundation (J. Drake) | **BN254** (courbe des SNARK de Tornado Cash, RAILGUN, Privacy Pools, de rollups et de ponts) « should now be treated as insecure, including against classical, non-quantum attackers ». Le L1 et les portefeuilles ordinaires ne sont pas touchés. Pas une mesure post-quantique : une alerte qui montre que des attaques classiques progressent aussi. | [EF, BN254 security warning](https://blog.ethereum.org/2026/12/06/bn254-security-warning) | lu |
| 2026-12-03 | Solana (Anza) | La phase 1 « securing assets » (31 mars 2027) passe par un registre natif : un portefeuille enregistre des clés post-quantiques de secours, liées à sa clé Ed25519, pour une bascule en cas de rupture. | [Anza](https://www.anza.xyz/blog/solanas-post-quantum-path-in-the-ai-era) | lu |
| 2026-08-24 | NEAR (Near One) | Consensus post-quantique attendu « by the end of 2027 ». La presse rapporte un consensus hybride au T1 2027 (nearcore 2.16), non relu. | [NEAR](https://near.org/blog/near-quantum-safe-roadmap) | lu (hybride T1 2027 à vérifier) |
| 2026-12-03 | BNB Chain | **BEP-713**, quatre phases ; phase 0 (vérification de signatures PQ, comptes ERC-4337) sur testnet « around January 2027 » ; pas de date de mainnet. | [BNB Chain](https://www.bnbchain.org/en/blog/bnb-chains-next-steps-in-post-quantum-security) | lu |
| 2026-04-20 | Ripple (XRP Ledger) | Feuille de route en quatre phases, « full transition no later than 2028 ». La presse rapporte que Ripple en ferait une priorité de 2027 : non relu. | [Ripple](https://ripple.com/insights/post-quantum-readiness-on-the-xrp-ledger/) | lu (2027 à vérifier) |
| 2026-12-04 | Hyperliquid | Signatures PQ « top priority » ; proposition technique au T1 2027, puis testnet et mainnet ; aucun schéma choisi. | [Cointelegraph](https://cointelegraph.com/news/hyperliquid-post-quantum-technical-proposal-q1-2027) | à vérifier |
| 2026-12-03 | Zcash (Zakura) | Bonsai, signatures SPHINCS pour le pool transparent seulement ; livraison visée « within weeks », sans ZIP ni hauteur d'activation. | [Unchained](https://unchainedcrypto.com/zakura-aims-to-bring-post-quantum-bonsai-signatures-to-zcash-within-weeks/) | à vérifier |
| 2026-12-04 | Bitcoin | Neuf développeurs, à titre individuel, promettent des brouillons de BIP post-quantiques pour fin janvier 2027 (schéma, intégration au Script, nouveau type de sortie). | [The Block](https://www.theblock.co/news/ecosystems/2026-12-04-f2pool-cofounder-backs-post-quantum-bitcoin-upgrade-developers-target-january-proposals-450176) | à vérifier |

## 0 ter. Menace : chiffrage du 2026-12-08

Pas une mesure post-quantique ni un paramètre du modèle : un chiffrage de la menace qui justifie la migration. Non repris dans `protocol_state.toml`, comme CertiK au §0.

| Date | Acteur | Fait | Source | Statut |
|---|---|---|---|---|
| 2026-12-08 | Google Quantum AI, KTH (Khattar, Zalcman, Ekerå, Babbush, Gidney) | Article sur arXiv (v1, sans relecture par les pairs). L'essentiel de l'algorithme de Shor s'exécute **avant** que la clé publique soit connue ; une fois la clé révélée, une seule addition de points fenêtrée suffit, soit « ~21 seconds » sur une architecture supraconductrice rapide, avec au plus 13 machines reliées par un réseau quantique ou 37 par un réseau classique. Probabilité de retrouver la clé avant l'inclusion de la transaction (tableau 1) : Bitcoin de 61,4 % à 96,6 %, Litecoin de 14,2 % à 87,0 %, Zcash transparent de 2,0 % à 75,7 %, Dogecoin de 0,8 % à 70,6 %, Ethereum de 0,0 % à 9,8 %. Une machine 100 fois plus lente (2100 s) dépasse encore 3 % contre Bitcoin. Conclusion des auteurs (§I.3.1) : « fast transaction processing, single-use accounts and hashing public keys at rest cannot substitute for post-quantum digital signatures ». | [arXiv 2612.13694](https://arxiv.org/abs/2612.13694) | lu (résumé, §I.2, §I.3.1, tableau 1) |

Lecture pour Solana (**notre lecture**, pas celle de l'article) : l'article ne chiffre que secp256k1 et ne cite pas Solana ; il indique seulement que la même approche vaut pour des courbes de taille comparable, dont Ed25519. Sur Solana, l'adresse d'un compte est en général sa clé publique Ed25519 (à vérifier dans la doc Solana avant citation) : la clé est donc exposée dès la création du compte, et l'attaque n'a pas besoin de tenir dans un slot. La rapidité de Solana ne protège pas les comptes ; seule une signature post-quantique le fait, ce qui conforte le sujet B (taille des transactions) et le registre de clés PQ (§0).

## 0 quater. Relevé du 2026-12-24

Tous les réseaux du site ont été repris. Les lignes « lu » ont été relues dans la source primaire. Quand une échéance est remplacée, l'ancienne reste dans les tableaux datés ci-dessus et sort de `protocol_state.toml`.

| Date | Acteur | Fait | Source | Statut |
|---|---|---|---|---|
| 2026-12-17 | Solana Foundation | **Feuille de route avancée à février 2027.** Janvier : transactions de 8 Ko (SIMD-0742, brouillon). Février : 12 Ko, signatures natives sur le mainnet en commençant par **ML-DSA-44**, couche de finalité post-quantique (SIMD-0772). Fin 2027 : Quantumglow, cette fois nommé. Remplace le 31 mars 2027. Alpenglow est donné en service sur le mainnet depuis octobre 2026. | [Solana Foundation](https://solana.com/news/solana-accelerates-post-quantum-roadmap-to-february-including-consensus) | lu |
| 2026-12-17 | Solana | **edgenet**, réseau de test public : transactions v2 (SIMD-0759) signées ML-DSA-44, limite de 8 192 o. Un signataire ML-DSA-44 occupe 3 734 o. Pas sur le mainnet. | [Solana](https://solana.com/upgrades/post-quantum-transaction-signing), [edgenet](https://edgenet.solana.com/) | lu |
| 2026-12-23 | Solana | SIMD-0772 fusionnée dans le dépôt des propositions, à l'état de brouillon : signal de finalité optionnel, votes ML-DSA-44 en plus de BLS, au moins 60 % de la mise. | [PR 772](https://github.com/solana-foundation/solana-improvement-documents/pull/772) | lu |
| déc. 2026 | Solana | Registre de clés de secours (Falcon-512, ML-DSA-44, SLH-DSA-128s) : programme écrit et testé sur un validateur local, « Status: demo », sans audit. Mise en service prévue en décembre, non constatée. | [pq-key-registry](https://github.com/solana-program/pq-key-registry), [Solana Foundation](https://solana.com/news/solana-is-going-post-quantum) | lu |
| déc. 2026 | Solana (Squads) | Multisig « live on mainnet » selon la Solana Foundation ; la presse décrit un premier essai et une ouverture générale début 2027. | [Solana Foundation](https://solana.com/news/solana-accelerates-post-quantum-roadmap-to-february-including-consensus) | à vérifier (écart entre les sources) |
| 2026-12-08 | Ethereum | Objectif avancé au **premier semestre 2027** : Hegotá au T1 (préférence de l'EF), Izar au T1 ou T2. La FAQ précise qu'aucun fork de la feuille de route n'a de date. | [pq.ethereum.org](https://pq.ethereum.org/), [FAQ](https://pq.ethereum.org/faq/), [PQAI #2](https://blog.ethereum.org/2026/12/08/pqai-2) | lu |
| 2026-12-10 au 22 | Ethereum | Prévues dans Hegotá : EIP-8483 (clés post-quantiques des validateurs, sans changer le consensus), EIP-7851 et EIP-8151 (migration des comptes). Pour Izar : **PQ Orbit** (EIP-8558, brouillon), signatures XMSS individuelles, sans agrégation, solution provisoire. | [FAQ](https://pq.ethereum.org/faq/), [mises à jour](https://pq.ethereum.org/updates/), [EIP-8558](https://eips.ethereum.org/EIPS/eip-8558) | lu |
| 2026-12-09 | Sui | **ML-DSA-65 actif sur le mainnet** pour les comptes, facultatif, sans changer d'adresse. Consensus et points de contrôle en ML-DSA-44 prévus en février 2027. | [Sui](https://www.sui.io/blog/post-quantum-signatures-mainnet) | lu |
| 2026-12-17 | Zcash | **NU8 actif sur le mainnet** (bloc 3 685 000) : Bonsai pour de nouvelles adresses transparentes, sur option. Paiements confidentiels inchangés. ZIP à l'état de brouillon, sans revue de sécurité indépendante. NU9 (récupération quantique) discuté pour janvier 2027. | [Zcash Foundation](https://forum.zcashcommunity.com/t/nu8-is-live-post-quantum-signatures-arrive-on-zcash-mainnet/60258), [ZIP 273](https://zips.z.cash/zip-0273), [forum](https://forum.zcashcommunity.com/t/proposal-to-disable-sapling-withdrawals-on-jan-12th-until-quantum-recovery-goes-live/60414) | lu |
| 2026-12-18 | NEAR | Activation confirmée : la mise à jour 2.13 a apporté ML-DSA au mainnet le 20 juillet. **Consensus hybride** : mainnet début février 2027, obligatoire en mars. Consensus post-quantique efficace toujours visé fin 2027. | [NEAR](https://www.near.org/blog/near-2026-milestones) | lu |
| 2026-12-21 | BNB Chain | **Hooke** active sur le testnet Chapel la vérification ML-DSA-65 et SLH-DSA-SHA2-128s (BEP-736). Mainnet visé de mi à fin janvier 2027. | [BNB Chain](https://docs.bnbchain.org/announce/hooke-bsc/), [bilan du testnet](https://www.bnbchain.org/en/blog/building-post-quantum-security-on-bsc-what-weve-learned-on-testnet) | lu |
| 2026-12-23 | XRP Ledger | Objectif avancé de 2028 à **2027** : signatures prêtes au vote des validateurs fin T1 2027. Essais sur DevNet (hybride) et AlphaNet (quatre algorithmes, dont ML-DSA). | [XRP Ledger](https://xrpl.org/blog/2026/accelerating-post-quantum-readiness-on-xrpl) | lu |
| 2026-12-10 | Algorand | Comptes ML-DSA natifs début T1 2027 ; comptes post-quantiques exigés des validateurs et votes post-quantiques au T2 2027 ; résistance large au second semestre. | [Algorand](https://algorand.co/blog/pq-matters-december-2026) | lu |
| 2026-12-20 | Hyperliquid | Sur le testnet seulement, un compte peut exiger une clé SLH-DSA-SHA2-128s en plus d'ECDSA. L'annonce du 4 décembre sur X reste non lue à la source. | [documentation](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/core-endpoint) | lu |
| 2026-12-03 au 17 | Bitcoin | Déclaration des neuf développeurs relue à la source. Brouillon de BIP 363 (SHRINCS) ouvert le 10 décembre ; proposition **Waystone** le 17 (sortie P2MR, SHRINCS seul ou hybride ; signature de 548 à 4 615 o avec état, 5 777 o sans état). | [déclaration](https://delvingbitcoin.org/t/joint-statement-on-post-quantum-signature-prioritization/3166), [Waystone](https://delvingbitcoin.org/t/waystone-bitcoin-cryptography-upgrade-proposal/3789), [PR 2407](https://github.com/bitcoin/bips/pull/2407) | lu |
| 2026-12-03 | NIST | Toujours aucun brouillon de FIPS 206. Le NIST maintient sa confiance dans ses normes post-quantiques et annonce un calendrier de retrait des anciens algorithmes « more aggressive ». | [actualités](https://csrc.nist.gov/projects/post-quantum-cryptography/news), [déclaration](https://www.nist.gov/pqc/nist-statement-implications-recent-research-cryptographic-security) | lu |
| 2026-12-16 | Liquid (Blockstream) | CALLA, travail de recherche sur des actifs confidentiels post-quantiques, non déployé. Le niveau de Liquid ne change pas. | [Blockstream](https://blog.blockstream.com/post-quantum-confidential-assets-for-liquid-introducing-calla) | lu |

## 0 quinquies. Relevé du 2026-12-28

Faits parus depuis le 24 décembre, plus quelques faits du 22 et du 23 que le relevé précédent n'avait pas notés. Aucun niveau ne change et aucune échéance n'est remplacée.

| Date | Acteur | Fait | Source | Statut |
|---|---|---|---|---|
| 2026-12-25 au 26 | Ethereum | Lighthouse, Lodestar et Teku publient la **suspension temporaire du slashing des attestations** (EIP-8560, « Last Call »), activation le 7 janvier 2027 sur le mainnet, jusqu'à Izar. Motif : une faiblesse de BLS (cryptanalyse ou ordinateur quantique) permettrait de sanctionner jusqu'à 131 072 validateurs avec une seule clé retrouvée. Mesure de repli, pas une signature post-quantique. | [EIP-8560](https://eips.ethereum.org/EIPS/eip-8560), [Lighthouse v9.0.0](https://github.com/sigp/lighthouse/releases/tag/v9.0.0), [Teku 26.12.1](https://github.com/Consensys/teku/releases/tag/26.12.1), [Lodestar v2.1.0](https://github.com/ChainSafe/lodestar/releases/tag/v2.1.0) | lu |
| 2026-12-27 | Algorand | Bilan 2026 : ML-DSA et Falcon-512 début T1 2027, multisig post-quantique et comptes hybrides au T1, consensus post-quantique « courant 2027 » pour fin 2027. Le T2 2027 annoncé le 10 décembre n'y est pas repris. | [Algorand](https://algorand.co/blog/beyond-layer-1-algorand-is-all-in-on-post-quantum-security-for-the-digital-economy) | lu |
| 2026-12-23 | Solana | SIMD-0791 ouverte (brouillon non fusionné) : porter les transactions v1 et v2 à 12 Kio (12 288 o), la taille annoncée pour février. | [PR 791](https://github.com/solana-foundation/solana-improvement-documents/pull/791) | lu |
| 2026-12-22 au 23 | Zcash | Sondage non contraignant jusqu'au 5 janvier 2027 sur une **suspension des retraits du pool Sapling le 12 janvier**, jusqu'à la récupération quantique (NU9, visée en janvier). Les auteurs invoquent des progrès récents contre les courbes à couplage BLS12. Proposition, non adoptée. | [Forum Zcash](https://forum.zcashcommunity.com/t/proposal-to-disable-sapling-withdrawals-on-jan-12th-until-quantum-recovery-goes-live/60414) | lu |

## 1. Vue d'ensemble

| Niveau | Solana | Ailleurs |
|---|---|---|
| **En production** | Transactions de 4096 o (format v1) ; coffre Winternitz (optionnel, applicatif) | Normes FIPS 204 et 205 finales ; Algorand (Falcon), NEAR et Sui (ML-DSA-65), Zcash (Bonsai, adresses transparentes) ; Liquid (deux transactions de démonstration SHRINCS) |
| **Implémenté, non activé** | ML-DSA-44 sur edgenet (réseau de test) ; registre de clés de secours (démonstration) ; multisig Squads (à vérifier) ; vérification Falcon dans les clients Anza et Firedancer ; prototype de migration des comptes ; cluster prototype (Falcon-512 pour transactions, shreds et gossip, Ax pour les votes) | BNB Chain et Hyperliquid sur testnet ; Ethereum et XRP Ledger sur réseaux de développement |
| **Proposé** | Feuille de route datée (février 2027, fin 2027) ; finalité post-quantique (SIMD-0772) ; Quantumglow | FIPS 206 (FN-DSA) en préparation, pas encore de brouillon public ; consensus de Sui, NEAR et Algorand ; EIP-8450, EIP-8483 et PQ Orbit (Ethereum) ; BIP-361 et Waystone (Bitcoin) |
| **Recherche** | Agrégation post-quantique des votes ; syscall Falcon (SIMD-0461, fermé en juin 2026) | Falcon + LaBRADOR ; Aerie ; Lemur |

Constat principal (2026-12-07, confirmé le 2026-12-24) : sur le mainnet de Solana, **aucune signature post-quantique ne protège encore le protocole**. Mais depuis le 3 décembre, la migration a des dates, et un cluster prototype couvre déjà trois des quatre surfaces (comptes, propagation, consensus). Le constat du 14 novembre (« prépare la migration sans l'avoir commencée ») est donc dépassé côté prototype, pas côté mainnet.

## 2. Solana

### 2.1 Les quatre surfaces exposées

Anza identifie quatre usages de la cryptographie à courbes elliptiques dans le protocole (lu, [Anza, 2026-04-27](https://www.anza.xyz/blog/securing-solana-against-a-powerful-quantum-adversary)) :

| Surface | Primitive actuelle | Risque | Mesure en place | Lien avec Quantum Atlas |
|---|---|---|---|---|
| Comptes | Ed25519 | vol de fonds par signature forgée | coffre Winternitz (optionnel) ; prototype de migration ; transactions Falcon-512 dans le cluster prototype ; ML-DSA-44 sur edgenet | sujet B : taille de transaction |
| Propagation des blocs (Turbine / Rotor) | signatures des shreds | inondation de shreds invalides, perte de disponibilité | aucune sur le mainnet ; Falcon-512 dans le cluster prototype (2026-12-01) | sujet B : un shred par paquet |
| Consensus (Alpenglow) | BLS12-381 | votes forgés, double dépense | aucune sur le mainnet ; votes Ax dans le cluster prototype (2026-12-01) ; SIMD-0772 et Quantumglow proposés | sujet A : taille de QC |
| Programmes utilisateurs | syscalls de vérification | multisigs et logiques d'autorisation vulnérables | aucune (syscall Falcon proposé) | — |

### 2.2 Déjà en place

| Mesure | Nature | Depuis | Source | Statut |
|---|---|---|---|---|
| **Transactions v1 de 4096 o** (SIMD-0296 / SIMD-0385) | protocole, mainnet | epoch 1035, 2026-09-15 | [solana.com](https://solana.com/upgrades/larger-transaction-sizes) | lu |
| **Coffre Winternitz** (Blueshift) : signatures à usage unique à base de hachage, garde à froid optionnelle, sans changement de protocole | applicatif, mainnet | « plus de deux ans » en avril 2026 | [Solana Foundation, 2026-04-27](https://solana.com/news/quantum-readiness) | lu |

L'augmentation de la taille des transactions est présentée par Anza comme une partie du travail préparatoire post-quantique (« increasing transaction sizes to accommodate larger post-quantum signatures », lu). C'est la seule mesure de niveau protocole déjà active. Elle ne rend rien résistant par elle-même : elle fait de la place. Le modèle le chiffre : une transaction Falcon-512 à clé portée fait 1714 o, hors de l'ancienne limite de 1232 o mais dans les 4096 o (scénario de référence 02).

### 2.3 Implémenté, non activé

| Mesure | État | Source | Statut |
|---|---|---|---|
| **Vérification Falcon** par Anza et par Firedancer, arrivées indépendamment au même choix | « initial implementation » publiée sur les deux dépôts GitHub ; implémentation Firedancer en attente d'audit | [Solana Foundation](https://solana.com/news/quantum-readiness) (lu) ; attente d'audit rapportée d'après le billet Jump Crypto | lu / à vérifier pour l'audit |
| **Prototype de migration des comptes** : preuve à divulgation nulle post-quantique de connaissance de la graine Ed25519, liant le compte à une nouvelle clé PQ sans changer d'adresse | preuve d'environ 400 kB produite en environ 55 ms (`anza-xyz/cryptography`, PR 10) ; d'après Baldimtsi, Chalkias et Roy (2025) | [Anza](https://www.anza.xyz/blog/securing-solana-against-a-powerful-quantum-adversary) | lu |
| **Transactions signées ML-DSA-44** (format v2, SIMD-0759) | sur edgenet, réseau de test public, depuis le 2026-12-17 | [Solana](https://solana.com/upgrades/post-quantum-transaction-signing) | lu |
| **Registre de clés de secours** | démonstration testée en local, sans audit | [pq-key-registry](https://github.com/solana-program/pq-key-registry) | lu |

Le prototype de migration a une propriété notable : il reste utilisable **après** l'arrivée d'un ordinateur quantique, pour qui possède encore sa phrase de récupération, à condition que la signature Ed25519 ait été désactivée (lu).

### 2.4 Proposé ou annoncé

| Mesure | État | Source | Statut |
|---|---|---|---|
| **Syscall de vérification Falcon** dans le runtime | SIMD-0461, ouverte le 2026-02-01 (precompile puis syscall), fermée sans fusion le 2026-06-17 : la vérification Falcon tourne déjà comme programme on-chain, Anza préfère des syscalls élémentaires. SIMD-0416 porte sur autre chose. | [PR 461](https://github.com/solana-foundation/solana-improvement-documents/pull/461) | lu |
| **Feuille de route avancée** (2026-12-17) : 8 Ko en janvier 2027 ; signatures ML-DSA-44, 12 Ko et finalité post-quantique en février ; Quantumglow fin 2027 | annoncée | [Solana Foundation](https://solana.com/news/solana-accelerates-post-quantum-roadmap-to-february-including-consensus) | lu |
| **Finalité post-quantique** (SIMD-0772) : votes ML-DSA-44 en plus de BLS | brouillon, fusionné dans le dépôt des propositions le 2026-12-23 | [PR 772](https://github.com/solana-foundation/solana-improvement-documents/pull/772) | lu |
| ~~Première feuille de route datée~~ (2026-12-03) : actifs au 31 mars 2027, consensus fin 2027 | **remplacée** le 2026-12-17 | [Anza](https://www.anza.xyz/blog/solanas-post-quantum-path-in-the-ai-era) | lu |
| ~~Feuille de route en trois phases sans date~~ (2026-04-27) : « no change is required today or likely anytime soon » | **dépassée** le 2026-12-03, gardée comme étape de la chronologie | [Solana Foundation](https://solana.com/news/quantum-readiness) | lu |
| **Quantumglow** : variante post-quantique d'Alpenglow | proposée par Anza le 2026-07-30 | [Anza](https://www.anza.xyz/blog/solanas-post-quantum-path-in-the-ai-era), [index du blog](https://www.anza.xyz/blog) | lu |

### 2.5 Ce qui reste ouvert

- **Consensus.** Alpenglow repose sur l'agrégation BLS. Anza cite deux pistes, sans en retenir une : leanXMSS agrégé par SNARK à base de hachage, et Falcon agrégé par LaBRADOR, dont l'analyse de sécurité post-quantique « n'est pas entièrement résolue » (lu). Anza note que la contrainte de Solana diffère de celle d'Ethereum : moins de validateurs, mais des signatures bien plus fréquentes, donc la latence de preuve et de vérification compte plus que la bande passante (lu). C'est l'objet des paliers 5 et 6.
- **Propagation.** Aucune mesure relevée pour l'authentification des shreds au 14 novembre ; le cluster prototype du 1er décembre signe shreds et gossip en Falcon-512 (lu, Anza 2026-12-03). Rien sur le mainnet.
- **Migration des utilisateurs.** Tout compte non migré avant le jour J reste vulnérable ; le choix entre déprécier ces comptes et laisser la surface ouverte n'est pas tranché (lu).
- **Calendrier de la menace** (hors périmètre de Quantum Atlas, cité pour contexte) : Anza estime à 3–5 % la probabilité d'un ordinateur capable de casser ECDLP-256 d'ici cinq ans (lu).

## 3. Normes

| Norme | Schéma | État | Source | Statut |
|---|---|---|---|---|
| FIPS 204 | ML-DSA | finale | [NIST](https://nvlpubs.nist.gov/nistpubs/fips/nist.fips.204.pdf) | lu |
| FIPS 205 | SLH-DSA | finale | [NIST](https://nvlpubs.nist.gov/nistpubs/fips/nist.fips.205.pdf) | lu |
| FIPS 206 | FN-DSA (Falcon) | en préparation : ni brouillon public ni version finale au 2026-12-24 ; le 2026-09-28, le NIST annonce une procédure de signature unique en virgule fixe et « a draft (and eventually a final version) » | [NIST, pqc-forum](https://groups.google.com/a/list.nist.gov/g/pqc-forum/c/7z-y5qp-W2Y/m/a11CmUsuBQAJ) | lu (absence de brouillon constatée par recherche, pas par une annonce) |

Conséquence pour Solana : le schéma retenu par les deux clients n'est pas encore une norme finale, et ses tailles (897 / 666 o) peuvent encore changer.

## 4. Autres chaînes

Relu dans les sources primaires le 2026-12-24, sauf Liquid (2026-12-07) et les mentions « à vérifier » (détail et citations aux §0 et §0 quater).

| Chaîne | Mesure | Niveau | Statut |
|---|---|---|---|
| Algorand | comptes Falcon par LogicSig (novembre 2025) puis natifs Falcon-1024 (v5.0.0, août 2026) ; votes post-quantiques annoncés pour le T2 2027 ; les preuves d'état signées Falcon ne sont pas relues ici | production (comptes) | lu |
| NEAR | ML-DSA-65 (FIPS 204) actif sur le mainnet depuis le 20 juillet 2026 (2.13) ; consensus hybride annoncé pour février et mars 2027 | production (comptes) | lu |
| Liquid (sidechain Bitcoin, Blockstream) | deux transactions de démonstration signées SHRINCS sur le réseau principal (2026-03-03), vérifiées par un contrat Simplicity, sans changement de consensus ; ancrage et signature des blocs restent classiques. Taille de signature (324 o selon la presse) non relue. | production | [lu](https://blog.blockstream.com/blockstream-research-demonstrates-quantum-resistant-transaction-signing-on-liquid-using-simplicity-smart-contracts/) |
| Sui | ML-DSA-65 actif sur le mainnet depuis le 9 décembre 2026 ; consensus en ML-DSA-44 annoncé pour février 2027 | production (comptes) | lu |
| Ethereum | réseaux de développement Hegotá ; objectif du premier semestre 2027, sans date de fork ; EIP-8483 et EIP-8141 prévues dans Hegotá ; PQ Orbit (EIP-8558) retenu pour Izar ; EIP-8450 toujours brouillon | implémenté (développement) | lu |
| BNB Chain | vérification ML-DSA-65 et SLH-DSA sur testnet (Hooke, 21 décembre 2026) ; mainnet visé de mi à fin janvier 2027 ; suite dans BEP-713 (brouillon) | implémenté (testnet) | lu |
| XRP Ledger | essais sur DevNet et AlphaNet ; signatures prêtes au vote fin T1 2027, transition au cours de 2027 | implémenté (essais) | lu |
| Zcash | Bonsai (à base de hachage) actif sur le mainnet depuis le 17 décembre 2026, adresses transparentes seulement, sur option | production (comptes) | lu |
| Hyperliquid | clé SLH-DSA en plus d'ECDSA sur testnet ; proposition technique attendue au T1 2027 (à vérifier) | implémenté (testnet) | lu |
| Bitcoin | BIP-361 (brouillon, avril 2026) : abandon progressif des signatures ECDSA/Schnorr après l'arrivée d'un type de sortie PQ ; section de déploiement retirée pendant la relecture (« not actionable »), pas en décembre ni faute de schéma consensuel comme le disait la presse | proposé | [lu](https://github.com/bitcoin/bips/pull/1895) |
| Bitcoin | Waystone (17 décembre 2026) et brouillon de BIP 363 (SHRINCS), sans consensus ni date d'activation | proposé | lu |

Hedera écrivait en avril 2026 qu'aucun grand réseau n'avait achevé une migration complète vers des signatures post-quantiques (à vérifier).

## 5. Ce que cela change pour Quantum Atlas

1. **L'hypothèse « 4096 o planifié » du PRD est dépassée** : la limite est active. La question RQ2 (part des transactions dépassant 1232 ou 4096 o) porte désormais sur un réseau où les deux formats coexistent.
2. **ML-DSA-44 devient le scénario de référence** pour les comptes (décision de Noé du 2026-12-25) : Solana l'annonce comme premier schéma natif du mainnet (février 2027, SIMD-0759) ; Falcon-512 (prototype Anza / Firedancer, FIPS 206 sans brouillon public) reste comme point de comparaison.
3. **Le mode « clé enregistrée »** du modèle correspond à la stratégie de migration d'Anza (lier une clé PQ à un compte existant) : la clé publique n'a alors plus à voyager à chaque transaction.
4. **Le coût de migration** est un coût en soi, absent du modèle : une preuve d'environ 400 kB par compte ne tient pas dans une transaction de 4096 o.
5. **Les shreds** sont une surface que le modèle ne couvre pas encore, alors que le prototype d'Anza les signe déjà en Falcon-512.
6. **Le registre de clés PQ** annoncé le 3 décembre correspond exactement au mode « clé enregistrée » du modèle : la comparaison portée / enregistrée devient une question de feuille de route, plus seulement d'hypothèse.
7. **Les votes Ax** (hachage, calqués sur XMSS) font de la famille « XMSS agrégé » un scénario Solana, pas seulement Ethereum : à intégrer au palier 5 dès que les tailles d'Ax sont publiées.

## 6. À vérifier en priorité

- Jour exact d'activation d'Alpenglow sur mainnet (octobre 2026 selon la Solana Foundation) ; tailles et sécurité d'Ax.
- Mise en service du registre de clés de Solana, annoncée pour décembre 2026 ; état réel du multisig de Squads.
- Annonce d'Hyperliquid du 4 décembre, à relire à la source.
- Taille de la signature SHRINCS employée sur Liquid (Waystone donne 548 à 4 615 o avec état, sans dire que Liquid utilise ces paramètres).
