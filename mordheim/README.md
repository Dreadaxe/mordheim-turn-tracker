# Carnet de Mordheim

Assistant de bataille francophone pour deux joueurs sur le même appareil. JavaScript et Vite. Les listes, la partie et les bilans restent dans le navigateur.

## Lancer et tester

Node.js 24 et npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Le mode hors ligne s’active sur la version construite, servie en HTTPS ou sur localhost. Attendre **Prêt hors ligne** avant de couper le réseau. Revenir à la même adresse dans le même profil de navigateur pour reprendre la partie.

```sh
npx playwright install chromium
npm run test:e2e
```

`CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e` utilise le Chromium installé. Le test ouvre le build sous `/mordheim-tracker/`, importe les deux listes, attribue la ligne ambiguë, joue un tour de chaque camp, vérifie les états, ferme entièrement Chromium et redémarre avec le même profil en émulation hors ligne. Il résout ensuite la déroute et contrôle le contenu des deux téléchargements.

## Déployer sur GitHub Pages

Placez le code à la racine du dépôt, sur `main`. Dans **Settings → Pages**, sélectionnez **GitHub Actions** comme source. Le workflow `.github/workflows/pages.yml` construit et publie `dist/`. Le build utilise des liens relatifs et un service worker limité au sous-chemin de la publication.

## Jouer

1. Pour chaque bande, ouvrez un fichier ou collez le texte, puis analysez et corrigez l’aperçu. Une ligne à vérifier peut rester conservée, devenir une entrée ou être attribuée en équipement. Validez les deux bandes, renseignez le scénario et les notes de déploiement, puis choisissez la bande qui joue en premier.
2. Faites avancer le tour. Le numéro désigne le cycle des deux joueurs. La phase précédente permet de relire les rappels. **Annuler la saisie** restaure le dernier changement d’état, de récupération, d’attribution ou de déroute. La pile conserve 30 actions de jeu.
3. Déclarez les états et les engagements figurine par figurine. Les joueurs résolvent les dés, les distances, le scénario, les interactions spéciales et l’expérience à la table. Un passage hors de combat propose la liste des adversaires pour saisir l’attribution.
4. Terminez la bataille, renseignez le résultat, les objectifs et les gains confirmés, puis copiez le bilan ou téléchargez-le.

Les rappels en français sont embarqués. Les liens ouvrent les sources en ligne. Modifiez les entrées `phase`, `condition`, `text` et `source` de `src/rules.js` puis reconstruisez. La couverture comprend les phases, quelques états et armes, le Reikland et l’Aristocrate de la Cavalcade. L’équipement complet reste consultable dans le panneau des figurines.

## Formats natifs v1

### Bande

`format: "mordheim-tracker/roster"`, `version: 1`, `name`, `faction` (facultatif), `groups` et éventuellement `unresolved` (tableau de `{line, text}`).

Chaque entrée de `groups` contient `name`, `profile` (libre), `kind` (`hero`, `henchman`, `other`), `count` (entier de 1 à 100), et `equipment` (tableau de libellés complets, quantités et paires comprises). `source` peut contenir le passage d’origine. `routCounts` et `routParticipant` règlent respectivement la prise en compte des pertes et celle de l’effectif initial pour la déroute. Les deux valent vrai par défaut, avec deux exceptions reconnues à l’import : les Sabretusks des Maneaters pour les pertes et le Ninja pour l’ensemble du calcul. Une règle spéciale explicite de la liste peut aussi signaler une exclusion. L’aperçu indique les exceptions détectées.

Les listes d’exemple sont dans `public/exemples/`. `cavalcade.json` et `reikland.txt` sont des démonstrations créées pour le tracker. Pour le texte, utilisez des sections FR ou EN, un guerrier par puce, la quantité en tête et les armes après `:` ou sur des lignes indentées. `Nom — Profil` permet de distinguer le guerrier de son type.

### Bilan

`format: "mordheim-tracker/battle"`, `version: 1`, `scenario`, `round`, `finished`, `teams` (deux bandes) et `events` (journal des faits). Une bande contient `name`, `faction`, `result` (`pending`, `win`, `loss`, `draw`), `objectives`, `teamXp` et `groups`. Les groupes reprennent les choix de liste, ont un `id` propre et contiennent les `figures`. Chaque figurine relie son `groupId` à ce groupe et possède un `id`, un `name`, un `state` (`ready`, `down`, `stunned`, `out`, `fleeing`) et `engaged`.

Les champs `teamXp` et `xp` des groupes ou des figurines sont des chaînes décimales saisies à la table. La chaîne vide signifie qu’aucun gain n’a été confirmé. Les faits d’une mise hors de combat sont décrits par un événement `type: "out"` avec `target` et `by` (ID de figurine ou `null` pour une attribution inconnue). Ignorer les événements avec `cancelled: true` pour calculer les gains. Les événements `rout`, `recovery` et `rally` conservent leurs résultats ou états de départ. Le contexte d’un événement contient `step` (index de phase absolu à partir de zéro), `round` (à partir de 1), `phase` (0 à 3) et `side` (indice de bande active). Le texte restitue les participants groupés, les états, les objectifs, les mises hors de combat, les ralliements et la déroute.

## Provenance et compatibilité

Voir [la matrice des formats et les sources](COMPATIBILITE.md). Aucun gestionnaire tiers n’a été validé pour reprendre automatiquement le bilan. Le texte peut servir de relevé pour la saisie manuelle.

Les fiches de phase affichent les guerriers concernés et les caractéristiques utiles. Le **Tir** affiche la CT et les armes de tir portées, avec les portées, forces et règles des armes référencées. Cochez **A couru ce tour** pendant les déplacements restants pour écarter la figurine de la vue Tir de ce tour. Les conditions de course, de rechargement et de scénario se vérifient à la table. Le panneau **Toutes les figurines et leurs états** permet de consulter les deux bandes et de saisir un état même si la figurine est absente de la vue principale.

Une entrée du JSON natif peut définir un objet facultatif `stats` avec les clés `M`, `CC`, `CT`, `F`, `E`, `PV`, `I`, `A`, `Cd` et des entiers positifs ou nuls. Ces valeurs sont modifiables dans l’aperçu et priment sur les profils de base reconnus des deux bandes d’exemple. BitDeathLabs fournit les valeurs importées. Les armes de tir usuelles sont référencées en français et en anglais, avec un renvoi vers leur fiche. [Armes de tir](https://mordheimer.net/docs/weapons-armour/missile) · [Armes à poudre](https://mordheimer.net/docs/weapons-armour/blackpowder)

### Parcours de la branche atelier-tour

À l’étape des charges, consignez le résultat joué à la table. Une charge réussie marque les figurines au contact comme engagées. Une charge ratée retire le guerrier des déplacements restants et des tireurs du tour. Pendant le tir, **Consigner un résultat de tir** donne accès aux états et aux caractéristiques défensives des cibles de l’autre bande, ainsi qu’à l’attribution d’une mise hors de combat. Les distances, les éventuelles interceptions et la légalité des cibles sont vérifiées sur la table.

Les rappels de début de tour détectent l’Animosité des Orc Boyz et des Guerriers gobelins et la Stupidité du Troll de la bande Orc Mob. Placez les règles attachées à une entrée sous une ligne `Règles spéciales :` dans une liste texte, ou dans `specialRules` dans le JSON natif (chaîne ou tableau de libellés). Les identifiants `animosity` et `stupidity` de `turnTests` restent acceptés dans les exports existants.
