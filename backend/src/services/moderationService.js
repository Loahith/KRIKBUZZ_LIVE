/**
 * Reusable content moderation service shared by Stage 8 (Fan Chat) and Stage 9 (Ask the Match).
 *
 * Strategy:
 * 1. Deterministic high-confidence safety rules always run first (fast, zero network failure risk).
 *    Covers abusive language, threats, hate speech, harassment, and obvious spam patterns.
 * 2. Optional LLM moderation layer runs when AI_API_KEY is configured, with strict timeout
 *    and safe fallback (never approves content already flagged as harmful).
 */

const HARMFUL_PATTERNS = [
  {
    reason: 'Abusive or offensive language is not allowed in the fan community.',
    regex: /\b(fuck|shit|bitch|bastard|asshole|dickhead|motherfucker|cunt|idiot|moron|stfu)\b/i,
  },
  {
    reason: 'Threats or violent language are strictly prohibited.',
    regex: /\b(kill you|murder you|beat you up|i will hurt|die in a|bomb threat|stab you|shoot you)\b/i,
  },
  {
    reason: 'Hate speech and slurs are not allowed.',
    regex: /\b(nigger|faggot|retard|kike|chink|hate all)\b/i,
  },
  {
    reason: 'Spam links and promotional flooding are not permitted.',
    regex: /(https?:\/\/\S+|www\.\S+|free\s+money|buy\s+crypto|click\s+here\s+now)/i,
  },
];

function isObviousSpam(text) {
  // Excessive repeated single character (e.g. "aaaaaaaaaaaa")
  if (/(.)\1{9,}/i.test(text)) {
    return 'Repeated character spam is not allowed.';
  }
  // Excessive shouting caps on long messages
  const letters = text.replace(/[^a-zA-Z]/g, '');
  if (letters.length >= 24) {
    const upper = letters.replace(/[^A-Z]/g, '').length;
    if (upper / letters.length > 0.85) {
      return 'Please avoid excessive all-caps spam.';
    }
  }
  return null;
}

export async function moderateContent(rawText) {
  const text = typeof rawText === 'string' ? rawText.trim() : '';

  if (!text) {
    return {
      allowed: false,
      status: 'blocked',
      reason: 'Message cannot be empty.',
      provider: 'rules',
    };
  }

  for (const rule of HARMFUL_PATTERNS) {
    if (rule.regex.test(text)) {
      return {
        allowed: false,
        status: 'blocked',
        reason: rule.reason,
        provider: 'rules',
      };
    }
  }

  const spamReason = isObviousSpam(text);
  if (spamReason) {
    return {
      allowed: false,
      status: 'blocked',
      reason: spamReason,
      provider: 'rules',
    };
  }

  // Optional external AI moderation hook (fail-safe: rules above already caught clear harm).
  if (process.env.AI_API_KEY && process.env.AI_MODERATION_ENABLED === 'true') {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const baseUrl = (process.env.AI_API_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
      const res = await fetch(`${baseUrl}/moderations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.AI_API_KEY}`,
        },
        body: JSON.stringify({ input: text }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        const flagged = Boolean(data?.results?.[0]?.flagged);
        if (flagged) {
          return {
            allowed: false,
            status: 'blocked',
            reason: 'Message was flagged by AI safety moderation. Please keep discussions respectful.',
            provider: 'ai-moderation',
          };
        }
        return { allowed: true, status: 'approved', reason: '', provider: 'ai-moderation' };
      }
    } catch {
      // Safe fallback: deterministic rules already screened clearly harmful content.
      return {
        allowed: true,
        status: 'approved',
        reason: '',
        provider: 'rules-fallback',
      };
    }
  }

  return {
    allowed: true,
    status: 'approved',
    reason: '',
    provider: 'rules',
  };
}
