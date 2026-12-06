import { test, expect, chromium } from '@playwright/test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const url = 'http://127.0.0.1:4173/mordheim-tracker/';
const example = name => fileURLToPath(new URL('../public/exemples/' + name, import.meta.url));

const click = (page, name) => page.getByRole('button', { name, exact: true }).click();

async function nextPhase(page, label = 'Phase suivante') {
  const substep = page.getByRole('button', { name: 'Étape suivante', exact: true });
  for (let i = 0; i < 2 && await substep.isVisible(); i++) await substep.click();
  await click(page, label);
}

test('duel complet puis reprise hors ligne avec le même profil navigateur', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'mordheim-duel-'));
  const launch = () => chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROMIUM_PATH, viewport: { width: 390, height: 844 }
  });
  let context;
  try {
    context = await launch();
    let page = context.pages()[0];
    await page.goto(url);
    await expect(page.getByText('Prêt hors ligne')).toBeVisible();

    await page.getByLabel('Ouvrir un fichier bande 1').setInputFiles(example('cavalcade.json'));
    await page.getByLabel('Liste source').nth(1).fill(await readFile(example('reikland.txt'), 'utf8'));
    await page.getByRole('button', { name: 'Analyser la liste' }).nth(1).click();
    await expect(page.getByText('4 figurines', { exact: true })).toHaveCount(2);
    await page.getByLabel('Guerrier destinataire').selectOption('0');
    await page.getByRole('button', { name: 'Attribuer en équipement' }).click();
    await expect(page.locator('input[value="épée, pistolet, Corde et grappin"]')).toHaveCount(1);

    await expect(page.getByLabel('Exclure ses pertes du calcul de déroute')).toHaveCount(0);

    const characteristics = page.locator('.edit-row').first();
    await characteristics.getByText('Caractéristiques', { exact: true }).click();
    await characteristics.locator('[data-characteristic="PV"]').fill('2');
    const validate = page.getByRole('button', { name: 'Valider la bande' });
    await validate.first().click();
    await validate.nth(1).click();
    await click(page, 'Continuer');
    await page.getByLabel('Catalogue de scénarios').selectOption({ label: 'Escarmouche (Skirmish)' });
    await expect(page.getByLabel('Scénario', { exact: true })).toHaveValue('Escarmouche');
    await expect(page.getByRole('link', { name: 'Consulter la fiche du scénario' })).toHaveAttribute('href', /grande-librairie-de-mordheim\/scenarios\/escarmouche$/);
    await expect(page.getByLabel('Objectif ou condition de victoire')).toHaveValue(/déroute/);
    await expect(page.getByLabel('Obtention de l’XP')).toHaveValue(/chef de la bande victorieuse/);
    await page.getByLabel('Objectif ou condition de victoire').fill('Déroute adverse');
    await page.getByLabel('Catalogue de scénarios').selectOption({ label: 'Prospection (Wyrdstone Hunt)' });
    await expect(page.getByLabel('Obtention de l’XP')).toHaveValue(/fragment de pierre magique/);
    await page.getByLabel('Catalogue de scénarios').selectOption({ label: 'Escarmouche (Skirmish)' });
    await expect(page.getByLabel('Objectif ou condition de victoire')).toHaveValue('Déroute adverse');
    await page.getByLabel('Scénario', { exact: true }).fill('Escarmouche');
    await expect(page.getByRole('link', { name: 'Consulter l’index des scénarios' })).toHaveAttribute('href', /#list-of-scenarios$/);
    await page.getByLabel('Objectif ou condition de victoire').fill('Déroute adverse');
    await click(page, 'Continuer');
    await expect(page.getByLabel('Zones, ordre ou particularités du déploiement')).toHaveValue(/8ps ou moins de bords opposés/);
    await page.getByLabel('Zones, ordre ou particularités du déploiement').fill('Bords opposés');
    await click(page, 'Continuer');
    await expect(page.getByRole('radio', { name: 'La Cavalcade Maudite' })).toBeChecked();
    const start = Date.UTC(2026, 11, 3, 21);
    await page.clock.setFixedTime(start);
    await click(page, 'Commencer la bataille');
    const timer = page.locator('.turn-timer time');
    await expect(timer).toHaveText('0:00');
    await page.clock.setFixedTime(start + 3000);
    await expect(timer).toHaveText('0:03');
    await page.getByRole('button', { name: 'Mettre le chrono en pause' }).click();
    await page.clock.setFixedTime(start + 10000);
    await expect(timer).toHaveText('0:03');
    const next = () => nextPhase(page);

    await next();
    await expect(page.getByRole('heading', { name: 'Déclarer les charges' })).toBeVisible();
    await expect(page.locator('.stage-count')).toHaveText('Étape 3 sur 8');
    await expect(page.locator('.phase-cards')).toHaveClass(/phase-cards-single/);
    const rows = page.locator('.movement-row');
    const first = await rows.first().boundingBox();
    const last = await rows.last().boundingBox();
    expect(first.height).toBeLessThan(62);
    expect(last.height).toBe(first.height);
    const stageRules = page.locator('.phase-notes');
    await expect(stageRules.locator('ul')).toBeHidden();
    const rulesBox = await stageRules.boundingBox();
    expect(rulesBox.y).toBeLessThan(first.y);
    await page.getByText('Règles de cette étape').click();
    const chargeRules = page.locator('.movement-steps');
    await expect(chargeRules).toContainText('Figurines cachées');
    await expect(chargeRules.locator('li strong')).toHaveText([
      'Peut-il charger ?', 'Visibilité', 'Figurines cachées', 'Déclarer en premier',
      'Peur et interception', 'Résoudre', 'Escalader en chargeant', 'Charge plongeante', 'Frapper en premier'
    ]);
    await expect(chargeRules).toContainText('+1 en Force et +1 pour toucher');
    await expect(chargeRules).toContainText('Frapper en premier');
    await chargeRules.getByRole('button', { name: 'frappe en premier', exact: true }).click();
    const firstStrike = page.locator('#special-rule-firstStrike');
    await expect(firstStrike).toBeVisible();
    await expect(firstStrike).toContainText('Initiative décroissante');
    await page.keyboard.press('Escape');
    await expect(firstStrike).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await expect(page.locator('.phase-cards [data-figure="0-0-0"]')).toContainText('Charge à 8ps');
    await expect(page.locator('.phase-cards [data-figure="0-0-0"] .rule')).toHaveCount(0);
    const failed = page.locator('.phase-cards [data-figure="0-1-1"]');
    await failed.getByRole('button', { name: 'Charge à 8ps' }).click();
    await failed.getByRole('button', { name: 'Charge ratée' }).click();
    await expect(failed.locator('.allowance')).toHaveText('Charge ratée');
    await click(page, 'Étape suivante');
    await expect(page.getByRole('heading', { name: 'Mouvements obligatoires' })).toBeVisible();
    await page.getByText('Règles de cette étape').click();
    await expect(page.locator('.movement-steps')).toContainText('Stupidité');
    await click(page, 'Étape suivante');
    await expect(page.getByRole('heading', { name: 'Autres mouvements', exact: true }).first()).toBeVisible();
    await page.getByText('Règles de cette étape').click();
    await expect(page.locator('.movement-steps')).toContainText('avant de déplacer les chargeurs');
    await expect(page.locator('.movement-steps')).toContainText('Déclarez ci-dessous la course');
    await expect(page.locator('.movement-steps')).toContainText('Se cacher');
    const batch = page.locator('.movement-batch');
    await expect(batch).toHaveCount(1);
    await expect(batch.locator('summary')).toContainText('Les Masques de Cendre ×2');
    await expect(batch.locator('summary')).toContainText('Marche 4″ · Course 8″');
    await expect(batch.locator('.movement-members')).toBeHidden();
    await batch.locator('summary').click();
    await page.locator('.phase-cards [data-figure="0-1-0"]').getByLabel('A couru ce tour').check();
    await expect(batch.locator('summary')).toContainText('1 couru');
    await expect(batch.locator('.movement-members')).toBeVisible();
    await next();
    await page.getByText('Règles de cette étape').click();
    const priority = page.locator('.shooting-priority');
    await expect(priority.getByRole('heading', { name: 'Cible prioritaire' })).toBeVisible();
    await expect(priority.locator('li strong')).toHaveText([
      'Cible la plus proche', 'Cible plus facile à toucher', 'Fuite et blessures', 'Grande cible', 'Tir en hauteur'
    ]);
    const shootingCards = page.locator('.phase-cards');
    const aristocrat = shootingCards.locator('[data-figure="0-0-0"]');
    await expect(aristocrat.locator('.profile-stats')).toHaveText('CT4');
    await expect(aristocrat.locator('.weapon-profile')).toContainText('paire de pistolets de duel');
    await expect(aristocrat.locator('.weapon-profile')).toContainText('Portée 10″ · Force 4');
    const thresholds = aristocrat.locator('.shot-thresholds');
    await expect(thresholds.locator('dt')).toHaveText(['Courte (0-5ps)', 'Longue (6-10ps)']);
    await expect(thresholds.locator('dd')).toHaveText(['2+', '3+']);
    const wounds = page.locator('.wound-guide');
    await expect(wounds.locator('output')).toBeHidden();
    await wounds.locator('summary').click();
    await wounds.getByLabel('Force de l’attaque').selectOption('5');
    await wounds.getByLabel('Endurance de la cible').selectOption('3');
    await expect(wounds.locator('output')).toHaveText('2+ pour blesser sur 1D6.');
    await expect(wounds.locator('.injury-results dd')).toHaveText(['À terre', 'Sonné', 'Hors de combat']);
    await wounds.locator('summary').click();
    await expect(aristocrat.locator('.weapon-profile > p').last()).toContainText('Sauvegarde −2');
    await expect(aristocrat.locator('.weapon-profile > p + .shot-thresholds')).toBeVisible();
    await thresholds.getByRole('button', { name: '3+', exact: true }).click();
    const shotHelp = aristocrat.locator('[popover]:popover-open');
    await expect(shotHelp).toContainText('CT 4 donne un seuil de base de 3+');
    await expect(shotHelp).toContainText('Bonus de l’arme de +1');
    await expect(shotHelp).toContainText('Malus de −1');
    await expect(shotHelp).toContainText('dépasse 5ps');
    await page.keyboard.press('Escape');
    await expect(shotHelp).toHaveCount(0);

    await expect(shootingCards.locator('[data-side="1"]')).toHaveCount(0);
    await expect(shootingCards.locator('[data-figure="0-1-0"]')).toHaveCount(0);
    await expect(shootingCards.locator('[data-figure="0-1-1"]')).toHaveCount(0);
    const targets = page.locator('.shot-targets');
    await targets.getByText('Pertes subies · Les Corbeaux de Reikland').click();
    await expect(targets.locator('.target-row').first().locator('dt')).toHaveText(['E', 'PV', 'Svg d’armure', 'Svg spéciales', 'Régen']);
    await expect(targets.getByText('Consignez ici les pertes dues aux tirs et aux sorts adverses.')).toBeVisible();
    const target = targets.locator('[data-figure="1-1-0"]');
    await target.getByLabel('État').selectOption('out');
    await target.getByLabel('Mis hors de combat par').selectOption('0-0-0');
    await expect(target.getByLabel('Mis hors de combat par')).toHaveValue('0-0-0');
    await click(page, 'Annuler la saisie');
    await click(page, 'Annuler la saisie');
    await expect(target.getByLabel('État')).toHaveValue('ready');
    await next();
    await nextPhase(page, 'Passer à l’autre bande');
    await expect(timer).toHaveText('0:00');
    await expect(page.getByRole('button', { name: 'Reprendre le chrono' })).toBeVisible();
    await expect(page.locator('.turnbar h1')).toHaveText('Les Corbeaux de Reikland');
    await next();
    await next();
    await next();
    await click(page, 'Précédent');
    await expect(page.locator('[aria-current=step]')).toHaveText('Tir');
    await expect(page.locator('.shot-targets summary')).toHaveText('Pertes subies · La Cavalcade Maudite');
    await next();

    let roster = page.locator('.battle-roster');
    const cavalcadeMelee = page.locator('.phase-cards .team').filter({ hasText: 'La Cavalcade Maudite' });
    await cavalcadeMelee.getByRole('button', { name: '0 au corps à corps · Modifier' }).click();
    await expect(roster.locator('[data-figure="0-0-0"]').getByLabel('Engagé')).toBeFocused();
    await expect(page.locator('[aria-current=step]')).toHaveText('Corps à corps');
    const cavalry = roster.locator('[data-figure="0-1-0"]');
    await cavalry.getByLabel('État').selectOption('out');
    await cavalry.getByLabel('Mis hors de combat par').selectOption('1-0-0');
    await roster.locator('[data-figure="0-0-0"]').getByLabel('Engagé').check();
    await roster.locator('[data-figure="1-0-0"]').getByLabel('Engagé').check();
    await roster.locator('[data-figure="1-1-0"]').getByLabel('État').selectOption('stunned');
    await page.getByRole('button', { name: 'Annuler la saisie' }).click();
    await expect(roster.locator('[data-figure="1-1-0"]').getByLabel('État')).toHaveValue('ready');
    await roster.locator('[data-figure="1-1-0"]').getByLabel('État').selectOption('down');
    const melee = page.locator('.phase-cards [data-figure="0-0-0"]');
    await expect(melee.locator('.melee-base')).toContainText('CC 4');
    const dagger = melee.locator('.melee-weapon-line').filter({ hasText: 'dague' });
    await expect(dagger).toContainText('—');
    await expect(dagger).toContainText('CC 4');
    await expect(dagger).toContainText('En réserve');
    const captain = page.locator('.phase-cards [data-figure="1-0-0"]');
    await captain.getByLabel('Afficher la dague gratuite').check();
    await expect(captain.locator('.melee-weapon-line').filter({ hasText: 'Dague' })).toContainText('En réserve');
    const meleeAid = page.locator('.wound-guide');
    await meleeAid.locator('summary').click();
    await meleeAid.getByLabel('CC de l’attaquant').selectOption('2');
    await meleeAid.getByLabel('CC du défenseur').selectOption('4');
    await expect(meleeAid.locator('[data-melee-hit]')).toHaveText('4+ pour toucher sur 1D6.');
    await meleeAid.getByLabel('CC du défenseur').selectOption('5');
    await expect(meleeAid.locator('[data-melee-hit]')).toHaveText('5+ pour toucher sur 1D6.');
    await meleeAid.locator('summary').click();
    await melee.getByRole('button', { name: 'Retirer un PV' }).click();
    await expect(melee.locator('output')).toHaveText('1 / 2');
    await page.getByRole('button', { name: 'Seul contre Tous' }).click();
    await expect(page.locator('#all-alone-rule')).toContainText('6ps');
    await page.keyboard.press('Escape');
    await context.close();
    context = await launch();
    await context.setOffline(true);
    page = context.pages()[0];
    roster = page.locator('.battle-roster');
    await page.goto(url);
    await expect(page.getByText('Prêt hors ligne')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reprendre le chrono' })).toBeVisible();
    await expect(page.locator('.turn-timer time')).toHaveText('0:00');

    const font = await page.locator('.turnbar h1').evaluate(async title => {
      const loaded = await document.fonts.load('16px "Schoensperger Fr"', title.textContent);
      return { applied: getComputedStyle(title).fontFamily, loaded: loaded.some(face => face.status === 'loaded') };
    });
    expect(font.applied).toContain('Schoensperger Fr');
    expect(font.loaded).toBe(true);

    await expect(page.locator('.turnbar h1')).toHaveText('Les Corbeaux de Reikland');
    await expect(page.locator('.turnbar .eyebrow')).toContainText('Tour 1');
    await expect(page.locator('[aria-current=step]')).toHaveText('Corps à corps');
    await expect(page.locator('.phase-cards [data-figure="0-0-0"] output')).toHaveText('1 / 2');
    await roster.getByText('Toutes les figurines et leurs états').click();
    await expect(roster.locator('[data-figure="0-1-0"]').getByLabel('État')).toHaveValue('out');
    await expect(roster.locator('[data-figure="0-1-1"]').getByLabel('État')).toHaveValue('ready');
    await expect(roster.locator('[data-figure="1-1-0"]').getByLabel('État')).toHaveValue('down');
    await expect(page.locator('.phase-cards .team').filter({ hasText: 'La Cavalcade Maudite' }).getByText('1 au corps à corps')).toBeVisible();
    await expect(page.locator('.phase-cards .team').filter({ hasText: 'Les Corbeaux de Reikland' }).getByText('1 au corps à corps')).toBeVisible();
    await page.getByText('Règles de cette étape').click();
    await expect(page.getByText('Les guerriers engagés des deux bandes', { exact: false })).toBeVisible();
    await page.locator('.phase-notes').getByRole('button', { name: 'parade', exact: true }).click();
    await expect(page.locator('#special-rule-parry')).toContainText('dépassez le meilleur jet');
    await page.keyboard.press('Escape');

    await nextPhase(page, 'Passer à l’autre bande');
    const markers = page.locator('.turn-marker');
    await expect(page.locator('.turn-label')).toContainText('Tour 2 · Bande active');
    await expect(markers).toHaveCount(2);
    await expect(page.locator('.turn-timer time')).toHaveText('0:00');
    await expect(markers.last()).toHaveClass('turn-marker current');
    await expect(page.getByText('Test de déroute requis')).toBeVisible();
    await expect(page.locator('.phase-notes ul')).toBeHidden();
    await expect(page.getByText('1 perte(s) comptée(s) / 4 participants comptés', { exact: false })).toBeVisible();
    await click(page, 'Étape suivante');
    await expect(page.locator('#notice')).toContainText('Confirmez le résultat');
    await page.getByLabel('Résultat de déroute').selectOption('échouée');
    await expect(page.locator('.turn-times tbody tr')).toHaveCount(3);
    const campaign = page.locator('.campaign-guide');
    await expect(campaign).toContainText('Masques de Cendre · 1 (Hommes de main)');
    await campaign.getByLabel('Blessures graves', { exact: true }).check();
    await page.reload();
    await expect(campaign.getByLabel('Blessures graves', { exact: true })).toBeChecked();
    await expect(campaign.getByLabel('Exploration et revenus', { exact: true })).not.toBeChecked();
    await expect(page.locator('.turn-times tbody tr').first()).toContainText('0:03');
    await page.getByLabel('Objectifs de scénario').nth(1).fill('Tenir la place du marché');
    await page.getByLabel('XP confirmée (groupe)').nth(1).fill('1');

    for (const format of ['texte', 'JSON']) {
      const completed = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Télécharger le ' + format }).click();
      const download = await completed;
      const content = await readFile(await download.path(), 'utf8');
      expect(content).toContain('Tenir la place du marché');
      expect(content).toContain('chef de la bande victorieuse');
      if (format === 'JSON') {
        const bilan = JSON.parse(content);
        expect(bilan.briefing).toBe('Déroute adverse');
        expect(bilan.deployment).toBe('Bords opposés');
        expect(bilan.teams.map(team => team.result)).toEqual(['loss', 'win']);
        expect(bilan.teams[1].groups[1].xp).toBe('1');
        expect(bilan.events.find(event => event.type === 'out').by).toBe('1-0-0');
        const group = bilan.teams[0].groups[1];
        expect(group.figures[0].groupId).toBe(group.id);
        expect(group.figures.map(figure => figure.state)).toEqual(['out', 'ready', 'ready']);
      } else {
        expect(content).toContain('Masques de Cendre · 1 hors de combat · Otto le Borgne');
      }
    }
  } finally {
    await context?.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test('le mouvement affiche le rappel quand l’Aristocrate porte un Cauchemar', async ({ playwright }) => {
  const browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage();
    await page.goto(url);
    const imported = JSON.parse(await readFile(example('cavalcade.json'), 'utf8'));
    imported.groups[0].specialRules = ['Stupidité'];
    await page.getByLabel('Liste source').first().fill(JSON.stringify(imported));
    await page.getByRole('button', { name: 'Analyser la liste' }).first().click();
    await page.getByRole('button', { name: 'Exemple Reikland' }).click();
    const equipment = page.getByLabel('Équipement', { exact: true }).first();
    await equipment.fill((await equipment.inputValue()) + ', Cauchemar');
    await page.getByLabel('Équipement', { exact: true }).nth(1).fill('dague');
    await expect(page.locator('.edit-row').first().getByText('Stupidité', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Stupidité' })).toHaveCount(0);
    const validate = page.getByRole('button', { name: 'Valider la bande' });
    await validate.first().click();
    await validate.nth(1).click();
    await click(page, 'Continuer');
    await page.getByLabel('Catalogue de scénarios').selectOption({ label: 'Occupation (Occupy)' });
    await expect(page.getByLabel('Objectif ou condition de victoire')).toHaveValue(/8 tours/);
    await click(page, 'Continuer');
    await click(page, 'Continuer');
    await click(page, 'Commencer la bataille');
    await expect(page.getByText('Seule la déroute volontaire est prévue dans ce scénario.')).toBeVisible();
    await expect(page.getByLabel('Résultat de déroute').locator('option')).toHaveText(['À confirmer', 'Volontaire']);
    const turnTests = page.locator('.turn-tests');
    await expect(turnTests).toContainText('Stupidité');
    await expect(turnTests).toContainText('Comte Vesper · Cd 8');
    await expect(turnTests).not.toContainText('Les Masques de Cendre');
    await nextPhase(page);
    const mounted = page.locator('.phase-cards [data-figure="0-0-0"]');
    await mounted.getByRole('button', { name: 'Charge à 16ps' }).click();
    await expect(mounted.locator('.rule')).toBeVisible();
    await expect(mounted.locator('.rule')).toContainText('est monté sur son Cauchemar');
    await expect(page.locator('.phase-cards [data-figure="0-0-0"] .allowance')).toContainText('Charge à 16ps');
    await nextPhase(page);
    const shooters = page.locator('.phase-cards');
    await expect(shooters.locator('[data-figure]')).toHaveCount(1);
    const fighter = shooters.locator('[data-figure="0-0-0"]');
    const roster = page.locator('.battle-roster');
    await roster.getByText('Toutes les figurines et leurs états').click();
    await roster.locator('[data-figure="0-0-0"]').getByLabel('Engagé').check();
    await expect(shooters.getByText('Aucun tireur disponible', { exact: false })).toBeVisible();
    await page.getByRole('button', { name: 'Annuler la saisie' }).click();
    await expect(fighter.locator('.weapon-profile')).toBeVisible();
    for (let i = 0; i < 3; i++) await click(page, 'Précédent');
    const charger = page.locator('.phase-cards [data-figure="0-0-0"]');
    await charger.getByRole('button', { name: 'Charge à 16ps' }).click();
    await charger.getByLabel('Cible de charge').selectOption('1-0-0');
    await charger.getByLabel('Intercepté par').selectOption('1-1-0');
    await charger.getByRole('button', { name: 'Charge réussie' }).click();
    await expect(charger.locator('.allowance')).toHaveText('Interceptée');
    await charger.getByRole('button', { name: 'Détails' }).click();
    await expect(charger.getByText('Cible déclarée · Otto le Borgne. Intercepté par Tireurs · 1.')).toBeVisible();
    await nextPhase(page);
    await nextPhase(page);
    await expect(page.locator('.phase-cards [data-figure="0-0-0"]')).toBeVisible();
    await expect(page.locator('.phase-cards [data-figure="1-1-0"]')).toBeVisible();
    await expect(page.locator('.phase-cards [data-figure="1-0-0"]')).toHaveCount(0);
  } finally {
    await browser.close();
  }
});
