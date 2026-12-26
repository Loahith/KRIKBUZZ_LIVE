/**
 * Optional zero-dependency Web Audio API cricket sound effects.
 * DISABLED by default — user toggles on via the Header sound icon.
 */

const SOUND_STORAGE_KEY = 'krikbuzz-sfx-enabled';

export function isCricketSoundEnabled() {
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setCricketSoundEnabled(enabled) {
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, String(Boolean(enabled)));
  } catch {
    // Ignore restricted storage errors.
  }
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  return new Ctx();
}

/**
 * Plays a realistic 3-layer wooden "ball smashing the stumps + rattling bails" sound.
 */
function playWicketTimberSound(ctx, now) {
  // 1. Heavy wooden impact thud
  const thud = ctx.createOscillator();
  const thudGain = ctx.createGain();
  thud.type = 'triangle';
  thud.frequency.setValueAtTime(240, now);
  thud.frequency.exponentialRampToValueAtTime(68, now + 0.14);
  thudGain.gain.setValueAtTime(0.45, now);
  thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  thud.connect(thudGain);
  thudGain.connect(ctx.destination);
  thud.start(now);
  thud.stop(now + 0.19);

  // 2. Crisp wooden crack transient (bandpass-filtered noise burst)
  const bufferSize = Math.floor(ctx.sampleRate * 0.08);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
  }
  const crack = ctx.createBufferSource();
  crack.buffer = buffer;

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.setValueAtTime(1450, now);
  bandpass.Q.setValueAtTime(2.6, now);

  const crackGain = ctx.createGain();
  crackGain.gain.setValueAtTime(0.5, now);
  crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

  crack.connect(bandpass);
  bandpass.connect(crackGain);
  crackGain.connect(ctx.destination);
  crack.start(now);

  // 3. Rattling wooden bails & falling stumps clicks
  const clicks = [
    { offset: 0.065, freq: 920, vol: 0.22 },
    { offset: 0.125, freq: 760, vol: 0.16 },
    { offset: 0.205, freq: 620, vol: 0.12 },
    { offset: 0.285, freq: 510, vol: 0.08 },
  ];

  for (const c of clicks) {
    const t = now + c.offset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(c.freq, t);
    osc.frequency.exponentialRampToValueAtTime(c.freq * 0.45, t + 0.045);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(c.freq, t);
    filter.Q.setValueAtTime(3.2, t);

    g.gain.setValueAtTime(c.vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);

    osc.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.06);
  }
}

export function playCricketEventSound(eventType) {
  if (!isCricketSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    if (eventType === 'WICKET') {
      playWicketTimberSound(ctx, now);
      setTimeout(() => {
        ctx.close().catch(() => {});
      }, 650);
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (eventType === 'SIX') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.18);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.36);
    } else if (eventType === 'FOUR') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.12);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.26);
    } else {
      ctx.close();
      return;
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 500);
  } catch {
    // Ignore autoplay-blocked audio gracefully.
  }
}
