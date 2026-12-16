# Atlas V11 — règle de déplacement et de connexion des pièces

**Statut : règle de conception validée — 16 décembre 2026**

## Principe non négociable

Le monde est constitué de pièces autonomes, carrées ou rectangulaires, de dimensions variables. Chaque pièce possède son biome, son fond et son enceinte de remparts.

**Les déplacements entre pièces s'effectuent exclusivement par téléportation via des portails appariés.**

## Règles

- Aucun corridor, couloir, passage physique, route ou liaison dessinée ne relie deux pièces.
- Ne pas générer, dessiner, placer ni proposer de corridors dans l'Atlas V11.
- Chaque pièce reste une unité spatiale autonome et fermée par ses remparts.
- Les ouvertures de l'enceinte sont des entrées/sorties de téléportation, pas des débouchés vers un corridor.
- Chaque portail est associé à une destination précise : le portail jumelé d'une autre pièce.
- L'activation d'un portail téléporte directement le marqueur/personnage à la destination appariée.
- Le réseau du monde est donc un graphe logique de connexions entre portails, et non un réseau de corridors physiques.
- Le nombre d'entrées/sorties d'une pièce reste déterminé par les règles de génération Colostle déjà validées (jusqu'à cinq).

## Génération et représentation

La génération procédurale doit :
1. créer les pièces indépendamment ;
2. construire les enceintes de remparts et leurs ouvertures ;
3. créer des paires de portails et leurs destinations ;
4. vérifier que chaque destination existe et que les liens sont cohérents ;
5. représenter les connexions uniquement dans les données de navigation et par les portails visibles.

Aucun trait de connexion physique ne doit être tracé entre les pièces sur la carte.

## Ressources historiques

Les anciens fichiers et prototypes nommés « corridors » ou « couloirs » sont des archives historiques. Ils ne constituent pas une fonctionnalité validée et ne doivent pas être intégrés au moteur Atlas V11, au rendu, ni à la génération procédurale.

Cette règle prévaut sur toute ancienne proposition de bibliothèque de corridors.
