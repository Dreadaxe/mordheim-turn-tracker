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
  const declared = Object.keys(turnTests).filter(key => group.specialRules?.some(rule =>
    rule.split(/[,;\n]/).some(part => {
      const title = normalize(part.split(/[(:—–]/)[0]);
      return title === key || title === normalize(turnTests[key].label);
    })));
  if (group.turnTests) return [...new Set([...group.turnTests, ...declared])];
  if (!/^(?:orc mob|orcs and goblins|orques et gobelins|bande d orques(?: et de gobelins)?)$/.test(normalize(faction))) return declared;
  const profile = normalize(group.profile);
  if (profile === 'troll') return [...new Set([...declared, 'stupidity'])];
  if (group.kind === 'henchman' && /^(?:orc boys|orc boyz|orc boy|boyz|guerriers? orques?|goblin warriors?|gobelins?|guerriers? gobelins?)$/.test(profile)) {
    return [...new Set([...declared, 'animosity'])];
  }
  return declared;
}
