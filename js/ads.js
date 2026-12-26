/**
 * Rewarded ads. Every reward in the game goes through offerRewarded(): it asks first
 * ("Watch a short ad to ..."), then plays the ad and resolves true only if it was watched.
 *
 * Rule: rewards never improve a leaderboard result (no score or time boosts).
 *
 * In the Android app this uses AdMob (@capacitor-community/admob). In a browser there is
 * no ad SDK, so a 3-second placeholder stands in (used for development).
 */

// ---- AdMob settings ----
// TEST_ADS: true serves Google's test ads only (safe to tap). Set false for the release
// that goes to real players, after the real ad unit IDs below are filled in.
const TEST_ADS = false;
// One rewarded ad unit per reward, so AdMob reports show which ones players use.
const AD_UNITS = {
  streak: 'ca-app-pub-4310547088135595/1027804229',
  prorun: 'ca-app-pub-4310547088135595/9527889584',
  trail: 'ca-app-pub-4310547088135595/5270301561',
};
const LOAD_TIMEOUT_MS = 10000;
const PLACEHOLDER_SECONDS = 3;

const $ = (id) => document.getElementById(id);
const AdMob = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.AdMob : null;

let busy = false;
let ready = null;            // promise: AdMob initialised + consent asked; resolves to canRequestAds
let privacyRequired = false; // EEA/UK players must be able to reopen their consent choices

/**
 * Starts AdMob and asks for consent where the law needs it (the consent form comes from
 * the GDPR message set up in AdMob > Privacy & messaging). Call once at startup.
 * Resolves to { privacyOptions } (true = show a "Privacy settings" button).
 */
export function initAds() {
  if (!AdMob) return Promise.resolve({ privacyOptions: false });
  ready = (async () => {
    try {
      let info = await AdMob.requestConsentInfo();
      if (info.status === 'REQUIRED' && info.isConsentFormAvailable) info = await AdMob.showConsentForm();
      privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
      await AdMob.initialize({});
      return !!info.canRequestAds;
    } catch {
      // consent unknown (no network, or the form failed): request no ads this session.
      // Rewards are then given for free (see offerRewarded).
      return false;
    }
  })();
  return ready.then(() => ({ privacyOptions: privacyRequired }));
}

/** Reopens the consent form (for the "Privacy settings" button). */
export async function showPrivacyOptions() {
  if (AdMob) { try { await AdMob.showPrivacyOptionsForm(); } catch { /* form unavailable */ } }
}

function withTimeout(p, ms) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}

/** Loads a rewarded ad for a reward; resolves to true when it is ready to show. */
async function loadAd(placement) {
  if (!AdMob || !(await ready)) return false;
  const adId = AD_UNITS[placement];
  if (!adId && !TEST_ADS) return false;
  try {
    // with isTesting the plugin swaps in Google's test ad unit, so the ID may still be empty
    await withTimeout(AdMob.prepareRewardVideoAd({ adId: adId || 'test', isTesting: TEST_ADS, immersiveMode: true }), LOAD_TIMEOUT_MS);
    return true;
  } catch { return false; }
}

/** Shows the loaded ad; resolves true if the player earned the reward. */
function showAd() {
  return new Promise((resolve) => {
    let earned = false, finished = false;
    const handles = [];
    const finish = (ok) => {
      if (finished) return;
      finished = true;
      resolve(ok);   // first, so a cleanup problem can never cost the player the reward
      // Capacitor's injected bridge returns the handle itself; @capacitor/core returns a promise of it
      for (const h of handles) Promise.resolve(h).then((x) => x.remove()).catch(() => {});
    };
    handles.push(AdMob.addListener('onRewardedVideoAdReward', () => { earned = true; }));
    handles.push(AdMob.addListener('onRewardedVideoAdDismissed', () => finish(earned)));
    handles.push(AdMob.addListener('onRewardedVideoAdFailedToShow', () => finish(false)));
    AdMob.showRewardVideoAd().then(() => { earned = true; }, () => finish(false));
  });
}

/** The placeholder "ad" in a browser. */
function placeholderAd() {
  return new Promise((resolve) => {
    let left = PLACEHOLDER_SECONDS;
    $('ad-count').textContent = left;
    $('ad-play').classList.remove('hidden');
    const timer = setInterval(() => {
      left--;
      $('ad-count').textContent = left;
      if (left <= 0) { clearInterval(timer); resolve(true); }
    }, 1000);
  });
}

/**
 * Asks whether to watch an ad for a reward, then plays it.
 * If no ad can be loaded (offline, nothing to show), the reward is given anyway: the
 * player asked in good faith, and these rewards are small.
 * @param {{ placement: 'streak'|'prorun'|'trail', title: string, text: string }} offer
 * @returns {Promise<{ ok: boolean, free?: boolean }>} ok = reward earned; free = no ad was available
 */
export function offerRewarded({ placement, title, text }) {
  if (busy) return Promise.resolve({ ok: false });
  busy = true;
  $('ad-title').textContent = title;
  $('ad-text').textContent = text;
  $('ad-ask').classList.remove('hidden');
  $('ad-play').classList.add('hidden');
  $('ad-loading').classList.add('hidden');
  $('ad').classList.remove('hidden');
  // start loading while the player reads the offer
  const loading = AdMob ? loadAd(placement) : null;

  return new Promise((resolve) => {
    const done = (result) => {
      $('ad-watch').onclick = $('ad-cancel').onclick = null;
      $('ad').classList.add('hidden');
      busy = false;
      resolve(result);
    };
    $('ad-cancel').onclick = () => done({ ok: false });
    $('ad-watch').onclick = async () => {
      $('ad-watch').onclick = $('ad-cancel').onclick = null;
      $('ad-ask').classList.add('hidden');
      if (!AdMob) { done({ ok: await placeholderAd() }); return; }
      $('ad-loading').classList.remove('hidden');
      const loaded = await loading;
      $('ad-loading').classList.add('hidden');
      if (!loaded) { done({ ok: true, free: true }); return; }
      $('ad').classList.add('hidden');   // the native ad covers the screen
      done({ ok: await showAd() });
    };
  });
}
