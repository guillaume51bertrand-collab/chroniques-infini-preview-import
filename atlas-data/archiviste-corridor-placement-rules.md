# Archiviste — règles de placement des couloirs V1

## Modèle du monde
- Une région est une entité carrée ou rectangulaire indépendante.
- Chaque région conserve son propre biome, son fond, ses dimensions et ses remparts.
- Un couloir est une entité de connexion indépendante. Il ne fusionne jamais les régions et ne remplace jamais un mur entier.
- Une connexion n’existe que si elle est enregistrée dans les données du monde et si les ouvertures correspondantes existent réellement.

## Connecteurs normalisés
Les ports sont exprimés dans le repère de la carte, vue du dessus : `N`, `E`, `S`, `W`.

| Sprite | Forme | Connecteurs |
|---|---|---|
| C01 | Droit horizontal | W, E |
| C02 | Droit vertical | N, S |
| C03 | Coude sud-est | E, S |
| C04 | Coude sud-ouest | W, S |
| C05 | T ouvert au nord | N, E, W |
| C06 | T ouvert au sud | S, E, W |
| C07 | T ouvert à l’ouest | N, S, W |
| C08 | T ouvert à l’est | N, S, E |
| C09 | Carrefour | N, E, S, W |
| C10 | Nœud / place | N, E, S, W |

## Procédure de placement obligatoire
1. Lire les régions concernées et leurs coordonnées/dimensions.
2. Lire les ouvertures de remparts réellement déclarées pour chaque région : côté, centre, largeur libre et niveau Z.
3. Déterminer le graphe de connexion voulu avant de choisir un sprite. Ne pas déduire une connexion d’une simple proximité visuelle.
4. Choisir le sprite dont les ports correspondent exactement aux branches de connexion requises. Pour un lien simple entre deux régions, préférer C01 ou C02 ; utiliser les pièces en T, croix ou nœud uniquement si plusieurs branches sont explicitement prévues.
5. Aligner chaque port sur le centre de l’ouverture correspondante. Les axes doivent rester cardinaux, sauf si un futur module diagonal est ajouté explicitement.
6. La bordure décorative du couloir doit être visuellement un peu plus étroite que le rempart de la région. En revanche, la largeur utile du passage doit coïncider avec la largeur libre de l’ouverture. Ne pas compenser un mauvais alignement en étirant le sprite de façon non uniforme.
7. Vérifier qu’aucun pilier, angle ou bloc de rempart ne masque l’ouverture, que le sol reste continu et qu’aucun vide transparent ne crée de fente.
8. Vérifier les deux extrémités avant de valider la connexion. Un couloir ne peut pas être validé avec un seul port raccordé.
9. Enregistrer la connexion avec : `connectionId`, `fromRegionId`, `fromSide`, `toRegionId`, `toSide`, `corridorSpriteId`, `position`, `rotation`, `levelZ`, `status`.
10. Si une ouverture, une dimension ou un raccord est inconnu, suspendre le placement et signaler l’information manquante ; ne jamais inventer la géométrie.

## Contrôle de cohérence
- Les régions restent séparées et persistantes.
- Les couloirs sont des compléments des remparts, pas des remparts de remplacement.
- Aucun drapeau, créneau ou décor médiéval classique n’est ajouté.
- Le style forestier reprend la pierre ancienne fissurée, la mousse, les racines, le lierre, les fougères et les fleurs du pack V4.
- Le manifeste `corridors-forest-v1.json` est la source des noms de fichiers et des ports déclarés.

## Limites du pack V1
Les dix PNG sont des sprites détourés à partir d’une planche conceptuelle. Le détourage alpha et l’apparence ont été inspectés, mais la géométrie métrique des ports et les raccords réels avec les ouvertures V4 doivent encore être validés dans PixiJS avant approbation définitive.
