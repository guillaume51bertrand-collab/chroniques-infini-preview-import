# Atlas V11 — noyau de génération procédurale

Cette branche introduit un noyau de génération de données isolé. Il ne modifie ni l'application principale, ni le Worker, ni le prototype V11 actuellement publié.

## Garanties du noyau

- Génération déterministe à partir d'une graine entière.
- Pièces autonomes, carrées ou rectangulaires, dimensions variables.
- Placement spatial déterministe sur la carte monde, sans chevauchement ; les intervalles sont des espaces vides, pas des liaisons.
- Périmètre fermé pour chaque pièce.
- Réseau connecté par paires de portails de téléportation uniquement.
- Chaque pièce possède entre 1 et 5 extrémités de portail.
- Chaque portail connaît sa destination et le portail apparié.
- Validation des destinations, des identifiants, des degrés et de la connexité.
- Aucun couloir, passage physique, route ou liaison dessinée n'est généré.

## API

`generateWorld(config)` reçoit :

- `roomCount` : nombre de pièces (2 à 500).
- `seed` : graine entière reproductible.
- `biomes` : catalogue de biomes fourni par l'application.
- `dimensionRange` : bornes `min` et `max` des dimensions des pièces.
- `extraPortalPairs` (facultatif) : nombre de paires de téléportation supplémentaires, en plus de l'arbre connecté minimal.

Le moteur reçoit le catalogue des sept biomes validés : Forêt ancestrale, Grand Désert, Plaines ancestrales, Terres gelées, Marais et tourbières, Océan et archipels, Terres volcaniques. La liste reste injectée par configuration afin de ne pas coupler l'algorithme au rendu.

`validateWorld(world)` renvoie un rapport de validité et des statistiques. Il contrôle aussi les positions et détecte tout chevauchement entre pièces.

## Fichiers

- `engine.mjs` : moteur pur, sans dépendance de rendu.
- `engine.test.mjs` : tests déterministes et stress tests sur 250 graines, avec le catalogue des sept biomes.

## Hors périmètre à ce stade

Ce noyau ne dessine pas encore les pièces sur la carte monde, ne choisit pas les fonds de biome et ne pose pas les sprites de remparts. Le placement spatial abstrait est généré, mais le rendu graphique reste une étape séparée. Ces étapes viendront après validation du modèle de données et du catalogue définitif.
