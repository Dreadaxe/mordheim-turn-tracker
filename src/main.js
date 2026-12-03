import { characteristics, groupStats } from './profiles.js';
import { rangedWeapon } from './weapons.js';
import './style.css';
import cavalcade from '../public/exemples/cavalcade.json';
import reikland from '../public/exemples/reikland.txt?raw';
import { parseRoster, total, rosterErrors, equipmentList, newGroup } from './import.js';
import { phases, states, results, activeIndex, round, phase, startBattle, figures, rout, report, reportText } from './battle.js';
import { reminders, sources, movementSteps, shootingPriority } from './rules.js';

const app = document.querySelector('#app');
const storageKey = 'carnet-mordheim:v1:' + new URL(import.meta.env.BASE_URL, location.href).pathname;
const fresh = () => ({ slots: [{ raw: '' }, { raw: '' }], first: 0, scenario: '', battle: null, history: [] });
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
    <label class="check"><input data-group-field="routCounts" type="checkbox" ${group.routCounts ? 'checked' : ''}> Ses pertes comptent pour la déroute</label>
    <label class="check"><input data-group-field="routParticipant" type="checkbox" ${group.routParticipant !== false ? 'checked' : ''}> Compte dans l’effectif de déroute</label>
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

function setup() {
  const labels = Object.fromEntries(data.slots.map((slot, i) => [i, slot.roster?.name ?? `Bande ${i + 1}`]));
  return `<div class="intro"><p class="eyebrow">Préparation</p><h1>Préparer le duel</h1>
    <p>Importez les deux bandes, vérifiez les figurines et choisissez qui joue en premier.</p></div>
    <div class="setup-grid">${data.slots.map((slot, side) => `<article class="panel slot" data-side="${side}">
      <div class="row-title"><h2>Bande ${side + 1}</h2><span class="chip ${slot.roster ? 'validated' : ''}">${slot.roster ? 'Validée' : 'À préparer'}</span></div>
      <label>Liste source <textarea rows="7" data-raw placeholder="Collez une liste FR / EN ou un JSON compatible…">${escape(slot.raw)}</textarea></label>
      <div class="actions"><label class="file-button">Ouvrir un fichier<input aria-label="Ouvrir un fichier bande ${side + 1}" type="file" accept=".txt,.json,.ros,.rosz,.xml"></label>
        ${button('Analyser la liste', 'parse', 'class="primary"')}${button(side === 0 ? 'Exemple Cavalcade' : 'Exemple Reikland', 'demo', 'class="quiet"')}</div>
      ${editor(slot, side)}
    </article>`).join('')}</div>
    <section class="panel kickoff">
      <label>Scénario <input data-setup="scenario" placeholder="Nom du scénario" value="${escape(data.scenario)}"></label>
      <label>Premier joueur <select data-setup="first">${options(labels, String(data.first))}</select></label>
      ${button('Commencer la bataille', 'start', `class="primary" ${data.slots.every(slot => slot.roster) ? '' : 'disabled'}`)}
    </section>
    <details class="coverage"><summary>Formats et règles couverts</summary><p>Texte FR / EN, JSON natif v1 et export de bande BitDeathLabs v2. Rappels des quatre phases, déroute et récupération, quelques armes à poudre et rappels des deux bandes d’exemple. Les jets, distances, effets spéciaux et gains d’expérience sont résolus à la table.</p></details>`;
}

function note(text, url) {
  return `<p class="rule">${escape(text)} ${ref(url)}</p>`;
}

function ruleItems(items) {
  return items.map(({ label, text, source }) =>
    `<li><strong>${escape(label)}</strong> — ${escape(text)} ${ref(source)}</li>`).join('');
}

function statBlock(group, faction, keys) {
  const stats = groupStats(group, faction);
  return `<dl class="profile-stats">${keys.map(key =>
    `<div><dt title="${characteristics[key]}">${key}</dt><dd>${escape(stats[key] ?? '—')}</dd></div>`).join('')}</dl>`;
}

function weaponProfiles(weapons, strength) {
  return `<div class="weapon-profiles">${weapons.map(weapon => `<section class="weapon-profile">
    <strong>${escape(weapon.label)}</strong>
    ${weapon.source ? `<p>Portée <strong>${escape(weapon.range)}</strong> · Force <strong>${escape(
      weapon.strength === 'Porteur' && strength != null ? strength : weapon.strength)}</strong></p>
    <p>${escape(weapon.rule)} ${ref(weapon.source)}</p>` : '<p>Profil d’arme non référencé.</p>'}
  </section>`).join('')}</div>`;
}

