---
name: verify
description: Vérifier le site de Quantum Atlas comme un visiteur, dans un vrai navigateur. À utiliser après tout changement de web/ ou de params/, avant de dire qu'un travail sur le site est terminé, et quand Noé demande de vérifier le site.
---

# Vérifier le site

Depuis `web/`, avec `agent-browser` installé :

```sh
npm run build
node scripts/check-rendered.mjs
node scripts/check-visitor.mjs <dossier hors du dépôt>
```

- `check-rendered.mjs` : tout est présent sur les pages, avec un badge et la bonne valeur.
- `check-visitor.mjs` : un visiteur accomplit les quatre tâches de `docs/site-test-protocole.md` avec de vrais clics. Le script dépose une capture par tâche dans le dossier.

Si `crates/` ou `params/` a changé, lancer d'abord `npm run wasm`.

## Ensuite, regarder

1. Ouvrir les captures du script, téléphone et ordinateur : texte coupé, superposé ou illisible.
2. Refaire à la main, dans le navigateur, le parcours touché par le changement. Les scripts ne connaissent pas une nouveauté : si elle compte pour un visiteur, l'ajouter à la tâche concernée.
3. Chercher l'erreur qui prime sur toutes les autres : une préparation lue comme une protection.

## Quand un contrôle échoue

Corriger le site. Ne changer le contrôle que si Noé a voulu le changement, et le dire. Un contrôle retiré ou assoupli s'annonce toujours.

## Rendre compte

Donner la sortie des deux scripts, ce qui a été regardé, et ce qui ne l'a pas été. Restent à Noé : VoiceOver, le parcours complet au clavier et la clarté pour un vrai lecteur. Les scripts vérifient l'adresse des sources, pas leur contenu.
