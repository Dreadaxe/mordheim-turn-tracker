const root = 'https://mordheimer.net/docs/weapons-armour/';
const missile = (aliases, range, strength, anchor, rule = '', modifiers = {}) =>
  ({ aliases, range, strength, source: root + 'missile#' + anchor, rule, ...modifiers });
const powder = (aliases, range, strength, anchor, rule, modifiers = {}) =>
  ({ aliases, range, strength, source: root + 'blackpowder#' + anchor, rule, ...modifiers });

const weapons = [
  missile(['arc', 'bow'], 24, '3', 'bow'),
  missile(['arc court', 'short bow', 'shortbow'], 16, '3', 'short-bow'),
  missile(['arc long', 'long bow', 'longbow'], 30, '3', 'long-bow'),
  missile(['arc elfique', 'arc elfe', 'elf bow'], 36, '3', 'elf-bow', 'Sauvegarde −1.'),
  missile(['arbalete', 'crossbow'], 30, '4', 'crossbow', 'Mouvement ou tir.'),
  missile(['arbalete a repetition', 'repeater crossbow'], 24, '3', 'repeater-crossbow', 'Deux tirs possibles, chacun à −1 pour toucher.'),
  missile(['pistolet-arbalete', 'pistolet arbalete', 'crossbow pistol'], 10, '4', 'crossbow-pistol', 'Peut aussi tirer au corps-à-corps.'),
  missile(['fronde', 'sling'], 18, '3', 'sling', 'Deux tirs à 9″ maximum si immobile, chacun à −1 pour toucher.'),
  missile(['javelot', 'javelots', 'javelin', 'javelins'], 8, 'Porteur', 'javelins', 'Arme de jet.'),
  missile(['couteau de jet', 'couteaux de jet', 'etoiles de jet', 'throwing knives', 'throwing stars', 'throwing knives/stars'], 6, 'Porteur', 'throwing-knives/stars', 'Ignore les pénalités de portée et de mouvement.', { ignoresLongRange: true }),
  powder(['pistolet', 'pistol'], 6, '4', 'pistol', 'Sauvegarde −2.'),
  powder(['pistolet de duel', 'pistolet de duelliste', 'pistolet de dueliste', 'duelling pistol', 'dueling pistol'], 10, '4', 'duelling-pistol', '+1 pour toucher. Sauvegarde −2.', { hitBonus: 1 }),
  powder(['arquebuse', 'handgun'], 24, '4', 'handgun', 'Mouvement ou tir. Recharge un tour sur deux. Sauvegarde −2.'),
  powder(['long fusil du hochland', 'fusil de chasse', 'hunting rifle', 'hochland long rifle'], 48, '4', 'hunting-rifle', 'Mouvement ou tir. Recharge un tour sur deux. Libre choix de la cible visible. Sauvegarde −2.'),
  powder(['tromblon', 'blunderbuss'], 'Ligne de 16″ × 1″', '3', 'blunderbuss', 'Un tir par bataille. Touche automatiquement les figurines sur la ligne.')
];
const pistolPairs = new Map([
  ['pistolets', 'pistolet'], ['pistols', 'pistol'],
  ['pistolets de duel', 'pistolet de duel'], ['pistolets de duelliste', 'pistolet de duel'],
  ['duelling pistols', 'duelling pistol'], ['dueling pistols', 'duelling pistol']
]);
const rangedLabel = /\b(?:arcs?|bows?|longbow|shortbow|arbaletes?|crossbows?|pistols?|pistolets?|arquebuses?|handguns?|rifles?|frondes?|slings?|tromblons?|blunderbuss|javelots?|javelins?|throwing)\b|\bde jet\b/;

export function rangedWeapon(label) {
  const name = label.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .replace(/^\d+\s*(?:[x×]\s*|\s+)/, '').replace(/\s+[x×]\s*\d+$/, '').replace(/\s+/g, ' ');
  const pairName = name.match(/^(?:paire de |brace of |pair of )(.+)$/)?.[1];
  const key = pistolPairs.get(pairName) ?? name;
  const profile = weapons.find(weapon => weapon.aliases.includes(key));
  if (!profile) return rangedLabel.test(name) ? { label } : null;
  let rule = profile.rule;
  if (key === 'pistolet' || key === 'pistol' || profile.source.endsWith('#duelling-pistol')) {
    rule += pairName ? ' La paire permet un tir chaque tour.' : ' Recharge un tour sur deux.';
  }
  return { ...profile, label, rule };
}

export function shotThresholds(weapon, shootingSkill) {
  if (!Number.isInteger(weapon.range) || !Number.isInteger(shootingSkill) || shootingSkill < 1) return null;
  const short = 7 - Math.min(shootingSkill, 10) - (weapon.hitBonus ?? 0);
  return {
    split: weapon.range / 2,
    short,
    long: short + (weapon.ignoresLongRange ? 0 : 1)
  };
}
