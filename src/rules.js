const root = 'https://mordheimer.net/docs/';
export const sources = {
  turn: root + 'rules/the-turn', recovery: root + 'rules/recovery',
  injury: root + 'rules/wounds-and-injuries', psychology: root + 'rules/leadership-psychology',
  movement: root + 'rules/movement', shooting: root + 'rules/shooting',
  magic: root + 'magic', combat: root + 'rules/close-combat', blackpowder: root + 'weapons-armour/blackpowder',
  reikland: root + 'warbands/core-warbands/mercenaries',
  cavalcade: root + 'warbands/grade-1c-warbands/cursed-cavalcade', hired: root + 'campaigns/hired-swords'
};

// Les conditions sont des clés évaluées par le tracker. Les consignes restent consultables hors ligne.
export const reminders = [
  { phase: 0, condition: 'down', text: 'Confirmez si cette figurine se relève. Elle se déplace à demi-vitesse, ne court ni ne charge, et frappe en dernier ce tour.', source: sources.injury },
  { phase: 0, condition: 'stunned', text: 'Faites passer la figurine de sonnée à terre à la phase de Ralliement de sa bande.', source: sources.recovery },
  { phase: 0, condition: 'fleeing', text: 'Si le ralliement est possible, lancez 2D6. Un résultat inférieur ou égal au Commandement met fin à la fuite. Le guerrier rallié ne peut ni se déplacer ni tirer ce tour. En cas d’échec, il continue de fuir.', source: sources.recovery },
  { phase: 2, condition: 'reikland', text: 'Vérifiez la CT 4 des Tireurs du Reikland sur le profil utilisé.', source: sources.reikland },
  { phase: 1, condition: 'mountedAristocrat', text: 'L’Aristocrate est monté sur son Cauchemar et connaît la compétence Équitation (Cauchemar). Vérifiez les effets de la monture avant de déplacer le cavalier.', source: sources.cavalcade },
  { phase: 3, condition: 'stood', text: 'Cette figurine s’est relevée pendant ce tour et frappe en dernier.', source: sources.combat }
];


