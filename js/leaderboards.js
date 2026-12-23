// Google Play Games leaderboards. Android app only: in a browser there is no PlayGames plugin,
// so everything here does nothing and the web version stays leaderboard-free.
//
// Paste each leaderboard's ID from Play Console > Play Games Services > Leaderboards
// (they look like "CgkI...EAIQAQ"). A board with an empty ID is skipped.
//   time boards:  Score formatting "Time (milliseconds)", Ordering "Smaller is better"
//   score boards: Score formatting "Numeric", Ordering "Larger is better"
export const BOARDS = {
  'first-roll':     { time: 'CgkI7NzUnLwTEAIQAQ', score: 'CgkI7NzUnLwTEAIQAg' },
  'narrow-path':    { time: 'CgkI7NzUnLwTEAIQAw', score: 'CgkI7NzUnLwTEAIQCw' },
  'launch-pad':     { time: 'CgkI7NzUnLwTEAIQBA', score: 'CgkI7NzUnLwTEAIQDA' },
  'on-the-rails':   { time: 'CgkI7NzUnLwTEAIQBQ', score: 'CgkI7NzUnLwTEAIQDQ' },
  'crumble-bridge': { time: 'CgkI7NzUnLwTEAIQBg', score: 'CgkI7NzUnLwTEAIQDg' },
  'leap-of-faith':  { time: 'CgkI7NzUnLwTEAIQBw', score: 'CgkI7NzUnLwTEAIQDw' },
  'sweepers':       { time: 'CgkI7NzUnLwTEAIQCA', score: 'CgkI7NzUnLwTEAIQEA' },
  'moving-parts':   { time: 'CgkI7NzUnLwTEAIQCQ', score: 'CgkI7NzUnLwTEAIQEQ' },
  'grand-tour':     { time: 'CgkI7NzUnLwTEAIQCg', score: 'CgkI7NzUnLwTEAIQEg' },
};

const plugin = () => window.Capacitor?.Plugins?.PlayGames;
let status = { available: false, authenticated: false };
const SEND_WAIT_MS = 3000;      // longest wait for scores to arrive before the boards open
const sending = new Set();      // score submissions still on their way

/** True inside the Android app (whether or not the player is signed in). */
export function hasLeaderboards() {
  return !!(window.Capacitor?.isNativePlatform?.() && plugin());
}

/** Asks Play Games whether the player is signed in (it signs in automatically at launch). */
export async function initLeaderboards() {
  if (!hasLeaderboards()) return status;
  try { status = await plugin().isAuthenticated(); } catch { /* not set up */ }
  return status;
}

/** Submits one run; Play Games keeps each player's best. `time` is in seconds. */
export async function submitRun(levelId, { time, score }) {
  const ids = BOARDS[levelId];
  const p = plugin();
  if (!ids || !p || !status.authenticated) return;
  const jobs = [];
  if (ids.time && time > 0) jobs.push(p.submitScore({ leaderboardId: ids.time, score: Math.round(time * 1000) }));
  if (ids.score && score > 0) jobs.push(p.submitScore({ leaderboardId: ids.score, score: Math.round(score) }));
  const all = Promise.allSettled(jobs);   // failures are logged by the native plugin
  sending.add(all);
  await all;
  sending.delete(all);
}

/** Submits every saved record (covers runs finished before signing in). */
export async function syncRecords(best) {
  await Promise.allSettled(Object.entries(best).map(([id, rec]) => submitRun(id, rec)));
}

/** Opens the list of leaderboards, signing in first if needed. Returns false if that failed. */
export async function openLeaderboards(best) {
  const p = plugin();
  if (!p) return false;
  if (!status.authenticated) {
    try { status.authenticated = !!(await p.signIn()).authenticated; } catch { return false; }
    if (!status.authenticated) return false;
    syncRecords(best);
  }
  // let scores on their way arrive first, so the boards show them
  if (sending.size) {
    await Promise.race([Promise.all(sending), new Promise((r) => setTimeout(r, SEND_WAIT_MS))]);
  }
  try { await p.showLeaderboard({}); return true; } catch { return false; }
}
