import { rangedWeapon } from './weapons.js';

const rules = 'https://mordheimer.net/docs/weapons-armour/close-combat#';
const catalogue = [
  { aliases: ['dague', 'dagger'], anchor: 'dagger', pairsWithDagger: true, modifier: 0, rule: 'Donne +1 à la sauvegarde adverse, ou une sauvegarde de 6+ si elle n’en a pas.' },
  { aliases: ['epee', 'sword'], anchor: 'sword', pairsWithDagger: true, modifier: 0, rule: 'Parade.' },
  { aliases: ['hache', 'axe'], anchor: 'axe', pairsWithDagger: true, modifier: 0, rule: 'Modificateur de sauvegarde supplémentaire de −1.' },
  { aliases: ['massue', 'masse', 'marteau', 'club', 'mace', 'hammer'], anchor: 'club,-mace-or-hammer', pairsWithDagger: true, modifier: 0, rule: 'Contondant : un résultat de 2 à 4 sur le jet de dégâts met la cible sonnée.' },
  { aliases: ['lance', 'spear'], anchor: 'spear', modifier: 0, rule: 'Frappe en premier au premier round. Bouclier ou rondache seulement dans l’autre main. +1 F en charge montée.' },
  { aliases: ['hallebarde', 'halberd'], anchor: 'halberd', twoHanded: true, modifier: 1, rule: 'À deux mains.' },
  { aliases: ['arme a deux mains', 'double-handed weapon', 'great weapon'], anchor: 'double-handed-weapon', twoHanded: true, modifier: 2, rule: 'À deux mains. Frappe en dernier, même en charge.' },
  { aliases: ['fleau', 'flail'], anchor: 'flail', twoHanded: true, modifier: 0, rule: 'À deux mains. +2 F au premier round seulement.' },
  { aliases: ['morgenstern', 'morning star'], anchor: 'morning-star', modifier: 0, rule: '+1 F au premier round seulement. Bouclier permis dans l’autre main.' }
];

const normalize = label => label.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
  .replace(/^\d+\s*(?:[x×]\s*|\s+)/, '').replace(/\s+[x×]\s*\d+$/, '');

export const isArmour = label => /\b(?:armure|armou?r|bouclier|shield|rondache|buckler|casque|helmet)s?\b/i.test(label);

export function meleeWeapon(label, strength) {
  const match = catalogue.find(profile => profile.aliases.includes(normalize(label)));
  if (match) {
    const force = strength == null ? (match.modifier ? `Porteur +${match.modifier}` : 'Porteur') : strength + match.modifier;
    return { label, force, rule: match.rule, source: rules + match.anchor, dagger: match.anchor === 'dagger', pairsWithDagger: match.pairsWithDagger, twoHanded: match.twoHanded };
  }
  const ranged = rangedWeapon(label);
  if (!ranged?.source) return null;
  if (ranged.source.endsWith('#crossbow-pistol')) {
    return { label, force: 4, usesShootingSkill: true, extra: '1 tir · −2 pour toucher', rule: 'Tir avant les coups du premier round, en plus des attaques de corps-à-corps.', source: ranged.source };
  }
  if (!ranged.source.endsWith('#pistol') && !ranged.source.endsWith('#duelling-pistol')) return null;
  const pair = /^(?:paire de |pair of |brace of )/.test(normalize(label));
  return {
    label, force: 4, extra: pair ? '2 attaques au premier round' : '+1 attaque avec une arme de corps-à-corps',
    rule: `${ranged.hitBonus ? '+1 pour toucher. ' : ''}Sauvegarde −2.${pair ? '' : ' Une fois par combat.'}`,
    source: ranged.source
  };
}

export function meleeAttackRows(weapons, attacks, freeDagger = null) {
  const available = freeDagger && !weapons.some(weapon => weapon.dagger) ? [...weapons, freeDagger] : weapons;
  const otherWeapons = available.filter(weapon => !weapon.dagger);
  const primary = otherWeapons.find(weapon => weapon.twoHanded) ??
    otherWeapons.find(weapon => !weapon.extra) ?? available.find(weapon => weapon.dagger) ?? available[0];
  if (!primary) return [];

  const remaining = available.filter(weapon => weapon !== primary);
  const secondary = primary.twoHanded ? null : remaining.find(weapon => !weapon.dagger) ?? remaining[0];
  const canPair = primary.pairsWithDagger && secondary?.pairsWithDagger;
  const usesSecondary = canPair || (!primary.twoHanded && secondary?.extra);
  const rows = [{ ...primary, attacks: primary.extra ?? attacks, role: available.length > 1 ? 'Arme principale' : '' }];
  if (usesSecondary) {
    rows.push({ ...secondary, attacks: secondary.extra ?? '+1', role: secondary.extra ? 'Option' : 'Deuxième main' });
  }
  return rows.concat(remaining.filter(weapon => !usesSecondary || weapon !== secondary).map(weapon =>
    ({ ...weapon, attacks: '—', role: 'En réserve' })));
}

const armourSaves = new Map([
  ['armure legere', 6], ['light armour', 6], ['light armor', 6],
  ['armure lourde', 5], ['heavy armour', 5], ['heavy armor', 5],
  ['armure en ithilmar', 5], ['armure d’ithilmar', 5], ['ithilmar armour', 5], ['ithilmar armor', 5],
  ['armure en gromril', 4], ['armure de gromril', 4], ['gromril armour', 4], ['gromril armor', 4]
]);

export function defensiveSaves(equipment) {
  const items = equipment.map(normalize);
  const base = Math.min(7, ...items.map(item => armourSaves.get(item) ?? 7));
  const shield = items.some(item => item === 'bouclier' || item === 'shield');
  const armour = base - Number(shield);
  const readSaves = pattern => {
    const values = items.flatMap(item => {
      const match = item.match(pattern);
      return match ? [match[1].replace(/\s/g, '')] : [];
    });
    return [...new Set(values)].join(' / ') || '-';
  };
  return [
    armour <= 6 ? `${armour}+` : '-',
    readSaves(/^(?:sauvegarde (?:speciale|invulnerable)|ward save)\s*[:(]?\s*([2-6]\s*\+)/),
    readSaves(/^(?:regeneration|regen)\s*[:(]?\s*([2-6]\s*\+)/)
  ];
}