export const movementSteps = [
  [
    { label: 'Peut-il charger ?', text: 'Le guerrier doit pouvoir se déplacer librement. Un guerrier déjà engagé, en fuite, à terre, sonné ou qui vient de se relever ne peut pas charger.', source: sources.injury },
    { label: 'Visibilité', text: 'Pour une charge ordinaire, il faut une ligne dégagée vers la cible. Si elle est hors de vue, non cachée et à 4″ ou moins, lancez 1D6 et obtenez au plus l’Initiative du chargeur pour la détecter. Un 6 échoue toujours. En cas d’échec, le guerrier peut encore se déplacer normalement et tirer.', source: sources.movement + '#charge' },
    { label: 'Figurines cachées', text: 'Une figurine cachée peut déclarer une charge si elle remplit les conditions et se révèle en chargeant. Vous ne pouvez charger une cible cachée qu’une fois qu’elle est repérée. Un ennemi repère automatiquement une figurine cachée jusqu’à une distance égale à son Initiative en ps.', source: root + 'faqs#movement--hiding' },
    { label: 'Déclarer en premier', special: 'frenzy', text: 'Annoncez les charges et leurs cibles sans mesurer, avant tout autre déplacement. Vérifiez ensuite les charges imposées par la frénésie.', source: sources.movement + '#1-charge' },
    { label: 'Peur et interception', special: 'fear', text: 'Si le guerrier craint sa cible, testez son Commandement. En cas d’échec, il reste sur place. Un seul ennemi libre peut intercepter à 2″ ou moins du trajet.', source: sources.psychology + '#fear' },
    { label: 'Résoudre', text: 'Une charge permet jusqu’au double du Mouvement et suit le trajet le plus direct jusqu’au contact. Si la cible est hors de portée, avancez du Mouvement normal vers elle. Le guerrier ne tire pas ce tour.', source: sources.movement + '#charge' },
    { label: 'Escalader en chargeant', text: 'Vous pouvez escalader pendant une charge. Le guerrier doit commencer sa phase de Mouvement au contact de la paroi. La hauteur est limitée à son Mouvement normal, et la distance escaladée compte dans le trajet de charge. Réussissez un test d’Initiative pour poursuivre jusqu’à la cible. En cas d’échec en montée, le guerrier reste sur place. En descente, il tombe. Les animaux ne peuvent pas escalader. Les escaliers et les échelles se franchissent normalement.', source: root + 'faqs' },
    { label: 'Charge plongeante', text: 'Depuis un balcon ou un surplomb, visez un ennemi situé à 2″ ou moins du point de réception. Sautez de 6″ de haut au maximum et faites un test d’Initiative par tranche complète de 2″. Un échec entraîne une chute et arrête le mouvement. Si la charge réussit, le guerrier gagne +1 en Force et +1 pour toucher pendant la phase de corps-à-corps qui suit.', source: sources.movement + '#diving-charge' },
    { label: 'Frapper en premier', special: 'firstStrike', text: 'Le chargeur bénéficie de frappe en premier au premier round du corps-à-corps, même s’il est intercepté. Si plusieurs combattants ont cette priorité, départagez-les à l’Initiative, puis au dé en cas d’égalité.', source: sources.combat + '#who-strikes-first' }
  ],
  [
    { label: 'Fuite', text: 'Appliquez le résultat du ralliement. Si le guerrier continue de fuir, déplacez-le de 2D6ps vers le bord le plus proche, en évitant les ennemis. S’il atteint le bord, retirez-le du combat.', source: sources.psychology + '#all-alone' },
    { label: 'Stupidité', special: 'stupidity', text: 'Après un échec au test de début de tour, lancez 1D6 si le guerrier est libre de tout corps-à-corps. Sur 1–3, il avance droit devant à demi-vitesse et s’arrête devant un obstacle ou à 1ps d’un ennemi rencontré. Sur 4–6, il reste sur place.', source: sources.psychology + '#stupidity' },
    { label: 'Effets spéciaux', text: 'Appliquez les déplacements imposés par la bande, la monture, un sort ou le scénario au moment indiqué par leur règle. Par exemple, certains résultats d’animosité se résolvent dès le début du tour.', source: sources.psychology + '#animosity' }
  ],
  [
    { label: 'Rester sur place ou marcher', text: 'Chaque guerrier encore libre de se déplacer peut rester sur place ou avancer jusqu’à sa valeur de Mouvement.', source: sources.movement + '#moving' },
    { label: 'Courir', text: 'Après avoir déclaré les charges, mais avant de déplacer les chargeurs, mesurez depuis les positions du début du tour. Le guerrier peut courir jusqu’au double de son Mouvement si aucun ennemi ne se trouve à 8ps ou moins. Ignorez les ennemis en fuite, sonnés, à terre ou cachés. Déclarez ci-dessous la course en cochant « Couru » sur la ligne du guerrier. Il ne pourra pas tirer ce tour.', source: sources.movement + '#running' },
    { label: 'Ramper à terre', text: 'Un guerrier encore à terre peut ramper de 2ps. Au contact, il ne peut s’éloigner que si son adversaire combat aussi un autre guerrier.', source: sources.injury },
    { label: 'Se déplacer après s’être relevé', text: 'Ce tour, le guerrier se déplace à demi-vitesse, sans courir ni charger. S’il est engagé, il reste au contact.', source: sources.injury },
    { label: 'Franchir le terrain', text: 'Les escaliers et échelles se franchissent normalement. Le terrain difficile réduit la vitesse de moitié, le très difficile au quart. Un obstacle de moins de 1ps de haut peut être franchi sans ralentir.', source: sources.movement + '#terrain' },
    { label: 'Escalader', text: 'Commencez au contact de la paroi. Une figurine autre qu’un animal peut grimper ou descendre jusqu’à son Mouvement normal après un test d’Initiative réussi. Un échec bloque le mouvement en montée et provoque une chute en descente.', source: sources.movement + '#climbing' },
    { label: 'Sauter', text: 'Pour descendre, sautez au maximum de 6ps et faites un test d’Initiative par tranche complète de 2ps. Pour franchir un vide, annoncez le saut avant de mesurer, vérifiez le Mouvement restant et réussissez un test d’Initiative. Le vide ne peut pas dépasser 3ps.', source: sources.movement + '#jumping-down' },
    { label: 'Chute', text: 'Infligez 1D3 touches de Force égale à la hauteur de chute en ps. La chute ne permet ni sauvegarde d’armure ni coup critique. Le guerrier ne peut plus se déplacer ni se cacher ce tour.', source: sources.movement + '#falling' },
    { label: 'Se cacher', text: 'Déclarez la figurine cachée et posez un marqueur si elle termine le mouvement dans une position où elle peut se dissimuler. Une figurine qui a couru, fui, chargé ou est sonnée ne peut pas se cacher ce tour.', source: sources.movement + '#hiding' }
  ]
];

