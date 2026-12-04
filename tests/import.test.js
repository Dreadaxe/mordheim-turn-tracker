import { meleeHitThreshold } from '../src/combat.js';
import { woundThreshold } from '../src/wounds.js';
import { startTurnClock, advanceTurnClock, pauseTurnClock, elapsedTurn, formatTurnTime } from '../src/turn-clock.js';
import { defensiveSaves, meleeAttackRows, meleeWeapon } from '../src/melee.js';
import { rangedWeapon, shotThresholds } from '../src/weapons.js';
import { groupTurnTests } from "../src/turn-tests.js";
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseRoster, rosterErrors, total } from '../src/import.js';
import { startBattle, rout, figures, activeIndex, round } from '../src/battle.js';

const example = name => readFileSync(new URL('../public/exemples/' + name, import.meta.url), 'utf8');

test('Texte FR : individu, groupe, équipement et ligne à vérifier', () => {
  const roster = parseRoster(example('reikland.txt'));
  assert.equal(total(roster), 4);
  assert.deepEqual(roster.groups.map(({ profile, count, kind }) => [profile, count, kind]), [
    ['Capitaine', 1, 'hero'], ['Tireurs', 3, 'henchman']
  ]);
  assert.equal(roster.groups[0].name, 'Otto le Borgne');
  assert.equal(roster.unresolved[0].text, 'Corde et grappin');
});

test('Texte EN : quantités d’armes, retrait et choix explicite de paire', () => {
  const roster = parseRoster(`The Watch
Heroes:
• The Fox — Captain: 2 × daggers, pistol
Henchmen:
* 3x Marksmen
  - long bow
  - brace of pistols
Note for the campaign`);
  assert.equal(total(roster), 4);
  assert.deepEqual(roster.groups[0].equipment, ['2 × daggers', 'pistol']);
  assert.deepEqual(roster.groups[1].equipment, ['long bow', 'brace of pistols']);
  assert.equal(roster.unresolved.length, 1);
});

test('JSON natif : réimport, profil libre, rejet catalogue et version inconnue', () => {
  const roster = parseRoster(example('cavalcade.json'));
  assert.equal(rosterErrors(roster), '');
  roster.groups[0].profile = 'Profil maison';
  assert.deepEqual(parseRoster(JSON.stringify(roster)), roster);
  assert.throws(() => parseRoster('{"fighters":[]}'), /JSON non reconnu/);
  assert.throws(() => parseRoster(JSON.stringify({ ...roster, version: 2 })), /JSON non reconnu/);
  assert.throws(() => parseRoster(JSON.stringify({ ...roster, groups: [null] })), /invalide/);
});

test('Les pertes sont individuelles et le seuil suit le quart de l’effectif initial', () => {
  const roster = parseRoster(example('reikland.txt'));
  const other = parseRoster(example('cavalcade.json'));
  other.groups[0].routCounts = false;
  const battle = startBattle([roster, other], 1, '');
  const [first, second] = battle.teams;
  first.groups[1].figures[0].state = 'out';
  second.groups[0].figures[0].state = 'out';
  assert.equal(figures(first).filter(({ figure }) => figure.state === 'ready').length, 3);
  assert.deepEqual(rout(first), { initial: 4, losses: 1, threshold: 1, excluded: 0 });
  assert.deepEqual(rout(second), { initial: 4, losses: 0, threshold: 1, excluded: 1 });
  for (const [step, side, turn] of [[0, 1, 1], [4, 0, 1], [8, 1, 2]]) {
    battle.step = step;
    assert.equal(activeIndex(battle), side);
    assert.equal(round(battle), turn);
  }
});

test('export réel BitDeathLabs v2 : nom, profil, groupe et armes par membre', () => {
  const roster = parseRoster(example('bitdeathlabs-reikland.json'));
  assert.equal(rosterErrors(roster), '');
  assert.equal(roster.faction, 'Reikland Mercenaries');
  assert.equal(total(roster), 4);
  assert.deepEqual(roster.groups.map(g => [g.name, g.profile, g.kind, g.count, g.equipment]), [
    ['Otto', 'Mercenary Captain', 'hero', 1, ['Sword']],
    ['Les Veilleurs', 'Marksman', 'henchman', 3, ['Long bow']]
  ]);
  assert.deepEqual(parseRoster(JSON.stringify(roster)), roster);
});

test('exceptions de déroute : Sabretusk dans l’effectif, Ninja hors du calcul', () => {
  const roster = parseRoster('Ogres\nFaction : Maneaters\nHéros\n- Chef\nHommes de main\n- Sabretusk\n- Ninja');
  const battle = startBattle([roster, roster], 0, '');
  const team = battle.teams[0];
  team.groups[1].figures[0].state = 'out';
  team.groups[2].figures[0].state = 'out';
  assert.deepEqual(rout(team), { initial: 2, losses: 0, threshold: 1, excluded: 2, excludedParticipants: 1 });
  assert.deepEqual(parseRoster(JSON.stringify(roster)), roster);
});

test('les caractéristiques importées et les corrections survivent au réimport JSON', () => {
  const roster = parseRoster(example('bitdeathlabs-reikland.json'));
  assert.equal(roster.groups[0].stats.CT, 4);
  roster.groups[1].stats.CT = 5;
  assert.equal(parseRoster(JSON.stringify(roster)).groups[1].stats.CT, 5);
});

