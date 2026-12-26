# Quantum Atlas

Quantum Atlas suit la transition des blockchains à haut débit vers les signatures post-quantiques. Le projet rassemble un état des lieux sourcé des protocoles, un modèle de coûts unique en Rust/WebAssembly, des rejeux de transactions réelles et des mesures reproductibles réalisées sur des implémentations cryptographiques réelles.

**[Consulter le site en ligne](https://noegng.github.io/quantum-atlas/)**

## Explorer les résultats

- **[État des lieux](https://noegng.github.io/quantum-atlas/#/)** — quels réseaux protègent déjà des comptes sur le réseau principal, lesquels en sont aux essais ou aux propositions, et quelles échéances ont été annoncées ?
- **[Simuler un scénario](https://noegng.github.io/quantum-atlas/#/explorateur)** — une transaction signée en ML-DSA-44, Falcon-512 ou SLH-DSA tient-elle dans les formats Solana legacy (`1 232 o`) ou v1 (`4 096 o`) ? Quel débit, quel stockage, quel temps de vérification et quelle taille de certificat de quorum faut-il prévoir ?
- **[Vérifier les mesures](https://noegng.github.io/quantum-atlas/#/validation)** — comment les estimations du modèle se comparent-elles aux mesures Criterion sur les schémas individuels (`pqbench`) et aux bancs d’agrégation (`pqagg`), en affichant les écarts sans les masquer ?

## Principes de vérification

1. **Provenance obligatoire.** Chaque chiffre affiché porte un badge cliquable (`norme`, `publication`, `mesuré`, `hypothèse`) relié à sa source primaire. Les valeurs non encore confirmées restent marquées `à vérifier`.
2. **Aucun chiffre en dur.** Tous les paramètres vivent dans [`params/`](../../params/) (`schemes.toml`, `solana.toml`, `consensus.toml`, `hardware.toml`, `protocol_state.toml`) avec unités, provenance, sources et dates de relevé.
3. **Un seul modèle.** Tous les calculs tournent dans [`crates/pqcost-core`](../../crates/pqcost-core/) (Rust pur compilé en WebAssembly). Le dashboard TypeScript ne duplique aucun calcul et n’effectue aucune requête réseau vers un tiers à l’exécution.
4. **Estimations du modèle.** Le simulateur indique « estimation » pour les résultats du modèle, même lorsque les entrées ont été mesurées. Sur la page des mesures, le rapport de deux médianes d’un même essai reste étiqueté « mesuré ». Le [registre des performances](performance.md) donne pour chaque chiffre de performance la machine, la révision, la commande, les répétitions, les limites et les lacunes.
5. **Mesures reproductibles.** Les sorties JSON dans [`data/measured/`](../../data/measured/) et [`data/replay/`](../../data/replay/) consignent la machine, l’OS, la version de Rust, les bibliothèques mesurées et le commit exact.

## Structure du dépôt

| Chemin | Rôle |
|---|---|
| [`params/`](../../params/) | Paramètres sourcés (TOML) et état des protocoles |
| [`crates/pqcost-core/`](../../crates/pqcost-core/) | Modèle de coûts en Rust pur (sans E/S ni `unsafe`, compilable en `wasm32-unknown-unknown`) |
| [`crates/pqcost-wasm/`](../../crates/pqcost-wasm/) | Pont WebAssembly consommé par le tableau de bord |
| [`crates/pqbench/`](../../crates/pqbench/) | Banc de mesures Criterion pour les schémas de signature individuels (et BLS) |
| [`crates/pqagg/`](../../crates/pqagg/) | Espace de travail séparé pour les bancs d’agrégation post-quantique (`leanVM`, `Lemur`, `Falcon + LaBRADOR`) |
| [`crates/solana-replay/`](../../crates/solana-replay/) | Collecteur Solana en lecture seule et rejeu de tailles de transactions |
| [`web/`](../../web/) | Tableau de bord statique en TypeScript (bilingue FR/EN, Vite, Observable Plot) |
| [`data/`](../../data/) | Sorties JSON légères de `pqbench`, `pqagg` et `solana-replay`, et [registre versionné des performances](performance.md) |
| [`docs/`](../) | [État des lieux rédigé](../etat-des-lieux.md), [sources](../sources.md) et [journal des décisions](../journal.md) |

## Un premier résultat en une minute

Avec [Rust](https://rustup.rs/) seul, sur n’importe quelle machine et sans matériel particulier :

```sh
git clone https://github.com/noegng/quantum-atlas.git
cd quantum-atlas
cargo run --locked -p pqcost-core --example first_result
```

La commande calcule les sept scénarios de référence du modèle et les compare à des valeurs établies à la main. La dernière ligne attendue est :

```text
96/96 values identical to the reference
```

Le premier lancement télécharge aussi la version de Rust figée par le projet si elle manque. Les chiffres sont des entiers et rien n’est chronométré : la sortie doit être exactement la même que la nôtre.

Pour savoir ce qui manque à votre machine pour lancer le site, exécuter `node scripts/doctor.mjs`. Il n’installe rien et affiche la commande qui règle chaque manque.

## Lancer le site en local

Installer Rust avec `rustup`, Node.js 24 ou ultérieur et la version exacte de `wasm-bindgen-cli` indiquée dans [`Cargo.toml`](../../Cargo.toml).

```sh
git clone https://github.com/noegng/quantum-atlas.git
cd quantum-atlas
rustup show
cargo install wasm-bindgen-cli --version "=$(sed -n 's/^wasm-bindgen = "=\(.*\)"$/\1/p' Cargo.toml)" --locked
cd web
npm ci
npm run wasm
npm run dev
```

Depuis la racine du dépôt, lancer les tests avec :

```sh
cargo fmt --check
cargo clippy --locked --workspace --all-targets -- -D warnings
cargo test --locked --workspace
node --test scripts/rules.test.mjs scripts/performance.test.mjs
cd web && npm run typecheck && npm test && npm run build
```

## Contribuer

Les contributions sont bienvenues : vérification de paramètres `à vérifier` contre leurs sources primaires, mesures `pqbench` sur Linux x86_64, accessibilité des graphiques, exports CSV ou partage de scénarios par URL. Aucun prérequis en cryptographie n’est nécessaire pour la plupart de ces tâches.

Consulter **[CONTRIBUTING.md](../../CONTRIBUTING.md)** pour les conventions du dépôt et les étapes de contribution.

## Licence

[MIT](../../LICENSE)