export const shootingPriority = [
  { label: 'Cible la plus proche', text: 'Tirez sur l’ennemi visible le plus proche parmi les cibles autorisées. Une figurine engagée au corps-à-corps ne peut pas être prise pour cible.', source: sources.shooting + '#closest-target' },
  { label: 'Cible plus facile à toucher', text: 'Vous pouvez choisir un ennemi plus éloigné s’il est plus facile à toucher. Par exemple, un ennemi à découvert peut être plus facile à atteindre qu’un ennemi plus proche derrière un couvert.', source: sources.shooting + '#closest-target' },
  { label: 'Fuite et blessures', text: 'Vous pouvez tirer sur les ennemis en fuite, à terre ou sonnés, ou les ignorer pour viser un autre ennemi.', source: sources.shooting + '#closest-target' },
  { label: 'Grande cible', text: 'Vous pouvez toujours choisir une Grande cible visible et autorisée, même si elle est plus éloignée ou à couvert.', source: sources.shooting + '#closest-target' },
  { label: 'Tir en hauteur', text: 'À plus de 2ps au-dessus de la table, vous pouvez choisir la cible visible autorisée de votre choix. Si des ennemis pouvant être pris pour cible sont visibles dans le même bâtiment, vous devez viser l’un d’eux.', source: sources.shooting + '#shooting-from-an-elevated-position' }
];

export const allAlone = [
  'À la fin de sa propre phase de corps-à-corps, un guerrier doit tester s’il combat seul au moins deux adversaires et n’a aucun allié dans un rayon de 6ps. Les alliés à terre, sonnés ou en fuite ne comptent pas.',
  'Lancez 2D6. Si le résultat est inférieur ou égal à son Commandement, le guerrier reste au combat.',
  'En cas d’échec, chaque adversaire peut lui infliger une touche automatique. S’il survit, il fuit de 2D6ps droit à l’opposé de ses adversaires. Il pourra tenter de se rallier au début de son prochain tour.'
];

export const recoverySteps = [
  [
    { label: 'Compter les pertes', text: 'Au début du tour, vérifiez si au moins 25 % des figurines de la bande active sont hors de combat, selon le décompte ci-dessous.', source: sources.psychology + '#the-rout-test' },
    { label: 'Tester la déroute si nécessaire', text: 'Si le seuil est atteint, faites le test de déroute. En cas d’échec, la bande perd et la partie s’arrête.', source: sources.psychology + '#the-rout-test' },
    { label: 'Résoudre les tests de début de tour', text: 'Si la partie continue, faites les éventuels tests indiqués sous le décompte.' }
  ],
  [
    { label: 'Rallier', text: 'Pour chaque guerrier en fuite, vérifiez la figurine la plus proche en ignorant celles qui sont en fuite, sonnées, à terre ou cachées. Si la plus proche est un ennemi, le guerrier ne peut pas se rallier. Sinon, lancez 2D6. Le guerrier se rallie si le résultat est inférieur ou égal à son Commandement. En cas d’échec, résolvez sa fuite aux mouvements obligatoires.', source: sources.recovery },
    { label: 'Relever', text: 'Relevez les guerriers qui commencent le tour à terre.', source: sources.recovery },
    { label: 'Passer les sonnés à terre', text: 'Les guerriers qui commencent le tour sonnés passent à terre.', source: sources.recovery }
  ]
];

export const shootingSteps = [
  { label: 'Choisir un tireur', text: 'Un guerrier peut tirer une fois avec une arme de tir. Écartez ceux qui sont engagés, en fuite, à terre ou sonnés, ainsi que ceux qui ont couru, raté une charge ou se sont ralliés ce tour. Vérifiez les restrictions de l’arme.', source: sources.shooting },
  { label: 'Vérifier la portée', text: 'Mesurez après avoir déclaré la cible. Si elle est hors de portée, le tir est perdu.', source: sources.shooting },
  { label: 'Résoudre le tir', text: 'Partez du seuil affiché, qui tient compte de la CT, de la portée et du bonus de l’arme. Appliquez −1 pour un déplacement, −1 pour le couvert et +1 contre une Grande cible. Se relever ou pivoter sur place ne compte pas comme un déplacement. Vérifiez les exceptions de l’arme.', source: sources.shooting + '#hit-modifiers' },
  { label: 'Consigner les pertes', text: 'Mettez à jour l’état des figurines touchées après les jets de blessure, de sauvegarde et de dégâts applicables.', source: sources.injury },
  { label: 'Lancer un sort', text: 'Pendant le Tir, un lanceur peut tenter un sort sur 2D6. Il doit atteindre ou dépasser la difficulté. Il peut lancer après avoir couru ou même au corps-à-corps. Un guerrier à terre ou sonné ne peut pas lancer de sort. Vérifiez les conditions de ciblage du sort et choisissez entre lancer et tirer.', source: sources.magic }
];