test('les tests de tour dépendent de la bande, du profil et des exceptions saisies', () => {
  const boyz = { profile: 'Orc Boyz', kind: 'henchman' };
  assert.deepEqual(groupTurnTests(boyz, 'Orc Mob'), ['animosity']);
  assert.deepEqual(groupTurnTests({ ...boyz, kind: 'hero' }, 'Orc Mob'), []);
  assert.deepEqual(groupTurnTests(boyz, 'Reikland'), []);
  assert.deepEqual(groupTurnTests({ profile: 'Troll' }, 'Orques et Gobelins'), ['stupidity']);
  assert.deepEqual(groupTurnTests({ ...boyz, turnTests: [] }, 'Orc Mob'), []);
  const roster = parseRoster(example('cavalcade.json'));
  roster.groups[0].turnTests = ['stupidity'];
  assert.deepEqual(parseRoster(JSON.stringify(roster)).groups[0].turnTests, ['stupidity']);
});

test('seuils de tir intègrent la CT, la portée et les exceptions de l’arme', () => {
  assert.deepEqual(shotThresholds(rangedWeapon('paire de pistolets de duel'), 4), { split: 5, short: 2, long: 3 });
  assert.deepEqual(shotThresholds(rangedWeapon('arc'), 4), { split: 12, short: 3, long: 4 });
  assert.deepEqual(shotThresholds(rangedWeapon('couteaux de jet'), 4), { split: 3, short: 3, long: 3 });
  assert.equal(shotThresholds(rangedWeapon('tromblon'), 4), null);
  assert.equal(shotThresholds(rangedWeapon('arc'), undefined), null);
});

test('les protections et les armes sont résumées pour leur phase', () => {
  assert.deepEqual(defensiveSaves(['rondache', 'arc']), ['-', '-', '-']);
  assert.deepEqual(defensiveSaves(['armure légère', 'bouclier', 'Sauvegarde spéciale 5+', 'Régénération (4+)']), ['5+', '5+', '4+']);
  assert.equal(meleeWeapon('hallebarde', 3).force, 4);
  assert.match(meleeWeapon('paire de pistolets de duel', 3).rule, /\+1 pour toucher/);
  assert.equal(meleeWeapon('arc', 3), null);
});

test('le chrono suit le passage de main et ignore les retours dans les phases', () => {
  const clock = startTurnClock(0, 1000);
  advanceTurnClock(clock, 3, 4000);
  assert.equal(elapsedTurn(clock, 4000), 3000);
  pauseTurnClock(clock, 4000);
  assert.equal(elapsedTurn(clock, 9000), 3000);
  clock.startedAt = 9000;
  advanceTurnClock(clock, 4, 11000);
  advanceTurnClock(clock, 3, 12000);
  advanceTurnClock(clock, 4, 14000);
  assert.deepEqual(clock.completed, [{ turn: 0, elapsedMs: 5000 }]);
  assert.equal(formatTurnTime(elapsedTurn(clock, 14000)), '0:03');
});

test('le jet pour blesser couvre les seuils extrêmes du tableau', () => {
  assert.equal(woundThreshold(3, 3), 4);
  assert.equal(woundThreshold(5, 3), 2);
  assert.equal(woundThreshold(3, 6), 6);
  assert.equal(woundThreshold(3, 7), null);
  assert.equal(woundThreshold(10, 10), 4);
});

test('la touche au corps à corps distingue CC supérieure, égale, double et plus du double', () => {
  assert.equal(meleeHitThreshold(4, 3), 3);
  assert.equal(meleeHitThreshold(3, 3), 4);
  assert.equal(meleeHitThreshold(2, 4), 4);
  assert.equal(meleeHitThreshold(2, 5), 5);
});

test('la dague n’ajoute une attaque qu’avec une arme compatible', () => {
  const dagger = meleeWeapon('Dague', 3);
  const sword = meleeWeapon('épée', 3);
  const flail = meleeWeapon('fléau', 3);
  assert.deepEqual(meleeAttackRows([dagger, sword], 2).map(row => [row.label, row.attacks]), [['épée', 2], ['Dague', '+1']]);
  assert.deepEqual(meleeAttackRows([sword], 2, dagger).map(row => row.attacks), [2, '+1']);
  assert.deepEqual(meleeAttackRows([flail, dagger], 2).map(row => row.attacks), [2, '—']);
  assert.deepEqual(meleeAttackRows([sword, flail, dagger], 2).map(row => [row.label, row.attacks]),
    [['fléau', 2], ['épée', '—'], ['Dague', '—']]);
  assert.deepEqual(meleeAttackRows([sword, dagger, meleeWeapon('hache', 3)], 2).map(row => row.attacks), [2, '+1', '—']);
  assert.deepEqual(meleeAttackRows([dagger], 2).map(row => row.attacks), [2]);
});

test('les règles de la liste déterminent les exclusions et les tests sans modifier l’équipement', () => {
  const roster = parseRoster(`Bande
Héros
- Avant-garde : épée
  Règles spéciales :
  - Stupidité : test au début du tour.
  - Ne compte pas dans l’effectif de déroute.
Hommes de main
- 2x Guetteurs : arc ; Règles spéciales : Animosité ; Ses pertes ne comptent pas pour le test de déroute.`);
  const [hero, scouts] = roster.groups;
  assert.deepEqual(hero.equipment, ['épée']);
  assert.deepEqual(scouts.equipment, ['arc']);
  assert.deepEqual(groupTurnTests(hero), ['stupidity']);
  assert.deepEqual(groupTurnTests(scouts), ['animosity']);
  assert.equal(hero.routParticipant, false);
  assert.equal(hero.routCounts, false);
  assert.equal(scouts.routParticipant, undefined);
  assert.equal(scouts.routCounts, false);
  assert.deepEqual(parseRoster(JSON.stringify(roster)), roster);
  const external = JSON.parse(example('bitdeathlabs-reikland.json'));
  external.warriors[0].specialRules = [{ rulename: 'Stupidity', ruleFull: 'Test at the start of the turn.' }];
  assert.deepEqual(groupTurnTests(parseRoster(JSON.stringify(external)).groups[0]), ['stupidity']);
});
