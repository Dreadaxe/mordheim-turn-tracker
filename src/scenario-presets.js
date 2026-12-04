const standardXp = [
  '+1 XP à chaque héros ou groupe d’hommes de main qui survit.',
  '+1 XP au chef de la bande victorieuse.',
  '+1 XP au héros pour chaque ennemi qu’il met hors de combat.'
].join('\n');

const routVictory = 'La première bande qui rate un test de déroute perd. L’autre bande remporte la partie.';
const oppositeEdges = 'Les bandes se placent à 8ps ou moins de bords opposés.';
const rollFirst = 'Relancez chacun 1D6. Le meilleur résultat joue en premier.';
const deployHighest = `Lancez chacun 1D6. Le meilleur résultat se déploie en premier et choisit son bord. ${oppositeEdges} ${rollFirst}`;
const deployChoice = `Lancez chacun 1D6. Le meilleur résultat désigne la bande qui se déploie en premier. Celle-ci choisit son bord. ${oppositeEdges} ${rollFirst}`;

function preset(deployment, briefing = routVictory, extraXp = '', routMode = 'standard') {
  return { deployment, briefing, scenarioXp: extraXp ? standardXp + '\n' + extraXp : standardXp, routMode };
}

// Résumés du livre de règles et des fiches de scénario liées dans le catalogue.
const presets = {
  'mordheim-rulebook/defend-the-find': preset(
    'La bande la moins nombreuse défend le bâtiment objectif. En cas d’égalité, tirez au dé. Elle se place en premier, dans le bâtiment ou à 6ps ou moins. L’attaquant se place à 6ps ou moins de n’importe quel bord et peut répartir ses guerriers sur plusieurs bords. Il joue en premier.',
    'À la fin d’un tour du défenseur, l’attaquant gagne s’il a davantage de figurines debout à 6ps ou moins du bâtiment. Une déroute ratée met aussi fin à la partie.'),
  'mordheim-rulebook/skirmish': preset(deployChoice),
  'mordheim-rulebook/wyrdstone-hunt': preset(deployHighest, routVictory,
    '+1 XP par fragment de pierre magique porté à la fin de la partie par un héros ou un homme de main.'),
  'mordheim-rulebook/breakthrough': preset(
    'La bande de plus faible valeur choisit son rôle. Lancez chacun 1D6. Le meilleur résultat choisit le bord de l’attaquant. L’attaquant se place en premier à 8ps ou moins de ce bord. Le défenseur se place à 14ps ou plus de tout attaquant. L’attaquant joue en premier.',
    'L’attaquant gagne si au moins deux de ses guerriers debout atteignent la zone à 2ps ou moins du bord du défenseur. Une bande qui rate sa déroute perd immédiatement.',
    '+1 XP à chaque guerrier qui perce. Pour un homme de main, le point revient à son groupe.'),
  'mordheim-rulebook/street-fight': preset(
    'Formez une seule rue, bordée de bâtiments accessibles et de ruines infranchissables derrière. Lancez chacun 1D6. Le meilleur résultat choisit qui se déploie en premier. Placez les bandes à 6ps ou moins des extrémités opposées. ' + rollFirst,
    'Gagnez en faisant sortir tous vos guerriers restants par le bord opposé. La sortie par votre propre bord est interdite. Une déroute ratée fait perdre la partie.',
    '+1 XP au premier héros, toutes bandes confondues, qui sort par le bord opposé.'),
  'mordheim-rulebook/chance-encounter': preset(
    'Lancez chacun 1D6. Le meilleur résultat choisit qui se déploie en premier. La première bande choisit son quart de table. La seconde utilise la zone B du schéma, à 14ps ou plus des adversaires. Pour le premier tour, lancez 1D6 et ajoutez l’Initiative normale du chef.',
    routVictory),
  'mordheim-rulebook/hidden-treasure': preset(
    deployChoice,
    'Rapportez le coffre en sécurité par votre propre bord. La bande qui y parvient, ou dont l’adversaire rate sa déroute, gagne et récupère le coffre.',
    '+2 XP au héros qui trouve le coffre.'),
  'mordheim-rulebook/occupy': preset(
    deployChoice + ' Marquez 1D3+2 bâtiments en partant du plus proche du centre.',
    'Après 8 tours, gagnez en occupant le plus de bâtiments objectifs. Pour occuper un bâtiment, il faut au moins un guerrier debout à l’intérieur et aucun ennemi à l’intérieur. En cas d’égalité, match nul. Une déroute volontaire donne tous les bâtiments à l’adversaire.', '', 'voluntary'),
  'mordheim-rulebook/surprise-attack': preset(
    'La bande de plus faible valeur choisit son rôle. Le défenseur lance 1D6 par héros ou groupe. Sur 4+, il est présent. Sur 1–3, il reste en renfort. Déployez au moins un héros ou groupe. Espacez les défenseurs d’au moins 8ps entre eux et des bords. L’attaquant se place ensuite à 8ps ou moins du bord déterminé au dé et joue en premier.'),
  'town-cryer/kidnapped': preset(
    'Le défenseur se place d’abord à au moins 8ps des bords. L’attaquant se place à 4ps ou moins des bords, hors de vue, avec au moins un guerrier sur chacun des quatre bords. L’attaquant joue en premier.',
    'Le défenseur gagne si la victime n’a pas été libérée à la fin du 6e tour ou s’il la ramène à l’autel pour la sacrifier. L’attaquant gagne si la victime sort de la table. La partie peut aussi se terminer par annihilation ou à la fin du 12e tour. Aucune déroute.',
    '+1 XP à attribuer à un héros si sa bande contrôle encore la victime quand la partie s’achève, avant fuite ou sacrifice. +1D6 XP à répartir entre les héros de la bande qui réussit la fuite ou le sacrifice.', 'none'),
  'town-cryer/the-mummy': preset(
    deployHighest,
    'Mettez KaHotep hors de combat et soyez la seule bande à avoir des guerriers à 6ps ou moins du trésor. Après une déroute, la bande restante doit encore satisfaire ces conditions.',
    '+1 XP au héros ou groupe qui blesse la Momie. +2 XP au héros qui la met hors de combat. +1 XP au héros qui trouve le trésor.', 'manual'),
  'town-cryer/bar-room-brawl': preset(
    'Lancez chacun 1D6. Le meilleur résultat déploie en premier. Utilisez un carré de 10 × 10cm par bande si possible, sinon regroupez les figurines au plus près. ' + rollFirst,
    'La dernière bande sans déroute remporte la partie. Les alliances et la déroute volontaire sont interdites.',
    '+1 XP supplémentaire au chef victorieux s’il n’a pas participé à la bagarre.', 'forced'),
  'archive-pestilen/dont-wake-the-giant': preset(
    'Lancez chacun 1D6. Le meilleur résultat choisit un bord et se déploie en premier. ' + oppositeEdges + ' Pour le premier tour, lancez 1D6 et ajoutez l’Initiative normale du chef.',
    'La partie s’arrête lorsque tous les trésors sont en sûreté ou quand il ne reste qu’une bande sans déroute. Une bande qui déroute perd.',
    '+1 XP par coffre mis en sûreté. +2 XP pour le sac d’or mis en sûreté ou pour le coup fatal au Géant. Chaque bonus revient au héros ou au groupe concerné.'),
  'the-nemesis-crown/scenarios/enter-the-necromancers-tower': preset(
    deployHighest,
    'À la première déroute, les zombies cessent d’arriver. La bande restante gagne si elle élimine les derniers zombies. Si les deux bandes déroutent avant leur élimination, match nul.',
    'Les zombies du scénario comptent parmi les ennemis mis hors de combat pour l’XP des héros.', 'manual'),
  'the-nemesis-crown/scenarios/the-warmachine': preset(
    'La bande de plus faible valeur choisit son rôle. Le défenseur se place d’abord dans le fort ou à 2ps ou moins. L’attaquant se place à 8ps ou moins d’un ou plusieurs bords. Lancez chacun 1D6 pour déterminer qui joue en premier.'),
  'the-nemesis-crown/scenarios/last-orders': preset(
    'Tirez l’étage de chaque bande. Placez les guerriers un à un en alternance, puis dispersez chacun de 1D6ps dans une direction aléatoire sans sortir de l’auberge. Lancez chacun 1D6 pour le premier tour.',
    routVictory),
  'the-nemesis-crown/scenarios/the-flood-plain': preset(
    deployHighest,
    routVictory + ' La bande qui déroute conserve chacun de ses trésors sur 4+.',
    '+1 XP au héros qui porte un trésor à la fin de la partie.'),
  'the-nemesis-crown/scenarios/the-shifting-paths': preset(
    deployHighest + ' Placez toutes les figurines sur les sentiers.', routVictory,
    '+1 XP au héros qui porte un trésor à la fin de la partie.'),
  'the-nemesis-crown/scenarios/fowl-play': preset(
    deployHighest,
    'Une déroute ratée termine la partie. La bande qui déroute conserve chaque pigeon sur 4+. Comptez 1 point de victoire par pigeon encore porté. Le plus haut score l’emporte. En cas d’égalité, la bande restée sur le terrain gagne. Aucune déroute volontaire.',
    '+1 XP à chaque héros qui porte un pigeon en fin de partie.', 'manual-forced'),
  'the-nemesis-crown/scenarios/the-wild-wood': preset(deployHighest)
};

export function scenarioPreset(path) {
  return presets[path?.replace(/^\/docs\/campaigns\/(?:scenarios|campaign-settings)\//, '')];
}
