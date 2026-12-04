import { autopilot, bestRun } from './autopilot.js';
import { GhostRecorder } from './ghost.js';

/**
 * "Watch a pro run": a replay of a fast, clean run of a level, in the ghost format
 * ({ hz, time, p: [x, y, z, ...], t0 }), where t0 is the movers' clock at run time 0.
 *
 * Most levels (and every daily) are driven by the autopilot, which finishes them clean with
 * every gem. It can't handle the light paper ball, so those levels need a run recorded by
 * hand: play the level cleanly in the browser with ?debug, then in the console run
 * __beam.exportGhost() and paste the result into RECORDED below under the level's id.
 */
const RECORDED = {
  // 'sweepers': { hz: 30, time: 15.2, t0: 1.8, p: [...] },
};

const cache = new Map();

function record(def) {
  const best = bestRun(def, { maxTime: 120, maxFalls: 0 });
  if (!best.finished || best.falls || best.gems < best.totalGems) return null;
  const rec = new GhostRecorder();
  rec.start();
  // the autopilot is deterministic, so this replays the same run, now sampled
  const run = autopilot(def, { maxTime: 120, maxFalls: 0, ...best.style, onFrame: (t, pos) => rec.sample(t, pos) });
  if (!run.finished) return null;
  return { ...rec.data(run.time), t0: 0 };
}

/** The pro run for a level definition, or null if there is none. Cached per level. */
export function proRun(def) {
  if (!cache.has(def.id)) {
    let run = RECORDED[def.id] || null;
    if (!run) {
      try { run = record(def); } catch { run = null; }
    }
    cache.set(def.id, run);
  }
  return cache.get(def.id);
}