const phaseStats = [['Cd'], ['M', 'I'], ['CT'], ['CC', 'F', 'E', 'PV', 'I', 'A']];

function phaseFigures(team, step, current) {
  return figures(team).map(entry => ({
    ...entry, weapons: entry.group.equipment.map(rangedWeapon).filter(Boolean)
  })).filter(({ figure, weapons }) => {
    if (step === 3) return figure.engaged && figure.state !== 'out';
    if (!current) return false;
    if (step === 0) return ['down', 'stunned', 'fleeing'].includes(figure.state);
    if (step === 1) return !figure.engaged && ['ready', 'down', 'fleeing'].includes(figure.state);
    return figure.state === 'ready' && !figure.engaged && weapons.length > 0;
  });
}

function phaseCards(battle, active, step) {
  const sides = step === 3 ? [active, 1 - active] : [active];
  const empty = ['Aucun guerrier à rallier ou à relever.', 'Aucun guerrier à déplacer.', 'Aucun tireur disponible avec une arme de tir reconnue.', 'Aucun guerrier engagé.'];
  return `<div class="battle-grid phase-cards">${sides.map(side => {
    const team = battle.teams[side];
    const entries = phaseFigures(team, step, side === active);
    return `<article class="panel team"><h2>${step === 3 ? escape(team.name) : ['Récupération des guerriers', 'Guerriers à déplacer', 'Tireurs disponibles'][step]}</h2>
      ${step === 3 ? `<p class="muted">${entries.length} en mêlée</p>` : ''}
      ${entries.length ? entries.map(entry => figureCard(entry, battle, side, true)).join('') : `<p>${empty[step]}</p>`}
    </article>`;
  }).join('')}</div>`;
}

function figureCard(entry, battle, side, contextual = false) {
  const { group, figure } = entry;
  const currentPhase = phase(battle);
  const faction = battle.teams[side].faction;
  const current = side === activeIndex(battle);
  const conditions = new Set([figure.state]);
  if (/reikland/i.test(battle.teams[side].faction) && /tireur|marksman|marksmen/i.test(group.profile)) conditions.add('reikland');
  if (figure.recoveredAt === Math.floor(battle.step / 4)) conditions.delete('down');
  if (/cavalcade/i.test(battle.teams[side].faction) && /aristocra/i.test(group.profile) &&
      group.equipment.some(item => /^(?:cauchemar|nightmare)(?:\s*\((?:cauchemar|nightmare)\))?$/i.test(item.trim()))) {
    conditions.add('mountedAristocrat');
  }
  if (figure.stoodAt === Math.floor(battle.step / 4)) conditions.add('stood');
  const relevant = reminders.filter(rule => rule.phase === currentPhase && conditions.has(rule.condition) &&
    contextual && figure.state !== 'out' && (current || (currentPhase === 3 && figure.engaged)));
  const targetEvent = [...battle.events].reverse().find(event => event.type === 'out' && event.target === figure.id && !event.cancelled);
  const opponents = figures(battle.teams[1 - side]).map(({ figure: enemy }) => [enemy.id, enemy.name]);
  return `<div class="figure ${figure.state === 'out' ? 'out' : ''}" data-figure="${figure.id}" data-side="${side}">
    <div class="row-title"><strong>${escape(figure.name)}</strong>${figure.engaged ? '<span class="chip">Engagé</span>' : ''}</div>
    ${contextual ? `<p class="gear">${escape(group.profile)}</p>${statBlock(group, faction, phaseStats[currentPhase])}` : ''}
    <div class="figure-controls"><label>État <select data-state>${options(states, figure.state)}</select></label>
    <label class="check"><input data-engaged type="checkbox" ${figure.engaged ? 'checked' : ''} ${figure.state === 'out' ? 'disabled' : ''}> Engagé</label></div>
    ${current && currentPhase === 0 && figure.recoveredAt !== Math.floor(battle.step / 4) && ['down', 'stunned', 'fleeing'].includes(figure.state) ?
      `<div class="actions">${button({ down: 'Confirmer le relevé', stunned: 'Passer à terre', fleeing: 'Ralliement réussi' }[figure.state], 'recover')}
      ${figure.state === 'fleeing' ? button('Ralliement échoué', 'failed-rally') : ''}</div>` : ''}
    ${targetEvent && figure.state === 'out' ? `<label>Mis hors de combat par <select data-attribution>${options({ '': 'Inconnu', ...Object.fromEntries(opponents) }, targetEvent.by ?? '')}</select></label>` : ''}
    ${contextual && currentPhase === 2 ? weaponProfiles(entry.weapons, groupStats(group, faction).F) : ''}
    ${contextual && currentPhase === 3 ? `<p class="gear"><strong>Équipement de mêlée</strong> · ${escape(group.equipment.filter(item =>
      !rangedWeapon(item) || /pistol/i.test(item)).join(' · ') || 'Aucun renseigné')}</p>` : ''}
    ${!contextual && group.equipment.length ? `<p class="gear">${escape(group.equipment.join(' · '))}</p>` : ''}
    ${relevant.map(rule => note(rule.text, rule.source)).join('')}
  </div>`;
}

