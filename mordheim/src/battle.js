import { phases } from './games/mordheim.js';
import { playerTurn } from './turn-clock.js';

export { phases };
export const states = {
  ready: 'Debout', down: 'À terre', stunned: 'Sonné', out: 'Hors de combat', fleeing: 'En fuite'
};
export const results = { pending: 'À déterminer', win: 'Victoire', loss: 'Défaite', draw: 'Match nul' };
export const activeIndex = battle => (battle.first + playerTurn(battle.step)) % battle.teams.length;
export const round = battle => Math.floor(playerTurn(battle.step) / battle.teams.length) + 1;
export const phase = battle => battle.step % phases.length;

export function startBattle(rosters, first, scenario) {
  return {
    first, step: 0, furthestStep: 0, scenario, finished: false, events: [],
    teams: rosters.map((roster, side) => ({
      name: roster.name, faction: roster.faction, result: 'pending', objectives: '', teamXp: '',
      groups: roster.groups.map((group, index) => {
        const id = `${side}-${index}`;
        return {
          ...group, id, xp: '',
          figures: Array.from({ length: group.count }, (_, i) => ({
            id: `${id}-${i}`, groupId: id, name: group.count === 1 ? group.name : `${group.name} · ${i + 1}`,
            state: 'ready', engaged: false, xp: '', stoodAt: null
          }))
        };
      })
    }))
  };
}

export const figures = team => team.groups.flatMap(group => group.figures.map(figure => ({ group, figure })));
export const rout = team => {
  const entries = figures(team);
  const participants = entries.filter(({ group }) => group.routParticipant !== false);
  const losses = participants.filter(({ figure, group }) => figure.state === 'out' && group.routCounts).length;
  return { initial: participants.length, losses, threshold: Math.max(1, Math.ceil(participants.length / 4)),
    excluded: entries.filter(({ figure, group }) => figure.state === 'out' && (!group.routCounts || group.routParticipant === false)).length,
    ...(entries.length === participants.length ? {} : { excludedParticipants: entries.length - participants.length }) };
};

export function report(battle) {
  return {
    format: 'mordheim-tracker/battle', version: 1, scenario: battle.scenario,
    ...(battle.scenarioSource ? { scenarioSource: battle.scenarioSource } : {}),
    ...(battle.briefing ? { briefing: battle.briefing } : {}),
    ...(battle.deployment ? { deployment: battle.deployment } : {}),
    ...(battle.scenarioXp ? { scenarioXp: battle.scenarioXp } : {}),
    round: round(battle), finished: battle.finished, teams: battle.teams, events: battle.events
  };
}

export function reportText(battle) {
  const all = battle.teams.flatMap(team => figures(team).map(({ figure }) => figure));
  const name = id => all.find(figure => figure.id === id)?.name ?? 'attribution inconnue';
  const lines = [battle.scenario || 'Bataille de Mordheim', `Tour ${round(battle)}`, ''];
  if (battle.briefing) lines.push(`Objectif du scénario · ${battle.briefing}`, '');
  if (battle.deployment) lines.push(`Déploiement · ${battle.deployment}`, '');
  if (battle.scenarioXp) lines.push(`Obtention de l’XP · ${battle.scenarioXp}`, '');
  const xp = value => value !== '' ? ` · XP confirmée : ${value}` : '';
  for (const team of battle.teams) {
    lines.push(`${team.name} — ${results[team.result]}${xp(team.teamXp)}`, `Participants : ${figures(team).length}`,
      `Objectifs : ${team.objectives || 'Aucun renseigné'}`);
    for (const group of team.groups) {
      lines.push(`• ${group.name} (${group.profile})${xp(group.xp)}`);
      for (const figure of group.figures) lines.push(`  - ${figure.name} : ${states[figure.state]}${xp(figure.xp)}`);
    }
    lines.push('');
  }
  lines.push('Faits de bataille');
  for (const event of battle.events) {
    const prefix = `Tour ${event.round}, ${phases[event.phase]}`;
    if (event.type === 'out' && !event.cancelled) lines.push(`- ${prefix} : ${name(event.target)} hors de combat · ${name(event.by)}`);
    if (event.type === 'charge' && event.declaredTarget) {
      lines.push(`- ${prefix} : ${name(event.by)} charge ${name(event.declaredTarget)}, intercepté par ${name(event.target)}`);
    } else if (event.type === 'charge') lines.push(`- ${prefix} : ${name(event.by)}, charge ${event.outcome}${event.target ? ` contre ${name(event.target)}` : ''}`);
    if (event.type === 'rally') lines.push(`- ${prefix} : ${name(event.target)}, ralliement ${event.outcome}`);
    if (event.type === 'rout') lines.push(`- ${prefix} : ${battle.teams[event.side].name}, déroute ${event.outcome}`);
  }
  return lines.join('\n');
}
