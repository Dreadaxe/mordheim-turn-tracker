import { meleeHitThreshold } from './combat.js';
import { scenarioPreset } from './scenario-presets.js';
import { woundThreshold } from './wounds.js';
import { defensiveSaves, isArmour, meleeAttackRows, meleeWeapon } from './melee.js';
import { groupTurnTests, turnTests } from './turn-tests.js';
import { scenarioGroups, scenarioIndex, scenarioSource, scenarioTitles } from './scenarios.js';
import { characteristics, groupStats } from './profiles.js';
import { rangedWeapon, shotThresholds } from './weapons.js';
import './style.css';
import cavalcade from '../public/exemples/cavalcade.json';
import reikland from '../public/exemples/reikland.txt?raw';
import { parseRoster, total, rosterErrors, equipmentList, newGroup } from './import.js';
import { phases, states, results, activeIndex, round, phase, startBattle, figures, rout, report, reportText } from './battle.js';
import { playerTurn, startTurnClock, elapsedTurn, pauseTurnClock, advanceTurnClock, formatTurnTime } from './turn-clock.js';
import { reminders, sources, movementSteps, shootingPriority, allAlone, recoverySteps, shootingSteps, combatSteps, specialRules } from './rules.js';

const app = document.querySelector('#app');
const storageKey = 'carnet-mordheim:v1:' + new URL(import.meta.env.BASE_URL, location.href).pathname;
const fresh = () => ({ slots: [{ raw: '' }, { raw: '' }], first: 0, scenario: '', setupStep: 0, battle: null, history: [] });
let data = fresh();
let message = '';
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) data = JSON.parse(saved);
} catch {
  message = 'La sauvegarde locale est inaccessible.';
}

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const selected = (value, current) => value === current ? 'selected' : '';
const options = (values, current) => Object.entries(values).map(([value, name]) =>
  `<option value="${escape(value)}" ${selected(value, current)}>${escape(name)}</option>`).join('');
const ref = url => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">Source</a>`;
const kinds = { hero: 'Héros', henchman: 'Hommes de main', other: 'Autre' };
const button = (label, action, attrs = '') => `<button type="button" data-action="${action}" ${attrs}>${label}</button>`;

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    message = 'Impossible d’enregistrer la partie dans ce navigateur.';
  }
  const notice = document.querySelector('#notice');
  if (notice) notice.textContent = message;
}

