export const characteristics = {
  M: 'Mouvement', CC: 'Capacité de combat', CT: 'Capacité de tir', F: 'Force',
  E: 'Endurance', PV: 'Points de vie', I: 'Initiative', A: 'Attaques', Cd: 'Commandement'
};

const fromBitDeathLabs = { M: 'M', CC: 'WS', CT: 'BS', F: 'S', E: 'T', PV: 'W', I: 'I', A: 'A', Cd: 'Ld' };

export function importedStats(warrior) {
  return Object.fromEntries(Object.entries(fromBitDeathLabs).flatMap(([stat, key]) => {
    const base = warrior[key];
    return /^\d+$/.test(String(base)) ? [[stat, Number(base) + (Number(warrior.statMods?.[key]) || 0)]] : [];
  }));
}

const normalize = text => text.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function groupStats(group, faction) {
  const name = normalize(group.profile);
  // Only match specific catalogue profiles in known factions.
  const key = /reikland/i.test(faction) ?
    ({ capitaine: 'captain', 'mercenary captain': 'captain', tireur: 'marksman', tireurs: 'marksman', marksman: 'marksman', marksmen: 'marksman' })[name] :
    /cavalcade/i.test(faction) ?
      ({ aristocrate: 'aristocrat', aristocrat: 'aristocrat', 'serviteur (thrall)': 'thrall', thrall: 'thrall' })[name] : '';
  const base = {
    captain: [4, 4, 4, 3, 3, 1, 4, 1, 8],
    marksman: [4, 3, 4, 3, 3, 1, 3, 1, 7],
    aristocrat: [4, 4, 4, 3, 3, 1, 4, 1, 8],
    thrall: [4, 3, 3, 3, 3, 1, 3, 1, 6]
  }[key];
  return { ...Object.fromEntries(base ? Object.keys(characteristics).map((stat, index) => [stat, base[index]]) : []), ...group.stats };
}
