// Tableau Force / Endurance du livre de règles, p. 31.
export function woundThreshold(strength, toughness) {
  const difference = toughness - strength;
  return difference >= 4 ? null : Math.max(2, Math.min(6, 4 + difference));
}
