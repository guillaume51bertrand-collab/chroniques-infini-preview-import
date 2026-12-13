# Remparts modulaires V2 — Atlas V9 / Colostle

- `base/` : 40 sprites PNG RGBA transparents.
- Six dossiers de biome : glaciaire, volcanique, desert, foret, oceanique, plaines-ancestrales.
- Total : 280 sprites PNG (40 base + 6 × 40 déclinaisons).
- Angles : 4 orientations × 3 variantes = 12.
- Murs droits : 4 orientations × 4 variantes = 16.
- Ouvertures : 4 orientations × 3 variantes = 12.
- Identifiants identiques entre biomes, pour remplacer les textures sans changer la géométrie.
- Canevas fixes : angles 256×224, murs et ouvertures 256×192, PNG RGBA transparent.
- Chaque manifeste décrit type, orientation, variante et nom de fichier.

Note : kit procédural de première passe. Tester l'échelle et les raccords dans PixiJS avec les fonds V9 réels avant remplacement des bibliothèques précédentes.
