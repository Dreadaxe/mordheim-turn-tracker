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
  { phase: 0, condition: 'always', text: 'Commencez par la déroute si elle est requise. Résolvez ensuite les ralliements et la récupération de votre bande.', source: sources.recovery },
  { phase: 1, condition: 'always', text: 'Déclarez les charges, puis résolvez les mouvements obligatoires et les déplacements restants.', source: sources.movement },
  { phase: 2, condition: 'always', text: 'Vérifiez ligne de vue, portée, couvert et priorité de cible avant de tirer. Les figurines engagées ne tirent pas.', source: sources.shooting },
  { phase: 3, condition: 'always', text: 'Les guerriers engagés des deux bandes combattent. Vérifiez l’ordre des attaques, puis les tests « Tout seul » à la fin de la phase de la bande active.', source: sources.combat },
  { phase: 0, condition: 'down', text: 'Confirmez si cette figurine se relève. Elle se déplace à demi-vitesse, ne court ni ne charge, et frappe en dernier ce tour.', source: sources.injury },
  { phase: 0, condition: 'stunned', text: 'Faites passer la figurine de sonnée à terre à la récupération de sa bande.', source: sources.recovery },
  { phase: 0, condition: 'fleeing', text: 'Vérifiez si le ralliement est permis, lancez 2D6 sous le Commandement et enregistrez le résultat sur sa fiche.', source: sources.recovery },
  { phase: 2, condition: 'pistol', text: 'Vérifiez le rechargement. Un pistolet ordinaire tire un tour sur deux. Une paire permet d’alterner.', source: sources.blackpowder },
  { phase: 2, condition: 'reikland', text: 'Vérifiez la CT 4 des Tireurs du Reikland sur le profil utilisé.', source: sources.reikland },
  { phase: 1, condition: 'mountedAristocrat', text: 'L’Aristocrate est monté sur son Cauchemar et connaît la compétence Équitation (Cauchemar). Vérifiez les effets de la monture avant de déplacer le cavalier.', source: sources.cavalcade },
  { phase: 3, condition: 'stood', text: 'Cette figurine s’est relevée pendant ce tour et frappe en dernier.', source: sources.combat }
];

export const ranged = equipment => /(?:\barcs?\b|\bbows?\b|longbow|shortbow|arbal[eè]te|crossbow|pistol|arquebuse|handgun|rifle|fronde|sling|tromblon|blunderbuss|javel|throwing|de jet)/i.test(equipment);
