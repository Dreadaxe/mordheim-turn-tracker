import { phases } from './games/mordheim.js';

export const playerTurn = step => Math.floor(step / phases.length);

export function startTurnClock(step, now = Date.now()) {
  return { turn: playerTurn(step), startedAt: now, elapsedMs: 0, completed: [] };
}

export function elapsedTurn(clock, now = Date.now()) {
  return clock.elapsedMs + (clock.startedAt === null ? 0 : Math.max(0, now - clock.startedAt));
}

export function pauseTurnClock(clock, now = Date.now()) {
  clock.elapsedMs = elapsedTurn(clock, now);
  clock.startedAt = null;
}

export function advanceTurnClock(clock, step, now = Date.now()) {
  const turn = playerTurn(step);
  if (turn <= clock.turn) return;
  clock.completed.push({ turn: clock.turn, elapsedMs: elapsedTurn(clock, now) });
  clock.turn = turn;
  clock.elapsedMs = 0;
  if (clock.startedAt !== null) clock.startedAt = now;
}

export function formatTurnTime(elapsedMs) {
  const seconds = Math.floor(elapsedMs / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
