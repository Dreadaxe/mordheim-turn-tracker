export const turnTests = {
  animosity: {
    label: 'Animosité',
    text: 'Lancez 1D6 par figurine indiquée. Sur 1, lancez un second D6 et appliquez le résultat de la règle de bande.',
    source: 'https://mordheimer.net/docs/warbands/grade-1a-warbands/orc-mob'
  },
  stupidity: {
    label: 'Stupidité',
    text: 'Lancez 2D6 par figurine indiquée. Un résultat supérieur au Commandement est un échec. Appliquez alors les effets de Stupidité.',
    source: 'https://mordheimer.net/docs/rules/leadership-psychology#stupidity'
  }
};

const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();

export function groupTurnTests(group, faction = '') {
  if (group.turnTests) return group.turnTests;
  if (!/^(?:orc mob|orcs and goblins|orques et gobelins|bande d orques(?: et de gobelins)?)$/.test(normalize(faction))) return [];
  const profile = normalize(group.profile);
  if (profile === 'troll') return ['stupidity'];
  if (group.kind === 'henchman' && /^(?:orc boys|orc boyz|orc boy|boyz|guerriers? orques?|goblin warriors?|gobelins?|guerriers? gobelins?)$/.test(profile)) {
    return ['animosity'];
  }
  return [];
}
