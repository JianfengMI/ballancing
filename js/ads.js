/**
 * Rewarded ads. Every reward in the game goes through offerRewarded(): it asks first
 * ("Watch a short ad to ..."), then plays the ad and resolves true only if it was watched.
 *
 * Rule: rewards never improve a leaderboard result (no score or time boosts).
 *
 * For now the "ad" is a 3-second placeholder screen, so the reward flows can be built and
 * tested before AdMob is set up. Swapping in AdMob only changes playAd() below.
 */

const PLACEHOLDER_SECONDS = 3;
const $ = (id) => document.getElementById(id);

let busy = false;

/** Plays one rewarded ad. Resolves true when the reward was earned. */
function playAd() {
  // TODO(AdMob): show a real rewarded ad in the Android app and resolve on its reward event.
  return new Promise((resolve) => {
    let left = PLACEHOLDER_SECONDS;
    const count = $('ad-count');
    count.textContent = left;
    $('ad-ask').classList.add('hidden');
    $('ad-play').classList.remove('hidden');
    const timer = setInterval(() => {
      left--;
      count.textContent = left;
      if (left <= 0) { clearInterval(timer); resolve(true); }
    }, 1000);
  });
}

/**
 * Asks whether to watch an ad for a reward, then plays it.
 * @param {{ title: string, text: string }} offer
 * @returns {Promise<boolean>} true if the player watched the ad and earned the reward
 */
export function offerRewarded({ title, text }) {
  if (busy) return Promise.resolve(false);
  busy = true;
  $('ad-title').textContent = title;
  $('ad-text').textContent = text;
  $('ad-ask').classList.remove('hidden');
  $('ad-play').classList.add('hidden');
  $('ad').classList.remove('hidden');

  return new Promise((resolve) => {
    const done = (ok) => {
      $('ad-watch').onclick = $('ad-cancel').onclick = null;
      $('ad').classList.add('hidden');
      busy = false;
      resolve(ok);
    };
    $('ad-cancel').onclick = () => done(false);
    $('ad-watch').onclick = () => {
      $('ad-watch').onclick = $('ad-cancel').onclick = null;
      playAd().then(done, () => done(false));
    };
  });
}
