import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../middleware/authMiddleware.js';
import { askMatchQuestion } from '../services/askMatchService.js';
import { moderateContent } from '../services/moderationService.js';

const router = Router();

const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many AI assistant requests. Please wait a minute and try again.',
  },
});

/**
 * POST /api/matches/:id/ask
 * Authenticated, rate-limited, moderated, grounded cricket Q&A.
 */
router.post('/:id/ask', authenticate, aiRateLimiter, async (req, res, next) => {
  try {
    const rawQuestion = req.body?.question;
    if (typeof rawQuestion !== 'string') {
      return res.status(400).json({ message: 'question must be a string.' });
    }

    const question = rawQuestion.trim();
    if (!question) {
      return res.status(400).json({ message: 'Please enter a question.' });
    }

    if (question.length > 300) {
      return res.status(400).json({
        message: 'Question cannot exceed 300 characters.',
      });
    }

    // Reuse Stage 8 moderation service cleanly.
    const moderation = await moderateContent(question);
    if (!moderation.allowed) {
      return res.status(422).json({
        message: moderation.reason,
      });
    }

    const result = await askMatchQuestion({
      matchId: req.params.id,
      question,
    });

    return res.status(200).json({
      answer: result.answer,
      grounded: result.grounded,
      source: result.source,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
