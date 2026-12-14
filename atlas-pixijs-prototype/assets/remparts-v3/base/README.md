# Remparts V3 — bibliothèque de base (40 sprites)

## Contenu
- 12 angles : 4 orientations × 3 variantes
- 16 murs : 4 orientations × 4 variantes
- 12 ouvertures : 4 orientations × 3 variantes

## Compatibilité
- Les 40 identifiants et noms de fichiers de la bibliothèque V2 sont conservés.
- Chaque PNG conserve exactement les dimensions de canevas V2.
- La boîte alpha de chaque sprite est replacée sur les mêmes coordonnées que dans V2.
- Les PNG sont en RGBA avec fond transparent.
- Ancre prévue : centre (`anchor.set(0.5, 0.5)`).
- Les sprites sont fournis dans leurs fichiers directionnels ; ne pas leur appliquer de rotation automatique.

## Installation isolée
Copier le dossier `assets/remparts-v3/base/` dans le projet de test.
Ne pas écraser `assets/remparts-v2/base/` ni les six bibliothèques de biome V2.

## Validation
Le manifeste est contrôlé : 40 identifiants uniques, 40 fichiers présents,
dimensions et boîtes alpha identiques aux sources V2.
Le rendu doit encore être testé dans le prototype PixiJS avant toute promotion
dans l'application principale. Vérifier notamment les quatre côtés, les angles,
les raccords, les portes et l'ordre des calques.
