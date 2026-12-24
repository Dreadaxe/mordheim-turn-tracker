// Tableau des jets pour toucher au corps à corps, livre de règles p. 35.
export function meleeHitThreshold(attacker, defender) {
  if (attacker > defender) return 3;
  return defender > attacker * 2 ? 5 : 4;
}