export const combatSteps = [
  [
    { label: 'Déterminer l’ordre des attaques', text: 'Les guerriers engagés des deux bandes combattent. Vérifiez qui frappe en premier, l’Initiative et les effets qui font frapper en dernier.', source: sources.combat + '#who-strikes-first' },
    { label: 'Manier deux armes', text: 'Deux armes à une main donnent une attaque supplémentaire, ajoutée après les autres effets comme la Frénésie. Avec deux armes différentes, choisissez celle qui effectue une attaque et résolvez les autres avec la seconde.', source: sources.combat + '#fighting-with-two-weapons' },
    { label: 'Choisir les cibles au contact', text: 'Annoncez la répartition des attaques avant de lancer les dés. Un ennemi debout engagé avec le guerrier l’empêche d’attaquer les autres ennemis à terre ou sonnés.', source: sources.combat },
    { label: 'Résoudre les attaques', text: 'Effectuez les jets pour toucher. Si le défenseur peut utiliser la parade, résolvez-la avant de lancer pour blesser. Appliquez ensuite la sauvegarde et le jet de dégâts, puis consignez l’état.', special: 'parry', source: sources.combat },
    { label: 'Cible à terre ou sonnée', text: 'Au corps-à-corps, une cible à terre est touchée automatiquement et mise hors de combat si elle subit une blessure non sauvegardée. Une cible déjà sonnée attaquée au corps-à-corps est immédiatement hors de combat. Le même attaquant ne peut pas obtenir ce résultat automatique en mettant lui-même la cible à terre ou en la sonnant durant cette phase.', source: sources.combat },
    { label: 'Tester Seul contre Tous', text: 'À la fin de la phase, vérifiez quels guerriers de la bande active doivent faire ce test.', source: sources.psychology + '#all-alone' }
  ],
  [
    { label: 'Vérifier les pertes', text: 'Relisez le bilan avant de passer la main.' },
    { label: 'Vérifier la fin de partie', text: 'Appliquez les conditions de fin du scénario. Si la bataille continue, passez à l’autre bande.' }
  ]
];

export const specialRules = {
  parry: {
    name: 'Parade',
    text: 'Avec une arme ou une protection qui permet de parer, lancez 1D6. Pour annuler la touche, dépassez le meilleur jet de l’adversaire pour toucher. Une seule touche peut être parée par phase. Un 6 pour toucher, ou une attaque de Force au moins égale au double de celle du défenseur, ne peut pas être paré. Une épée associée à une rondache permet de relancer une parade ratée.',
    source: sources.combat + '#parry'
  },
  firstStrike: {
    name: 'Frappe en premier',
    text: 'Les figurines qui frappent en premier attaquent avant les autres. Si plusieurs y ont droit, départagez-les à l’Initiative décroissante, puis au dé en cas d’égalité. Les autres attaquent ensuite par ordre d’Initiative. Une figurine relevée à la phase de Ralliement de ce tour frappe en dernier dans tous les cas.',
    source: sources.combat + '#who-strikes-first'
  },
  frenzy: {
    name: 'Frénésie',
    text: 'Après les déclarations de charge, un guerrier frénétique doit charger si un ennemi est à portée. Au corps-à-corps, doublez sa caractéristique Attaques, puis ajoutez l’attaque éventuelle de l’arme tenue en deuxième main. Tant qu’un ennemi est à portée de charge, le guerrier ignore les autres effets de psychologie. S’il est mis à terre ou sonné, il perd la Frénésie pour le reste de la bataille.',
    source: sources.psychology + '#frenzy'
  },
  fear: {
    name: 'Peur',
    text: 'Un guerrier qui veut charger un ennemi qu’il craint teste son Commandement. En cas d’échec, il reste sur place et sa charge est ratée. S’il est lui-même chargé par un ennemi qu’il craint, testez lorsque la charge est déclarée et à portée. En cas d’échec, le guerrier ne touche que sur des 6 durant ce round. Les créatures qui causent la Peur ignorent ces tests.',
    source: sources.psychology + '#fear'
  },
  stupidity: {
    name: 'Stupidité',
    text: 'Au début de son tour, chaque guerrier sujet à la Stupidité teste son Commandement sur 2D6. En cas d’échec, il ne lance aucun sort et ne peut pas se battre au corps-à-corps jusqu’à son prochain tour. S’il est libre de tout combat, lancez 1D6. Sur 1–3, il avance droit devant à demi-vitesse, s’arrête devant un obstacle ou à 1ps d’un ennemi, peut tomber dans le vide et ne tire pas. Sur 4–6, il reste inactif.',
    source: sources.psychology + '#stupidity'
  }
};
