const root = 'https://mordheimer.net/docs/';
export const sources = {
  turn: root + 'rules/the-turn', recovery: root + 'rules/recovery',
  injury: root + 'rules/wounds-and-injuries', psychology: root + 'rules/leadership-psychology',
  movement: root + 'rules/movement', shooting: root + 'rules/shooting',
  combat: root + 'rules/close-combat', blackpowder: root + 'weapons-armour/blackpowder',
  reikland: root + 'warbands/core-warbands/mercenaries',
  cavalcade: root + 'warbands/grade-1c-warbands/cursed-cavalcade', hired: root + 'campaigns/hired-swords'
};

// Les conditions sont des clés évaluées par le tracker. Les consignes restent consultables hors ligne.
export const reminders = [
  { phase: 0, substep: 0, condition: 'always', text: 'Au début du tour de la bande active, vérifiez si au moins 25 % de ses figurines sont hors de combat, selon le décompte ci-dessous. Si le seuil est atteint, faites le test de déroute maintenant. En cas d’échec, la bande perd et la partie s’arrête.', source: sources.psychology + '#the-rout-test' },
  { phase: 0, substep: 1, condition: 'always', text: 'Ralliement : tentez de faire cesser la fuite des guerriers déjà en fuite. Si le test échoue, ils continuent de fuir. Blessures : les guerriers déjà à terre peuvent se relever. Ceux qui commencent le tour sonnés passent seulement à terre.', source: sources.recovery },
  { phase: 2, condition: 'always', text: 'Une figurine engagée ne peut pas tirer. Choisissez d’abord une cible selon la priorité ci-dessous, puis mesurez la portée. Si la cible est hors de portée, le tir est perdu.', source: sources.shooting },
  { phase: 3, condition: 'always', text: 'Les guerriers engagés des deux bandes combattent. Vérifiez l’ordre des attaques, puis les tests « Seul contre Tous » à la fin de la phase de la bande active.', source: sources.combat },
  { phase: 0, condition: 'down', text: 'Confirmez si cette figurine se relève. Elle se déplace à demi-vitesse, ne court ni ne charge, et frappe en dernier ce tour.', source: sources.injury },
  { phase: 0, condition: 'stunned', text: 'Faites passer la figurine de sonnée à terre à la récupération de sa bande.', source: sources.recovery },
  { phase: 0, condition: 'fleeing', text: 'Si le ralliement est possible, lancez 2D6. Un résultat inférieur ou égal au Commandement met fin à la fuite. Le guerrier rallié ne peut ni se déplacer ni tirer ce tour. En cas d’échec, il continue de fuir.', source: sources.recovery },
  { phase: 2, condition: 'reikland', text: 'Vérifiez la CT 4 des Tireurs du Reikland sur le profil utilisé.', source: sources.reikland },
  { phase: 1, condition: 'mountedAristocrat', text: 'L’Aristocrate est monté sur son Cauchemar et connaît la compétence Équitation (Cauchemar). Vérifiez les effets de la monture avant de déplacer le cavalier.', source: sources.cavalcade },
  { phase: 3, condition: 'stood', text: 'Cette figurine s’est relevée pendant ce tour et frappe en dernier.', source: sources.combat }
];


