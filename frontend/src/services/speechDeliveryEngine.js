/**
 * Krikbuzz Live — Reusable Natural Speech Delivery Engine
 *
 * Designed specifically for the browser's Web Speech API (`window.speechSynthesis`).
 * Web Speech API does NOT support SSML markup reliably across browsers, so natural
 * human-like prosody is achieved using native expressive controls:
 *   1. Phrase-level chunking (splits exclamations, setup, and punchline beats).
 *   2. Per-phrase dynamic pitch & rate curves keyed to cricket event emotions.
 *   3. Natural comedic, dramatic, and conversational pause choreography.
 *   4. Preserved baseline voice identities (Rohan always faster than Meera).
 */

export const BASELINE_PROFILES = {
  rohan: {
    name: { en: 'RJ Balaji', ta: 'RJ பாலாஜி' },
    gender: 'male',
    en: { pitch: 0.90, rate: 1.18, volume: 1.0 },
    ta: { pitch: 0.88, rate: 1.12, volume: 1.0 },
  },
  meera: {
    name: { en: 'Samantha', ta: 'சமந்தா' },
    gender: 'female',
    en: { pitch: 1.15, rate: 1.05, volume: 0.96 },
    ta: { pitch: 1.14, rate: 1.00, volume: 0.96 },
  },
};

/**
 * Event-based emotion modifiers applied on top of baseline voice identity.
 * Clamped to natural human bounds so voices never sound distorted or robotic.
 */
export const EVENT_EMOTION_PROFILES = {
  DOT: {
    emotion: 'playful',
    label: 'Playful',
    rohan: { style: 'teasing-disappointed', pitchDelta: -0.02, rateDelta: 0.00, pauseAfterMs: 140 },
    meera: { style: 'witty-teasing', pitchDelta: 0.03, rateDelta: 0.01, pauseAfterMs: 110 },
    turnGapMs: 140,
  },
  SINGLE: {
    emotion: 'casual',
    label: 'Casual',
    rohan: { style: 'quick-casual', pitchDelta: 0.01, rateDelta: 0.03, pauseAfterMs: 90 },
    meera: { style: 'relaxed-smart', pitchDelta: 0.00, rateDelta: 0.00, pauseAfterMs: 100 },
    turnGapMs: 110,
  },
  TWO: {
    emotion: 'upbeat',
    label: 'Upbeat',
    rohan: { style: 'energetic-running', pitchDelta: 0.04, rateDelta: 0.06, pauseAfterMs: 100 },
    meera: { style: 'conversational-amused', pitchDelta: 0.03, rateDelta: 0.02, pauseAfterMs: 100 },
    turnGapMs: 110,
  },
  THREE: {
    emotion: 'anticipating',
    label: 'Rising',
    rohan: { style: 'rising-excitement', pitchDelta: 0.06, rateDelta: 0.08, pauseAfterMs: 120 },
    meera: { style: 'impressed-playful', pitchDelta: 0.04, rateDelta: 0.03, pauseAfterMs: 110 },
    turnGapMs: 120,
  },
  FOUR: {
    emotion: 'excited',
    label: 'Excited',
    rohan: { style: 'energetic-boundary', pitchDelta: 0.09, rateDelta: 0.09, pauseAfterMs: 120 },
    meera: { style: 'expressive-witty', pitchDelta: 0.05, rateDelta: 0.04, pauseAfterMs: 110 },
    turnGapMs: 110,
  },
  SIX: {
    emotion: 'explosive',
    label: 'Explosive',
    rohan: { style: 'explosive-hype', pitchDelta: 0.13, rateDelta: 0.12, pauseAfterMs: 160 },
    meera: { style: 'amused-shocked', pitchDelta: 0.08, rateDelta: 0.06, pauseAfterMs: 120 },
    turnGapMs: 130,
  },
  WICKET: {
    emotion: 'dramatic',
    label: 'Dramatic',
    rohan: { style: 'shocked-dramatic', pitchDelta: 0.10, rateDelta: 0.04, pauseAfterMs: 220 },
    meera: { style: 'sharp-dramatic', pitchDelta: 0.09, rateDelta: 0.02, pauseAfterMs: 160 },
    turnGapMs: 210,
  },
  WIDE: {
    emotion: 'playful',
    label: 'Playful',
    rohan: { style: 'playful-sarcastic', pitchDelta: 0.05, rateDelta: 0.04, pauseAfterMs: 120 },
    meera: { style: 'mock-exasperated', pitchDelta: 0.03, rateDelta: 0.01, pauseAfterMs: 110 },
    turnGapMs: 130,
  },
  NO_BALL: {
    emotion: 'surprised',
    label: 'Surprised',
    rohan: { style: 'surprised-excited', pitchDelta: 0.09, rateDelta: 0.07, pauseAfterMs: 140 },
    meera: { style: 'cheeky-warning', pitchDelta: 0.04, rateDelta: 0.02, pauseAfterMs: 110 },
    turnGapMs: 130,
  },
  REVIEW: {
    emotion: 'suspenseful',
    label: 'Suspense',
    rohan: { style: 'tense-suspense', pitchDelta: -0.04, rateDelta: -0.08, pauseAfterMs: 240 },
    meera: { style: 'calm-analytical', pitchDelta: -0.02, rateDelta: -0.06, pauseAfterMs: 220 },
    turnGapMs: 260,
  },
  CLOSE_FINISH: {
    emotion: 'tense',
    label: 'Tense',
    rohan: { style: 'breathless-tension', pitchDelta: 0.07, rateDelta: 0.07, pauseAfterMs: 180 },
    meera: { style: 'focused-anticipation', pitchDelta: 0.03, rateDelta: 0.01, pauseAfterMs: 160 },
    turnGapMs: 180,
  },
  CALM: {
    emotion: 'relaxed',
    label: 'Calm',
    rohan: { style: 'relaxed-chat', pitchDelta: -0.02, rateDelta: -0.05, pauseAfterMs: 140 },
    meera: { style: 'calm-expressive', pitchDelta: -0.02, rateDelta: -0.04, pauseAfterMs: 150 },
    turnGapMs: 200,
  },
  NORMAL: {
    emotion: 'balanced',
    label: 'Live',
    rohan: { style: 'natural-banter', pitchDelta: 0, rateDelta: 0, pauseAfterMs: 120 },
    meera: { style: 'natural-response', pitchDelta: 0, rateDelta: 0, pauseAfterMs: 110 },
    turnGapMs: 130,
  },
};

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, Number(val.toFixed(2))));
}