function download(filename, text, mime = 'application/json') {
  const href = URL.createObjectURL(new Blob([text], { type: mime }));
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
const json = value => JSON.stringify(value, null, 2);
const cardCount = count => `${count} figurine${count === 1 ? '' : 's'}`;

function editor(slot, side) {
  const roster = slot.draft;
  if (!roster) return '';
  const row = (group, index) => `<div class="edit-row" data-group="${index}">
    <div class="row-title"><strong>Entrée ${index + 1}</strong>${button('Retirer', 'remove-group', 'class="quiet"')}</div>
    <div class="fields">
      <label>Nom <input data-group-field="name" value="${escape(group.name)}"></label>
      <label>Profil <input data-group-field="profile" value="${escape(group.profile)}"></label>
      <label>Catégorie <select data-group-field="kind">${options(kinds, group.kind)}</select></label>
      <label>Effectif <input data-group-field="count" type="number" min="1" max="100" value="${escape(group.count)}"></label>
    </div>
    <label>Équipement <input data-group-field="equipment" value="${escape(group.equipment.join(', '))}"></label>
    <details><summary>Caractéristiques</summary><div class="stat-fields">${Object.entries(characteristics).map(([key, title]) =>
      `<label title="${title}">${key}<input data-characteristic="${key}" type="number" step="1" min="0"
        value="${escape(groupStats(group, roster.faction)[key])}"></label>`).join('')}</div></details>
    <details class="rout-exception">
      <summary>Exception de déroute${group.routCounts === false || group.routParticipant === false ? ' · appliquée' : ''}</summary>
      <p>Par défaut, la figurine et sa perte comptent. Cochez une exclusion si une règle spéciale le prévoit.</p>
      <label class="check"><input data-group-field="routCounts" type="checkbox" ${group.routCounts === false ? 'checked' : ''}> Exclure ses pertes du calcul de déroute</label>
      <label class="check"><input data-group-field="routParticipant" type="checkbox" ${group.routParticipant === false ? 'checked' : ''}> Exclure la figurine de l’effectif de déroute</label>
    </details>
    <details><summary>Tests de début de tour${groupTurnTests(group, roster.faction).length ? ' · prévus' : ''}</summary>
      ${Object.entries(turnTests).map(([key, { label }]) => `<label class="check">
        <input type="checkbox" data-turn-test="${key}" ${groupTurnTests(group, roster.faction).includes(key) ? 'checked' : ''}> ${label}
      </label>`).join('')}
    </details>
    ${group.source ? `<details><summary>Passage source</summary><pre>${escape(group.source)}</pre></details>` : ''}
  </div>`;
  return `<section class="editor" aria-label="Aperçu bande ${side + 1}">
    <div class="row-title"><h3>Aperçu modifiable</h3><span data-count class="chip">${cardCount(total(roster))}</span></div>
    <div class="fields">
      <label>Nom de la bande <input data-roster-field="name" value="${escape(roster.name)}"></label>
      <label>Faction <input data-roster-field="faction" value="${escape(roster.faction)}"></label>
    </div>
    ${roster.groups.map(row).join('')}
    ${button('Ajouter une entrée', 'add-group')}
    ${roster.unresolved.length ? `<h4>Lignes à vérifier</h4>${roster.unresolved.map(({ line, text }, index) => `<div class="unresolved" data-line="${index}">
      <pre>Ligne ${line} · ${escape(text)}</pre>
      <div class="actions"><select aria-label="Guerrier destinataire">${roster.groups.map((group, i) => `<option value="${i}">${escape(group.name || 'Entrée ' + (i + 1))}</option>`).join('')}</select>
      ${button('Attribuer en équipement', 'assign-line', roster.groups.length ? '' : 'disabled')}
      ${button('Créer un guerrier', 'line-group')}</div>
    </div>`).join('')}` : ''}
    <div class="actions">${button('Valider la bande', 'validate', 'class="primary"')}
      ${button('Exporter la liste JSON', 'export-roster')}</div>
  </section>`;
}

const setupStages = ['Bandes', 'Scénario', 'Déploiement', 'Premier tour'];
const turnStages = [
  ['Vérifier la déroute', 'Ralliement et blessures'],
  ['Déclarer les charges', 'Mouvements obligatoires', 'Autres mouvements'],
  ['Résoudre les tirs'],
  ['Résoudre les corps à corps', 'Vérifier la fin du tour']
];
const turnStage = battle => Math.min(battle.substep ?? 0, turnStages[phase(battle)].length - 1);

function progress(labels, current, name) {
  return `<ol class="stage" aria-label="${name}">${labels.map((label, index) =>
    `<li data-tone="${index}" ${index === current ? 'aria-current="step"' : ''}
      ${index < current ? 'class="passed"' : ''}>${escape(label)}</li>`).join('')}</ol>`;
}

function navigation(previous, next) {
  return `<nav class="step-dock" aria-label="Navigation">
    <div class="step-dock-inner">${previous}${next}</div>
  </nav>`;
}

const scenarioNoteFields = ['briefing', 'deployment', 'scenarioXp'];

function selectScenario(path) {
  const previous = data.scenarioPath ?? '';
  if (previous === path) return;
  data.scenarioNotes ??= {};
  data.scenarioNotes[previous] = Object.fromEntries(
    ['scenario', ...scenarioNoteFields].map(key => [key, data[key] ?? ''])
  );
  data.scenarioPath = path;
  const notes = data.scenarioNotes[path] ?? scenarioPreset(path);
  data.scenario = scenarioTitles.get(path) ?? notes?.scenario ?? '';
  for (const key of scenarioNoteFields) data[key] = notes?.[key] ?? '';
}

function setupDecision(step) {
  const names = data.slots.map(slot => escape(slot.roster?.name ?? slot.draft?.name ?? 'Bande'));
  if (step === 1) return `<section class="panel setup-decision">
    <label>Catalogue de scénarios <select data-scenario-catalog>
      <option value="">Choisir dans le catalogue</option>
      ${Object.entries(scenarioGroups).map(([source, entries]) => `<optgroup label="${escape(source)}">
        ${entries.map(([title, path, author]) => {
          const french = scenarioTitles.get(path);
          const label = french === title ? title : `${french} (${title})`;
          return `<option value="${escape(path)}" ${selected(path, data.scenarioPath)}>${escape(author ? `${label} · ${author}` : label)}</option>`;
        }).join('')}
      </optgroup>`).join('')}
    </select></label>
    <label>Scénario <input data-setup="scenario" placeholder="Nom du scénario" value="${escape(data.scenario)}"></label>
    <label>Objectif ou condition de victoire <textarea data-setup="briefing" rows="3">${escape(data.briefing)}</textarea></label>
    <label>Obtention de l’XP <textarea data-setup="scenarioXp" rows="4">${escape(data.scenarioXp)}</textarea></label>
    ${scenarioTitles.has(data.scenarioPath) && !scenarioPreset(data.scenarioPath) ? '<p class="muted">Consultez la fiche pour remplir les consignes de ce scénario.</p>' : ''}
    <a data-scenario-source target="_blank" rel="noopener noreferrer"
      href="${escape(scenarioSource(data.scenarioPath))}">${scenarioTitles.has(data.scenarioPath) ? 'Consulter la fiche du scénario' : 'Consulter l’index des scénarios'}</a>
  </section>`;
  if (step === 2) return `<section class="panel setup-decision">
    <p>Disposez le terrain et déployez les deux bandes selon le scénario choisi.</p>
    <label>Zones, ordre ou particularités du déploiement <textarea data-setup="deployment" rows="3">${escape(data.deployment)}</textarea></label>
  </section>`;
  return `<section class="panel setup-decision">
    <fieldset class="first-choice"><legend>Bande qui joue en premier</legend>
    ${names.map((name, side) => `<label><input type="radio" name="first-team" data-setup="first" value="${side}"
      ${data.first === side ? 'checked' : ''}><strong>${name}</strong></label>`).join('')}</fieldset>
  </section>`;
}

function setup() {
  const step = data.setupStep ?? 0;
  const ready = data.slots.every(slot => slot.roster);
  return `<div class="setup-shell">
    ${progress(setupStages, step, 'Préparation')}
    <div class="intro"><p class="eyebrow">Préparation</p><h1>${['Préparer les bandes', 'Choisir le scénario', 'Déployer les bandes', 'Qui joue en premier ?'][step]}</h1>
    ${step === 0 ? '<p>Importez et validez les deux bandes.</p>' : ''}</div>
    ${step === 0 ? `<div class="setup-grid">${data.slots.map((slot, side) => `<article class="panel slot" data-side="${side}">
      <div class="row-title"><h2>Bande ${side + 1}</h2><span class="chip ${slot.roster ? 'validated' : ''}">${slot.roster ? 'Validée' : 'À préparer'}</span></div>
      <label>Liste source <textarea rows="7" data-raw placeholder="Collez une liste FR / EN ou un JSON compatible…">${escape(slot.raw)}</textarea></label>
      <div class="actions"><label class="file-button">Ouvrir un fichier<input aria-label="Ouvrir un fichier bande ${side + 1}" type="file" accept=".txt,.json,.ros,.rosz,.xml"></label>
        ${button('Analyser la liste', 'parse', 'class="primary"')}${button(side === 0 ? 'Exemple Cavalcade' : 'Exemple Reikland', 'demo', 'class="quiet"')}</div>
      ${editor(slot, side)}
    </article>`).join('')}</div>
    <details class="coverage"><summary>Formats et règles couverts</summary><p>Texte FR / EN, JSON natif v1 et export de bande BitDeathLabs v2.</p></details>` : setupDecision(step)}
    ${navigation(button('Précédent', 'setup-back', step === 0 ? 'disabled' : ''),
      step === 3 ? button('Commencer la bataille', 'start', 'class="primary"') :
        button('Continuer', 'setup-next', `class="primary" ${ready ? '' : 'disabled'}`))}
  </div>`;
}

function note(text, url) {
  return `<p class="rule">${escape(text)} ${ref(url)}</p>`;
}

function ruleItems(items) {
  return items.map(({ label, text, source, special }) => {
    const rule = specialRules[special];
    if (!rule) return `<li><strong>${escape(label)}</strong> — ${escape(text)} ${source ? ref(source) : ''}</li>`;
    const id = `special-rule-${special}`;
    const term = new RegExp(rule.name, 'i');
    const withTrigger = value => escape(value).replace(term, match =>
      `<button type="button" class="rule-term" popovertarget="${id}"><em>${match}</em></button>`);
    const inLabel = term.test(label);
    return `<li><strong>${inLabel ? withTrigger(label) : escape(label)}</strong> — ${inLabel ? escape(text) : withTrigger(text)}
      ${ref(source)}
      <div popover id="${id}" class="panel rule-popover" aria-label="${escape(rule.name)}">
        <h3>${escape(rule.name)}</h3><p>${escape(rule.text)}</p>${ref(rule.source)}
      </div>
    </li>`;
  }).join('');
}

function statBlock(group, faction, keys, saves = false) {
  const stats = groupStats(group, faction);
  const fields = keys.map(key => [key, characteristics[key], stats[key] ?? '—']);
  if (saves) {
    const labels = ['Svg d’armure', 'Svg spéciales', 'Régen'];
    defensiveSaves(group.equipment).forEach((value, index) => {
      fields.push([labels[index], labels[index], value]);
    });
  }
  return `<dl class="profile-stats">${fields.map(([label, title, value]) =>
    `<div><dt title="${title}">${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
}

const woundStats = { strength: 3, toughness: 3, attacker: 3, defender: 3 };
const woundCharacteristics = Object.fromEntries(Array.from({ length: 10 }, (_, index) => [index + 1, index + 1]));

function woundResult() {
  const threshold = woundThreshold(woundStats.strength, woundStats.toughness);
  if (threshold === null) return 'Blessure impossible avec ces valeurs.';
  return threshold === 6 ? '6+ pour blesser. Aucun coup critique possible.' : `${threshold}+ pour blesser sur 1D6.`;
}

function meleeHitResult() {
  return `${meleeHitThreshold(woundStats.attacker, woundStats.defender)}+ pour toucher sur 1D6.`;
}

function woundGuide(step) {
  return `<details class="panel wound-guide" data-phase="${step}">
    <summary>${step === 3 ? 'Toucher, blesser et résoudre les dégâts' : 'Blesser, sauvegarder et résoudre les dégâts'}</summary>
    ${step === 3 ? `<fieldset>
      <legend>Jet pour toucher au corps à corps</legend>
      <div class="fields">
        <label>CC de l’attaquant <select data-wound-stat="attacker">${options(woundCharacteristics, woundStats.attacker)}</select></label>
        <label>CC du défenseur <select data-wound-stat="defender">${options(woundCharacteristics, woundStats.defender)}</select></label>
      </div>
      <p><output data-melee-hit>${meleeHitResult()}</output></p>
      <p>Seuil de base. Appliquez les modificateurs et les règles de la cible, notamment si elle est à terre ou sonnée. ${ref(sources.combat + '#hitting-the-enemy')}</p>
    </fieldset>` : ''}
    <div class="fields">
      <label>Force de l’attaque <select data-wound-stat="strength">${options(woundCharacteristics, woundStats.strength)}</select></label>
      <label>Endurance de la cible <select data-wound-stat="toughness">${options(woundCharacteristics, woundStats.toughness)}</select></label>
    </div>
    <p><output data-wound-result>${woundResult()}</output></p>
    <ol class="rule-items">
      <li><strong>Blesser.</strong> Utilisez la Force effective de l’attaque. Un 6 naturel peut déclencher un coup critique au tir ou au corps à corps si la cible peut être blessée aussi sur un résultat inférieur.</li>
      <li><strong>Sauvegarder.</strong> Si la cible est blessée, appliquez les modificateurs de Force et les règles de l’arme à la sauvegarde d’armure.</li>
      <li><strong>Retirer les PV et déterminer l’état.</strong> Lancez 1D6 pour la blessure qui fait tomber à 0PV et pour chacune des blessures supplémentaires. Gardez le plus haut résultat.</li>
    </ol>
    <dl class="injury-results">
      <div><dt>1–2</dt><dd>À terre</dd></div>
      <div><dt>3–4</dt><dd>Sonné</dd></div>
      <div><dt>5–6</dt><dd>Hors de combat</dd></div>
    </dl>
    ${ref(sources.injury)}
  </details>`;
}

function weaponProfiles(weapons, stats, figureId) {
  return `<div class="weapon-profiles">${weapons.map((weapon, index) => {
    const hit = shotThresholds(weapon, stats.CT);
    const range = typeof weapon.range === 'number' ? `${weapon.range}″` : weapon.range;
    const bands = hit ? [
      { label: `Courte (0-${hit.split}ps)`, threshold: hit.short, longRange: false },
      { label: `Longue (${Math.floor(hit.split) + 1}-${weapon.range}ps)`, threshold: hit.long, longRange: true }
    ] : [];
    const helpId = band => `shot-${figureId}-${index}-${band.longRange ? 'long' : 'short'}`;
    const base = 7 - Math.min(stats.CT, 10);
    return `<section class="weapon-profile">
      <strong>${escape(weapon.label)}</strong>
      ${weapon.source ? `<p>Portée <strong>${escape(range)}</strong> · Force <strong>${escape(
        weapon.strength === 'Porteur' && stats.F != null ? stats.F : weapon.strength)}</strong></p>
      <p>${escape(weapon.rule)} ${ref(weapon.source)}</p>
      ${hit ? `<dl class="shot-thresholds">
        ${bands.map(band => `<div><dt>${band.label}</dt>
          <dd><button type="button" class="rule-term" popovertarget="${helpId(band)}">${Math.max(1, band.threshold)}+</button></dd></div>`).join('')}
      </dl>
      ${bands.map(band => `<div popover id="${helpId(band)}" class="panel rule-popover" aria-label="Calcul du seuil pour toucher">
        <h3>${band.label} · ${Math.max(1, band.threshold)}+</h3>
        <p>CT ${stats.CT} donne un seuil de base de ${base}+.${weapon.hitBonus ? ` Bonus de l’arme de +${weapon.hitBonus} pour toucher.` : ''}
        ${band.longRange ? (weapon.ignoresLongRange ? 'Cette arme ignore le malus de longue portée.' : 'Malus de −1 pour toucher à longue portée.') : 'Aucun malus de portée.'}</p>
        ${band.longRange ? `<p>La longue portée commence dès que la distance dépasse ${hit.split}ps, même d’une fraction de pouce.</p>` : ''}
        <p>Appliquez ensuite les autres modificateurs du tir, comme le déplacement ou le couvert.</p>
        ${ref(sources.shooting + '#hit-modifiers')}
      </div>`).join('')}` : Number.isInteger(weapon.range) ? '<p>Jet pour toucher indisponible sans CT de tir.</p>' : ''}
      ` : '<p>Profil d’arme non référencé.</p>'}
    </section>`;
  }).join('')}</div>`;
}

const phaseStats = [['Cd'], ['M', 'I'], ['CT'], ['E', 'PV', 'Cd']];

function phaseFigures(team, battle, step) {
  const substep = turnStage(battle);
  const turn = playerTurn(battle.step);
  const rallied = new Set(battle.events.filter(event => event.type === 'rally' &&
    event.outcome === 'réussi' && playerTurn(event.step) === turn).map(event => event.target));
  return figures(team).map(entry => ({
    ...entry, weapons: entry.group.equipment.map(rangedWeapon).filter(Boolean)
  })).filter(({ figure, weapons }) => {
    if (step === 3) return figure.engaged && figure.state !== 'out';
    if (step === 0) return ['down', 'stunned', 'fleeing'].includes(figure.state);
    if (rallied.has(figure.id)) return false;
    if (step === 1) {
      if (substep === 1) return figure.state === 'fleeing';
      if (substep === 0) return figure.chargeAt === turn || (!figure.engaged && figure.state === 'ready' && figure.stoodAt !== turn);
      return !figure.engaged && figure.chargeAt !== turn && ['ready', 'down'].includes(figure.state);
    }
    return figure.state === 'ready' && !figure.engaged && figure.ranAt !== turn && figure.chargeAt !== turn && weapons.length > 0;
  });
}

function remainingMovement(entries, battle, side) {
  const turn = Math.floor(battle.step / 4);
  const faction = battle.teams[side].faction;
  const batches = new Map();
  for (const entry of entries) {
    const { group, figure } = entry;
    const key = `${group.id}:${figure.state}:${figure.stoodAt === turn}`;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(entry);
  }

  return Array.from(batches, ([key, members]) => {
    const { group, figure } = members[0];
    const rows = members.map(entry => figureCard(entry, battle, side, true)).join('');
    if (members.length === 1) return rows;
    const mounted = hasCauchemar(group, faction);
    const stats = groupStats(group, faction);
    const ran = members.filter(({ figure }) => figure.ranAt === turn).length;
    return `<details class="movement-batch" data-move-batch="${key}">
      <summary class="movement-row">
        <strong title="${escape(group.name)}"><span>${escape(group.name)}</span><span class="movement-member"> ×${members.length}</span></strong>
        <span class="movement-stat" title="Mouvement">M ${escape(mounted ? 8 : stats.M ?? '—')}</span>
        <span class="movement-stat" title="Initiative">I ${escape(stats.I ?? '—')}</span>
        <span class="allowance">${escape(movementAllowance(figure, battle, stats.M, mounted))}</span>
        <span class="movement-action batch-action">${ran ? `${ran} couru` : 'Détail'}</span>
      </summary>
      <div class="movement-members">${rows}</div>
    </details>`;
  }).join('');
}

function phaseCards(battle, active, step) {
  const sides = step === 3 ? [active, 1 - active] : [active];
  const empty = ['Aucun guerrier en fuite, à terre ou sonné.', turnStage(battle) === 1 ? 'Aucun guerrier en fuite.' : 'Aucun guerrier à déplacer.', 'Aucun tireur disponible avec une arme de tir reconnue.', 'Aucun guerrier engagé.'];
  return `<div class="battle-grid phase-cards">${sides.map(side => {
    const team = battle.teams[side];
    const entries = phaseFigures(team, battle, step);
    return `<article class="panel team"><h2>${step === 3 ? escape(team.name) : ['Guerriers en fuite ou blessés', 'Guerriers à déplacer', 'Tireurs disponibles'][step]}</h2>
      ${step === 3 ? button(`${entries.length} au corps à corps · Modifier`, 'edit-engagements',
        `class="quiet engagement-link" data-roster-for="${side}" aria-controls="battle-roster"`) : ''}
      ${!entries.length ? `<p>${empty[step]}</p>` : step === 1 && turnStage(battle) === 2 ?
        remainingMovement(entries, battle, side) : entries.map(entry => figureCard(entry, battle, side, true)).join('')}
    </article>`;
  }).join('')}</div>`;
}

function movementAllowance(figure, battle, move, mounted) {
  const substep = turnStage(battle);
  if (substep === 1) return 'Fuite 2D6″';
  if (figure.state === 'down') return 'Ramper 2″';
  if (figure.stoodAt === Math.floor(battle.step / 4)) return move == null ? 'Demi-mouvement' : `Demi-mouv. ${move / 2}″`;
  if (mounted) return substep === 0 ? 'Charge à 16ps' : 'Marche 8″';
  if (move == null) return '—';
  return substep === 0 ? `Charge à ${move * 2}ps` : `Marche ${move}″ · Course ${move * 2}″`;
}

function chargeForm(figure, battle, side) {
  const turn = Math.floor(battle.step / 4);
  const enemies = figures(battle.teams[1 - side]).map(entry => entry.figure);
  if (figure.chargeAt === turn) {
    const record = battle.events.findLast(event => event.type === 'charge' && event.by === figure.id && event.step === battle.step);
    const target = enemies.find(enemy => enemy.id === figure.chargeTarget);
    const declared = enemies.find(enemy => enemy.id === record?.declaredTarget);
    if (target && declared && target.id !== declared.id) {
      return `<p class="decision-result">Cible déclarée · ${escape(declared.name)}. Intercepté par ${escape(target.name)}.</p>`;
    }
    return `<p class="decision-result">${target ? `Charge réussie · ${escape(target.name)}` : 'Charge ratée · avance normale'}</p>`;
  }
  const available = enemies.filter(enemy => enemy.state !== 'out');
  const interceptors = available.filter(enemy => enemy.state === 'ready' && !enemy.engaged);
  return `<form class="charge-form" data-charge>
    <label>Cible de charge <select name="target">${options({
      '': 'Choisir une cible', ...Object.fromEntries(available.map(enemy => [enemy.id, enemy.name]))
    }, '')}</select></label>
    <label>Intercepté par <select name="interceptor">${options({
      '': 'Aucune interception', ...Object.fromEntries(interceptors.map(enemy => [enemy.id, enemy.name]))
    }, '')}</select></label>
    <div class="actions"><button type="submit" value="success" ${available.length ? '' : 'disabled'}>Charge réussie</button>
    <button type="submit" value="failed">Charge ratée</button></div>
  </form>`;
}

function stateControls(figure) {
  return `<div class="figure-controls"><label>État <select data-state>${options(states, figure.state)}</select></label>
    <label class="check"><input data-engaged type="checkbox" ${figure.engaged ? 'checked' : ''} ${figure.state === 'out' ? 'disabled' : ''}> Engagé</label></div>`;
}

function latestLoss(battle, figure) {
  return battle.events.findLast(event => event.type === 'out' && event.target === figure.id && !event.cancelled);
}

function lossAttribution(battle, side, event) {
  const opponents = figures(battle.teams[1 - side]).map(({ figure }) => [figure.id, figure.name]);
  return `<label>Mis hors de combat par <select data-attribution>${options({
    '': 'Inconnu', ...Object.fromEntries(opponents)
  }, event.by ?? '')}</select></label>`;
}

function shootingTargets(battle, side) {
  const team = battle.teams[side];
  const targets = figures(team).map(entry => ({ ...entry, loss: latestLoss(battle, entry.figure) }))
    .filter(({ figure, loss }) => figure.state !== 'out' || loss?.step === battle.step);
  return `<details class="panel shot-targets" data-position="${battle.step}">
    <summary>Pertes subies · ${escape(team.name)}</summary>
    <p>Consignez ici les pertes dues aux tirs et aux sorts adverses.</p>
    ${targets.length ? targets.map(({ figure, group, loss }) => `<article class="target-row" data-figure="${figure.id}" data-side="${side}">
      <div><strong>${escape(figure.name)}</strong>${figure.engaged ? ' <span class="chip">Engagé</span>' : ''}${statBlock(group, team.faction, ['E', 'PV'], true)}</div>
      <div class="target-actions"><label>État <select data-state>${options(states, figure.state)}</select></label>
      ${loss && figure.state === 'out' ? lossAttribution(battle, side, loss) : ''}</div>
    </article>`).join('') : '<p>Aucune figurine à mettre à jour.</p>'}
  </details>`;
}

function movementRow(group, figure, battle, side, faction, mounted, relevant) {
  const turn = Math.floor(battle.step / 4);
  const step = turnStage(battle);
  const stats = groupStats(group, faction);
  const charged = figure.chargeAt === turn && step === 0;
  const charge = step === 0 ? chargeForm(figure, battle, side) : '';
  const allowance = movementAllowance(figure, battle, stats.M, mounted);
  const details = charge + relevant.map(rule => note(rule.text, rule.source)).join('');
  const canRun = step === 2 && figure.state === 'ready' && !mounted && figure.stoodAt !== turn;
  const detailId = `movement-${figure.id}`;
  const member = group.figures.length > 1 ? figure.name.match(/ · (\d+)$/) : null;
  return `<div class="figure movement-card" data-figure="${figure.id}" data-side="${side}">
    <div class="movement-row">
      <strong title="${escape(`${figure.name} · ${group.profile}`)}"><span>${escape(member ? figure.name.slice(0, member.index) : figure.name)}</span>${member ? `<span class="movement-member"> · ${escape(member[1])}</span>` : ''}</strong>
      <span class="movement-stat" title="Mouvement">M ${escape(mounted ? 8 : stats.M ?? '—')}</span>
      <span class="movement-stat" title="Initiative">I ${escape(stats.I ?? '—')}</span>
      ${charge && !charged ? button(allowance === '—' ? 'Charge' : allowance, 'movement-details',
        `class="allowance charge-trigger" aria-expanded="false" aria-controls="${detailId}"`) :
        `<span class="allowance">${charged ? (figure.chargeIntercepted ? 'Interceptée' : figure.chargeTarget ? 'Charge réussie' : 'Charge ratée') : escape(allowance)}</span>`}
      <div class="movement-action">${canRun ? `<label class="check"><input type="checkbox" data-ran aria-label="A couru ce tour"
        ${figure.ranAt === turn ? 'checked' : ''}> Couru</label>` : ''}
      ${details && (!charge || charged) ? button('Détails', 'movement-details',
        `aria-expanded="false" aria-controls="${detailId}"`) : ''}</div>
    </div>
    ${details ? `<div id="${detailId}" class="movement-detail" hidden>${details}</div>` : ''}
  </div>`;
}

function hasCauchemar(group, faction) {
  return /cavalcade/i.test(faction) && /aristocra/i.test(group.profile) &&
    group.equipment.some(item => /^(?:cauchemar|nightmare)(?:\s*\((?:cauchemar|nightmare)\))?$/i.test(item.trim()));
}

function meleeLoadout(group, stats, figure) {
  const equipment = group.equipment.map(item => ({ item, weapon: meleeWeapon(item, stats.F) }));
  const weapons = equipment.flatMap(({ weapon }) => weapon ? [weapon] : []);
  const armour = group.equipment.filter(isArmour);
  const other = equipment.filter(({ item, weapon }) => !weapon && !isArmour(item) && !rangedWeapon(item)).map(({ item }) => item);
  const canAddDagger = weapons.some(weapon => !weapon.extra) && !weapons.some(weapon => weapon.dagger);
  const freeDagger = canAddDagger && figure.useFreeDagger ? meleeWeapon('Dague', stats.F) : null;
  const rows = meleeAttackRows(weapons, stats.A, freeDagger);
  const hasAdditional = rows.some(weapon => weapon.role === 'Deuxième main');
  return `<div class="melee-loadout">
    ${armour.length ? `<p class="gear"><strong>Protection</strong> · ${escape(armour.join(' · '))}</p>` : ''}
    <div class="melee-base">${['I', 'A', 'CC', 'F'].map(key =>
      `<span title="${characteristics[key]}">${key} <strong>${escape(stats[key] ?? '—')}</strong></span>`).join('')}</div>
    ${canAddDagger ? `<label class="check melee-dagger"><input type="checkbox" data-free-dagger
      ${figure.useFreeDagger ? 'checked' : ''}> Afficher la dague gratuite</label>` : ''}
    ${rows.length ? `<ul class="melee-weapons">${rows.map((weapon, index) => {
      const ruleId = `melee-weapon-${figure.id}-${index}`;
      const skill = weapon.usesShootingSkill ? 'CT' : 'CC';
      return `<li>
        <div class="melee-weapon-line">
          <button type="button" class="rule-term" popovertarget="${ruleId}">${escape(weapon.label)}</button>
          <span>${weapon.attacks === '—' ? '—' : weapon.extra ? escape(weapon.attacks) : `A ${escape(weapon.attacks ?? '—')}`}</span>
          <span>${skill} ${escape(stats[skill] ?? '—')}</span><span>F ${escape(weapon.force)}</span>
          ${weapon.role ? `<small>${weapon.role}</small>` : ''}
          ${weapon.twoHanded ? '<small>Deux mains</small>' : ''}
        </div>
        <div popover id="${ruleId}" class="panel rule-popover" aria-label="${escape(weapon.label)}">
          <h3>${escape(weapon.label)}</h3><p>${escape(weapon.rule)} ${ref(weapon.source)}</p>
        </div>
      </li>`;
    }).join('')}</ul>` : '<p class="gear">Aucun profil d’arme de corps à corps référencé.</p>'}
    ${hasAdditional ? `<p class="gear">Exemple avec deux armes à une main. Tu peux inverser les armes entre les deux mains. Un guerrier qui manie deux armes n’utilise pas de bouclier. ${ref(sources.combat + '#fighting-with-two-weapons')}</p>` : ''}
    ${other.length ? `<p class="gear">Autre équipement · ${escape(other.join(' · '))}</p>` : ''}
  </div>`;
}

function woundControls(figure, max) {
  if (!(max > 1)) return '';
  const remaining = figure.woundsRemaining ?? max;
  return `<div class="combat-wounds" aria-label="Points de vie restants">
    <span>PV restants</span>
    ${button('−', 'lose-pv', `aria-label="Retirer un PV" ${remaining <= 0 ? 'disabled' : ''}`)}
    <output>${remaining} / ${max}</output>
    ${button('+', 'restore-pv', `aria-label="Rendre un PV" ${remaining >= max ? 'disabled' : ''}`)}
    ${remaining === 0 && figure.state === 'ready' ? '<span>Résolvez le jet de dégâts à la table.</span>' : ''}
  </div>`;
}

function figureCard(entry, battle, side, contextual = false) {
  const { group, figure } = entry;
  const currentPhase = phase(battle);
  const faction = battle.teams[side].faction;
  const current = side === activeIndex(battle);
  const conditions = new Set([figure.state]);
  if (/reikland/i.test(battle.teams[side].faction) && /tireur|marksman|marksmen/i.test(group.profile)) conditions.add('reikland');
  if (figure.recoveredAt === Math.floor(battle.step / 4)) conditions.delete('down');
  if (hasCauchemar(group, faction)) conditions.add('mountedAristocrat');
  if (figure.stoodAt === Math.floor(battle.step / 4)) conditions.add('stood');
  const relevant = reminders.filter(rule => rule.phase === currentPhase && conditions.has(rule.condition) &&
    contextual && figure.state !== 'out' && (current || (currentPhase === 3 && figure.engaged)));
  if (contextual && currentPhase === 1) {
    return movementRow(group, figure, battle, side, faction, conditions.has('mountedAristocrat'), relevant);
  }
  const targetEvent = latestLoss(battle, figure);
  return `<div class="figure ${figure.state === 'out' ? 'out' : ''}" data-figure="${figure.id}" data-side="${side}">
    <div class="figure-heading">
      <div><strong>${escape(figure.name)}</strong>
        ${contextual ? `<small>${escape(group.profile)}</small>` : ''}</div>
      ${contextual ? statBlock(group, faction, phaseStats[currentPhase], currentPhase === 3) : ''}
      ${figure.state !== 'ready' ? `<span class="chip">${states[figure.state]}</span>` : ''}
    </div>
    ${!contextual || currentPhase === 3 ? stateControls(figure) : ''}
    ${current && currentPhase === 0 && figure.recoveredAt !== Math.floor(battle.step / 4) && ['down', 'stunned', 'fleeing'].includes(figure.state) ?
      `<div class="actions">${button({ down: 'Confirmer le relevé', stunned: 'Passer à terre', fleeing: 'Ralliement réussi' }[figure.state], 'recover')}
      ${figure.state === 'fleeing' ? button('Ralliement échoué', 'failed-rally') : ''}</div>` : ''}
    ${targetEvent && figure.state === 'out' ? lossAttribution(battle, side, targetEvent) : ''}
    ${contextual && currentPhase === 2 ? weaponProfiles(entry.weapons, groupStats(group, faction), figure.id) : ''}
    ${contextual && currentPhase === 3 ? woundControls(figure, groupStats(group, faction).PV) + meleeLoadout(group, groupStats(group, faction), figure) : ''}
    ${!contextual && group.equipment.length ? `<p class="gear">${escape(group.equipment.join(' · '))}</p>` : ''}
    ${relevant.map(rule => note(rule.text, rule.source)).join('')}
  </div>`;
}

function turnTimes(battle) {
  const clock = battle.turnClock;
  if (!clock) return '';
  const entries = [...clock.completed, { turn: clock.turn, elapsedMs: elapsedTurn(clock) }];
  return `<section class="panel turn-times">
    <h3>Temps par tour</h3>
    <table><thead><tr><th scope="col">Tour</th><th scope="col">Bande</th><th scope="col">Durée</th></tr></thead>
    <tbody>${entries.map(entry => `<tr>
      <td>${Math.floor(entry.turn / 2) + 1}</td>
      <th scope="row">${escape(battle.teams[(battle.first + entry.turn) % 2].name)}</th>
      <td ${!battle.finished && entry.turn === clock.turn ? 'data-live-turn-clock' : ''}>${formatTurnTime(entry.elapsedMs)}</td>
    </tr>`).join('')}</tbody></table>
  </section>`;
}

function turnTimer(battle) {
  const clock = battle.turnClock;
  const turn = playerTurn(battle.step);
  const current = turn === clock.turn;
  const elapsed = current ? elapsedTurn(clock) : clock.completed.find(entry => entry.turn === turn)?.elapsedMs;
  const paused = clock.startedAt === null;
  return `<div class="turn-timer">
    <span>Temps du tour <time ${current ? 'data-live-turn-clock' : ''}>${elapsed == null ? '—' : formatTurnTime(elapsed)}</time></span>
    ${current ? button(paused ? 'Reprendre' : 'Pause', 'toggle-turn-clock',
      `class="quiet" aria-label="${paused ? 'Reprendre le chrono' : 'Mettre le chrono en pause'}"`) : ''}
  </div>`;
}

function turnSummary(battle) {
  return `<section class="panel"><div class="battle-grid">${battle.teams.map(team => {
    const losses = rout(team);
    const out = figures(team).filter(({ figure }) => figure.state === 'out').length;
    return `<div><h3>${escape(team.name)}</h3><p>${out} hors de combat · ${losses.losses} perte(s) comptée(s) pour la déroute</p></div>`;
  }).join('')}</div>
  ${battle.scenario ? `<h3>${escape(battle.scenario)}</h3>` : ''}
  ${battle.scenarioSource ? ref(battle.scenarioSource) : ''}
  ${battle.briefing ? `<p class="briefing">${escape(battle.briefing)}</p>` : ''}
  ${battle.scenarioXp ? `<details${battle.finished ? ' open' : ''}><summary>Obtention de l’XP</summary><p class="briefing">${escape(battle.scenarioXp)}</p></details>` : ''}
  ${battle.deployment ? `<details><summary>Notes de déploiement</summary><p class="briefing">${escape(battle.deployment)}</p></details>` : ''}
  </section>`;
}

function pendingTurnTests(team) {
  const tests = Object.entries(turnTests).map(([key, rule]) => ({
    ...rule,
    participants: figures(team).filter(({ group, figure }) => figure.state !== 'out' &&
      (key !== 'animosity' || !figure.engaged) && groupTurnTests(group, team.faction).includes(key))
  })).filter(rule => rule.participants.length);
  if (!tests.length) return '';
  return `<section class="panel turn-tests">
    <h3>Tests de début de tour</h3>
    ${tests.map(rule => `<div class="rule">
      <strong>${escape(rule.label)}</strong>
      <p>${escape(rule.text)} ${ref(rule.source)}</p>
      <ul>${rule.participants.map(({ figure, group }) => {
        const leadership = groupStats(group, team.faction).Cd;
        return `<li>${escape(figure.name)}${rule.label === 'Stupidité' && leadership != null ? ` · Cd ${escape(leadership)}` : ''}</li>`;
      }).join('')}</ul>
    </div>`).join('')}
  </section>`;
}

function play(battle) {
  const turn = round(battle);
  const active = activeIndex(battle);
  const step = phase(battle);
  const team = battle.teams[active];
  const check = rout(team);
  const routEvent = battle.events.find(event => event.type === 'rout' && event.step === battle.step);
  const substep = turnStage(battle);
  const last = substep === turnStages[step].length - 1;
  const showRout = step === 0 && substep === 0;
  const routMode = battle.routMode ?? 'standard';
  const noRoutTest = ['none', 'voluntary'].includes(routMode);
  const routRequired = !noRoutTest && check.losses >= check.threshold;
  const recoveryRules = showRout && noRoutTest ? [
    { label: 'Appliquer le scénario', text: routMode === 'none' ? 'Ce scénario se joue sans déroute.' : 'Ce scénario permet uniquement la déroute volontaire.' },
    recoverySteps[0].at(-1)
  ] : recoverySteps[substep];
  const routOptions = { '': 'À confirmer' };
  if (routMode !== 'voluntary') Object.assign(routOptions, { réussie: 'Réussie', échouée: 'Échouée' });
  if (!['forced', 'manual-forced'].includes(routMode)) routOptions.volontaire = 'Volontaire';
  const summary = step === 3 && substep === 1;
  return `<div class="battle-shell tone-${step}"><section class="turnbar">
    <div class="turn-head"><div><p class="eyebrow turn-label"><span>Tour ${turn} · Bande active</span>
      <span class="turn-markers" aria-hidden="true">${Array.from({ length: turn }, (_, index) =>
        `<span class="turn-marker${index === turn - 1 ? ' current' : ''}"></span>`).join('')}</span>
    </p><h1>${escape(team.name)}</h1>${turnTimer(battle)}</div>
    <div class="actions">${button('Annuler la saisie', 'undo', data.history.length ? '' : 'disabled')}
    ${button('Terminer la bataille', 'finish', 'class="quiet"')}</div></div>
    ${progress(phases, step, 'Phases du tour')}
  </section>
  <div class="battle-content">
  <header class="decision-title"><p class="eyebrow">${phases[step]}</p><h2>${turnStages[step][substep]}</h2></header>
  <details class="panel phase-notes" data-position="${battle.step}-${substep}">
    <summary>Règles de cette étape</summary>
    ${step === 0 ? `<ul class="rule-items">${ruleItems(recoveryRules)}</ul>` : ''}
    ${step === 1 ? `<ul class="rule-items movement-steps">${ruleItems(movementSteps[substep])}</ul>` : ''}
    ${step === 2 ? `<ul class="rule-items">
      ${ruleItems(shootingSteps.slice(0, 1))}
      <li class="shooting-priority"><h3>Cible prioritaire</h3>
        <ul class="rule-items">${ruleItems(shootingPriority)}</ul>
      </li>
      ${ruleItems(shootingSteps.slice(1))}
    </ul>` : ''}
    ${step === 3 ? `<ul class="rule-items">${ruleItems(combatSteps[substep])}</ul>` : ''}
  </details>
  ${showRout ? `<section class="panel rout">
    ${routMode === 'none' ? '<strong>Ce scénario se joue sans déroute.</strong>' :
      routMode === 'voluntary' ? '<strong>Seule la déroute volontaire est prévue dans ce scénario.</strong>' :
      `<strong>${routRequired ? 'Test de déroute requis' : 'Seuil de déroute non atteint'}</strong>
      <p>${check.losses} perte(s) comptée(s) / ${check.initial} participants comptés au départ. Seuil de 25 % à partir de ${check.threshold} perte(s). ${check.excluded ? `${check.excluded} perte(s) exclue(s) par les listes. ` : ''}${check.excludedParticipants ? `${check.excludedParticipants} participant(s) hors calcul. ` : ''}Même les bandes immunisées à la psychologie testent.</p>`}
    ${routRequired ? `<p>Lancez 2D6 sous le Commandement du chef. S’il est sonné ou hors de combat, utilisez le meilleur Commandement restant parmi les figurines restantes, hors figurines sonnées ou hors de combat. Le Commandement des francs-tireurs ne sert pas au test. ${ref(sources.hired)}</p>` : ''}
    ${routRequired || routEvent || routMode === 'voluntary' ? `<label>Résultat de déroute <select data-rout>${options(routOptions, routEvent?.outcome ?? '')}</select></label>` : ''}
    ${ref(sources.psychology)}
  </section>` : ''}
  ${showRout && (!routRequired || routEvent?.outcome === 'réussie') ? pendingTurnTests(team) : ''}
  ${step === 2 || step === 3 && !summary ? woundGuide(step) : ''}
  ${step === 3 && !summary ? `<div class="combat-rule">
    <button type="button" class="quiet" popovertarget="all-alone-rule">Seul contre Tous ⓘ</button>
    <div popover id="all-alone-rule" class="panel rule-popover">
      <h3>Seul contre Tous</h3>
      ${allAlone.map(text => `<p>${escape(text)}</p>`).join('')}
      ${ref(sources.psychology + '#all-alone')}
    </div>
  </div>` : ''}
  ${summary ? turnSummary(battle) + turnTimes(battle) : showRout ? '' : phaseCards(battle, active, step)}
  ${step === 2 ? shootingTargets(battle, 1 - active) : ''}
  <details id="battle-roster" class="panel battle-roster" data-step="${battle.step}">
    <summary>Toutes les figurines et leurs états</summary>
    <div class="battle-grid">${[active, 1 - active].map(side => {
      const team = battle.teams[side];
      return `<section class="team"><h2>${escape(team.name)}</h2>
        ${team.groups.map(group => `<section class="group"><h3>${escape(group.profile)} <span class="muted">· ${escape(kinds[group.kind])}</span></h3>
          ${group.figures.map(figure => figureCard({ group, figure }, battle, side)).join('')}</section>`).join('')}
      </section>`;
    }).join('')}</div>
  </details>
  </div>
  ${navigation(button('Précédent', 'back', battle.step || substep ? '' : 'disabled'),
    button(last ? (step === 3 ? 'Passer à l’autre bande' : 'Phase suivante') : 'Étape suivante', 'next', 'class="primary"'))}
  </div>`;
}

const postBattleSteps = [
  ['injuries', 'Blessures graves', 'Pour chaque homme de main hors de combat, lancez 1D6. Sur 1–2, rayez-le de la bande. Sur 3–6, il se rétablit. Pour chaque héros hors de combat, lancez 1D66 (un dé pour les dizaines, l’autre pour les unités). Vérifiez les règles particulières du scénario et des figurines.'],
  ['experience', 'Expérience et progressions', 'Attribuez les gains du scénario dans le bilan ci-dessous. Reportez les points sur la feuille de bande et résolvez les progressions débloquées.'],
  ['exploration', 'Exploration et revenus', 'En campagne standard, lancez 1D6 par héros qui n’a pas été mis hors de combat, plus 1D6 si la bande a gagné et les éventuels dés bonus. Gardez au maximum six dés. Vérifiez les résultats identiques sur la table d’exploration et utilisez le total pour déterminer les fragments.'],
  ['trade', 'Vente, recrutement et équipement', 'Vendez les fragments souhaités. Vérifiez la disponibilité des vétérans, faites les jets de rareté, puis résolvez les achats et le recrutement. Répartissez l’équipement et recalculez la valeur de bande.']
];

function postBattleGuide(battle) {
  const sourcesByStep = ['#1-injuries', '#post-battle', '#3-roll-on-the-exploration-chart', '#post-battle'];
  return `<section class="panel campaign-guide">
    <h2>Séquence d’après-bataille</h2>
    <p>Cochez les étapes terminées pour les deux bandes.</p>
    <ol class="rule-items">${postBattleSteps.map(([key, label, text], index) => `<li>
      <label class="check"><input type="checkbox" data-post-step="${key}" ${battle.postSteps?.[key] ? 'checked' : ''}><strong>${label}</strong></label>
      <p>${text} ${ref('https://mordheimer.net/docs/tools' + sourcesByStep[index])}</p>
      ${key === 'injuries' ? `<ul>${battle.teams.map(team => {
        const casualties = figures(team).filter(({ figure }) => figure.state === 'out');
        return `<li><strong>${escape(team.name)}</strong> · ${casualties.length ? casualties.map(({ group, figure }) =>
          `${escape(figure.name)} (${escape(kinds[group.kind] ?? kinds.other)})`).join(', ') : 'Aucun guerrier hors de combat'}</li>`;
      }).join('')}</ul>` : ''}
    </li>`).join('')}</ol>
  </section>`;
}

function post(battle) {
  const xp = value => `type="number" min="0" step="1" value="${escape(value)}" placeholder="—"`;
  return `<div class="intro"><p class="eyebrow">Après-bataille · Tour ${round(battle)}</p><h1>Bilan de bataille</h1>
    <p>Vérifiez les faits et saisissez les gains d’expérience confirmés à la table.</p></div>
    ${battle.briefing || battle.deployment || battle.scenarioXp ? turnSummary(battle) : ''}
    ${turnTimes(battle)}
    ${postBattleGuide(battle)}
    <div class="battle-grid">${battle.teams.map((team, side) => `<article class="panel" data-side="${side}">
      <h2>${escape(team.name)}</h2><p>${figures(team).length} participants · ${figures(team).filter(({ figure }) => figure.state === 'out').length} hors de combat</p>
      <div class="fields"><label>Résultat <select data-team="result">${options(results, team.result)}</select></label>
      <label>XP confirmée (bande) <input data-team="teamXp" ${xp(team.teamXp)}></label></div>
      <label>Objectifs de scénario <textarea rows="3" data-team="objectives">${escape(team.objectives)}</textarea></label>
      ${team.groups.map(group => `<section class="group" data-post-group="${group.id}">
        <h3>${escape(group.name)}</h3>
        ${group.kind === 'henchman' ? `<label>XP confirmée (groupe) <input data-group-xp ${xp(group.xp)}></label>` : ''}
        ${group.figures.map(figure => `<div class="post-figure" data-figure="${figure.id}"><span>${escape(figure.name)} · ${states[figure.state]}</span>
        ${group.kind !== 'henchman' ? `<label>XP confirmée <input data-figure-xp ${xp(figure.xp)}></label>` : ''}</div>`).join('')}
      </section>`).join('')}
    </article>`).join('')}</div>
    <section class="panel export"><h2>Exporter le bilan</h2>
      <div class="actions">${button('Copier le texte', 'copy', 'class="primary"')}${button('Télécharger le texte', 'text-report')}${button('Télécharger le JSON', 'json-report')}</div>
      <label>Texte du bilan <textarea id="report" rows="10" readonly>${escape(reportText(battle))}</textarea></label>
    </section>
    <div class="actions end">${button('Annuler la fin de bataille', 'undo', data.history.length ? '' : 'disabled')}
    ${button('Préparer une nouvelle bataille', 'reset', 'class="quiet"')}</div>`;
}

function render() {
  const openMoveBatches = new Set([...app.querySelectorAll('.movement-batch[open]')]
    .map(element => element.dataset.moveBatch));
  const y = window.scrollY;
  const openRosterStep = app.querySelector('.battle-roster[open]')?.dataset.step;
  const openRulesStep = app.querySelector('details.phase-notes[open]')?.dataset.position;
  const openWoundPhase = app.querySelector('.wound-guide[open]')?.dataset.phase;
  const openTargets = app.querySelector('.shot-targets[open]')?.dataset.position;
  app.innerHTML = '<div id="notice" role="status">' + escape(message) + '</div>' +
    (data.battle ? (data.battle.finished ? post(data.battle) : play(data.battle)) : setup());
  const roster = app.querySelector('.battle-roster');
  if (roster && roster.dataset.step === openRosterStep) roster.open = true;
  const rules = app.querySelector('details.phase-notes');
  if (rules && rules.dataset.position === openRulesStep) rules.open = true;
  const wounds = app.querySelector('.wound-guide');
  if (wounds && wounds.dataset.phase === openWoundPhase) wounds.open = true;
  const targets = app.querySelector('.shot-targets');
  if (targets && targets.dataset.position === openTargets) targets.open = true;
  for (const batch of app.querySelectorAll('.movement-batch')) {
    if (openMoveBatches.has(batch.dataset.moveBatch)) batch.open = true;
  }
  window.scrollTo(0, y);
}

function commit(update) {
  data.history.push(structuredClone(data.battle));
  if (data.history.length > 30) data.history.shift();
  update(data.battle);
}

function parse(slot) {
  slot.roster = null;
  try {
    slot.draft = parseRoster(slot.raw);
    message = '';
  } catch (error) {
    slot.draft = null;
    message = error instanceof SyntaxError ? 'Ce JSON ne peut pas être lu.' : error.message;
  }
}

const eventBase = battle => ({ step: battle.step, round: round(battle), phase: phase(battle), side: activeIndex(battle) });

function updateFigure(battle, figure, state) {
  if (state === figure.state) return;
  if (state === 'out') {
    battle.events.push({ ...eventBase(battle), type: 'out', target: figure.id, by: null });
    figure.engaged = false;
  } else if (figure.state === 'out') {
    const event = [...battle.events].reverse().find(e => e.target === figure.id && e.type === 'out' && !e.cancelled);
    if (event) event.cancelled = true;
  }
  figure.state = state;
}

function context(element) {
  const side = Number(element.closest('[data-side]')?.dataset.side);
  const slot = data.slots[side];
  const figureId = element.closest('[data-figure]')?.dataset.figure;
  const team = data.battle?.teams[side];
  const figure = team && figures(team).find(entry => entry.figure.id === figureId)?.figure;
  const row = element.closest('[data-group]');
  return { side, slot, team, figure, row, group: slot?.draft?.groups[Number(row?.dataset.group)] };
}

app.addEventListener('input', ({ target }) => {
  if (target.dataset.woundStat) {
    woundStats[target.dataset.woundStat] = Number(target.value);
    const guide = target.closest('.wound-guide');
    guide.querySelector('[data-wound-result]').textContent = woundResult();
    const melee = guide.querySelector('[data-melee-hit]');
    if (melee) melee.textContent = meleeHitResult();
    return;
  }
  const { slot, group, team, figure } = context(target);
  const battle = data.battle;
  if (target.matches('[data-raw]')) {
    if (slot.draft || slot.roster) {
      slot.draft = null;
      slot.roster = null;
      const panel = target.closest('.slot');
      panel.querySelector('.editor')?.remove();
      const badge = panel.querySelector('.chip');
      badge.textContent = 'À préparer';
      badge.classList.remove('validated');
      document.querySelector('[data-action=setup-next]').disabled = true;
    }
    slot.raw = target.value;
  } else if (target.dataset.rosterField) {
    slot.draft[target.dataset.rosterField] = target.value;
    invalidate(slot, target);
  } else if (target.dataset.characteristic) {
    if (!target.validity.valid) return;
    group.stats ??= {};
    const key = target.dataset.characteristic;
    if (target.value === '') delete group.stats[key];
    else group.stats[key] = Number(target.value);
    invalidate(slot, target);
  } else if (target.dataset.turnTest) {
    const tests = new Set(groupTurnTests(group, slot.draft.faction));
    if (target.checked) tests.add(target.dataset.turnTest);
    else tests.delete(target.dataset.turnTest);
    group.turnTests = [...tests];
    target.closest('details').querySelector('summary').textContent = tests.size ? 'Tests de début de tour · prévus' : 'Tests de début de tour';
    invalidate(slot, target);
  } else if (target.dataset.groupField) {
    const key = target.dataset.groupField;
    group[key] = { count: Number(target.value), equipment: equipmentList(target.value), routCounts: !target.checked, routParticipant: !target.checked }[key] ?? target.value;
    const exception = target.closest('.rout-exception');
    if (exception) exception.querySelector('summary').textContent = group.routCounts === false || group.routParticipant === false
      ? 'Exception de déroute · appliquée' : 'Exception de déroute';
    target.closest('.slot').querySelector('[data-count]').textContent = cardCount(total(slot.draft));
    invalidate(slot, target);
  } else if (target.dataset.setup) {
    data[target.dataset.setup] = target.dataset.setup === 'first' ? Number(target.value) : target.value;
    if (target.dataset.setup === 'scenario') {
      data.scenarioPath = '';
      app.querySelector('[data-scenario-catalog]').value = '';
      const link = app.querySelector('[data-scenario-source]');
      link.href = scenarioIndex;
      link.textContent = 'Consulter l’index des scénarios';
    }
  } else if (battle?.finished && target.dataset.postStep) {
    battle.postSteps ??= {};
    battle.postSteps[target.dataset.postStep] = target.checked;
  } else if (battle?.finished && (target.dataset.team || target.matches('[data-group-xp], [data-figure-xp]'))) {
    if (!target.validity.valid) return;
    if (target.dataset.team) team[target.dataset.team] = target.value;
    if (target.matches('[data-figure-xp]')) figure.xp = target.value;
    if (target.matches('[data-group-xp]')) team.groups.find(g => g.id === target.closest('[data-post-group]').dataset.postGroup).xp = target.value;
    document.querySelector('#report').value = reportText(battle);
  }
  save();
});

function invalidate(slot, target) {
  slot.roster = null;
  const badge = target.closest('.slot').querySelector('.chip');
  badge.textContent = 'À préparer';
  badge.classList.remove('validated');
  document.querySelector('[data-action=setup-next]').disabled = true;
}

app.addEventListener('submit', event => {
  const form = event.target;
  if (!form.matches('[data-charge]')) return;
  event.preventDefault();
  const battle = data.battle;
  const { figure, side } = context(form);
  const turn = Math.floor(battle.step / 4);
  if (!figure || figure.chargeAt === turn || phase(battle) !== 1 || turnStage(battle) !== 0 ||
      side !== activeIndex(battle) || figure.engaged || figure.state !== 'ready' || figure.stoodAt === turn) return;
  const success = event.submitter?.value === 'success';
  const targetId = form.elements.target.value;
  const interceptorId = form.elements.interceptor.value;
  const enemies = figures(battle.teams[1 - side]).map(entry => entry.figure);
  const declared = enemies.find(enemy => enemy.id === targetId);
  const interceptor = enemies.find(enemy => enemy.id === interceptorId);
  if (success && (!declared || declared.state === 'out')) {
    message = 'Choisissez la cible déclarée.';
    save();
    return;
  }
  if (success && interceptorId && (!interceptor || interceptor.engaged || interceptor.state !== 'ready' || interceptor.id === declared.id)) {
    message = 'Choisissez un intercepteur debout, libre et distinct de la cible déclarée.';
    save();
    return;
  }
  const opponent = success ? interceptor ?? declared : null;
  commit(current => {
    figure.chargeAt = turn;
    figure.chargeTarget = opponent?.id ?? null;
    figure.chargeIntercepted = Boolean(success && interceptor);
    if (opponent) {
      figure.engaged = true;
      opponent.engaged = true;
    }
    current.events.push({ ...eventBase(current), type: 'charge', by: figure.id,
      target: opponent?.id ?? declared?.id ?? null, outcome: success ? 'réussie' : 'ratée',
      ...(success && interceptor ? { declaredTarget: declared.id } : {}) });
  });
  message = '';
  save();
  render();
});

app.addEventListener('change', async ({ target }) => {
  const { slot, figure } = context(target);
  const battle = data.battle;
  if (target.matches('[data-scenario-catalog]')) {
    selectScenario(scenarioTitles.has(target.value) ? target.value : '');
  } else if (target.type === 'file') {
    const file = target.files[0];
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error('Choisissez une liste de moins de 2 Mo.');
      if (file.name.toLowerCase().endsWith('.rosz')) throw new Error('Archive .rosz détectée. Utilisez l’export texte.');
      slot.raw = await file.text();
      parse(slot);
    } catch (error) {
      message = error.message;
    }
  } else if (figure && target.matches('[data-state], [data-engaged], [data-attribution], [data-ran]')) {
    commit(current => {
      if (target.matches('[data-state]')) updateFigure(current, figure, target.value);
      if (target.matches('[data-engaged]')) figure.engaged = target.checked;
      if (target.matches('[data-ran]')) figure.ranAt = target.checked ? Math.floor(current.step / 4) : null;
      if (target.matches('[data-attribution]')) {
        const event = latestLoss(current, figure);
        event.by = target.value || null;
      }
    });
  } else if (battle && figure && target.matches('[data-free-dagger]')) {
    commit(() => { figure.useFreeDagger = target.checked; });
  } else if (target.matches('[data-rout]')) {
    commit(current => {
      current.events = current.events.filter(e => e.type !== 'rout' || e.step !== current.step);
      if (target.value) current.events.push({ ...eventBase(current), type: 'rout', outcome: target.value, ...rout(current.teams[activeIndex(current)]) });
      if (['échouée', 'volontaire'].includes(target.value)) {
        const active = activeIndex(battle);
        if (current.routMode === 'manual') {
          message = 'Déroute consignée. Appliquez les conditions de fin de partie du scénario à la table.';
        } else {
          if (current.routMode !== 'manual-forced') {
            current.teams[active].result = 'loss';
            current.teams[1 - active].result = 'win';
          }
          pauseTurnClock(current.turnClock);
          current.finished = true;
        }
      }
    });
  } else return;
  save();
  render();
});

app.addEventListener('click', async event => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  if (target.dataset.action === 'movement-details') {
    const detail = document.getElementById(target.getAttribute('aria-controls'));
    detail.hidden = !detail.hidden;
    target.setAttribute('aria-expanded', String(!detail.hidden));
    return;
  }
  if (target.dataset.action === 'edit-engagements') {
    const roster = document.getElementById('battle-roster');
    roster.open = true;
    const field = roster.querySelector(`[data-side="${target.dataset.rosterFor}"] [data-engaged]:enabled`);
    const focus = field ?? roster.querySelector('summary');
    focus.focus({ preventScroll: true });
    focus.scrollIntoView({ block: 'center' });
    return;
  }
  const { slot, row, figure, team } = context(target);
  const action = target.dataset.action;
  const battle = data.battle;
  message = '';
  switch (action) {
    case 'parse': parse(slot); break;
    case 'demo':
      slot.raw = data.slots.indexOf(slot) === 0 ? json(cavalcade) : reikland;
      parse(slot);
      break;
    case 'add-group': slot.draft.groups.push(newGroup()); slot.roster = null; break;
    case 'remove-group': slot.draft.groups.splice(Number(row.dataset.group), 1); slot.roster = null; break;
    case 'assign-line':
    case 'line-group': {
      const row = target.closest('[data-line]');
      const index = Number(row.dataset.line);
      const { text } = slot.draft.unresolved[index];
      if (action === 'line-group') slot.draft.groups.push(newGroup(text.trim(), 'other', text));
      else {
        const group = slot.draft.groups[Number(row.querySelector('select').value)];
        group.equipment.push(...equipmentList(text));
        group.source = [group.source, text].filter(Boolean).join('\n');
      }
      slot.draft.unresolved.splice(index, 1);
      slot.roster = null;
      break;
    }
    case 'validate':
    case 'export-roster':
      message = rosterErrors(slot.draft);
      if (!message && action === 'validate') slot.roster = structuredClone(slot.draft);
      if (!message && action === 'export-roster') download('bande.mordheim.json', json(slot.draft));
      break;
    case 'setup-next':
      if (data.slots.every(slot => slot.roster)) data.setupStep = Math.min(3, (data.setupStep ?? 0) + 1);
      window.scrollTo(0, 0);
      break;
    case 'setup-back':
      data.setupStep = Math.max(0, (data.setupStep ?? 0) - 1);
      window.scrollTo(0, 0);
      break;
    case 'start':
      if (!data.slots.every(slot => slot.roster)) break;
      data.battle = startBattle(data.slots.map(slot => slot.roster), data.first, data.scenario);
      data.battle.turnClock = startTurnClock(0);
      if (scenarioTitles.has(data.scenarioPath)) data.battle.scenarioSource = scenarioSource(data.scenarioPath);
      data.battle.briefing = data.briefing ?? '';
      data.battle.deployment = data.deployment ?? '';
      data.battle.scenarioXp = data.scenarioXp ?? '';
      data.battle.routMode = scenarioPreset(data.scenarioPath)?.routMode ?? 'standard';
      window.scrollTo(0, 0);
      break;
    case 'next':
      if (phase(battle) === 0 && battle.step === battle.furthestStep && !['none', 'voluntary'].includes(battle.routMode)) {
        const check = rout(battle.teams[activeIndex(battle)]);
        if (check.losses >= check.threshold && !battle.events.some(e => e.type === 'rout' && e.step === battle.step)) {
          message = 'Confirmez le résultat du test de déroute avant de passer au ralliement et aux blessures.';
          break;
        }
      }
      if (turnStage(battle) < turnStages[phase(battle)].length - 1) {
        battle.substep = turnStage(battle) + 1;
        window.scrollTo(0, 0);
        break;
      }
      battle.substep = 0;
      battle.step++;
      advanceTurnClock(battle.turnClock, battle.step);
      battle.furthestStep = Math.max(battle.step, battle.furthestStep);
      window.scrollTo(0, 0);
      break;
    case 'back':
      if (turnStage(battle)) battle.substep = turnStage(battle) - 1;
      else if (battle.step > 0) {
        battle.step--;
        battle.substep = turnStages[phase(battle)].length - 1;
      }
      window.scrollTo(0, 0);
      break;
    case 'undo': {
      const previous = data.history.pop();
      if (previous) {
        if (previous.finished === battle.finished) {
          previous.step = battle.step;
          previous.substep = battle.substep;
          previous.furthestStep = battle.furthestStep;
        }
        if (battle.turnClock) {
          const wasRunning = previous.turnClock?.startedAt != null;
          previous.turnClock = battle.turnClock;
          if (battle.finished && !previous.finished && wasRunning) previous.turnClock.startedAt = Date.now();
        } else if (!previous.finished) {
          previous.turnClock = startTurnClock(previous.furthestStep ?? previous.step);
        }
        data.battle = previous;
      }
      break;
    }
    case 'lose-pv':
    case 'restore-pv': {
      if (!figure || phase(battle) !== 3 || !figure.engaged || figure.state === 'out') break;
      const group = team.groups.find(entry => entry.id === figure.groupId);
      const max = groupStats(group, team.faction).PV;
      if (!(max > 1)) break;
      const remaining = figure.woundsRemaining ?? max;
      const next = Math.min(max, Math.max(0, remaining + (action === 'lose-pv' ? -1 : 1)));
      if (next !== remaining) commit(() => { figure.woundsRemaining = next; });
      break;
    }
    case 'recover':
      commit(current => {
        figure.recoveredAt = Math.floor(battle.step / 4);
        current.events.push({ ...eventBase(current), type: 'recovery', target: figure.id, from: figure.state });
        if (figure.state === 'fleeing') current.events.push({ ...eventBase(current), type: 'rally', target: figure.id, outcome: 'réussi' });
        if (figure.state === 'down') figure.stoodAt = Math.floor(battle.step / 4);
        updateFigure(current, figure, figure.state === 'stunned' ? 'down' : 'ready');
      });
      break;
    case 'failed-rally':
      commit(current => current.events.push({ ...eventBase(current), type: 'rally', target: figure.id, outcome: 'échoué' }));
      message = 'Ralliement échoué enregistré.';
      break;
    case 'toggle-turn-clock':
      if (battle.turnClock.startedAt === null) battle.turnClock.startedAt = Date.now();
      else pauseTurnClock(battle.turnClock);
      break;
    case 'finish':
      commit(current => {
        pauseTurnClock(current.turnClock);
        current.finished = true;
      });
      window.scrollTo(0, 0);
      break;
    case 'reset':
      if (!window.confirm('Remplacer la partie terminée par une nouvelle préparation ?')) return;
      data = { ...fresh(), slots: data.slots, first: data.first };
      break;
    case 'json-report': download('bilan.mordheim.json', json(report(battle))); return;
    case 'text-report': download('bilan.mordheim.txt', reportText(battle), 'text/plain;charset=utf-8'); return;
    case 'copy':
      try {
        await navigator.clipboard.writeText(reportText(battle));
        message = 'Bilan copié.';
      } catch {
        const field = document.querySelector('#report');
        field.focus();
        field.select();
        message = 'Bilan sélectionné. Copiez le texte depuis le champ.';
      }
      document.querySelector('#notice').textContent = message;
      return;
  }
  save();
  render();
});

if (data.battle && !data.battle.finished && !data.battle.turnClock) {
  data.battle.turnClock = startTurnClock(data.battle.furthestStep ?? data.battle.step);
  save();
}
render();
setInterval(() => {
  const clock = data.battle?.turnClock;
  if (clock?.startedAt == null || data.battle.finished) return;
  const value = formatTurnTime(elapsedTurn(clock));
  for (const element of app.querySelectorAll('[data-live-turn-clock]')) element.textContent = value;
}, 250);
const offline = document.querySelector('#offline');
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const ready = () => {
    if (!navigator.serviceWorker.controller) return;
    offline.textContent = 'Prêt hors ligne';
    offline.classList.add('ready');
  };
  navigator.serviceWorker.addEventListener('controllerchange', ready);
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(ready).catch(() => {
    offline.textContent = 'Préparation hors ligne indisponible';
  });
} else {
  offline.textContent = 'Cache disponible dans la version construite';
}