export const movementSteps = [
  {
    title: 'Charges',
    items: [
      { label: 'Déclarer en premier', text: 'Annoncez les charges et leurs cibles sans mesurer, avant tout autre déplacement. Vérifiez ensuite les charges imposées par la frénésie.', source: sources.movement + '#1-charge' },
      { label: 'Peut-il charger ?', text: 'Le guerrier doit pouvoir se déplacer librement. Un guerrier déjà engagé, en fuite, à terre, sonné ou qui vient de se relever ne peut pas charger.', source: sources.injury },
      { label: 'Visibilité', text: 'Pour une charge ordinaire, il faut une ligne dégagée vers la cible. Si elle est hors de vue, non cachée et à 4″ ou moins, réussissez un test d’Initiative pour la détecter. En cas d’échec, le guerrier peut encore se déplacer normalement et tirer.', source: sources.movement + '#charge' },
      { label: 'Figurines cachées', text: 'Une figurine cachée peut déclarer une charge si elle remplit les conditions et se révèle en chargeant. Vous ne pouvez charger une cible cachée qu’une fois qu’elle est repérée. Un ennemi repère automatiquement une figurine cachée jusqu’à une distance égale à son Initiative en ps.', source: root + 'faqs#movement--hiding' },
      { label: 'Peur et interception', text: 'Si le guerrier craint sa cible, testez son Commandement. En cas d’échec, il reste sur place. Un seul ennemi libre peut intercepter à 2″ ou moins du trajet.', source: sources.psychology + '#fear' },
      { label: 'Résoudre', text: 'Une charge permet jusqu’au double du Mouvement et suit le trajet le plus direct jusqu’au contact. Si la cible est hors de portée, avancez du Mouvement normal vers elle. Le guerrier ne tire pas ce tour.', source: sources.movement + '#charge' },
      { label: 'Charge plongeante', text: 'Depuis un balcon ou un surplomb, visez un ennemi situé à 2″ ou moins du point de réception. Sautez de 6″ de haut au maximum et faites un test d’Initiative par tranche complète de 2″. Un échec entraîne une chute et arrête le mouvement. Si la charge réussit, le guerrier gagne +1 en Force et +1 pour toucher pendant la phase de corps à corps qui suit.', source: sources.movement + '#diving-charge' },
      { label: 'Frapper en premier', text: 'Le chargeur bénéficie de « frappe en premier » au premier round de la mêlée, même s’il est intercepté. Si plusieurs combattants ont cette priorité, départagez-les à l’Initiative, puis au dé en cas d’égalité.', source: sources.combat + '#who-strikes-first' }
    ]
  },
  {
    title: 'Mouvements obligatoires',
    items: [
      { label: 'Fuite', text: 'Appliquez le résultat du ralliement. Si le guerrier continue de fuir, déplacez-le de 2D6 ps vers le bord le plus proche, en évitant les ennemis. S’il atteint le bord, retirez-le du combat.', source: sources.psychology + '#all-alone' },
      { label: 'Stupidité', text: 'Après un échec au test de début de tour, lancez 1D6 si le guerrier est libre de tout corps à corps. Sur 1–3, il avance droit devant à demi-vitesse et s’arrête devant un obstacle ou à 1 ps d’un ennemi rencontré. Sur 4–6, il reste sur place.', source: sources.psychology + '#stupidity' },
      { label: 'Effets spéciaux', text: 'Appliquez les déplacements imposés par la bande, la monture, un sort ou le scénario au moment indiqué par leur règle. Par exemple, certains résultats d’animosité se résolvent dès le début du tour.', source: sources.psychology + '#animosity' }
    ]
  },
  {
    title: 'Déplacements restants',
    items: [
      { label: 'Rester sur place ou marcher', text: 'Chaque guerrier encore libre de se déplacer peut rester sur place ou avancer jusqu’à sa valeur de Mouvement.', source: sources.movement + '#moving' },
      { label: 'Courir', text: 'Après avoir déclaré les charges, mais avant de déplacer les chargeurs, mesurez depuis les positions du début du tour. Le guerrier peut courir jusqu’au double de son Mouvement si aucun ennemi ne se trouve à 8 ps ou moins. Ignorez les ennemis en fuite, sonnés, à terre ou cachés. Déclarez ci-dessous la course en cochant « Couru » sur la ligne du guerrier. Il ne pourra pas tirer ce tour.', source: sources.movement + '#running' },
      { label: 'Ramper à terre', text: 'Un guerrier encore à terre peut ramper de 2 ps. Au contact, il ne peut s’éloigner que si son adversaire combat aussi un autre guerrier.', source: sources.injury },
      { label: 'Se déplacer après s’être relevé', text: 'Ce tour, le guerrier se déplace à demi-vitesse, sans courir ni charger. S’il est engagé, il reste au contact.', source: sources.injury },
      { label: 'Franchir le terrain', text: 'Les escaliers et échelles se franchissent normalement. Le terrain difficile réduit la vitesse de moitié, le très difficile au quart. Un obstacle de moins de 1 ps de haut peut être franchi sans ralentir.', source: sources.movement + '#terrain' },
      { label: 'Escalader', text: 'Commencez au contact de la paroi. Une figurine autre qu’un animal peut grimper ou descendre jusqu’à son Mouvement normal après un test d’Initiative réussi. Un échec bloque le mouvement en montée et provoque une chute en descente.', source: sources.movement + '#climbing' },
      { label: 'Sauter', text: 'Pour descendre, sautez au maximum de 6 ps et faites un test d’Initiative par tranche complète de 2 ps. Pour franchir un vide, annoncez le saut avant de mesurer, vérifiez le Mouvement restant et réussissez un test d’Initiative. Le vide ne peut pas dépasser 3 ps.', source: sources.movement + '#jumping-down' },
      { label: 'Se cacher', text: 'Déclarez la figurine cachée et posez un marqueur si elle termine le mouvement dans une position où elle peut se dissimuler. Une figurine qui a couru, fui, chargé ou est sonnée ne peut pas se cacher ce tour.', source: sources.movement + '#hiding' }
    ]
  }
];

export const shootingPriority = [
  { label: 'Cible la plus proche', text: 'Tirez sur l’ennemi visible le plus proche parmi les cibles autorisées. Une figurine engagée au corps à corps ne peut pas être prise pour cible.', source: sources.shooting + '#closest-target' },
  { label: 'Cible plus facile à toucher', text: 'Vous pouvez choisir un ennemi plus éloigné s’il est plus facile à toucher. Par exemple, un ennemi à découvert peut être plus facile à atteindre qu’un ennemi plus proche derrière un couvert.', source: sources.shooting + '#closest-target' },
  { label: 'Fuite et blessures', text: 'Vous pouvez tirer sur les ennemis en fuite, à terre ou sonnés, ou les ignorer pour viser un autre ennemi.', source: sources.shooting + '#closest-target' },
  { label: 'Grande cible', text: 'Vous pouvez toujours choisir une Grande cible visible et autorisée, même si elle est plus éloignée ou à couvert.', source: sources.shooting + '#closest-target' },
  { label: 'Tir en hauteur', text: 'À plus de 2 ps au-dessus de la table, vous pouvez choisir la cible visible autorisée de votre choix. Si des ennemis pouvant être pris pour cible sont visibles dans le même bâtiment, vous devez viser l’un d’eux.', source: sources.shooting + '#shooting-from-an-elevated-position' }
];

export const allAlone = [
  'À la fin de sa propre phase de corps à corps, un guerrier doit tester s’il combat seul au moins deux adversaires et n’a aucun allié dans un rayon de 6 ps. Les alliés à terre, sonnés ou en fuite ne comptent pas.',
  'Lancez 2D6. Si le résultat est inférieur ou égal à son Commandement, le guerrier reste au combat.',
  'En cas d’échec, chaque adversaire peut lui infliger une touche automatique. S’il survit, il fuit de 2D6 ps droit à l’opposé de ses adversaires. Il pourra tenter de se rallier au début de son prochain tour.'
];