function play(battle) {
  const active = activeIndex(battle);
  const step = phase(battle);
  const team = battle.teams[active];
  const check = rout(team);
  const routEvent = battle.events.find(event => event.type === 'rout' && event.step === battle.step);
  return `<section class="turnbar">
    <div><p class="eyebrow">Tour ${round(battle)} · Bande active</p><h1>${escape(team.name)}</h1></div>
    <div class="stage">${phases.map((label, index) => `<span ${step === index ? 'aria-current="step"' : ''}>${label}</span>`).join('')}</div>
    <div class="actions">${button('Phase précédente', 'back', battle.step ? '' : 'disabled')}
    ${button('Annuler la saisie', 'undo', data.history.length ? '' : 'disabled')}
    ${button(step === 3 ? 'Passer à l’autre bande' : 'Phase suivante', 'next', 'class="primary"')}</div>
  </section>
  <div class="battle-content">
  ${step !== 0 ? phaseCards(battle, active, step) : ''}
  <article class="panel phase-notes"><h2>${phases[step]}</h2>
    ${reminders.filter(rule => rule.phase === step && rule.condition === 'always').map(rule => note(rule.text, rule.source)).join('')}
    ${step === 1 ? `<ol class="movement-steps">${movementSteps.map(({ title, items }) => `<li>
      <h3>${escape(title)}</h3>
      <ul class="rule-items">${ruleItems(items)}</ul>
    </li>`).join('')}</ol>` : ''}
    ${step === 2 ? `<section class="shooting-priority">
      <h3>Priorité des cibles</h3>
      <ul class="rule-items">${ruleItems(shootingPriority)}</ul>
    </section>` : ''}
    ${step === 0 ? `<div class="rout"><strong>${check.losses >= check.threshold ? 'Test de déroute requis' : 'Seuil de déroute non atteint'}</strong>
      <p>${check.losses} perte(s) comptée(s) / ${check.initial} participants comptés au départ. Seuil de 25 % à partir de ${check.threshold} perte(s). ${check.excluded ? `${check.excluded} perte(s) exclue(s) par les listes. ` : ''}${check.excludedParticipants ? `${check.excludedParticipants} participant(s) hors calcul. ` : ''}Même les bandes immunisées à la psychologie testent.</p>
      ${check.losses >= check.threshold || routEvent ? `<p>Lancez 2D6 sous le Commandement du chef. S’il est sonné ou hors de combat, utilisez le meilleur Commandement restant parmi les figurines restantes, hors figurines sonnées ou hors de combat. Le Commandement des francs-tireurs ne sert pas au test. ${ref(sources.hired)}</p>
      <label>Résultat de déroute <select data-rout>${options({ '': 'À confirmer', réussie: 'Réussie', échouée: 'Échouée', volontaire: 'Volontaire' }, routEvent?.outcome ?? '')}</select></label>` : ''}
      ${ref(sources.psychology)}</div>` : ''}
  </article>
  ${step === 0 ? phaseCards(battle, active, step) : ''}
  <details class="panel battle-roster" data-step="${battle.step}">
    <summary>Toutes les figurines et leurs états</summary>
    <div class="battle-grid">${[active, 1 - active].map(side => {
      const team = battle.teams[side];
      return `<section class="team"><h2>${escape(team.name)}</h2>
        ${team.groups.map(group => `<section class="group"><h3>${escape(group.profile)} <span class="muted">· ${escape(kinds[group.kind])}</span></h3>
          ${group.figures.map(figure => figureCard({ group, figure }, battle, side)).join('')}</section>`).join('')}
      </section>`;
    }).join('')}</div>
  </details>
  <div class="actions end">${button('Terminer la bataille', 'finish')}</div></div>`;
}

