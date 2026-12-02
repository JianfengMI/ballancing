// Google Play Games leaderboards. Android app only: in a browser there is no PlayGames plugin,
// so everything here does nothing and the web version stays leaderboard-free.
//
// Paste each leaderboard's ID from Play Console > Play Games Services > Leaderboards
// (they look like "CgkI...EAIQAQ"). A board with an empty ID is skipped.
//   time boards:  Score formatting "Time (milliseconds)", Ordering "Smaller is better"
//   score boards: Score formatting "Numeric", Ordering "Larger is better"
export const BOARDS = {
  'first-roll':     { time: '', score: '' },
  'narrow-path':    { time: '', score: '' },
  'launch-pad':     { time: '', score: '' },
  'on-the-rails':   { time: '', score: '' },
  'crumble-bridge': { time: '', score: '' },
  'leap-of-faith':  { time: '', score: '' },
  'sweepers':       { time: '', score: '' },
  'moving-parts':   { time: '', score: '' },
  'grand-tour':     { time: '', score: '' },
};

const plugin = () => window.Capacitor?.Plugins?.PlayGames;
let status = { available: false, authenticated: false };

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
  await Promise.allSettled(jobs);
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
  try { await p.showLeaderboard({}); return true; } catch { return false; }
}