/**
 * Splits a commentary line into natural spoken phrases at exclamation marks,
 * question marks, ellipses, and strong comma beats so each phrase receives
 * its own intonation shift and natural pause.
 */
export function splitIntoNaturalPhrases(text) {
  const cleaned = String(text || '').trim();
  if (!cleaned) return [];

  // Keep sentence punctuation attached to its phrase.
  const rawParts = cleaned
    .split(/(?<=[!?…])\s+|(?<=[.])\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (rawParts.length > 0) {
    return rawParts;
  }
  return [cleaned];
}

/**
 * Computes a complete expressive delivery plan for a single commentary line.
 */
export function buildDeliveryPlan({
  speaker,
  language = 'en',
  dialogue,
  eventType = 'NORMAL',
  emphasis = 'normal',
  pauseBeforeMs = 0,
}) {
  const langKey = language === 'ta' ? 'ta' : 'en';
  const baseProfile = BASELINE_PROFILES[speaker] || BASELINE_PROFILES.rohan;
  const baseVoice = baseProfile[langKey];
  const eventProfile = EVENT_EMOTION_PROFILES[eventType] || EVENT_EMOTION_PROFILES.NORMAL;
  const roleMod = eventProfile[speaker] || eventProfile.rohan;

  const basePitch = clamp(baseVoice.pitch + roleMod.pitchDelta, 0.80, 1.32);
  const baseRate = clamp(baseVoice.rate + roleMod.rateDelta, 0.92, 1.38);

  const phrases = splitIntoNaturalPhrases(dialogue);

  const chunks = phrases.map((phrase, idx) => {
    const isFirst = idx === 0;
    const isLast = idx === phrases.length - 1;
    const isExclaim = phrase.endsWith('!');
    const isQuestion = phrase.endsWith('?');
    const isShortReaction = phrase.split(/\s+/).length <= 3;

    // Natural intonation arc:
    // - Short opening exclamation pops with slightly higher pitch & crisp pace.
    // - Questions lift gently at the end.
    // - Closing punchline eases slightly for expressive landing.
    let pitchOffset = 0;
    let rateOffset = 0;
    let pauseAfterMs = 95;

    if (isFirst && isExclaim && isShortReaction) {
      pitchOffset += 0.05;
      rateOffset += 0.02;
      pauseAfterMs = eventType === 'WICKET' || eventType === 'REVIEW' ? 200 : 120;
    } else if (isQuestion) {
      pitchOffset += 0.04;
      rateOffset -= 0.02;
      pauseAfterMs = 150;
    } else if (isLast) {
      pitchOffset -= eventType === 'SIX' || eventType === 'FOUR' ? 0.0 : 0.02;
      rateOffset -= 0.02;
      pauseAfterMs = roleMod.pauseAfterMs;
    }

    if (emphasis === 'strong' && isExclaim) {
      pitchOffset += 0.02;
    }

    return {
      text: phrase,
      pitch: clamp(basePitch + pitchOffset, 0.80, 1.34),
      rate: clamp(baseRate + rateOffset, 0.92, 1.38),
      volume: baseVoice.volume,
      pauseAfterMs,
    };
  });

  return {
    speaker,
    name: baseProfile.name[langKey],
    language: langKey,
    dialogue,
    emotion: eventProfile.emotion,
    emotionLabel: eventProfile.label,
    style: roleMod.style,
    eventType,
    rate: baseRate,
    pitch: basePitch,
    volume: baseVoice.volume,
    emphasis,
    pauseBeforeMs,
    pauseAfterMs: roleMod.pauseAfterMs,
    turnGapMs: eventProfile.turnGapMs,
    chunks,
  };
}

/**
 * Browser Web Speech API runner with:
 * - Strong utterance ref (prevents Chromium GC cutoff)
 * - Safe 60ms yield after cancel() (prevents Chromium silent drop)
 * - Automatic resume() call (prevents paused queue silence)
 * - Non-overlapping sequential chunk & turn playback
 * - Full cancellation & resource cleanup
 */
export function createSpeechController() {
  let sessionId = 0;
  let pendingTimer = null;
  const activeState = { utterance: null };

  const isSupported = () =>
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const clearTimer = () => {
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
  };

  const stop = () => {
    sessionId += 1;
    clearTimer();
    activeState.utterance = null;
    if (isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore teardown errors.
      }
    }
  };

  const playConversation = ({
    plans,
    voices,
    onSpeakerChange,
    onComplete,
    onError,
  }) => {
    if (!isSupported() || !plans?.length) {
      onComplete?.();
      return;
    }

    const mySession = sessionId + 1;
    sessionId = mySession;
    clearTimer();

    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.cancel();
    } catch {
      // Ignore transient synthesis errors.
    }

    const playPlanAt = (planIdx, chunkIdx) => {
      if (sessionId !== mySession) return;
      if (planIdx >= plans.length) {
        activeState.utterance = null;
        onSpeakerChange?.(null, null);
        onComplete?.();
        return;
      }

      const plan = plans[planIdx];
      const chunk = plan.chunks[chunkIdx];
      if (!chunk) {
        const nextDelay = plan.turnGapMs ?? 120;
        pendingTimer = setTimeout(() => playPlanAt(planIdx + 1, 0), nextDelay);
        return;
      }

      const chosenVoice =
        plan.speaker === 'rohan' ? voices?.male : voices?.female;

      const utterance = new SpeechSynthesisUtterance(chunk.text);
      activeState.utterance = utterance;

      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }
      utterance.lang =
        chosenVoice?.lang || (plan.language === 'ta' ? 'ta-IN' : 'en-US');
      utterance.pitch = chunk.pitch;
      utterance.rate = chunk.rate;
      utterance.volume = chunk.volume;

      utterance.onstart = () => {
        if (sessionId === mySession) {
          onSpeakerChange?.(plan.speaker, plan.emotionLabel);
        }
      };

      utterance.onend = () => {
        if (sessionId !== mySession) return;
        const isLastChunk = chunkIdx >= plan.chunks.length - 1;
        const gap = isLastChunk ? plan.turnGapMs ?? 120 : chunk.pauseAfterMs ?? 90;
        pendingTimer = setTimeout(() => {
          if (isLastChunk) {
            playPlanAt(planIdx + 1, 0);
          } else {
            playPlanAt(planIdx, chunkIdx + 1);
          }
        }, gap);
      };

      utterance.onerror = (event) => {
        if (sessionId !== mySession) return;
        if (
          event?.error &&
          event.error !== 'canceled' &&
          event.error !== 'interrupted'
        ) {
          onError?.(`Browser audio error: ${event.error}`);
        }
        onSpeakerChange?.(null, null);
        onComplete?.();
      };

      try {
        window.speechSynthesis.resume();
        window.speechSynthesis.speak(utterance);
      } catch {
        onError?.('Could not start browser audio. Try Mute then Start Live Audio.');
        onSpeakerChange?.(null, null);
        onComplete?.();
      }
    };

    // Yield 60ms after cancel() so Chromium never silently drops the first phrase.
    pendingTimer = setTimeout(() => playPlanAt(0, 0), 60);
  };

  return {
    isSupported,
    playConversation,
    stop,
  };
}