function post(battle) {
  const xp = value => `type="number" min="0" step="1" value="${escape(value)}" placeholder="—"`;
  return `<div class="intro"><p class="eyebrow">Après-bataille · Tour ${round(battle)}</p><h1>Bilan de bataille</h1>
    <p>Vérifiez les faits et saisissez les gains d’expérience confirmés à la table.</p></div>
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
  const y = window.scrollY;
  const openRosterStep = app.querySelector('.battle-roster[open]')?.dataset.step;
  app.innerHTML = '<div id="notice" role="status">' + escape(message) + '</div>' +
    (data.battle ? (data.battle.finished ? post(data.battle) : play(data.battle)) : setup());
  const roster = app.querySelector('.battle-roster');
  if (roster && roster.dataset.step === openRosterStep) roster.open = true;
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
      document.querySelector('[data-action=start]').disabled = true;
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
  } else if (target.dataset.groupField) {
    const key = target.dataset.groupField;
    group[key] = { count: Number(target.value), equipment: equipmentList(target.value), routCounts: target.checked, routParticipant: target.checked }[key] ?? target.value;
    target.closest('.slot').querySelector('[data-count]').textContent = cardCount(total(slot.draft));
    invalidate(slot, target);
  } else if (target.dataset.setup) {
    data[target.dataset.setup] = target.dataset.setup === 'first' ? Number(target.value) : target.value;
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
  document.querySelector('[data-action=start]').disabled = true;
}

app.addEventListener('change', async ({ target }) => {
  const { slot, figure } = context(target);
  const battle = data.battle;
  if (target.type === 'file') {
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
  } else if (figure && target.matches('[data-state], [data-engaged], [data-attribution]')) {
    commit(current => {
      if (target.matches('[data-state]')) updateFigure(current, figure, target.value);
      if (target.matches('[data-engaged]')) figure.engaged = target.checked;
      if (target.matches('[data-attribution]')) {
        const event = [...current.events].reverse().find(e => e.type === 'out' && e.target === figure.id && !e.cancelled);
        event.by = target.value || null;
      }
    });
  } else if (target.matches('[data-rout]')) {
    commit(current => {
      current.events = current.events.filter(e => e.type !== 'rout' || e.step !== current.step);
      if (target.value) current.events.push({ ...eventBase(current), type: 'rout', outcome: target.value, ...rout(current.teams[activeIndex(current)]) });
      if (['échouée', 'volontaire'].includes(target.value)) {
        const active = activeIndex(battle);
        current.teams[active].result = 'loss';
        current.teams[1 - active].result = 'win';
        current.finished = true;
      }
    });
  } else return;
  save();
  render();
});

app.addEventListener('click', async event => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const { slot, row, figure } = context(target);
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
    case 'start':
      data.battle = startBattle(data.slots.map(slot => slot.roster), data.first, data.scenario);
      window.scrollTo(0, 0);
      break;
    case 'next':
      if (phase(battle) === 0 && battle.step === battle.furthestStep) {
        const check = rout(battle.teams[activeIndex(battle)]);
        if (check.losses >= check.threshold && !battle.events.some(e => e.type === 'rout' && e.step === battle.step)) {
          message = 'Confirmez le résultat du test de déroute avant de passer au mouvement.';
          break;
        }
      }
      battle.step++;
      battle.furthestStep = Math.max(battle.step, battle.furthestStep);
      window.scrollTo(0, 0);
      break;
    case 'back': battle.step = Math.max(0, battle.step - 1); window.scrollTo(0, 0); break;
    case 'undo': {
      const previous = data.history.pop();
      if (previous) {
        if (previous.finished === battle.finished) {
          previous.step = battle.step;
          previous.furthestStep = battle.furthestStep;
        }
        data.battle = previous;
      }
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
    case 'finish':
      commit(current => { current.finished = true; });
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

render();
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
