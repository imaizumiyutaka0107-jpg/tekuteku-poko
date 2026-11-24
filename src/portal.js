// Running on a browser-game site (CrazyGames, itch.io) instead of our own page.
//
// The portal builds (scripts/build-portal.mjs) set window.POKO_PORTAL before the game loads.
// On our own site and in the phone app it is unset, and everything here does nothing.
//
// CrazyGames wants to know when the player is actually playing (gameplayStart / gameplayStop)
// and forbids an in-game full-screen button (the site has its own). Its SDK is loaded by the
// CrazyGames build only. Ads through its SDK come later, at its "Full Launch" stage.

export const PORTAL = (typeof window !== 'undefined' && window.POKO_PORTAL) || null;
export const ON_CRAZYGAMES = PORTAL === 'crazygames';

const sdk = () => (ON_CRAZYGAMES ? window.CrazyGames?.SDK : null);
let ready = false;
let playing = false;

/** Start the portal's SDK (if any). Never throws; the game runs the same without it. */
export async function initPortal() {
  const s = sdk();
  if (!s) return;
  try {
    // Never keep the game waiting long for the SDK: after 4 s it starts without it.
    await Promise.race([s.init(), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000))]);
    ready = s.environment !== 'disabled';
  } catch { ready = false; }
}

// ---- Saved progress ----
// On CrazyGames: its SDK's data module (the same calls as localStorage; it keeps a guest's
// progress and moves it to their CrazyGames account when they log in). Elsewhere: localStorage.
const dataModule = () => (ready && ON_CRAZYGAMES ? sdk()?.data : null);
export function storeGet(key) {
  const d = dataModule();
  if (d) { try { return d.getItem(key); } catch { /* fall back */ } }
  return localStorage.getItem(key);
}
export function storeSet(key, value) {
  const d = dataModule();
  if (d) { try { d.setItem(key, value); return; } catch { /* fall back */ } }
  localStorage.setItem(key, value);
}

/** Tell the portal whether the player is in active play right now (called every frame). */
export function setPlaying(on) {
  if (on === playing) return;
  playing = on;
  if (!ready) return;
  try { on ? sdk().game.gameplayStart() : sdk().game.gameplayStop(); } catch { /* ignore */ }
}

/** A moment of joy (a stage cleared with all three stars): CrazyGames may celebrate it. */
export function happytime() {
  if (!ready) return;
  try { sdk().game.happytime(); } catch { /* ignore */ }
}
