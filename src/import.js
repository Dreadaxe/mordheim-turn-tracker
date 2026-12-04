import { turnTests } from './turn-tests.js';
import { characteristics, importedStats } from './profiles.js';

export const rosterFormat = 'mordheim-tracker/roster';
export const equipmentList = text => text.split(/[,;|]/).map(item => item.trim()).filter(Boolean);
const group = (name = '', kind = 'other', source = '') => ({
  name, profile: name, kind, count: 1, equipment: [], routCounts: true, source
});
export const newGroup = group;
export const total = roster => roster.groups.reduce((sum, entry) => sum + Number(entry.count), 0);
const normalized = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const section = text => {
  const title = normalized(text).replace(/^[\s#*\[\]]+|[\s:*\[\]]+$/g, '');
  if (/^(heros|heroes|hero)$/.test(title)) return 'hero';
  if (/^(hommes de main|henchmen|henchman)$/.test(title)) return 'henchman';
  return '';
};

// Two documented cases differ: Sabretusks only exclude losses, while the
// Ninja is excluded from the rout calculation altogether.
export function routTreatment(faction, profile, specialRules = []) {
  const name = normalized(profile).trim();
  const negative = /\b(?:ne\s+compte(?:nt)?\s+pas|n[' ]entre(?:nt)?\s+pas|(?:n[' ]est|ne\s+(?:sont|sera|seront))\s+pas\s+(?:pris\w*|compt\w*)|exclu(?:s|e|es|re)?|not\s+(?:counted|included)|(?:does|do)\s+not\s+count)\b/;
  const clauses = specialRules.flatMap(rule => normalized(rule).replace(/[’‘]/g, "'")
    .split(/[.!?;]|\b(?:mais|but|however)\b/).filter(clause => negative.test(clause)));
  const excludesStrength = clauses.some(clause =>
    /\b(?:effectif|taille de (?:la )?bande|warband size|starting strength|initial strength|number of (?:models|warriors))\b/.test(clause));
  if (name === 'ninja' || excludesStrength) return { routCounts: false, routParticipant: false };
  if (clauses.some(clause => /\b(?:deroute|rout)\b/.test(clause))) return { routCounts: false };
  if (/maneaters|mangeurs d.hommes/.test(normalized(faction)) && /^sabretusks?$/.test(name)) {
    return { routCounts: false };
  }
  return {};
}

const ruleHeading = /^(?:regles? speciales?|special rules?)\s*$/;
const ruleLines = value => Array.isArray(value) ? value.flatMap(rule => {
  if (typeof rule === 'string') return [rule];
  const name = rule?.rulename ?? rule?.name;
  const text = rule?.ruleFull ?? rule?.description;
  return typeof name === 'string' ? [typeof text === 'string' ? `${name} : ${text}` : name] : [];
}) : typeof value === 'string' ? [value] : [];
const ruleList = text => text.split(/;\s*/).map(rule => rule.trim()).filter(Boolean);

function parseText(source) {
  const roster = { format: rosterFormat, version: 1, name: '', faction: '', groups: [], unresolved: [] };
  let kind = 'other';
  let last;
  let previousIndent = 0;
  let readingRules = false;
  for (const [index, raw] of source.split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (!line) continue;
    const heading = section(line);
    if (heading) {
      kind = heading;
      last = undefined;
      readingRules = false;
      continue;
    }
    const faction = line.match(/^(?:faction|type de bande)\s*:\s*(.+)$/i);
    if (faction) {
      roster.faction = faction[1];
      continue;
    }
    const indent = raw.match(/^\s*/)[0].replaceAll('\t', '    ').length;
    const bullet = /^[•*+-]\s+/.test(line);
    const value = line.replace(/^[•*+-]\s+/, '');
    if (!roster.name && !bullet && kind === 'other' && !value.includes(':') && !/^\d+\s/.test(value)) {
      roster.name = value.replace(/^#+\s*/, '');
      continue;
    }
    const [label, ...ruleText] = value.split(':');
    if (last && ruleHeading.test(normalized(label).trim())) {
      last.specialRules = [...(last.specialRules ?? []), ...ruleList(ruleText.join(':'))];
      last.source += '\n' + raw;
      readingRules = !ruleText.join(':').trim();
      continue;
    }
    if (last && readingRules && indent > previousIndent) {
      last.specialRules.push(...ruleList(value));
      last.source += '\n' + raw;
      continue;
    }
    readingRules = false;
    const equipment = value.match(/^(?:équipement|equipment|armes|weapons)\s*:\s*(.+)$/i);
    if (last && (equipment || indent > previousIndent)) {
      last.equipment.push(...equipmentList(equipment?.[1] ?? value));
      last.source += '\n' + raw;
      continue;
    }
    const entry = value.match(/^(?:(\d+)\s*(?:[x×]\s*|\s+))?([^:\d][^:]*?)(?:\s*:\s*(.+))?$/);
    if (entry && (entry[1] || entry[3] || /\s[—–]\s/.test(value) || (bullet && kind !== 'other'))) {
      const [, quantity, designation, gear = ''] = entry;
      const parts = gear.split(/;\s*(?:règles? spéciales?|special rules?)\s*:/i);
      const specialRules = ruleList(parts[1] ?? '');
      const [name, profile = name] = designation.trim().split(/\s+[—–]\s+|\s+-\s+/);
      last = { ...group(name, kind, raw), profile, count: Number(quantity ?? 1), equipment: equipmentList(parts[0]), ...(specialRules.length ? { specialRules } : {}) };
      roster.groups.push(last);
      previousIndent = indent;
      continue;
    }
    roster.unresolved.push({ line: index + 1, text: raw });
    last = undefined;
  }
  roster.name ||= 'Bande sans nom';
  roster.groups = roster.groups.map(entry => ({ ...entry, ...routTreatment(roster.faction, entry.profile, entry.specialRules) }));
  return roster;
}

export function rosterErrors(roster) {
  if (!roster.name.trim()) return 'Indiquez le nom de la bande.';
  if (!roster.groups.length) return 'Ajoutez au moins une entrée.';
  if (roster.groups.some(g => !g.name.trim() || !g.profile.trim() || !Number.isInteger(g.count) || g.count < 1 || g.count > 100)) {
    return 'Chaque entrée doit avoir un nom, un profil et un effectif entier de 1 à 100.';
  }
  if (roster.groups.some(g => g.stats && !Object.values(g.stats).every(value => Number.isInteger(value) && value >= 0))) {
    return 'Les caractéristiques doivent être des entiers positifs ou nuls.';
  }
  if (total(roster) > 200) return 'Limite de 200 figurines par bande.';
  return '';
}

function parseBitDeathLabs(data) {
  const valid = data._version === 2 && typeof data.name === 'string' &&
    typeof data.faction === 'string' && Array.isArray(data.warriors) &&
    data.warriors.every(warrior => warrior && typeof warrior.name === 'string' &&
      typeof warrior.unitType === 'string' && typeof warrior.isHero === 'boolean' &&
      Number.isInteger(warrior.groupSize) && warrior.groupSize > 0 &&
      Array.isArray(warrior.equip) && warrior.equip.every(item => typeof item === 'string'));
  if (!valid) throw new Error('Export BitDeathLabs non reconnu ou invalide. Version attendue : 2.');

  return {
    format: rosterFormat, version: 1, name: data.name,
    faction: typeof data.subfaction === 'string' && data.subfaction ? data.subfaction : data.faction,
    groups: data.warriors.filter(warrior => !warrior.isDead).map(warrior => {
      const external = warrior.isHiredSword || warrior.isDramatisPersonae;
      const name = warrior.name.trim() || warrior.unitType;
      const stats = importedStats(warrior);
      const specialRules = ruleLines(warrior.specialRules);
      return {
        ...group(name, external ? 'other' : warrior.isHero ? 'hero' : 'henchman', JSON.stringify(warrior, null, 2)),
        profile: warrior.unitType,
        count: warrior.isHero ? 1 : warrior.groupSize,
        equipment: [...warrior.equip],
        ...(Object.keys(stats).length ? { stats } : {}),
        ...(specialRules.length ? { specialRules } : {}),
        ...routTreatment(data.subfaction || data.faction, warrior.unitType, specialRules)
      };
    }), unresolved: []
  };
}

export function parseRoster(input) {
  const source = input.trim();
  if (!source) throw new Error('Ajoutez une liste avant de l’analyser.');
  if (source.startsWith('<')) throw new Error('XML détecté. Utilisez l’export texte ou le JSON natif.');
  if (!/^[{[]/.test(source)) return parseText(input);
  const data = JSON.parse(source);
  if (data?._type === 'mh_warband') return parseBitDeathLabs(data);
  if (data?.format !== rosterFormat || data.version !== 1) {
    throw new Error('JSON non reconnu. Formats acceptés : JSON natif v1 et export de bande BitDeathLabs v2.');
  }
  const isText = value => typeof value === 'string';
  if (!isText(data.name) || (data.faction != null && !isText(data.faction)) || !Array.isArray(data.groups) ||
      !data.groups.every(entry => entry && isText(entry.name) && isText(entry.profile) &&
        ['hero', 'henchman', 'other'].includes(entry.kind) && Number.isInteger(entry.count) &&
        Array.isArray(entry.equipment) && entry.equipment.every(isText) &&
        (entry.specialRules == null || isText(entry.specialRules) || Array.isArray(entry.specialRules) &&
          entry.specialRules.every(rule => isText(rule) || ruleLines([rule]).length > 0)) &&
        (entry.source == null || isText(entry.source)) && (entry.routCounts == null || typeof entry.routCounts === 'boolean') &&
        (entry.routParticipant == null || typeof entry.routParticipant === 'boolean') &&
        (entry.turnTests == null || (Array.isArray(entry.turnTests) &&
          entry.turnTests.every(test => typeof test === 'string' && Object.hasOwn(turnTests, test)))) &&
        (entry.stats == null || (typeof entry.stats === 'object' && !Array.isArray(entry.stats) &&
          Object.entries(entry.stats).every(([key, value]) => Object.hasOwn(characteristics, key) && Number.isInteger(value) && value >= 0)))) ||
      (data.unresolved != null && (!Array.isArray(data.unresolved) ||
        !data.unresolved.every(line => line && isText(line.text) && Number.isInteger(line.line))))) {
    throw new Error('Liste native invalide. Consultez le format dans le README.');
  }
  return {
    format: rosterFormat, version: 1, name: data.name, faction: data.faction ?? '',
    groups: data.groups.map(({ name, profile, kind, count, equipment, source = '', routCounts, routParticipant, stats, turnTests, specialRules: rawRules }) => {
      const specialRules = ruleLines(rawRules);
      const defaults = routTreatment(data.faction ?? '', profile, specialRules);
      return {
        name, profile, kind, count, equipment, source, ...(specialRules.length ? { specialRules } : {}), ...(stats ? { stats } : {}), ...(turnTests ? { turnTests: [...new Set(turnTests)] } : {}), routCounts: routCounts ?? defaults.routCounts ?? true,
        ...((routParticipant ?? defaults.routParticipant) === false ? { routParticipant: false } : {})
      };
    }),
    unresolved: data.unresolved ?? []
  };
}
