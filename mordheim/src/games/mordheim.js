const turn = [
  { phase: 'Ralliement', stages: ['Vérifier la déroute', 'Ralliement et blessures'] },
  { phase: 'Mouvement', stages: ['Déclarer les charges', 'Mouvements obligatoires', 'Autres mouvements'] },
  { phase: 'Tir', stages: ['Résoudre les tirs'] },
  { phase: 'Corps à corps', stages: ['Résoudre les corps à corps', 'Vérifier la fin du tour'] }
];

export const phases = turn.map(({ phase }) => phase);
export const turnStages = turn.map(({ stages }) => stages);
