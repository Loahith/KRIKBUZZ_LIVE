import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import {
  buildFunnyBanter,
  selectCommentatorVoices,
} from '../../services/audioBanter';
import { createSpeechController } from '../../services/speechDeliveryEngine';
import { Card } from '../common/Card';
import styles from './AudioCommentaryPanel.module.css';

export function AudioCommentaryPanel({ match }) {
  const [lang, setLang] = useState('en');
  const [enabled, setEnabled] = useState(false);
  const [activeSpeaker, setActiveSpeaker] = useState(null);
  const [activeEmotion, setActiveEmotion] = useState(null);
  const [hasLangVoice, setHasLangVoice] = useState(true);
  const [speechError, setSpeechError] = useState('');
  const [dialogue, setDialogue] = useState(() =>
    buildFunnyBanter(match.balls.at(-1), match, 'en')
  );

  const controllerRef = useRef(null);
  if (!controllerRef.current) {
    controllerRef.current = createSpeechController();
  }
  const supported = controllerRef.current.isSupported();

  const lastSpokenSeqRef = useRef(null);
  const isPlayingRef = useRef(false);
  const queueRef = useRef([]);
  const voicesRef = useRef({ male: null, female: null, hasRequestedLang: true });

  const refreshVoices = useCallback(
    (targetLang = lang) => {
      if (!supported) return;
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) {
        const picked = selectCommentatorVoices(list, targetLang);
        voicesRef.current = picked;
        setHasLangVoice(picked.hasRequestedLang);
      }
    },
    [supported, lang]
  );

  useEffect(() => {
    if (!supported) return undefined;
    refreshVoices(lang);
    const onChanged = () => refreshVoices(lang);
    window.speechSynthesis.addEventListener?.('voiceschanged', onChanged);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', onChanged);
      controllerRef.current?.stop();
    };
  }, [supported, lang, refreshVoices]);

  const drainQueueRef = useRef(() => {});

  const speakPlans = useCallback(
    (plans, targetLang = lang) => {
      if (!supported || !plans?.length) return;
      refreshVoices(targetLang);
      setSpeechError('');

      if (targetLang === 'ta' && !voicesRef.current.hasRequestedLang) {
        isPlayingRef.current = false;
        setActiveSpeaker(null);
        setActiveEmotion(null);
        return;
      }

      isPlayingRef.current = true;
      setDialogue(plans);
      controllerRef.current.playConversation({
        plans,
        voices: voicesRef.current,
        onSpeakerChange: (speaker, emotionLabel) => {
          setActiveSpeaker(speaker);
          setActiveEmotion(emotionLabel || null);
        },
        onComplete: () => {
          isPlayingRef.current = false;
          // Wait briefly after both commentators finish before starting next queued ball.
          setTimeout(() => drainQueueRef.current(), 220);
        },
        onError: (msg) => {
          setSpeechError(msg);
        },
      });
    },
    [supported, lang, refreshVoices]
  );

  useEffect(() => {
    drainQueueRef.current = () => {
      if (isPlayingRef.current) return;
      const next = queueRef.current.shift();
      if (!next) return;
      speakPlans(next.plans, next.lang);
    };
  }, [speakPlans]);

  // Queue every new ball cleanly so the current 2-person commentary ALWAYS finishes
  // before the next ball's banter begins (no mid-sentence collision!).
  useEffect(() => {
    const latestBall = match.balls.at(-1);
    if (!latestBall) return;

    const plans = buildFunnyBanter(latestBall, match, lang);
    if (!isPlayingRef.current) {
      setDialogue(plans);
    }

    if (!enabled) return;
    const key = `${lang}-${latestBall.seq}`;
    if (lastSpokenSeqRef.current === key) return;

    lastSpokenSeqRef.current = key;
    if (isPlayingRef.current) {
      // Keep queue bounded to the latest 2 waiting balls so audio stays near-live.
      queueRef.current = [...queueRef.current, { plans, lang }].slice(-2);
      return;
    }

    speakPlans(plans, lang);
  }, [match.balls, enabled, lang, match, speakPlans]);

  const handleLanguageChange = (nextLang) => {
    if (nextLang === lang) return;
    setLang(nextLang);
    refreshVoices(nextLang);
    queueRef.current = [];
    isPlayingRef.current = false;

    const latestBall = match.balls.at(-1);
    const plans = buildFunnyBanter(latestBall, match, nextLang);
    setDialogue(plans);

    if (enabled) {
      lastSpokenSeqRef.current = `${nextLang}-${latestBall?.seq ?? 0}`;
      speakPlans(plans, nextLang);
    }
  };

  const handleToggle = () => {
    if (!supported) return;
    if (enabled) {
      setEnabled(false);
      queueRef.current = [];
      isPlayingRef.current = false;
      setActiveSpeaker(null);
      setActiveEmotion(null);
      setSpeechError('');
      controllerRef.current.stop();
      return;
    }

    setEnabled(true);
    queueRef.current = [];
    const latestBall = match.balls.at(-1);
    const plans = buildFunnyBanter(latestBall, match, lang);
    setDialogue(plans);
    lastSpokenSeqRef.current = `${lang}-${latestBall?.seq ?? 0}`;
    speakPlans(plans, lang);
  };

  return (
    <Card padding="none" className={styles.card} data-tour="audio-booth">
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={`${styles.micBadge} ${enabled ? styles.micLive : ''}`}>
            <Volume2 size={14} aria-hidden="true" />
            {enabled ? 'ON AIR' : 'AUDIO BOOTH'}
          </span>
          <div className={styles.headingWrap}>
            <h3 className={styles.title}>
              {lang === 'ta' ? 'லைவ் காமெடி கமென்டரி' : 'Live Banter Commentary'}
            </h3>
            <p className={styles.subtitle}>
              {lang === 'ta' ? 'RJ பாலாஜி' : 'RJ Balaji'} ({match.battingTeam?.shortName || 'BAT'}) vs{' '}
              {lang === 'ta' ? 'சமந்தா' : 'Samantha'} ({match.bowlingTeam?.shortName || 'BOWL'})
              {activeEmotion ? ` • ${activeEmotion}` : ''}
            </p>
          </div>
        </div>

        <div className={styles.actions}>
          {supported && (
            <>
              <div className={styles.langToggle} role="group" aria-label="Commentary language">
                <button
                  type="button"
                  onClick={() => handleLanguageChange('en')}
                  className={`${styles.langBtn} ${lang === 'en' ? styles.langActive : ''}`}
                  aria-pressed={lang === 'en'}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => handleLanguageChange('ta')}
                  className={`${styles.langBtn} ${lang === 'ta' ? styles.langActive : ''}`}
                  aria-pressed={lang === 'ta'}
                >
                  தமிழ்
                </button>
              </div>

              <button
                type="button"
                onClick={handleToggle}
                className={`${styles.toggleBtn} ${enabled ? styles.toggleActive : ''}`}
                aria-pressed={enabled}
              >
                {enabled ? (
                  <>
                    <MicOff size={15} aria-hidden="true" />
                    Mute Live
                  </>
                ) : (
                  <>
                    <Mic size={15} aria-hidden="true" />
                    Start Live Audio
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {speechError && <p className={styles.langNotice}>{speechError}</p>}

      {lang === 'ta' && !hasLangVoice && (
        <p className={styles.langNotice}>
          Tamil voice pack not found on this device — showing Tamil text commentary.
          Open in <strong>Microsoft Edge</strong> or install the Windows{' '}
          <strong>Tamil (India)</strong> speech voice for natural Tamil audio.
        </p>
      )}

      {!supported ? (
        <p className={styles.unsupported}>
          Audio commentary is not supported in this browser. Try Chrome, Edge, or Safari.
        </p>
      ) : (
        <div className={styles.dialogueGrid}>
          {dialogue.map((entry) => {
            const isMale = entry.speaker === 'rohan';
            const isSpeaking = activeSpeaker === entry.speaker;
            return (
              <div
                key={entry.speaker}
                className={`${styles.speakerCard} ${
                  isMale ? styles.maleCard : styles.femaleCard
                } ${isSpeaking ? styles.speaking : ''}`}
              >
                <div className={styles.speakerTop}>
                  <span
                    className={`${styles.avatar} ${
                      isMale ? styles.maleAvatar : styles.femaleAvatar
                    }`}
                  >
                    {isMale ? 'RJ' : lang === 'ta' ? 'ச' : 'S'}
                  </span>
                  <div className={styles.speakerMeta}>
                    <strong className={styles.speakerName}>
                      {entry.name} ({isMale ? 'Male' : 'Female'})
                    </strong>
                    {entry.emotionLabel && (
                      <span className={styles.emotionTag}>{entry.emotionLabel}</span>
                    )}
                  </div>
                  {isSpeaking && (
                    <span className={styles.wave} aria-label="Speaking">
                      <i />
                      <i />
                      <i />
                    </span>
                  )}
                </div>
                <p className={styles.line}>&ldquo;{entry.line}&rdquo;</p>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
